import { FLORAL_ASSETS } from './theme.ts';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawRoundedCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  borderColor: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sWidth = img.width;
  let sHeight = img.height;

  if (imgRatio > boxRatio) {
    sWidth = img.height * boxRatio;
    sx = (img.width - sWidth) / 2;
  } else {
    sHeight = img.width / boxRatio;
    sy = (img.height - sHeight) / 2;
  }

  ctx.drawImage(img, sx, sy, sWidth, sHeight, x, y, w, h);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();
  ctx.restore();
}

function containsPersianOrArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

export async function generatePrintableQrCardDataUrl(params: {
  qrDataUrl: string;
  qrUrl: string;
  title: string;
  subtitle: string;
  coupleTitleFa: string;
  eventDate: string;
  welcomeText: string;
  footerText: string;
  destinationPhone: string;
  primaryColor: string;
  monogramText: string;
  imageUrl: string | null;
  isFloralMultiply: boolean;
}): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const W = 1240;
  const H = 1748; // Print-ready A5 proportion @ ~210 DPI
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // 1. White & Light Sky-Blue background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.55, '#F4F9FF');
  grad.addColorStop(1, '#E8F2FF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle inner hairline frame
  ctx.strokeStyle = `${params.primaryColor}33`;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  ctx.strokeStyle = `${params.primaryColor}1A`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, 64, W - 128, H - 128);

  // 2. Top Artwork or Custom Photo
  let contentStartY = 230;
  const resolvedImageUrl =
    params.imageUrl === null ? null : params.imageUrl || FLORAL_ASSETS.sprig_orchid;

  if (resolvedImageUrl) {
    try {
      const topImg = await loadImage(resolvedImageUrl);
      if (params.isFloralMultiply) {
        const drawW = 720;
        const drawH = Math.min(310, Math.round((topImg.height / topImg.width) * drawW));
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(topImg, (W - drawW) / 2, 82, drawW, drawH);
        ctx.restore();
        contentStartY = 82 + drawH + 36;
      } else {
        const boxW = 560;
        const boxH = 380;
        const boxX = (W - boxW) / 2;
        const boxY = 92;
        drawRoundedCoverImage(
          ctx,
          topImg,
          boxX,
          boxY,
          boxW,
          boxH,
          28,
          `${params.primaryColor}3D`
        );
        contentStartY = boxY + boxH + 54;
      }
    } catch {
      contentStartY = 220;
    }
  }

  // 3. Monogram + Main Title + Subtitle
  ctx.textAlign = 'center';
  let y = contentStartY;

  if (params.monogramText.trim()) {
    ctx.fillStyle = params.primaryColor;
    ctx.font = '600 26px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(params.monogramText.trim(), W / 2, y);
    y += 62;
  }

  const mainTitle = params.title.trim();
  if (mainTitle) {
    ctx.fillStyle = '#142238';
    ctx.font = containsPersianOrArabic(mainTitle)
      ? '700 54px "Vazirmatn", Tahoma, sans-serif'
      : '500 66px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(mainTitle, W / 2, y);
    y += 68;
  }

  if (params.coupleTitleFa.trim() && params.coupleTitleFa.trim() !== mainTitle) {
    ctx.fillStyle = '#1E3A5F';
    ctx.font = '700 44px "Vazirmatn", Tahoma, sans-serif';
    ctx.fillText(params.coupleTitleFa.trim(), W / 2, y);
    y += 52;
  }

  const subtitleText =
    params.subtitle.trim() || `جشن پیوند · ${params.eventDate || '۱۹ آذر ۱۴۰۵'}`;
  ctx.fillStyle = '#4B6484';
  ctx.font = '500 28px "Vazirmatn", Tahoma, sans-serif';
  ctx.fillText(subtitleText, W / 2, y);
  y += 38;

  // Hairline divider
  ctx.strokeStyle = `${params.primaryColor}33`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 140, y);
  ctx.lineTo(W / 2 + 140, y);
  ctx.stroke();
  y += 56;

  // 4. Welcome message (multi-line RTL Persian)
  const welcomeText = params.welcomeText.trim();
  if (welcomeText) {
    ctx.fillStyle = '#2A3F5F';
    ctx.font = '400 29px "Vazirmatn", Tahoma, sans-serif';
    const welcomeLines = wrapTextLines(ctx, welcomeText, W - 220).slice(0, 4);
    for (const line of welcomeLines) {
      ctx.fillText(line, W / 2, y);
      y += 46;
    }
  }

  // 5. Crisp QR Container Card
  const qrBoxSize = 440;
  const qrBoxX = (W - qrBoxSize) / 2;
  const minBottomReserve = 240;
  const qrBoxY = Math.min(H - minBottomReserve - qrBoxSize, Math.max(y + 18, 920));

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = `${params.primaryColor}2E`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 28);
  ctx.fill();
  ctx.stroke();

  try {
    const qrImg = await loadImage(params.qrDataUrl);
    const pad = 26;
    ctx.drawImage(qrImg, qrBoxX + pad, qrBoxY + pad, qrBoxSize - pad * 2, qrBoxSize - pad * 2);
  } catch {
    // ignore
  }

  // 6. Footer Scan Prompt
  const afterQrY = qrBoxY + qrBoxSize + 58;
  const footerLine = params.footerText.trim() || 'دوربین گوشی خود را روی کد بالا بگیرید';
  ctx.fillStyle = params.primaryColor;
  ctx.font = '600 30px "Vazirmatn", Tahoma, sans-serif';
  ctx.fillText(footerLine, W / 2, afterQrY);

  ctx.fillStyle = '#647C99';
  ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(params.qrUrl, W / 2, H - 88);

  return canvas.toDataURL('image/png');
}
