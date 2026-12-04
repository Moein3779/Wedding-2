import type { CSSProperties } from 'react';
import type { BackdropStyle, CoverFloralStyle, PublicEventSettings } from '../types.ts';
import bouquetBlueImg from '../assets/images/blue_floral_bouquet_1795941675690.jpg';
import bouquetClassicImg from '../assets/images/bridal_bouquet_cover_1795528245595.jpg';
import sprigOrchidImg from '../assets/images/orchid_sunflower_sprig_1795941675939.jpg';
import sprigClassicImg from '../assets/images/floral_sprig_accent_1795528245223.jpg';

export const FLORAL_ASSETS = {
  bouquet_blue: bouquetBlueImg,
  bouquet_classic: bouquetClassicImg,
  sprig_orchid: sprigOrchidImg,
  sprig_classic: sprigClassicImg,
} as const;

export function getCoverImageUrl(style: CoverFloralStyle): string | null {
  if (style === 'minimal') return null;
  if (style === 'bouquet_classic') return FLORAL_ASSETS.bouquet_classic;
  if (style === 'sprig_orchid') return FLORAL_ASSETS.sprig_orchid;
  return FLORAL_ASSETS.bouquet_blue;
}

export function getSprigImageUrl(style: CoverFloralStyle): string | null {
  if (style === 'minimal') return null;
  if (style === 'bouquet_classic') return FLORAL_ASSETS.sprig_classic;
  return FLORAL_ASSETS.sprig_orchid;
}

export function getBackdropStyle(
  backdropStyle: BackdropStyle,
  backgroundColor: string,
  primaryColor: string
): CSSProperties {
  const baseBg = backgroundColor || '#F4F9FF';
  if (backdropStyle === 'pure_white') {
    return { backgroundColor: '#FFFFFF' };
  }
  if (backdropStyle === 'botanical_soft') {
    return {
      backgroundColor: baseBg,
      backgroundImage: `radial-gradient(circle at 12% 10%, ${primaryColor}14 0%, transparent 42%), radial-gradient(circle at 88% 88%, #BAE6FD4D 0%, transparent 45%), linear-gradient(180deg, #FFFFFF 0%, ${baseBg} 100%)`,
    };
  }
  // sky_wash default
  return {
    backgroundColor: baseBg,
    backgroundImage: `radial-gradient(ellipse 80% 50% at 50% 0%, #FFFFFF 0%, ${baseBg} 75%, #E5F0FF 100%)`,
  };
}

export function getThemePrimaryColor(event: Pick<PublicEventSettings, 'themePrimaryColor'>): string {
  return /^#[0-9a-fA-F]{6}$/.test(event.themePrimaryColor) ? event.themePrimaryColor : '#2563EB';
}
