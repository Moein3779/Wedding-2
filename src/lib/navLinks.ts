
import type { NavLinks } from '../types.ts';

export function sanitizeHttpUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';

  try {
    const parsed = new URL(trimmed);

    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }

    return '';
  } catch {
    return '';
  }
}

export function sanitizeSiteUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';

  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  const valid = sanitizeHttpUrl(withScheme);
  return valid ? valid.replace(/\/+$/, '') : '';
}

export function isValidCoordinatePair(lat: string, lng: string): boolean {
  if (!lat || !lng) return false;

  const latNum = Number(lat);
  const lngNum = Number(lng);

  if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) return false;

  return latNum >= -90 && latNum <= 90 && lngNum >= -180 && lngNum <= 180;
}

export function buildNavLinks(params: {
  latitude: string;
  longitude: string;
  googleMapsUrl: string;
  wazeUrl: string;
  neshanUrl: string;
  baladUrl: string;
}): NavLinks {
  const lat = params.latitude.trim();
  const lng = params.longitude.trim();
  const hasCoords = isValidCoordinatePair(lat, lng);

  const customGoogle = sanitizeHttpUrl(params.googleMapsUrl);
  const customWaze = sanitizeHttpUrl(params.wazeUrl);
  const customNeshan = sanitizeHttpUrl(params.neshanUrl);
  const customBalad = sanitizeHttpUrl(params.baladUrl);

  const encodedCoords = hasCoords
    ? `${encodeURIComponent(lat)},${encodeURIComponent(lng)}`
    : '';

  return {
    googleMaps:
      customGoogle ||
      (hasCoords
        ? `https://www.google.com/maps/search/?api=1&query=${encodedCoords}`
        : null),

    waze:
      customWaze ||
      (hasCoords
        ? `https://waze.com/ul?ll=${encodedCoords}&navigate=yes`
        : null),

    neshan:
      customNeshan ||
      (hasCoords
        ? `https://neshan.org/maps?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
        : null),

    balad:
      customBalad ||
      (hasCoords
        ? `https://balad.ir/location?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}`
        : null),
  };
}
