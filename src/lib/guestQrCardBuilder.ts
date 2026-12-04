import QRCode from 'qrcode';

// Exact 10 cm × 5 cm at 600 DPI (exceeds 300 DPI minimum print standard cleanly)
// 10 cm / 2.54 * 600 = 2362.20 px -> 2362 px
//  5 cm / 2.54 * 600 = 1181.10 px -> 1181 px
export const GUEST_CARD_DPI = 600;
export const GUEST_CARD_WIDTH_CM = 10;
export const GUEST_CARD_HEIGHT_CM = 5;
export const GUEST_CARD_PX_WIDTH = 2362;
export const GUEST_CARD_PX_HEIGHT = 1181;

// PDF points: 72 pt/inch -> 10 cm = 283.4646 pt, 5 cm = 141.7323 pt
export const GUEST_CARD_PT_WIDTH = Number(((GUEST_CARD_WIDTH_CM / 2.54) * 72).toFixed(4));
export const GUEST_CARD_PT_HEIGHT = Number(((GUEST_CARD_HEIGHT_CM / 2.54) * 72).toFixed(4));

export interface GuestCardCropState {
  zoom: number; // 1.0 to 3.0
  panX: number; // -1.0 to 1.0
  panY: number; // -1.0 to 1.0
  rotationDeg: 0 | 90 | 180 | 270;
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('blob:') && !src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('بارگذاری تصویر انتخاب‌شده ناموفق بود.'));
    img.src = src;
  });
}

export function computeImagePlacementInBox(params: {
  boxWidth: number;
  boxHeight: number;
  naturalWidth: number;
  naturalHeight: number;
  crop: GuestCardCropState;
}) {
  const { boxWidth, boxHeight, naturalWidth, naturalHeight, crop } = params;
  const rotated = crop.rotationDeg === 90 || crop.rotationDeg === 270;
  const effWidth = rotated ? naturalHeight : naturalWidth;
  const effHeight = rotated ? naturalWidth : naturalHeight;

  const baseScale = Math.max(boxWidth / effWidth, boxHeight / effHeight);
  const scale = baseScale * Math.max(1, Math.min(3, crop.zoom));

  const drawnEffWidth = effWidth * scale;
  const drawnEffHeight = effHeight * scale;

  const maxPanX = Math.max(0, (drawnEffWidth - boxWidth) / 2);
  const maxPanY = Math.max(0, (drawnEffHeight - boxHeight) / 2);

  const clampedPanX = Math.max(-1, Math.min(1, crop.panX));
  const clampedPanY = Math.max(-1, Math.min(1, crop.panY));

  const centerX = boxWidth / 2 + clampedPanX * maxPanX;
  const centerY = boxHeight / 2 + clampedPanY * maxPanY;

  return {
    scale,
    centerX,
    centerY,
    maxPanX,
    maxPanY,
    drawnNaturalWidth: naturalWidth * scale,
    drawnNaturalHeight: naturalHeight * scale,
  };
}

/**
 * Ensures the exported JPEG includes a JFIF APP0 density marker with the exact print DPI
 * so print houses and design apps open the file at exact 10 × 5 cm physical size.
 */
export function injectJpegDpi(jpegBytes: Uint8Array, dpi: number): Uint8Array {
  if (jpegBytes.length < 4 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
    return jpegBytes;
  }

  const hiDpi = (dpi >> 8) & 0xff;
  const loDpi = dpi & 0xff;

  // Case 1: Existing JFIF APP0 segment right after SOI
  if (
    jpegBytes.length >= 20 &&
    jpegBytes[2] === 0xff &&
    jpegBytes[3] === 0xe0 &&
    jpegBytes[6] === 0x4a && // J
    jpegBytes[7] === 0x46 && // F
    jpegBytes[8] === 0x49 && // I
    jpegBytes[9] === 0x46 && // F
    jpegBytes[10] === 0x00
  ) {
    const out = new Uint8Array(jpegBytes);
    out[13] = 0x01; // units = pixels per inch (DPI)
    out[14] = hiDpi;
    out[15] = loDpi;
    out[16] = hiDpi;
    out[17] = loDpi;
    return out;
  }

  // Case 2: Insert standard 18-byte JFIF APP0 header immediately after FF D8
  const jfifSegment = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01,
    0x01,
    hiDpi, loDpi,
    hiDpi, loDpi,
    0x00, 0x00,
  ]);

  const out = new Uint8Array(2 + jfifSegment.length + (jpegBytes.length - 2));
  out.set(jpegBytes.subarray(0, 2), 0);
  out.set(jfifSegment, 2);
  out.set(jpegBytes.subarray(2), 2 + jfifSegment.length);
  return out;
}

