import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import QRCode from 'qrcode';
import {
  Camera,
  Download,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Move,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  ZoomIn,
} from 'lucide-react';
import type { PublicEventSettings } from '../types.ts';
import { isSupportedImageCandidate, preparePhotoForUpload } from '../lib/imageOptimizer.ts';
import { FLORAL_ASSETS, getCoverImageUrl } from '../lib/theme.ts';
import {
  buildPdfFromJpeg,
  computeImagePlacementInBox,
  GUEST_CARD_PX_HEIGHT,
  GUEST_CARD_PX_WIDTH,
  renderGuestQrCardJpegBytes,
  type GuestCardCropState,
} from '../lib/guestQrCardBuilder.ts';

interface GuestQrCardDesignerProps {
  eventForm: PublicEventSettings;
  mainQrUrl: string;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

const DEFAULT_CROP: GuestCardCropState = {
  zoom: 1,
  panX: 0,
  panY: 0,
  rotationDeg: 0,
};

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function GuestQrCardDesigner({
  eventForm,
  mainQrUrl,
  onNotify,
  onError,
}: GuestQrCardDesignerProps) {
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const photoBoxRef = useRef<HTMLDivElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);

  const initialDefaultUrl = useMemo(() => {
    if (eventForm.customQrCardImageUrl) {
      return eventForm.customQrCardImageUrl;
    }
    if (eventForm.customPosterUrl) {
      return eventForm.customPosterUrl;
    }
    return getCoverImageUrl(eventForm.coverStyle) || FLORAL_ASSETS.bouquet_blue;
  }, [eventForm.customQrCardImageUrl, eventForm.customPosterUrl, eventForm.coverStyle]);

