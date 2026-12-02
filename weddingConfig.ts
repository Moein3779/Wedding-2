import type {
  BackdropStyle,
  CoverFloralStyle,
  PublicEventSettings,
  QrCardImageMode,
} from '../types.ts';
import { buildNavLinks, sanitizeSiteUrl } from '../lib/navLinks.ts';

/**
 * ============================================================================
 * فایل تنظیمات مرکزی مراسم عروسی «معین و فاطمه»
 * ============================================================================
 * این فایل تنها جایی است که برای تغییر اطلاعات مراسم، ساعت، نام تالار، آدرس،
 * لینک‌های مسیریابی، شماره واتساپ میزبان و متن‌های دعوتنامه باید ویرایش کنید.
 * پس از هر ویرایش، فایل را ذخیره و در GitHub Push کنید تا سایت خودکار به‌روز شود.
 */
export interface WeddingConfigInput {
  /** آدرس نهایی سایت (مثلاً https://moein-fatemeh.ir یا آدرس GitHub Pages) — اگر خالی باشد خودکار تشخیص داده می‌شود */
  siteUrl: string;

  /** عنوان انگلیسی و فارسی عروس و داماد */
  coupleTitle: string;
  coupleTitleFa: string;
  coverKicker: string;
  coverSubtitle: string;
  monogramText: string;
  welcomeMessage: string;

  /** تاریخ، ساعت و جزئیات مکان مراسم */
  eventDate: string;
  eventDateGregorian: string;
  eventTime: string;
  venueName: string;
  venueAddress: string;
  additionalInfo: string;

  /** مختصات جغرافیایی (اختیاری - در صورت وارد شدن، لینک ۴ نقشه‌ی مسیریاب خودکار ساخته می‌شود) */
  latitude: string;
  longitude: string;

  /** لینک مستقیم و سفارشی هر مسیریاب (در صورت خالی بودن، از مختصات بالا ساخته می‌شود) */
  googleMapsUrl: string;
  wazeUrl: string;
  neshanUrl: string;
  baladUrl: string;

  /** اطلاعات تماس خصوصی میزبان برای دریافت پیام اعلام حضور (RSVP) و چت جایگزین عکس */
  destinationPhone: string;
  telegramUsername: string;

  /** تنظیمات صفحه ارسال عکس مهمانان */
  shareEnabled: boolean;
  shareTitle: string;
  shareGuideText: string;
  shareFallbackMessage: string;
  maxFileSizeMb: number;
  maxFilesPerBatch: number;

  /** فعال یا غیرفعال بودن فرم اعلام حضور (ارسال پیام آماده به واتساپ میزبان) */
  rsvpEnabled: boolean;

  /** تنظیمات رنگ، تصویر گل‌آرایی و دکمه‌ها */
  themePrimaryColor: string;
  themeBackgroundColor: string;
  coverStyle: CoverFloralStyle;
  backdropStyle: BackdropStyle;
  enterButtonText: string;
  directionsButtonText: string;
  shareButtonText: string;

  /** تصویر پوستر دلخواه (مسیر تصویر داخل public/ مثل './poster.jpg' یا null برای گل‌آرایی پیش‌فرض) */
  customPosterUrl: string | null;

  /** تنظیمات کارت چاپی پرینت A5 */
  qrCardImageMode: QrCardImageMode;
  customQrCardImageUrl: string | null;
  qrCardTitle: string;
  qrCardSubtitle: string;
  qrCardWelcomeText: string;
  qrCardFooterText: string;
}

export const WEDDING_CONFIG: WeddingConfigInput = {
  siteUrl: '',

  coupleTitle: 'Moein and Fatemeh',
  coupleTitleFa: 'معین و فاطمه',
  coverKicker: 'The Marriage of',
  coverSubtitle: 'A Beautiful Beginning',
  monogramText: 'M & F',
  welcomeMessage: '',

  eventDate: '۱۹ آذر ۱۴۰۵',
  eventDateGregorian: '۱۰ دسامبر ۲۰۲۶',
  eventTime: '',
  venueName: '',
  venueAddress: '',
  additionalInfo: '',

  latitude: '',
  longitude: '',
  googleMapsUrl: '',
  wazeUrl: '',
  neshanUrl: '',
  baladUrl: '',

  destinationPhone: '09171973779',
  telegramUsername: '',

  shareEnabled: true,
  shareTitle: 'اشتراک‌گذاری عکس‌های جشن',
  shareGuideText:
    'نام خود را بنویسید، عکس‌ها را از گالری یا دوربین انتخاب کنید و از منوی اشتراک‌گذاری گوشی، گفت‌وگوی خصوصی معین را در واتساپ، تلگرام یا iMessage انتخاب کنید. عکس‌ها مستقیم برای میزبان ارسال می‌شوند و در هیچ سروری ذخیره نمی‌شوند.',
  shareFallbackMessage:
    'در صورت نیاز، عکس‌های ذخیره‌شده را از طریق واتساپ، تلگرام یا iMessage به گفت‌وگوی خصوصی میزبان ارسال کنید.',
  maxFileSizeMb: 20,
  maxFilesPerBatch: 15,

  rsvpEnabled: true,

  themePrimaryColor: '#2563EB',
  themeBackgroundColor: '#F4F9FF',
  coverStyle: 'bouquet_blue',
  backdropStyle: 'sky_wash',
  enterButtonText: 'برای ورود لمس کنید',
  directionsButtonText: 'مشاهده مسیر',
  shareButtonText: 'اشتراک‌گذاری عکس‌ها',

  customPosterUrl: null,

  qrCardImageMode: 'sprig',
  customQrCardImageUrl: null,
  qrCardTitle: 'Moein and Fatemeh',
  qrCardSubtitle: '',
  qrCardWelcomeText:
    'حضور گرم و صمیمانه شما در جشن پیوند ما زیباترین یادگاری این شب است. برای مشاهده دعوتنامه، مسیریابی و اشتراک‌گذاری عکس‌های زیبای امشب، کد زیر را اسکن کنید.',
  qrCardFooterText: 'دوربین گوشی خود را روی کد بالا بگیرید',
};