/**
 * Builds a standards-compliant PDF 1.4 file with exact MediaBox/CropBox/TrimBox = 10 × 5 cm
 * and zero margins, embedding the high-DPI JPEG cleanly via DCTDecode.
 */
export function buildPdfFromJpeg(
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number,
  pageWidthPt = GUEST_CARD_PT_WIDTH,
  pageHeightPt = GUEST_CARD_PT_HEIGHT
): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushStr = (text: string) => {
    pushBytes(enc.encode(text));
  };

  const wStr = pageWidthPt.toFixed(4);
  const hStr = pageHeightPt.toFixed(4);
  const contentStream = `q\n${wStr} 0 0 ${hStr} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = enc.encode(contentStream);

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const offsets: number[] = [];

  // 1: Catalog
  offsets.push(offset);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(offset);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page (exact 10 × 5 cm MediaBox, CropBox, TrimBox)
  offsets.push(offset);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wStr} ${hStr}] /CropBox [0 0 ${wStr} ${hStr}] /TrimBox [0 0 ${wStr} ${hStr}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (DCTDecode JPEG)
  offsets.push(offset);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page drawing content
  offsets.push(offset);
  pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('endstream\nendobj\n');

  // Cross-reference table
  const xrefOffset = offset;
  pushStr(`xref\n0 ${offsets.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (const objOffset of offsets) {
    pushStr(`${String(objOffset).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const totalSize = chunks.reduce((sum, part) => sum + part.length, 0);
  const merged = new Uint8Array(totalSize);
  let pos = 0;
  for (const part of chunks) {
    merged.set(part, pos);
    pos += part.length;
  }

  return new Blob([merged], { type: 'application/pdf' });
}

export async function renderGuestQrCardJpegBytes(params: {
  imageSrc: string;
  qrUrl: string;
  crop: GuestCardCropState;
  captionText?: string;
}): Promise<{ jpegBytes: Uint8Array; jpegBlob: Blob; width: number; height: number }> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const W = GUEST_CARD_PX_WIDTH; // 2362 px = 10 cm @ 600 DPI
  const H = GUEST_CARD_PX_HEIGHT; // 1181 px = 5 cm @ 600 DPI
  const photoAreaW = Math.round((W * 2) / 3); // 1575 px = 6.67 cm
  const qrAreaX = photoAreaW;
  const qrAreaW = W - photoAreaW; // 787 px = 3.33 cm

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('مرورگر امکان رندر کارت را ندارد.');
  }

  // Base luxury white / light sky-blue surface
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Right 1/3 subtle sky-blue tint background
  const rightGrad = ctx.createLinearGradient(qrAreaX, 0, qrAreaX, H);
  rightGrad.addColorStop(0, '#FFFFFF');
  rightGrad.addColorStop(0.65, '#F6FAFF');
  rightGrad.addColorStop(1, '#EEF5FF');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(qrAreaX, 0, qrAreaW, H);

  // Left 2/3 photo region (clipped strictly to 6.67 × 5 cm with zero distortion)
  const img = await loadImageElement(params.imageSrc);
  const placement = computeImagePlacementInBox({
    boxWidth: photoAreaW,
    boxHeight: H,
    naturalWidth: img.naturalWidth || img.width,
    naturalHeight: img.naturalHeight || img.height,
    crop: params.crop,
  });

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, photoAreaW, H);
  ctx.clip();
  ctx.fillStyle = '#F4F9FF';
  ctx.fillRect(0, 0, photoAreaW, H);
  ctx.translate(placement.centerX, placement.centerY);
  ctx.rotate((params.crop.rotationDeg * Math.PI) / 180);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    -placement.drawnNaturalWidth / 2,
    -placement.drawnNaturalHeight / 2,
    placement.drawnNaturalWidth,
    placement.drawnNaturalHeight
  );
  ctx.restore();

  // Hairline luxury separator between photo (2/3) and QR zone (1/3)
  ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
  ctx.fillRect(qrAreaX, 0, 3, H);

  // Right 1/3: Real, crisp, pixel-aligned QR Code with clean white quiet zone
  const qrData = QRCode.create(params.qrUrl, { errorCorrectionLevel: 'H' });
  const moduleCount = qrData.modules.size;
  const quietModules = 3;
  const totalModules = moduleCount + quietModules * 2;

  // Target QR white container fits comfortably inside 3.33 × 5 cm leaving space for subtle caption below
  const maxContainerSide = Math.round(qrAreaW * 0.78); // ~614 px (~2.6 cm out of 3.33 cm)
  const modulePx = Math.max(4, Math.floor(maxContainerSide / totalModules));
  const totalQrSide = modulePx * totalModules;
  const qrPadMargin = 16;
  const qrCardSide = totalQrSide + qrPadMargin * 2;

  const qrCardX = qrAreaX + Math.round((qrAreaW - qrCardSide) / 2);
  const qrCardY = Math.round(H * 0.14); // Balanced upper-middle placement leaving clean bottom caption space

  // Subtle card shadow & frame for the QR white square
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(qrCardX, qrCardY, qrCardSide, qrCardSide, 28);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Draw crisp pixel-aligned QR modules inside white box
  const qrOriginX = qrCardX + qrPadMargin + quietModules * modulePx;
  const qrOriginY = qrCardY + qrPadMargin + quietModules * modulePx;
  ctx.fillStyle = '#142238';
  for (let row = 0; row < moduleCount; row += 1) {
    for (let col = 0; col < moduleCount; col += 1) {
      if (qrData.modules.get(row, col)) {
        ctx.fillRect(
          qrOriginX + col * modulePx,
          qrOriginY + row * modulePx,
          modulePx,
          modulePx
        );
      }
    }
  }

  // Subtle delicate Persian caption safely below the QR box
  const caption = (params.captionText ?? 'برای مشاهده تصاویر مراسم اسکن کنید').trim();
  if (caption) {
    const captionTopY = qrCardY + qrCardSide + 72;
    const maxCaptionWidth = qrAreaW - 88;
    ctx.save();
    ctx.fillStyle = '#334E6E';
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.font = '600 32px "Vazirmatn", Tahoma, sans-serif';

    const words = caption.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = words[0] || '';
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxCaptionWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);

    let lineY = captionTopY;
    for (const line of lines.slice(0, 2)) {
      ctx.fillText(line, qrAreaX + qrAreaW / 2, lineY);
      lineY += 46;
    }
    ctx.restore();
  }

  // Subtle outer frame hairline so card looks polished when trimmed cleanly at 10 × 5 cm
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  const rawBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('تولید فایل JPEG ناموفق بود.'))),
      'image/jpeg',
      0.96
    );
  });

  const rawBytes = new Uint8Array(await rawBlob.arrayBuffer());
  const dpiBytes = injectJpegDpi(rawBytes, GUEST_CARD_DPI);
  const dpiBuffer = new ArrayBuffer(dpiBytes.byteLength);
  new Uint8Array(dpiBuffer).set(dpiBytes);
  const dpiBlob = new Blob([dpiBuffer], { type: 'image/jpeg' });

  return {
    jpegBytes: dpiBytes,
    jpegBlob: dpiBlob,
    width: W,
    height: H,
  };
}
