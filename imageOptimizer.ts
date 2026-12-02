export interface PreparedPhoto {
  id: string;
  originalFile: File;
  uploadBlob: Blob;
  uploadFilename: string;
  previewUrl: string;
  originalSize: number;
  optimizedSize: number;
  wasConvertedFromHeic: boolean;
  wasResizedOrCompressed: boolean;
  previewSupported: boolean;
}

const MAX_DIMENSION_PX = 2400;
const JPEG_QUALITY = 0.9;

export function isHeicFile(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return (
    type === 'image/heic' ||
    type === 'image/heif' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  );
}

export function isSupportedImageCandidate(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  if (
    type === 'image/jpeg' ||
    type === 'image/jpg' ||
    type === 'image/png' ||
    type === 'image/webp' ||
    type === 'image/heic' ||
    type === 'image/heif'
  ) {
    return true;
  }
  return (
    name.endsWith('.jpg') ||
    name.endsWith('.jpeg') ||
    name.endsWith('.png') ||
    name.endsWith('.webp') ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  );
}

async function decodeWithImageElement(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Browser could not decode image'));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function renderToOptimizedJpeg(
  sourceBlob: Blob,
  keepPngIfSmall: boolean
): Promise<{ blob: Blob; previewUrl: string; resized: boolean }> {
  let width = 0;
  let height = 0;
  let drawSource: CanvasImageSource | null = null;
  let bitmap: ImageBitmap | null = null;

  try {
    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(sourceBlob);
      width = bitmap.width;
      height = bitmap.height;
      drawSource = bitmap;
    } else {
      const img = await decodeWithImageElement(sourceBlob);
      width = img.naturalWidth;
      height = img.naturalHeight;
      drawSource = img;
    }

    const needsResize = width > MAX_DIMENSION_PX || height > MAX_DIMENSION_PX;
    let targetW = width;
    let targetH = height;

    if (needsResize) {
      const ratio = Math.min(MAX_DIMENSION_PX / width, MAX_DIMENSION_PX / height);
      targetW = Math.round(width * ratio);
      targetH = Math.round(height * ratio);
    }

    // If PNG is already compact and within dimensions, preserve PNG transparency/crispness
    if (keepPngIfSmall && !needsResize && sourceBlob.size <= 3.5 * 1024 * 1024) {
      return {
        blob: sourceBlob,
        previewUrl: URL.createObjectURL(sourceBlob),
        resized: false,
      };
    }

    // If JPEG is already under 2.2MB and within dimensions, keep original bytes untouched
    if (
      !keepPngIfSmall &&
      sourceBlob.type === 'image/jpeg' &&
      !needsResize &&
      sourceBlob.size <= 2.2 * 1024 * 1024
    ) {
      return {
        blob: sourceBlob,
        previewUrl: URL.createObjectURL(sourceBlob),
        resized: false,
      };
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx || !drawSource) {
      throw new Error('Canvas 2D context unavailable');
    }

    ctx.drawImage(drawSource, 0, 0, targetW, targetH);

    const outBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to encode optimized JPEG'));
        },
        'image/jpeg',
        JPEG_QUALITY
      );
    });

    // Keep whichever is smaller when dimensions did not need shrinking
    const finalBlob =
      !needsResize && sourceBlob.type === 'image/jpeg' && sourceBlob.size < outBlob.size
        ? sourceBlob
        : outBlob;

    return {
      blob: finalBlob,
      previewUrl: URL.createObjectURL(finalBlob),
      resized: finalBlob !== sourceBlob,
    };
  } finally {
    if (bitmap && typeof bitmap.close === 'function') {
      bitmap.close();
    }
  }
}

export async function preparePhotoForUpload(file: File, id: string): Promise<PreparedPhoto> {
  const heic = isHeicFile(file);
  const isPng = file.type.toLowerCase() === 'image/png' || file.name.toLowerCase().endsWith('.png');
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'wedding_photo';

  // 1. Try native decode & smart resize/compression (works natively for JPEG/PNG/WebP, and HEIC on iOS Safari)
  try {
    const res = await renderToOptimizedJpeg(file, isPng);
    const outExt = res.blob.type === 'image/png' ? 'png' : 'jpg';
    return {
      id,
      originalFile: file,
      uploadBlob: res.blob,
      uploadFilename: `${baseName}.${outExt}`,
      previewUrl: res.previewUrl,
      originalSize: file.size,
      optimizedSize: res.blob.size,
      wasConvertedFromHeic: heic,
      wasResizedOrCompressed: res.resized,
      previewSupported: true,
    };
  } catch {
    // 2. If HEIC failed native decode (e.g. non-Safari browser), convert via heic2any
    if (heic) {
      try {
        const heic2anyModule = await import('heic2any');
        const heic2any = heic2anyModule.default;
        const converted = await heic2any({
          blob: file,
          toType: 'image/jpeg',
          quality: JPEG_QUALITY,
        });
        const convertedBlob = Array.isArray(converted) ? converted[0] : converted;
        const res = await renderToOptimizedJpeg(convertedBlob, false);
        return {
          id,
          originalFile: file,
          uploadBlob: res.blob,
          uploadFilename: `${baseName}.jpg`,
          previewUrl: res.previewUrl,
          originalSize: file.size,
          optimizedSize: res.blob.size,
          wasConvertedFromHeic: true,
          wasResizedOrCompressed: true,
          previewSupported: true,
        };
      } catch {
        // Fallback: upload original HEIC bytes directly; server accepts & stores HEIC safely
        return {
          id,
          originalFile: file,
          uploadBlob: file,
          uploadFilename: file.name,
          previewUrl: '',
          originalSize: file.size,
          optimizedSize: file.size,
          wasConvertedFromHeic: false,
          wasResizedOrCompressed: false,
          previewSupported: false,
        };
      }
    }

    // 3. Generic fallback if canvas optimization fails on low-RAM device: upload original file
    return {
      id,
      originalFile: file,
      uploadBlob: file,
      uploadFilename: file.name,
      previewUrl: URL.createObjectURL(file),
      originalSize: file.size,
      optimizedSize: file.size,
      wasConvertedFromHeic: false,
      wasResizedOrCompressed: false,
      previewSupported: true,
    };
  }
}
