import type { WeddingConfigInput } from '../config/weddingConfig.ts';

/**
 * Generates a ready-to-save `src/config/weddingConfig.ts` TypeScript file
 * from the admin settings form so edits made in the browser can be committed
 * directly to the GitHub repository without touching code by hand.
 */
export function generateWeddingConfigTsSource(config: WeddingConfigInput): string {
  const serialized = JSON.stringify(config, null, 2);

  return `import type {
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
 * این فایل توسط پنل مدیریت استاتیک خروجی گرفته شده است.
 * کافی است آن را جایگزین فایل src/config/weddingConfig.ts در مخزن GitHub کنید.
 */
export interface WeddingConfigInput {
  siteUrl: string;
  coupleTitle: string;
  coupleTitleFa: string;
  coverKicker: string;
  coverSubtitle: string;
  monogramText: string;
  welcomeMessage: string;
  eventDate: string;
  eventDateGregorian: string;
  eventTime: string;
  venueName: string;
  venueAddress: string;
  additionalInfo: string;
  latitude: string;
  longitude: string;
  googleMapsUrl: string;
  wazeUrl: string;
  neshanUrl: string;
  baladUrl: string;
  destinationPhone: string;
  telegramUsername: string;
  shareEnabled: boolean;
  shareTitle: string;
  shareGuideText: string;
  shareFallbackMessage: string;
  maxFileSizeMb: number;
  maxFilesPerBatch: number;
  rsvpEnabled: boolean;
  themePrimaryColor: string;
  themeBackgroundColor: string;
  coverStyle: CoverFloralStyle;
  backdropStyle: BackdropStyle;
  enterButtonText: string;
  directionsButtonText: string;
  shareButtonText: string;
  customPosterUrl: string | null;
  qrCardImageMode: QrCardImageMode;
  customQrCardImageUrl: string | null;
  qrCardTitle: string;
  qrCardSubtitle: string;
  qrCardWelcomeText: string;
  qrCardFooterText: string;
}

export const WEDDING_CONFIG: WeddingConfigInput = ${serialized};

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
    // ignore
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
`;
}