  const [selectedImageUrl, setSelectedImageUrl] = useState<string>(initialDefaultUrl);
  const [selectedSourceLabel, setSelectedSourceLabel] = useState<string>('تصویر پیش‌فرض سامانه');
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number }>({
    width: 1200,
    height: 900,
  });
  const [previewBoxSize, setPreviewBoxSize] = useState<{ width: number; height: number }>({
    width: 560,
    height: 420,
  });
  const [crop, setCrop] = useState<GuestCardCropState>(DEFAULT_CROP);
  const [captionText, setCaptionText] = useState<string>('برای مشاهده تصاویر مراسم اسکن کنید');
  const [qrPreviewDataUrl, setQrPreviewDataUrl] = useState<string>('');
  const [showSavedPicker, setShowSavedPicker] = useState<boolean>(false);
  const [loadingImage, setLoadingImage] = useState<boolean>(false);
  const [exportingFormat, setExportingFormat] = useState<'jpeg' | 'pdf' | null>(null);

  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Revoke previous blob URL on unmount
  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
    };
  }, []);

  // Always keep QR preview synced with the true public wedding URL (independent of chosen image)
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(mainQrUrl, {
      width: 520,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#142238',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrPreviewDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [mainQrUrl]);

  // Keep preview box pixel dimensions synced for pixel-accurate crop & pan calculations
  useEffect(() => {
    const el = photoBoxRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setPreviewBoxSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const applyObjectUrlSource = (blob: Blob, label: string) => {
    const nextUrl = URL.createObjectURL(blob);
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
    }
    activeObjectUrlRef.current = nextUrl;
    setSelectedImageUrl(nextUrl);
    setSelectedSourceLabel(label);
    setCrop(DEFAULT_CROP);
  };

  const applyStaticUrlSource = (url: string, label: string) => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
    setSelectedImageUrl(url);
    setSelectedSourceLabel(label);
    setCrop(DEFAULT_CROP);
  };

  const handleLocalFilePicked = async (files: FileList | null, sourceName: string) => {
    const file = files?.[0];
    if (!file) return;
    if (!isSupportedImageCandidate(file)) {
      onError('فرمت فایل انتخاب‌شده پشتیبانی نمی‌شود. لطفاً عکس JPG، PNG، WebP یا HEIC انتخاب کنید.');
      return;
    }

    setLoadingImage(true);
    try {
      const prepared = await preparePhotoForUpload(file, `card-${Date.now()}`);
      if (prepared.previewUrl) {
        URL.revokeObjectURL(prepared.previewUrl);
      }
      applyObjectUrlSource(prepared.uploadBlob, `${sourceName}: ${file.name}`);
      onNotify('تصویر با موفقیت بارگذاری شد. می‌توانید کادر و بزرگ‌نمایی آن را تنظیم کنید.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'خطا در آماده‌سازی تصویر.');
    } finally {
      setLoadingImage(false);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const placement = useMemo(
    () =>
      computeImagePlacementInBox({
        boxWidth: previewBoxSize.width,
        boxHeight: previewBoxSize.height,
        naturalWidth: naturalSize.width,
        naturalHeight: naturalSize.height,
        crop,
      }),
    [previewBoxSize, naturalSize, crop]
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: crop.panX,
      startPanY: crop.panY,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    const nextPanX =
      placement.maxPanX > 1
        ? Math.max(-1, Math.min(1, state.startPanX + dx / placement.maxPanX))
        : state.startPanX;
    const nextPanY =
      placement.maxPanY > 1
        ? Math.max(-1, Math.min(1, state.startPanY + dy / placement.maxPanY))
        : state.startPanY;

    setCrop((prev) => ({
      ...prev,
      panX: Number(nextPanX.toFixed(4)),
      panY: Number(nextPanY.toFixed(4)),
    }));
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      dragStateRef.current = null;
      setIsDragging(false);
    }
  };

  const handleRotate = () => {
    setCrop((prev) => ({
      ...prev,
      rotationDeg: (((prev.rotationDeg + 90) % 360) as 0 | 90 | 180 | 270),
      panX: 0,
      panY: 0,
    }));
  };

  const handleExport = async (format: 'jpeg' | 'pdf') => {
    setExportingFormat(format);
    try {
      const rendered = await renderGuestQrCardJpegBytes({
        imageSrc: selectedImageUrl,
        qrUrl: mainQrUrl,
        crop,
        captionText,
      });

      if (format === 'jpeg') {
        triggerBlobDownload(rendered.jpegBlob, 'Moein-Fatemeh-Guest-QR-Card-10x5cm.jpg');
        onNotify('کارت ۱۰×۵ سانتی‌متر با کیفیت ۶۰۰ DPI (فرمت JPEG) آماده چاپ دانلود شد.');
      } else {
        const pdfBlob = buildPdfFromJpeg(rendered.jpegBytes, rendered.width, rendered.height);
        triggerBlobDownload(pdfBlob, 'Moein-Fatemeh-Guest-QR-Card-10x5cm.pdf');
        onNotify('فایل PDF آماده چاپ با ابعاد دقیق ۱۰×۵ سانتی‌متر دانلود شد.');
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'خطا در تولید فایل خروجی کارت.');
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#2563EB]/14 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold text-[#142238]">
              طراحی و چاپ کارت QR مهمانان
            </h2>
            <p className="text-xs sm:text-sm text-[#4B6484] leading-relaxed">
              کارت افقی ۱۰ × ۵ سانتی‌متر آماده چاپ روی میز مهمانان؛ دوسوم سمت چپ (۶.۶۷ × ۵ سانتی‌متر) تصویر دلخواه شما و یک‌سوم سمت راست (۳.۳۳ × ۵ سانتی‌متر) QR Code واقعی سامانه.
            </p>
          </div>
          <div className="text-xs text-[#2563EB] bg-[#F4F9FF] border border-[#2563EB]/18 rounded-xl px-3.5 py-2 font-medium">
            ابعاد دقیق چاپ: ۱۰ × ۵ سانتی‌متر · ۶۰۰ DPI
          </div>
        </div>

        {/* Hidden file pickers for Gallery/PC & Mobile Camera */}
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif"
          onChange={(e) => handleLocalFilePicked(e.target.files, 'فایل انتخابی')}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => handleLocalFilePicked(e.target.files, 'دوربین')}
          className="hidden"
        />

        {/* Source Selection Buttons */}
        <div className="p-4 rounded-2xl bg-[#F8FBFF] border border-[#2563EB]/14 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#142238]">
              ۱. انتخاب تصویر کارت (گالری، دوربین، کامپیوتر یا فایل‌های سامانه)
            </span>
            <span className="text-xs text-[#4B6484] truncate max-w-xs">{selectedSourceLabel}</span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={loadingImage}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[42px] px-4 rounded-xl bg-[#2563EB] text-white text-xs sm:text-sm font-medium hover:bg-[#1D4ED8] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loadingImage ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ImageIcon className="w-4 h-4" />
              )}
              <span>گالری گوشی / کامپیوتر</span>
            </button>

            <button
              type="button"
              disabled={loadingImage}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[42px] px-4 rounded-xl border border-[#2563EB]/25 bg-white text-[#142238] text-xs sm:text-sm font-medium hover:bg-[#F4F9FF] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Camera className="w-4 h-4 text-[#2563EB]" />
              <span>دوربین گوشی</span>
            </button>

            <button
              type="button"
              disabled={loadingImage}
              onClick={() => setShowSavedPicker((prev) => !prev)}
              className={`min-h-[42px] px-4 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer ${
                showSavedPicker
                  ? 'bg-[#142238] text-white border-[#142238]'
                  : 'bg-white text-[#142238] border-[#2563EB]/25 hover:bg-[#F4F9FF]'
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>فایل‌های ذخیره‌شده سامانه</span>
            </button>

            <button
              type="button"
              disabled={loadingImage}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#2563EB]/20 text-xs font-medium text-[#334E6E] hover:bg-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تعویض تصویر</span>
            </button>
          </div>

          {showSavedPicker && (
            <div className="pt-3 border-t border-[#2563EB]/12 space-y-3">
              <p className="text-xs font-medium text-[#334E6E]">
                انتخاب سریع از پوستر یا طرح‌های گل‌آرایی آماده سامانه:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {eventForm.customPosterUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      applyStaticUrlSource(eventForm.customPosterUrl!, 'پوستر دعوتنامه');
                      setShowSavedPicker(false);
                    }}
                    className="group text-right rounded-xl border border-[#2563EB]/20 bg-white overflow-hidden hover:border-[#2563EB] cursor-pointer"
                  >
                    <img
                      src={eventForm.customPosterUrl}
                      alt="پوستر دعوتنامه"
                      className="w-full h-20 object-cover"
                    />
                    <span className="block px-2 py-1 text-[11px] font-medium text-[#142238] truncate">
                      پوستر دعوتنامه
                    </span>
                  </button>
                )}

                {eventForm.customQrCardImageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      applyStaticUrlSource(eventForm.customQrCardImageUrl!, 'عکس کارت میز');
                      setShowSavedPicker(false);
                    }}
                    className="group text-right rounded-xl border border-[#2563EB]/20 bg-white overflow-hidden hover:border-[#2563EB] cursor-pointer"
                  >
                    <img
                      src={eventForm.customQrCardImageUrl}
                      alt="عکس کارت میز"
                      className="w-full h-20 object-cover"
                    />
                    <span className="block px-2 py-1 text-[11px] font-medium text-[#142238] truncate">
                      عکس کارت میز
                    </span>
                  </button>
                )}

                {(
                  [
                    { url: FLORAL_ASSETS.bouquet_blue, label: 'دسته گل آبی روشن' },
                    { url: FLORAL_ASSETS.sprig_orchid, label: 'شاخه ارکیده' },
                    { url: FLORAL_ASSETS.bouquet_classic, label: 'دسته گل کلاسیک' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      applyStaticUrlSource(preset.url, preset.label);
                      setShowSavedPicker(false);
                    }}
                    className="group text-right rounded-xl border border-[#2563EB]/20 bg-white overflow-hidden hover:border-[#2563EB] cursor-pointer"
                  >
                    <img src={preset.url} alt={preset.label} className="w-full h-20 object-cover" />
                    <span className="block px-2 py-1 text-[11px] font-medium text-[#142238] truncate">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live 10 × 5 cm Interactive Card Workspace */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B6484]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#142238]">
              <Move className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>۲. پیش‌نمایش واقعی ۱۰ × ۵ سانتی‌متر (تصویر سمت چپ را بکشید تا جابه‌جا شود)</span>
            </span>
            <span dir="ltr" className="font-latin text-[11px] text-[#5E7694] truncate max-w-full">
              QR: {mainQrUrl}
            </span>
          </div>

          {/* Exact 2:1 (10cm x 5cm) LTR container so Left 2/3 is photo and Right 1/3 is QR */}
          <div className="p-3 sm:p-6 rounded-2xl bg-[#EEF5FF]/70 border border-[#2563EB]/16 flex flex-col items-center">
            <div
              dir="ltr"
              className="w-full max-w-[760px] aspect-[2/1] bg-white rounded-xl shadow-md border border-[#2563EB]/20 overflow-hidden flex select-none"
            >
              {/* Left 2/3 (6.67 × 5 cm): Interactive Pan / Crop Photo Area */}
              <div
                ref={photoBoxRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                className={`relative w-2/3 h-full overflow-hidden bg-[#F4F9FF] touch-none ${
                  isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                <img
                  src={selectedImageUrl}
                  alt="پیش‌نمایش تصویر کارت مهمان"
                  draggable={false}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                      setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
                    }
                  }}
                  style={{
                    position: 'absolute',
                    left: `${placement.centerX}px`,
                    top: `${placement.centerY}px`,
                    width: `${placement.drawnNaturalWidth}px`,
                    height: `${placement.drawnNaturalHeight}px`,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    transform: `translate(-50%, -50%) rotate(${crop.rotationDeg}deg)`,
                    transformOrigin: 'center center',
                  }}
                />
                {isDragging && (
                  <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-[#2563EB]/60" />
                )}
              </div>

              {/* Right 1/3 (3.33 × 5 cm): Fixed Scannable QR Code + Delicate Caption */}
              <div className="w-1/3 h-full border-l border-[#2563EB]/16 bg-gradient-to-b from-white via-[#F6FAFF] to-[#EEF5FF] flex flex-col items-center justify-center px-2 sm:px-3 py-2 text-center">
                <div className="w-[78%] aspect-square bg-white rounded-lg sm:rounded-xl border border-[#2563EB]/22 p-1 sm:p-1.5 flex items-center justify-center shadow-xs">
                  {qrPreviewDataUrl ? (
                    <img
                      src={qrPreviewDataUrl}
                      alt="QR Code سامانه جشن عروسی"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
                  )}
                </div>

                {captionText.trim() && (
                  <p
                    dir="rtl"
                    className="mt-2 text-[9px] sm:text-xs font-semibold text-[#334E6E] leading-snug px-1"
                  >
                    {captionText.trim()}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#4B6484]">
              <span>بخش تصویر (سمت چپ): ۶.۶۷ × ۵ سانتی‌متر</span>
              <span>·</span>
              <span>بخش QR Code (سمت راست): ۳.۳۳ × ۵ سانتی‌متر</span>
              <span>·</span>
              <span dir="ltr" className="font-latin">
                {GUEST_CARD_PX_WIDTH} × {GUEST_CARD_PX_HEIGHT} px
              </span>
            </div>
          </div>

          {/* Crop, Zoom, Position & Caption Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#F8FBFF] border border-[#2563EB]/14">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-[#142238]">
                <span className="inline-flex items-center gap-1.5">
                  <ZoomIn className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>بزرگ‌نمایی و برش کادر (Crop)</span>
                </span>
                <span dir="ltr" className="font-latin tabular-nums text-[#2563EB]">
                  {Math.round(crop.zoom * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={crop.zoom}
                onChange={(e) => setCrop((prev) => ({ ...prev, zoom: Number(e.target.value) }))}
                className="w-full accent-[#2563EB] cursor-pointer"
              />

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#4B6484]">جابه‌جایی افقی</label>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={crop.panX}
                    onChange={(e) => setCrop((prev) => ({ ...prev, panX: Number(e.target.value) }))}
                    className="w-full accent-[#2563EB] cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#4B6484]">جابه‌جایی عمودی</label>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={crop.panY}
                    onChange={(e) => setCrop((prev) => ({ ...prev, panY: Number(e.target.value) }))}
                    className="w-full accent-[#2563EB] cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#142238]">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>متن ظریف زیر QR Code (اختیاری)</span>
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={captionText}
                  onChange={(e) => setCaptionText(e.target.value)}
                  placeholder="برای مشاهده تصاویر مراسم اسکن کنید"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#2563EB]/18 bg-white text-xs sm:text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleRotate}
                  className="min-h-[40px] px-3.5 rounded-xl border border-[#2563EB]/20 bg-white text-xs font-medium text-[#142238] hover:bg-[#F4F9FF] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>چرخش ۹۰ درجه</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCrop(DEFAULT_CROP)}
                  className="min-h-[40px] px-3.5 rounded-xl border border-[#2563EB]/20 bg-white text-xs font-medium text-[#334E6E] hover:bg-[#F4F9FF] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>بازنشانی کادر</span>
                </button>
              </div>
            </div>
          </div>

          {/* Two Independent Print-Ready Save Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('jpeg')}
              className="flex-1 min-h-[48px] px-6 rounded-xl bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1D4ED8] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {exportingFormat === 'jpeg' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>ذخیره با فرمت JPEG (کیفیت چاپ ۱۰×۵ سانتی‌متر)</span>
            </button>

            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('pdf')}
              className="flex-1 min-h-[48px] px-6 rounded-xl bg-[#142238] text-white text-sm font-medium hover:bg-[#1E3A5F] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {exportingFormat === 'pdf' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              <span>ذخیره با فرمت PDF (صفحه دقیق ۱۰×۵ سانتی‌متر)</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
