import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Loader2,
  MapPin,
  Palette,
  Phone,
  Printer,
  QrCode,
  RotateCcw,
  Save,
  Settings2,
} from 'lucide-react';
import type {
  BackdropStyle,
  CoverFloralStyle,
  PublicEventSettings,
  QrCardImageMode,
} from '../types.ts';
import {
  clearWeddingConfigPreview,
  getStaticEventSettings,
  hasWeddingConfigPreview,
  saveWeddingConfigPreview,
  WEDDING_CONFIG,
  type WeddingConfigInput,
} from '../config/weddingConfig.ts';
import { generateWeddingConfigTsSource } from '../lib/configExporter.ts';
import { getBackdropStyle, getCoverImageUrl, getSprigImageUrl, getThemePrimaryColor } from '../lib/theme.ts';
import { generatePrintableQrCardDataUrl } from '../lib/qrCardGenerator.ts';
import { GuestQrCardDesigner } from './GuestQrCardDesigner.tsx';

export type ManagementTab = 'settings' | 'card-10x5' | 'qr-a5';

interface QrToolsPageProps {
  event: PublicEventSettings;
  configDraft: WeddingConfigInput;
  initialTab?: ManagementTab;
  onApplyConfig: (nextConfig: WeddingConfigInput) => void;
  onResetConfig: () => void;
  onBackToInvitation: () => void;
}

function resolveDefaultBaseUrl(event: PublicEventSettings): string {
  if (event.siteUrl) return event.siteUrl.replace(/\/+$/, '');
  if (typeof window !== 'undefined') {
    const cleanPath = window.location.pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '');
    return `${window.location.origin}${cleanPath}`;
  }
  return 'https://moein-fatemeh.ir';
}

