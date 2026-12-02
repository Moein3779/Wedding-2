import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import type { PublicEventSettings, PublicGuestInfo } from '../types.ts';
import {
  getBackdropStyle,
  getCoverImageUrl,
  getThemePrimaryColor,
} from '../lib/theme.ts';

interface InvitationCoverProps {
  event: PublicEventSettings;
  guest: PublicGuestInfo | null;
  onEnter: () => void;
}

export function InvitationCover({
  event,
  guest,
  onEnter,
}: InvitationCoverProps) {
  const [imgError, setImgError] = useState(false);
  const primaryColor = getThemePrimaryColor(event);
  const customPosterUrl = event.customPosterUrl;
  const coverImageUrl = getCoverImageUrl(event.coverStyle);
  const activePosterSrc = customPosterUrl || coverImageUrl;
  const isCustomPoster = Boolean(customPosterUrl);
  const backdropStyle = getBackdropStyle(
    event.backdropStyle,
    event.themeBackgroundColor,
    primaryColor
  );

  useEffect(() => {
    setImgError(false);
  }, [activePosterSrc]);

  return (
    <main
      onClick={onEnter}
      style={backdropStyle}
      className="relative min-h-[100dvh] w-full text-[#142238] flex flex-col items-center justify-between px-5 pt-14 pb-8 sm:px-8 sm:pt-16 sm:pb-12 overflow-x-hidden cursor-pointer select-none"
    >
      {/* Top English Editorial Typography Block */}
      <motion.header
        dir="ltr"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-3xl text-center z-10 flex flex-col items-center"
      >
        {event.monogramText && (
          <span
            className="font-editorial text-sm tracking-[0.28em] uppercase mb-2"
            style={{ color: primaryColor }}
          >
            {event.monogramText}
          </span>
        )}

        <p className="font-editorial text-base sm:text-lg md:text-xl tracking-[0.18em] text-[#4B6484] uppercase font-normal">
          {event.coverKicker || 'The Marriage of'}
        </p>

        <h1
          className="font-editorial mt-2 sm:mt-3 font-medium text-[#142238] tracking-[-0.01em] leading-[1.06]"
          style={{
            fontSize: 'clamp(2.5rem, 8.2vw, 4.75rem)',
            textWrap: 'balance',
          }}
        >
          {event.coupleTitle || 'Moein and Fatemeh'}
        </h1>

        <p className="font-editorial italic text-lg sm:text-xl md:text-2xl text-[#4B6484] mt-3 sm:mt-4 font-normal tracking-wide">
          {event.coverSubtitle || 'A Beautiful Beginning'}
        </p>

        {guest && (
          <p dir="rtl" className="font-persian mt-4 text-sm text-[#4B6484]">
            دعوتنامه اختصاصی برای{' '}
            <span className="font-semibold text-[#142238]">{guest.fullName}</span>
          </p>
        )}
      </motion.header>

      {/* Centerpiece: Custom Poster Photo OR Floral Illustration */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.75, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md sm:max-w-lg md:max-w-xl my-3 sm:my-4 flex items-center justify-center relative"
      >
        {activePosterSrc && !imgError ? (
          isCustomPoster ? (
            <div
              className="p-2 sm:p-2.5 rounded-3xl bg-white/95 border shadow-sm max-w-[340px] sm:max-w-[400px] w-full"
              style={{ borderColor: `${primaryColor}2E` }}
            >
              <img
                key={activePosterSrc}
                src={activePosterSrc}
                alt={`پوستر جشن ${event.coupleTitleFa || 'معین و فاطمه'}`}
                onError={() => setImgError(true)}
                className="w-full max-h-[46dvh] sm:max-h-[50dvh] rounded-2xl object-cover pointer-events-none"
              />
            </div>
          ) : (
            <img
              key={activePosterSrc}
              src={activePosterSrc}
              alt="تصویرسازی گل‌آرایی رز، ارکیده، آفتابگردان و برگ‌های طبیعی"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full max-h-[50dvh] sm:max-h-[54dvh] object-contain pointer-events-none mix-blend-multiply"
              style={{
                maskImage: 'radial-gradient(ellipse 92% 90% at 50% 50%, black 76%, transparent 100%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 92% 90% at 50% 50%, black 76%, transparent 100%)',
              }}
            />
          )
        ) : (
          <div
            className="w-60 h-60 rounded-full flex items-center justify-center text-center px-6 border"
            style={{
              backgroundColor: '#FFFFFF',
              borderColor: `${primaryColor}26`,
            }}
          >
            <span className="font-editorial italic text-2xl text-[#142238]">
              {event.monogramText || 'M & F'}
            </span>
          </div>
        )}
      </motion.div>

      {/* Bottom Interactive Prompt (Persian) */}
      <motion.div
        dir="rtl"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="w-full flex flex-col items-center z-10"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEnter();
          }}
          style={{ color: primaryColor }}
          className="font-persian group relative inline-flex items-center justify-center min-h-[48px] px-8 py-3 text-base sm:text-lg font-medium hover:opacity-85 active:scale-[0.98] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 rounded-xl cursor-pointer"
        >
          <span className="relative">
            {event.enterButtonText || 'برای ورود لمس کنید'}
            <span
              aria-hidden="true"
              className="block h-[1px] w-full opacity-40 group-hover:opacity-100 transition-opacity duration-200 mt-1"
              style={{ backgroundColor: primaryColor }}
            />
          </span>
        </button>
      </motion.div>
    </main>
  );
}
