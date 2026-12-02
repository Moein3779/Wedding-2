import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Heart,
  Info,
  MapPin,
  Navigation,
  Send,
} from 'lucide-react';
import type { PublicEventSettings, PublicGuestInfo, RsvpStatus } from '../types.ts';
import {
  getBackdropStyle,
  getSprigImageUrl,
  getThemePrimaryColor,
} from '../lib/theme.ts';

function toInternationalWaNumber(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('09') && digits.length === 11) {
    return `98${digits.slice(1)}`;
  }
  if (digits.startsWith('0098')) return digits.slice(2);
  if (digits.startsWith('98')) return digits;
  return digits;
}

interface CeremonyDetailsProps {
  event: PublicEventSettings;
  guest: PublicGuestInfo | null;
  onBackToCover: () => void;
  onOpenShare: () => void;
}

export function CeremonyDetails({
  event,
  guest,
  onBackToCover,
  onOpenShare,
}: CeremonyDetailsProps) {
  const [sprigError, setSprigError] = useState(false);

  // Optional RSVP -> Private WhatsApp Message state
  const [rsvpName, setRsvpName] = useState(guest?.fullName || '');
  const [rsvpCount, setRsvpCount] = useState(guest?.invitedCount || 1);
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>(
    guest?.rsvpStatus && guest.rsvpStatus !== 'pending' ? guest.rsvpStatus : 'attending'
  );
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [rsvpSaved, setRsvpSaved] = useState(false);
  const [preparedRsvpMessage, setPreparedRsvpMessage] = useState('');
  const [preparedWaUrl, setPreparedWaUrl] = useState('');
  const [copiedRsvp, setCopiedRsvp] = useState(false);

  const primaryColor = getThemePrimaryColor(event);
  const sprigImageUrl = getSprigImageUrl(event.coverStyle);
  const backdropStyle = getBackdropStyle(
    event.backdropStyle,
    event.themeBackgroundColor,
    primaryColor
  );

  const navApps = [
    {
      id: 'google-maps',
      label: 'Google Maps',
      subtitle: 'مسیریابی با گوگل مپس',
      url: event.navLinks.googleMaps,
    },
    {
      id: 'waze',
      label: 'Waze',
      subtitle: 'مسیریابی با ویز',
      url: event.navLinks.waze,
    },
    {
      id: 'neshan',
      label: 'نشان',
      subtitle: 'باز کردن در اپلیکیشن نشان',
      url: event.navLinks.neshan,
    },
    {
      id: 'balad',
      label: 'بلد',
      subtitle: 'باز کردن در نقشه بلد',
      url: event.navLinks.balad,
    },
  ];

  const hasAnyNav = navApps.some((n) => Boolean(n.url));

  const scrollToDirections = () => {
    const el = document.getElementById('directions-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleRsvpSubmit = (e: FormEvent) => {
    e.preventDefault();
    setRsvpError(null);
    const cleanName = guest ? guest.fullName : rsvpName.trim();
    if (cleanName.length < 2) {
      setRsvpError('لطفاً نام و نام خانوادگی خود را وارد کنید.');
      return;
    }

    const intlPhone = toInternationalWaNumber(event.destinationPhone || '09171973779');
    if (!intlPhone) {
      setRsvpError('شماره واتساپ میزبان هنوز تنظیم نشده است.');
      return;
    }

    const statusText =
      rsvpStatus === 'attending'
        ? 'با افتخار حضور داریم'
        : 'متأسفانه امکان حضور نداریم';

    const lines = [
      `سلام، اعلام حضور برای جشن عروسی ${event.coupleTitleFa || 'معین و فاطمه'}:`,
      `نام و نام خانوادگی: ${cleanName}`,
      `وضعیت حضور: ${statusText}`,
      ...(rsvpStatus === 'attending' ? [`تعداد نفرات: ${rsvpCount} نفر`] : []),
    ];
    const message = lines.join('\n');
    const waUrl = `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;

    setPreparedRsvpMessage(message);
    setPreparedWaUrl(waUrl);
    setRsvpSaved(true);

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(message).catch(() => {});
    }

    // Trigger private WhatsApp chat directly from the user's submit gesture
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopyRsvpMessage = async () => {
    if (!preparedRsvpMessage) return;
    try {
      await navigator.clipboard.writeText(preparedRsvpMessage);
      setCopiedRsvp(true);
      setTimeout(() => setCopiedRsvp(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div dir="rtl" style={backdropStyle} className="min-h-[100dvh] w-full text-[#142238]">
      {/* Compact Sticky Top Bar (< 15% mobile viewport) */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-[#2563EB]/12 px-4 sm:px-8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToCover}
          className="inline-flex items-center gap-2 min-h-[44px] px-2 text-sm font-medium text-[#4B6484] hover:text-[#142238] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به جلد</span>
        </button>

        <span
          dir="ltr"
          className="font-editorial text-lg sm:text-xl font-medium text-[#142238] truncate"
        >
          {event.coupleTitle}
        </span>

        <div className="flex items-center gap-2 shrink-0">
          {event.shareEnabled ? (
            <button
              type="button"
              onClick={onOpenShare}
              style={{ backgroundColor: primaryColor }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-white text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">{event.shareButtonText || 'اشتراک‌گذاری عکس‌ها'}</span>
              <span className="sm:hidden">عکس‌ها</span>
            </button>
          ) : (
            <div className="w-16 sm:w-28 shrink-0" aria-hidden="true" />
          )}
        </div>
      </header>

      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-4xl mx-auto px-5 py-8 sm:px-8 sm:py-12 space-y-10"
      >
        {/* Botanical Sprig, Couple Heading & Welcome Message */}
        <section className="text-center space-y-4">
          {sprigImageUrl && !sprigError && (
            <div className="flex justify-center">
              <img
                src={sprigImageUrl}
                alt="گل‌آرایی ارکیده، آفتابگردان، رز و برگ‌های طبیعی"
                referrerPolicy="no-referrer"
                onError={() => setSprigError(true)}
                className="w-60 sm:w-72 h-36 object-contain mix-blend-multiply select-none pointer-events-none"
                style={{
                  maskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 65%, transparent 100%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 80% 80% at 50% 50%, black 65%, transparent 100%)',
                }}
              />
            </div>
          )}

          {guest && (
            <p className="text-sm sm:text-base font-medium" style={{ color: primaryColor }}>
              مهمان گرامی، {guest.fullName}
              {guest.invitedCount > 1 ? ` · به همراه خانواده (${guest.invitedCount} نفر)` : ''}
            </p>
          )}

          <div className="space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#142238]">
              {event.coupleTitleFa || 'معین و فاطمه'}
            </h1>
            <p
              dir="ltr"
              className="font-editorial text-2xl sm:text-3xl font-medium text-[#4B6484] tracking-tight"
            >
              {event.coupleTitle}
            </p>
          </div>

          {event.welcomeMessage ? (
            <p className="max-w-2xl mx-auto text-base sm:text-lg leading-relaxed text-[#2A3F5F] whitespace-pre-line">
              {event.welcomeMessage}
            </p>
          ) : (
            <p className="max-w-xl mx-auto text-base leading-relaxed text-[#4B6484]">
              حضور گرم و صمیمانه شما در کنار ما، زیباترین یادگاری آغاز زندگی مشترکمان خواهد بود.
            </p>
          )}

          {/* Quick Primary Action Pair */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={scrollToDirections}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white border border-[#2563EB]/25 text-sm font-medium text-[#142238] hover:border-[#2563EB]/60 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Navigation className="w-4 h-4" style={{ color: primaryColor }} />
              <span>{event.directionsButtonText || 'مشاهده مسیر'}</span>
            </button>

            {event.shareEnabled && (
              <button
                type="button"
                onClick={onOpenShare}
                style={{ backgroundColor: primaryColor }}
                className="min-h-[46px] px-6 py-2.5 rounded-xl text-white text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{event.shareButtonText || 'اشتراک‌گذاری عکس‌ها'}</span>
              </button>
            )}
          </div>
        </section>

        <div className="h-px bg-[#2563EB]/12" />

        {/* Ceremony Dates (Persian + Gregorian), Time, Venue & 4-App Navigation */}
        <section id="directions-section" className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          <div className="bg-white/95 border border-[#2563EB]/14 rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-semibold text-[#142238]">زمان و مکان برگزاری جشن</h2>

            <dl className="space-y-4 text-sm sm:text-base">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 shrink-0 mt-0.5" style={{ color: primaryColor }} />
                <div>
                  <dt className="text-xs text-[#5E7694]">تاریخ جشن</dt>
                  <dd className="font-semibold text-[#142238] mt-0.5">
                    {event.eventDate || '۱۹ آذر ۱۴۰۵'}
                  </dd>
                  {event.eventDateGregorian && (
                    <dd className="text-xs sm:text-sm text-[#4B6484] mt-0.5">
                      {event.eventDateGregorian}
                    </dd>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 shrink-0 mt-0.5" style={{ color: primaryColor }} />
                <div>
                  <dt className="text-xs text-[#5E7694]">ساعت برگزاری</dt>
                  <dd className="font-medium text-[#142238] mt-0.5">
                    {event.eventTime || 'در حال نهایی‌سازی (به‌زودی تکمیل می‌شود)'}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 shrink-0 mt-0.5" style={{ color: primaryColor }} />
                <div>
                  <dt className="text-xs text-[#5E7694]">محل برگزاری و نشانی کامل</dt>
                  <dd className="font-medium text-[#142238] mt-0.5 leading-relaxed">
                    {event.venueName ? (
                      <span className="block font-semibold">{event.venueName}</span>
                    ) : null}
                    {event.venueAddress ? (
                      <span className="block text-[#334E6E] mt-0.5">{event.venueAddress}</span>
                    ) : (
                      !event.venueName && 'در حال نهایی‌سازی (به‌زودی تکمیل می‌شود)'
                    )}
                  </dd>
                </div>
              </div>
            </dl>

            {event.additionalInfo && (
              <div className="pt-4 border-t border-[#2563EB]/10 flex items-start gap-3 text-sm text-[#334E6E]">
                <Info className="w-4 h-4 shrink-0 mt-1" style={{ color: primaryColor }} />
                <p className="leading-relaxed whitespace-pre-line">{event.additionalInfo}</p>
              </div>
            )}
          </div>

          {/* 4 Independent Navigation Apps */}
          <div className="bg-white/95 border border-[#2563EB]/14 rounded-2xl p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Navigation className="w-5 h-5" style={{ color: primaryColor }} />
                <h2 className="text-lg font-semibold text-[#142238]">مسیریابی مستقیم به محل جشن</h2>
              </div>
              <p className="text-sm text-[#4B6484]">
                {hasAnyNav
                  ? 'مسیریاب دلخواه خود را انتخاب کنید تا مسیر دقیق برایتان باز شود.'
                  : 'لینک مسیریاب‌ها پس از ثبت نهایی نشانی مراسم فعال می‌شود.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {navApps.map((app) =>
                app.url ? (
                  <a
                    key={app.id}
                    href={app.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between min-h-[52px] px-4 py-3 rounded-xl border border-[#2563EB]/18 bg-[#F8FBFF] hover:border-[#2563EB]/55 transition-colors"
                  >
                    <div className="text-right">
                      <span className="block text-sm font-semibold text-[#142238]">
                        {app.label}
                      </span>
                      <span className="block text-xs text-[#5E7694]">{app.subtitle}</span>
                    </div>
                    <ExternalLink className="w-4 h-4 shrink-0" style={{ color: primaryColor }} />
                  </a>
                ) : (
                  <button
                    key={app.id}
                    type="button"
                    disabled
                    className="flex items-center justify-between min-h-[52px] px-4 py-3 rounded-xl border border-[#142238]/10 bg-[#F1F5F9]/70 text-[#7E92AA] cursor-not-allowed"
                  >
                    <div className="text-right">
                      <span className="block text-sm font-medium">{app.label}</span>
                      <span className="block text-xs">در انتظار تنظیم مسیر</span>
                    </div>
                    <MapPin className="w-4 h-4 shrink-0 opacity-50" />
                  </button>
                )
              )}
            </div>
          </div>
        </section>

        {/* Guest Photo Sharing Callout */}
        {event.shareEnabled && (
          <section className="bg-white/95 border border-[#2563EB]/20 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-semibold text-[#142238]">
                {event.shareTitle || 'ثبت و اشتراک‌گذاری لحظه‌های زیبای جشن'}
              </h2>
              <p className="text-sm sm:text-base text-[#4B6484] leading-relaxed max-w-xl">
                عکس‌هایی که در جشن ثبت می‌کنید را مستقیماً از طریق واتساپ، تلگرام یا پیام‌رسان گوشی خود با ما به اشتراک بگذارید.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenShare}
              style={{ backgroundColor: primaryColor }}
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl text-white text-sm sm:text-base font-medium hover:opacity-90 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>{event.shareButtonText || 'اشتراک‌گذاری عکس‌ها'}</span>
            </button>
          </section>
        )}

        {/* Optional RSVP Card -> Sends formatted WhatsApp message directly to host */}
        {event.rsvpEnabled && (
          <section className="bg-white/95 border border-[#2563EB]/14 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5" style={{ color: primaryColor }} />
                <h2 className="text-lg font-semibold text-[#142238]">
                  اعلام حضور (اختیاری)
                </h2>
              </div>
              <p className="text-sm text-[#4B6484]">
                مشخصات زیر را وارد کنید تا پیام آماده اعلام حضور برای گفت‌وگوی خصوصی میزبان در واتساپ ساخته شود.
              </p>
            </div>

            {rsvpSaved ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-4 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/25 text-sm text-[#14532D]">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="block font-semibold">
                      پیام اعلام حضور شما آماده شد و به گفت‌وگوی خصوصی میزبان در واتساپ هدایت گردید.
                    </span>
                    <span className="block text-xs text-[#166534]">
                      اگر واتساپ به‌صورت خودکار باز نشد، روی دکمه زیر بزنید یا متن پیام را کپی کنید.
                    </span>
                  </div>
                </div>

                <pre className="whitespace-pre-wrap rounded-xl bg-[#F8FBFF] border border-[#2563EB]/15 p-3.5 text-xs sm:text-sm text-[#142238] leading-relaxed font-persian">
                  {preparedRsvpMessage}
                </pre>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={preparedWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-5 rounded-xl bg-[#25D366] hover:bg-[#1FB857] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    <span>ارسال در واتساپ خصوصی میزبان</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyRsvpMessage}
                    className="min-h-[44px] px-4 rounded-xl border border-[#2563EB]/20 bg-white text-xs sm:text-sm font-medium text-[#142238] hover:bg-[#F4F9FF] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedRsvp ? <Check className="w-4 h-4 text-[#16A34A]" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedRsvp ? 'متن کپی شد' : 'کپی متن پیام'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRsvpSaved(false)}
                    className="min-h-[44px] px-4 rounded-xl text-xs sm:text-sm text-[#4B6484] hover:text-[#142238] cursor-pointer"
                  >
                    ویرایش اطلاعات
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRsvpSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5 sm:col-span-1">
                    <label className="block text-xs font-medium text-[#334E6E]">
                      نام و نام خانوادگی
                    </label>
                    <input
                      type="text"
                      required
                      disabled={Boolean(guest)}
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="نام شما"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#2563EB]/18 bg-[#F8FBFF] text-sm disabled:opacity-75"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#334E6E]">وضعیت حضور</label>
                    <select
                      value={rsvpStatus}
                      onChange={(e) => setRsvpStatus(e.target.value as RsvpStatus)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#2563EB]/18 bg-[#F8FBFF] text-sm"
                    >
                      <option value="attending">با افتخار حضور داریم</option>
                      <option value="declined">متأسفانه امکان حضور نداریم</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#334E6E]">تعداد نفرات</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      disabled={rsvpStatus === 'declined'}
                      value={rsvpCount}
                      onChange={(e) => setRsvpCount(Number(e.target.value) || 1)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#2563EB]/18 bg-[#F8FBFF] text-sm tabular-nums disabled:opacity-50"
                    />
                  </div>
                </div>

                {rsvpError && (
                  <p className="text-sm text-[#DC2626]">{rsvpError}</p>
                )}

                <button
                  type="submit"
                  style={{ backgroundColor: primaryColor }}
                  className="min-h-[44px] px-6 rounded-xl text-white text-sm font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>آماده‌سازی و ارسال به واتساپ میزبان</span>
                </button>
              </form>
            )}
          </section>
        )}
      </motion.main>
    </div>
  );
}
