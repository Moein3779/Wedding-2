
export interface NavLinks {
  googleMaps: string | null;
  waze: string | null;
  neshan: string | null;
  balad: string | null;
}

export type CoverFloralStyle =
  | 'bouquet_blue'
  | 'bouquet_classic'
  | 'sprig_orchid'
  | 'minimal';

export type BackdropStyle = 'sky_wash' | 'pure_white' | 'botanical_soft';

export type QrCardImageMode = 'sprig' | 'poster' | 'custom' | 'none';

export interface PublicEventSettings {
  siteUrl: string;
  coupleTitle: string;
  coupleTitleFa: string;
  coverKicker: string;
  coverSubtitle: string;
  welcomeMessage: string;
  eventDate: string;
  eventDateGregorian: string;
  eventTime: string;
  venueName: string;
  venueAddress: string;
  additionalInfo: string;
  latitude: string;
  longitude: string;
  navLinks: NavLinks;
  destinationPhone: string;
  telegramUsername?: string;
  shareTitle: string;
  shareGuideText: string;
  shareEnabled: boolean;
  shareFallbackMessage: string;
  maxFileSizeMb: number;
  maxFilesPerBatch: number;
  rsvpEnabled: boolean;
  // Controlled Design & Appearance settings
  themePrimaryColor: string;
  themeBackgroundColor: string;
  monogramText: string;
  coverStyle: CoverFloralStyle;
  backdropStyle: BackdropStyle;
  enterButtonText: string;
  directionsButtonText: string;
  shareButtonText: string;
  // Custom poster & customizable printable QR table card
  customPosterUrl: string | null;
  qrCardImageMode: QrCardImageMode;
  customQrCardImageUrl: string | null;
  qrCardTitle: string;
  qrCardSubtitle: string;
  qrCardWelcomeText: string;
  qrCardFooterText: string;
}

export type RsvpStatus = 'pending' | 'attending' | 'declined';

export interface PublicGuestInfo {
  id: string;
  fullName: string;
  invitedCount: number;
  inviteToken: string;
  rsvpStatus: RsvpStatus;
}