const CONFIG_PREVIEW_STORAGE_KEY = 'mf_wedding_config_preview_v1';

export function loadWeddingConfigDraft(): WeddingConfigInput {
  if (typeof window === 'undefined') return WEDDING_CONFIG;
  try {
    const raw = window.localStorage.getItem(CONFIG_PREVIEW_STORAGE_KEY);
    if (!raw) return WEDDING_CONFIG;
    const parsed = JSON.parse(raw) as Partial<WeddingConfigInput>;
    if (!parsed || typeof parsed !== 'object') return WEDDING_CONFIG;
    return {
      ...WEDDING_CONFIG,
      ...parsed,
    };
  } catch {
    return WEDDING_CONFIG;
  }
}

export function hasWeddingConfigPreview(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.localStorage.getItem(CONFIG_PREVIEW_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function saveWeddingConfigPreview(config: WeddingConfigInput): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONFIG_PREVIEW_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export function clearWeddingConfigPreview(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CONFIG_PREVIEW_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getStaticEventSettings(override?: WeddingConfigInput): PublicEventSettings {
  const cfg = override ?? loadWeddingConfigDraft();
  return {
    siteUrl: sanitizeSiteUrl(cfg.siteUrl),
    coupleTitle: cfg.coupleTitle,
    coupleTitleFa: cfg.coupleTitleFa,
    coverKicker: cfg.coverKicker,
    coverSubtitle: cfg.coverSubtitle,
    welcomeMessage: cfg.welcomeMessage,
    eventDate: cfg.eventDate,
    eventDateGregorian: cfg.eventDateGregorian,
    eventTime: cfg.eventTime,
    venueName: cfg.venueName,
    venueAddress: cfg.venueAddress,
    additionalInfo: cfg.additionalInfo,
    latitude: cfg.latitude,
    longitude: cfg.longitude,
    navLinks: buildNavLinks({
      latitude: cfg.latitude,
      longitude: cfg.longitude,
      googleMapsUrl: cfg.googleMapsUrl,
      wazeUrl: cfg.wazeUrl,
      neshanUrl: cfg.neshanUrl,
      baladUrl: cfg.baladUrl,
    }),
    destinationPhone: cfg.destinationPhone,
    telegramUsername: cfg.telegramUsername,
    shareTitle: cfg.shareTitle,
    shareGuideText: cfg.shareGuideText,
    shareEnabled: cfg.shareEnabled,
    shareFallbackMessage: cfg.shareFallbackMessage,
    maxFileSizeMb: cfg.maxFileSizeMb,
    maxFilesPerBatch: cfg.maxFilesPerBatch,
    rsvpEnabled: cfg.rsvpEnabled,
    themePrimaryColor: cfg.themePrimaryColor,
    themeBackgroundColor: cfg.themeBackgroundColor,
    monogramText: cfg.monogramText,
    coverStyle: cfg.coverStyle,
    backdropStyle: cfg.backdropStyle,
    enterButtonText: cfg.enterButtonText,
    directionsButtonText: cfg.directionsButtonText,
    shareButtonText: cfg.shareButtonText,
    customPosterUrl: cfg.customPosterUrl,
    qrCardImageMode: cfg.qrCardImageMode,
    customQrCardImageUrl: cfg.customQrCardImageUrl,
    qrCardTitle: cfg.qrCardTitle,
    qrCardSubtitle: cfg.qrCardSubtitle,
    qrCardWelcomeText: cfg.qrCardWelcomeText,
    qrCardFooterText: cfg.qrCardFooterText,
  };
}