export function QrToolsPage({
  event,
  configDraft,
  initialTab = 'settings',
  onApplyConfig,
  onResetConfig,
  onBackToInvitation,
}: QrToolsPageProps) {
  const [activeTab, setActiveTab] = useState<ManagementTab>(initialTab);
  const [form, setForm] = useState<WeddingConfigInput>(configDraft);
  const [hasPreviewOverride, setHasPreviewOverride] = useState<boolean>(() =>
    hasWeddingConfigPreview()
  );

  const [baseUrl, setBaseUrl] = useState<string>(() => resolveDefaultBaseUrl(event));
  const [targetHash, setTargetHash] = useState<'#/' | '#/upload'>('#/');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [a5CardDataUrl, setA5CardDataUrl] = useState<string>('');
  const [generatingA5, setGeneratingA5] = useState<boolean>(false);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [copiedConfig, setCopiedConfig] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setForm(configDraft);
    setHasPreviewOverride(hasWeddingConfigPreview());
  }, [configDraft]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const livePreviewEvent = getStaticEventSettings(form);
  const primaryColor = getThemePrimaryColor(livePreviewEvent);
  const backdropStyle = getBackdropStyle(
    livePreviewEvent.backdropStyle,
    livePreviewEvent.themeBackgroundColor,
    primaryColor
  );

  const normalizedBase =
    (form.siteUrl ? form.siteUrl.trim().replace(/\/+$/, '') : '') ||
    baseUrl.trim().replace(/\/+$/, '') ||
    resolveDefaultBaseUrl(livePreviewEvent);
  const fullTargetUrl = targetHash === '#/' ? `${normalizedBase}/` : `${normalizedBase}/${targetHash}`;

  const showToast = useCallback((msg: string) => {
    setErrorMessage(null);
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 4500);
  }, []);

  const showError = useCallback((msg: string) => {
    setToastMessage(null);
    setErrorMessage(msg);
  }, []);

  const updateField = <K extends keyof WeddingConfigInput>(
    key: K,
    value: WeddingConfigInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSavePreview = () => {
    saveWeddingConfigPreview(form);
    onApplyConfig(form);
    setHasPreviewOverride(true);
    if (form.siteUrl.trim()) {
      setBaseUrl(form.siteUrl.trim().replace(/\/+$/, ''));
    }
    showToast(
      'تغییرات ذخیره شد و بلافاصله روی همین مرورگر قابل مشاهده است. برای انتشار عمومی روی GitHub Pages فایل weddingConfig.ts را دانلود و جایگزین کنید.'
    );
  };

  const handleResetToSource = () => {
    clearWeddingConfigPreview();
    setForm(WEDDING_CONFIG);
    onResetConfig();
    setHasPreviewOverride(false);
    showToast('تنظیمات به مقادیر اصلی فایل weddingConfig.ts بازگردانده شد.');
  };

  const handleDownloadConfigTs = () => {
    saveWeddingConfigPreview(form);
    onApplyConfig(form);
    setHasPreviewOverride(true);

    const sourceText = generateWeddingConfigTsSource(form);
    const blob = new Blob([sourceText], { type: 'text/typescript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'weddingConfig.ts';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('فایل weddingConfig.ts دانلود شد. آن را در مسیر src/config/weddingConfig.ts جایگزین و در GitHub Push کنید.');
  };

  const handleCopyConfigTs = async () => {
    try {
      const sourceText = generateWeddingConfigTsSource(form);
      await navigator.clipboard.writeText(sourceText);
      setCopiedConfig(true);
      setTimeout(() => setCopiedConfig(false), 2500);
      showToast('کد کامل weddingConfig.ts در حافظه کپی شد.');
    } catch {
      showError('امکان کپی خودکار وجود نداشت؛ از دکمه دانلود فایل weddingConfig.ts استفاده کنید.');
    }
  };

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(fullTargetUrl, {
      width: 720,
      margin: 2,
      color: {
        dark: '#142238',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'H',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [fullTargetUrl]);

  useEffect(() => {
    if (activeTab !== 'qr-a5' || !qrDataUrl) return;
    let active = true;
    setGeneratingA5(true);

    let imageUrl: string | null = getSprigImageUrl(livePreviewEvent.coverStyle);
    let isFloralMultiply = true;

    if (livePreviewEvent.qrCardImageMode === 'none') {
      imageUrl = null;
      isFloralMultiply = false;
    } else if (
      livePreviewEvent.qrCardImageMode === 'custom' &&
      livePreviewEvent.customQrCardImageUrl
    ) {
      imageUrl = livePreviewEvent.customQrCardImageUrl;
      isFloralMultiply = false;
    } else if (livePreviewEvent.qrCardImageMode === 'poster') {
      if (livePreviewEvent.customPosterUrl) {
        imageUrl = livePreviewEvent.customPosterUrl;
        isFloralMultiply = false;
      } else {
        imageUrl = getCoverImageUrl(livePreviewEvent.coverStyle);
        isFloralMultiply = true;
      }
    }

    generatePrintableQrCardDataUrl({
      qrDataUrl,
      qrUrl: fullTargetUrl,
      title: livePreviewEvent.qrCardTitle || livePreviewEvent.coupleTitle,
      subtitle: livePreviewEvent.qrCardSubtitle || '',
      coupleTitleFa: livePreviewEvent.coupleTitleFa,
      eventDate: livePreviewEvent.eventDate,
      welcomeText: livePreviewEvent.qrCardWelcomeText,
      footerText: livePreviewEvent.qrCardFooterText || '',
      destinationPhone: livePreviewEvent.destinationPhone,
      primaryColor,
      monogramText: livePreviewEvent.monogramText,
      imageUrl,
      isFloralMultiply,
    })
      .then((cardUrl) => {
        if (active) setA5CardDataUrl(cardUrl);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setGeneratingA5(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, qrDataUrl, fullTargetUrl, livePreviewEvent, primaryColor]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(fullTargetUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // ignore
    }
  };

  const downloadDataUrl = (dataUrl: string, filename: string) => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div dir="rtl" style={backdropStyle} className="min-h-[100dvh] w-full text-[#142238] pb-20">
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-[#2563EB]/12 px-4 sm:px-8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToInvitation}
          className="inline-flex items-center gap-2 min-h-[44px] px-2 text-sm font-medium text-[#4B6484] hover:text-[#142238] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به دعوتنامه</span>
        </button>

        <span dir="ltr" className="font-editorial text-lg sm:text-xl font-medium text-[#142238] truncate">
          {livePreviewEvent.coupleTitle}
        </span>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334E6E] whitespace-nowrap">
          <Settings2 className="w-4 h-4" style={{ color: primaryColor }} />
          <span className="hidden sm:inline">پنل مدیریت استاتیک</span>
        </span>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 sm:px-8 sm:py-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-[#142238]">
              پنل مدیریت مراسم و ابزار کارت QR
            </h1>
            <p className="text-xs sm:text-sm text-[#4B6484]">
              ویرایش کامل اطلاعات مراسم، لینک‌های مسیریابی، ظاهر دعوتنامه و طراحی کارت چاپی مهمانان — کاملاً بدون نیاز به سرور و رمز عبور.
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-xl bg-white border border-[#2563EB]/16 p-1 gap-1 self-start">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#334E6E] hover:bg-[#F4F9FF]'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>تنظیمات مراسم</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('card-10x5')}
              className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'card-10x5'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#334E6E] hover:bg-[#F4F9FF]'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>کارت چاپی ۱۰×۵</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('qr-a5')}
              className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'qr-a5'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#334E6E] hover:bg-[#F4F9FF]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>کد QR و کارت A5</span>
            </button>
          </div>
        </div>

        {toastMessage && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/25 text-xs sm:text-sm text-[#14532D]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{toastMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#DC2626]/8 border border-[#DC2626]/20 text-xs sm:text-sm text-[#991B1B]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
        )}

        {activeTab === 'settings' ? (
          <div className="space-y-6">
            {/* Static Workflow Explainer Banner */}
            <div className="bg-[#EEF6FF] border border-[#2563EB]/20 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-[#2563EB]" />
                  <h2 className="text-sm font-bold text-[#142238]">
                    مدیریت بدون سرور (ویژه GitHub Pages)
                  </h2>
                  {hasPreviewOverride && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#2563EB]/12 text-[#1D4ED8]">
                      پیش‌نمایش شخصی فعال است
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#4B6484] leading-relaxed">
                  در نسخه استاتیک، پس از وارد کردن ساعت، تالار و لینک‌های نقشه، روی «ذخیره و پیش‌نمایش» بزنید تا در همین مرورگر ببینید؛ سپس برای ثبت دائمی در سایت، فایل{' '}
                  <code dir="ltr" className="font-latin text-[#142238]">weddingConfig.ts</code> را دانلود و جایگزین فایل{' '}
                  <code dir="ltr" className="font-latin text-[#142238]">src/config/weddingConfig.ts</code> در گیت‌هاب کنید.
                </p>
              </div>
              {hasPreviewOverride && (
                <button
                  type="button"
                  onClick={handleResetToSource}
                  className="min-h-[38px] px-3.5 rounded-xl border border-[#2563EB]/25 bg-white text-xs font-medium text-[#334E6E] hover:text-[#142238] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>بازگردانی به فایل کد</span>
                </button>
              )}
            </div>

            {/* Section 1: Ceremony Identity, Date & Venue */}
            <section className="bg-white/95 border border-[#2563EB]/16 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#2563EB]/10 pb-3">
                <Calendar className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#142238]">۱. اطلاعات عروس و داماد، تاریخ و مکان مراسم</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">عنوان انگلیسی (کاور)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.coupleTitle}
                    onChange={(e) => updateField('coupleTitle', e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm font-latin"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">عنوان فارسی</label>
                  <input
                    type="text"
                    value={form.coupleTitleFa}
                    onChange={(e) => updateField('coupleTitleFa', e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">مونوگرام (حروف اختصاری)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.monogramText}
                    onChange={(e) => updateField('monogramText', e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm font-latin"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">تاریخ شمسی</label>
                  <input
                    type="text"
                    value={form.eventDate}
                    onChange={(e) => updateField('eventDate', e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">تاریخ میلادی (اختیاری)</label>
                  <input
                    type="text"
                    value={form.eventDateGregorian}
                    onChange={(e) => updateField('eventDateGregorian', e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">ساعت مراسم</label>
                  <input
                    type="text"
                    value={form.eventTime}
                    onChange={(e) => updateField('eventTime', e.target.value)}
                    placeholder="مثال: ساعت ۱۸:۰۰ الی ۲۳:۰۰"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-1 space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">نام تالار یا باغ تالار</label>
                  <input
                    type="text"
                    value={form.venueName}
                    onChange={(e) => updateField('venueName', e.target.value)}
                    placeholder="مثال: تالار ..."
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">آدرس کامل مراسم</label>
                  <input
                    type="text"
                    value={form.venueAddress}
                    onChange={(e) => updateField('venueAddress', e.target.value)}
                    placeholder="خیابان، کوچه، پلاک یا مسیر دسترسی..."
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#334E6E]">پیام خوشامدگویی (صفحه جزئیات)</label>
                    <textarea
                      rows={2}
                      value={form.welcomeMessage}
                      onChange={(e) => updateField('welcomeMessage', e.target.value)}
                      placeholder="پیام صمیمانه به مهمانان عزیز..."
                      className="w-full p-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#334E6E]">یادداشت و توضیحات تکمیلی مراسم</label>
                    <textarea
                      rows={2}
                      value={form.additionalInfo}
                      onChange={(e) => updateField('additionalInfo', e.target.value)}
                      placeholder="مثال: پارکینگ اختصاصی مجموعه در دسترس مهمانان گرامی است."
                      className="w-full p-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Navigation Links */}
            <section className="bg-white/95 border border-[#2563EB]/16 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#2563EB]/10 pb-3">
                <MapPin className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#142238]">۲. مختصات و لینک‌های مسیریابی (Google Maps، Waze، نشان، بلد)</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">عرض جغرافیایی (Latitude)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.latitude}
                    onChange={(e) => updateField('latitude', e.target.value)}
                    placeholder="29.5918"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm font-latin"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">طول جغرافیایی (Longitude)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.longitude}
                    onChange={(e) => updateField('longitude', e.target.value)}
                    placeholder="52.5837"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm font-latin"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">لینک مستقیم Google Maps (اختیاری)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={form.googleMapsUrl}
                    onChange={(e) => updateField('googleMapsUrl', e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-xs font-latin"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">لینک مستقیم Waze (اختیاری)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={form.wazeUrl}
                    onChange={(e) => updateField('wazeUrl', e.target.value)}
                    placeholder="https://waze.com/..."
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-xs font-latin"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">لینک مستقیم نشان (اختیاری)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={form.neshanUrl}
                    onChange={(e) => updateField('neshanUrl', e.target.value)}
                    placeholder="https://neshan.org/maps/..."
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-xs font-latin"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">لینک مستقیم بلد (اختیاری)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={form.baladUrl}
                    onChange={(e) => updateField('baladUrl', e.target.value)}
                    placeholder="https://balad.ir/..."
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-xs font-latin"
                  />
                </div>
              </div>
              <p className="text-xs text-[#4B6484]">
                اگر مختصات جغرافیایی را وارد کنید و فیلدهای لینک مستقیم خالی باشند، لینک هر ۴ نقشه به‌صورت خودکار ساخته می‌شود.
              </p>
            </section>

            {/* Section 3: Contact, RSVP & Photo Share */}
            <section className="bg-white/95 border border-[#2563EB]/16 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#2563EB]/10 pb-3">
                <Phone className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#142238]">۳. ارتباط خصوصی میزبان، اعلام حضور و ارسال عکس</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">شماره واتساپ میزبان (اعلام حضور و عکس)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.destinationPhone}
                    onChange={(e) => updateField('destinationPhone', e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm font-latin"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">آیدی تلگرام میزبان (بدون @ - اختیاری)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.telegramUsername}
                    onChange={(e) => updateField('telegramUsername', e.target.value)}
                    placeholder="username"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm font-latin"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">آدرس اصلی سایت (دامنه اختصاصی)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={form.siteUrl}
                    onChange={(e) => updateField('siteUrl', e.target.value)}
                    placeholder="https://moein-fatemeh.ir"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm font-latin"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-[#142238] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.rsvpEnabled}
                    onChange={(e) => updateField('rsvpEnabled', e.target.checked)}
                    className="w-4 h-4 accent-[#2563EB]"
                  />
                  <span>نمایش فرم اعلام حضور (ارسال به واتساپ میزبان)</span>
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-[#142238] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.shareEnabled}
                    onChange={(e) => updateField('shareEnabled', e.target.checked)}
                    className="w-4 h-4 accent-[#2563EB]"
                  />
                  <span>فعال بودن بخش ارسال عکس مهمانان</span>
                </label>
              </div>
            </section>

            {/* Section 4: Appearance & A5 Card Texts */}
            <section className="bg-white/95 border border-[#2563EB]/16 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#2563EB]/10 pb-3">
                <Palette className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#142238]">۴. ظاهر دعوتنامه و متن‌های کارت A5</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">مدل گل‌آرایی کاور</label>
                  <select
                    value={form.coverStyle}
                    onChange={(e) => updateField('coverStyle', e.target.value as CoverFloralStyle)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                  >
                    <option value="bouquet_blue">دسته گل آبی و سفید (پیش‌فرض)</option>
                    <option value="bouquet_classic">دسته گل کلاسیک</option>
                    <option value="sprig_orchid">شاخه گل ارکیده و آفتابگردان</option>
                    <option value="minimal">مینیمال (بدون گل)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">پس‌زمینه صفحات</label>
                  <select
                    value={form.backdropStyle}
                    onChange={(e) => updateField('backdropStyle', e.target.value as BackdropStyle)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                  >
                    <option value="sky_wash">سفید و آبی آسمانی (پیش‌فرض)</option>
                    <option value="botanical_soft">هاله ملایم گل‌آرایی</option>
                    <option value="pure_white">سفید خالص</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">رنگ اصلی</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.themePrimaryColor}
                      onChange={(e) => updateField('themePrimaryColor', e.target.value)}
                      className="w-11 h-[42px] rounded-xl border border-[#2563EB]/20 bg-white p-1 cursor-pointer"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={form.themePrimaryColor}
                      onChange={(e) => updateField('themePrimaryColor', e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-xs font-latin"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">تصویر کارت پرینت A5</label>
                  <select
                    value={form.qrCardImageMode}
                    onChange={(e) => updateField('qrCardImageMode', e.target.value as QrCardImageMode)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm"
                  >
                    <option value="sprig">شاخه گل دعوتنامه</option>
                    <option value="poster">گل یا پوستر جلد اصلی</option>
                    <option value="none">بدون تصویر (فقط متن و QR)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">متن خوشامدگویی روی کارت A5</label>
                  <textarea
                    rows={2}
                    value={form.qrCardWelcomeText}
                    onChange={(e) => updateField('qrCardWelcomeText', e.target.value)}
                    className="w-full p-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-xs leading-relaxed"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">متن پانویس کارت A5</label>
                  <input
                    type="text"
                    value={form.qrCardFooterText}
                    onChange={(e) => updateField('qrCardFooterText', e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-xs"
                  />
                </div>
              </div>
            </section>

            {/* Action Bar */}
            <section className="sticky bottom-3 z-20 bg-white/95 backdrop-blur-md border border-[#2563EB]/20 rounded-2xl p-4 shadow-lg shadow-[#142238]/12 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleSavePreview}
                style={{ backgroundColor: primaryColor }}
                className="min-h-[46px] px-5 rounded-xl text-white text-xs sm:text-sm font-semibold hover:opacity-90 inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>ذخیره و پیش‌نمایش زنده</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadConfigTs}
                  className="min-h-[44px] px-4 rounded-xl bg-[#142238] text-white text-xs sm:text-sm font-medium hover:bg-[#1E3A5F] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>دانلود weddingConfig.ts</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyConfigTs}
                  className="min-h-[44px] px-4 rounded-xl border border-[#2563EB]/25 bg-[#F8FBFF] text-xs sm:text-sm font-medium text-[#142238] hover:bg-[#EBF4FF] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedConfig ? <Check className="w-4 h-4 text-[#16A34A]" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedConfig ? 'کپی شد' : 'کپی کد تنظیمات'}</span>
                </button>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Target URL Configuration for QR tabs */}
            <section className="bg-white/95 border border-[#2563EB]/16 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">
                    آدرس پایه وب‌سایت روی QR Code (دامنه اختصاصی یا آدرس GitHub Pages)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://moein-fatemeh.ir"
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-sm font-latin focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334E6E]">مقصد اسکن QR</label>
                  <select
                    value={targetHash}
                    onChange={(e) => setTargetHash(e.target.value as '#/' | '#/upload')}
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] text-xs sm:text-sm"
                  >
                    <option value="#/">صفحه اصلی دعوتنامه</option>
                    <option value="#/upload">صفحه مستقیم ارسال عکس مهمانان</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#4B6484]">
                <span dir="ltr" className="font-latin truncate max-w-full text-[#142238]">
                  {fullTargetUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                  style={{ color: primaryColor }}
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? 'لینک کپی شد' : 'کپی لینک'}</span>
                </button>
              </div>
            </section>

            {activeTab === 'card-10x5' ? (
              <GuestQrCardDesigner
                eventForm={livePreviewEvent}
                mainQrUrl={fullTargetUrl}
                onNotify={showToast}
                onError={showError}
              />
            ) : (
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white/95 border border-[#2563EB]/16 rounded-2xl p-5 sm:p-6 flex flex-col items-center text-center space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-[#142238]">کد QR خالص (PNG)</h2>
                    <p className="text-xs text-[#4B6484]">مناسب درج روی کارت دعوت چاپی یا استند میز</p>
                  </div>
                  <div className="w-60 h-60 rounded-2xl border border-[#2563EB]/20 bg-white p-4 flex items-center justify-center">
                    {qrDataUrl ? (
                      <img src={qrDataUrl} alt="کد QR دعوتنامه" className="w-full h-full object-contain" />
                    ) : (
                      <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!qrDataUrl}
                    onClick={() => downloadDataUrl(qrDataUrl, 'Moein-Fatemeh-QR.png')}
                    className="w-full min-h-[46px] rounded-xl bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1D4ED8] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    <span>دانلود تصویر کد QR</span>
                  </button>
                </div>

                <div className="bg-white/95 border border-[#2563EB]/16 rounded-2xl p-5 sm:p-6 flex flex-col items-center text-center space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-[#142238]">کارت پرینت عمودی میز (A5)</h2>
                    <p className="text-xs text-[#4B6484]">آماده چاپ با متن خوشامدگویی و کد QR</p>
                  </div>
                  <div className="w-56 aspect-[1240/1748] rounded-xl border border-[#2563EB]/20 bg-[#F8FBFF] overflow-hidden flex items-center justify-center">
                    {generatingA5 ? (
                      <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
                    ) : a5CardDataUrl ? (
                      <img src={a5CardDataUrl} alt="کارت چاپی A5" className="w-full h-full object-contain" />
                    ) : null}
                  </div>
                  <button
                    type="button"
                    disabled={!a5CardDataUrl || generatingA5}
                    onClick={() => downloadDataUrl(a5CardDataUrl, 'Moein-Fatemeh-Table-Card-A5.png')}
                    className="w-full min-h-[46px] rounded-xl bg-[#142238] text-white text-sm font-medium hover:bg-[#1E3A5F] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Printer className="w-4 h-4" />
                    <span>دانلود کارت چاپی A5</span>
                  </button>
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
