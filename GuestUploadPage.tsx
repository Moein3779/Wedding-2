import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ImagePlus,
  Loader2,
  RefreshCw,
  Share2,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { PublicEventSettings, PublicGuestInfo } from '../types.ts';
import { formatFileSize } from '../lib/formatters.ts';
import { getBackdropStyle, getThemePrimaryColor } from '../lib/theme.ts';
import {
  isSupportedImageCandidate,
  preparePhotoForUpload,
  type PreparedPhoto,
} from '../lib/imageOptimizer.ts';

interface GuestUploadPageProps {
  event: PublicEventSettings;
  guest: PublicGuestInfo | null;
  onBackToInvitation: () => void;
}

type MessengerKey = 'whatsapp' | 'telegram' | 'imessage';

interface SelectedShareItem {
  prepared: PreparedPhoto;
  shareFile: File;
}

const SESSION_NAME_KEY = 'mf_wedding_sender_name';

function toInternationalWaNumber(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('09') && digits.length === 11) {
    return `98${digits.slice(1)}`;
  }
  if (digits.startsWith('0098')) return digits.slice(2);
  if (digits.startsWith('98')) return digits;
  return digits;
}

function normalizeImageMimeAndExt(
  rawType: string,
  rawName: string
): { mimeType: string; ext: string } {
  const lowerType = (rawType || '').toLowerCase().trim();
  const lowerName = (rawName || '').toLowerCase().trim();

  if (lowerType === 'image/png' || (!lowerType && lowerName.endsWith('.png'))) {
    return { mimeType: 'image/png', ext: 'png' };
  }
  if (lowerType === 'image/webp' || (!lowerType && lowerName.endsWith('.webp'))) {
    return { mimeType: 'image/webp', ext: 'webp' };
  }
  if (
    lowerType === 'image/heic' ||
    lowerType === 'image/heif' ||
    lowerName.endsWith('.heic') ||
    lowerName.endsWith('.heif')
  ) {
    return { mimeType: 'image/heic', ext: 'heic' };
  }
  return { mimeType: 'image/jpeg', ext: 'jpg' };
}

/**
 * Converts a Blob into a strict File instance with normalized MIME type and
 * matching filename extension so `navigator.canShare({ files })` accepts it on iOS & Android.
 */
function buildShareFile(prepared: PreparedPhoto): File {
  const blob = prepared.uploadBlob;
  const candidateName = prepared.uploadFilename || prepared.originalFile.name || 'wedding-photo.jpg';
  const { mimeType, ext } = normalizeImageMimeAndExt(
    blob.type || prepared.originalFile.type,
    candidateName
  );
  const stem =
    candidateName
      .replace(/\.[^.]+$/, '')
      .replace(/[^\w.-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'wedding_photo';
  const safeFilename = `${stem}.${ext}`;

  const typedBlob = blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });
  return new File([typedBlob], safeFilename, {
    type: mimeType,
    lastModified: Date.now(),
  });
}

function resolveSharePayload(
  files: File[],
  title: string,
  text: string,
  preferFilesOnly = false
): ShareData | null {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return null;
  }
  const filesOnly: ShareData = { files };
  const withText: ShareData = { title, text, files };

  if (typeof navigator.canShare === 'function') {
    try {
      // On iOS Safari, passing only `{ files }` prevents WhatsApp/Telegram share extensions from dropping the photo attachment
      if (preferFilesOnly) {
        if (navigator.canShare(filesOnly)) return filesOnly;
        if (navigator.canShare(withText)) return withText;
        return null;
      }
      if (navigator.canShare(withText)) return withText;
      if (navigator.canShare(filesOnly)) return filesOnly;
      return null;
    } catch {
      return null;
    }
  }
  return preferFilesOnly ? filesOnly : withText;
}

function messengerLabel(key: MessengerKey): string {
  if (key === 'whatsapp') return 'واتساپ';
  if (key === 'telegram') return 'تلگرام';
  return 'iMessage';
}

function WhatsAppIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.78 14.12c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38.2 0 .4 0 .58.01.19.01.44-.07.69.53.25.61.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.39-.45.53-.15.15-.31.32-.13.63.18.3.79 1.31 1.7 2.12 1.17 1.04 2.15 1.37 2.46 1.52.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.84 2.07.99.3.15.5.23.58.35.08.13.08.73-.16 1.41Z" />
    </svg>
  );
}

function TelegramIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69.01-.03.01-.14-.07-.2-.08-.06-.19-.04-.27-.02-.12.03-1.99 1.27-5.62 3.72-.53.36-1.01.54-1.44.53-.47-.01-1.38-.27-2.06-.49-.83-.27-1.49-.42-1.43-.88.03-.24.37-.48 1.02-.73 3.99-1.74 6.65-2.89 7.99-3.44 3.81-1.58 4.6-1.85 5.12-1.86.11 0 .37.03.54.17.14.11.18.26.2.38.01.07.03.29.01.47Z" />
    </svg>
  );
}

function IMessageIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 3C6.48 3 2 6.76 2 11.4c0 2.55 1.37 4.84 3.55 6.38-.15 1.15-.66 2.38-1.42 3.22-.16.18-.02.47.22.44 1.68-.2 3.31-.84 4.5-1.68.99.29 2.05.44 3.15.44 5.52 0 10-3.76 10-8.4C22 6.76 17.52 3 12 3Z" />
    </svg>
  );
}

export function GuestUploadPage({
  event,
  guest,
  onBackToInvitation,
}: GuestUploadPageProps) {
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [senderName, setSenderName] = useState<string>(() => {
    if (guest) return guest.fullName;
    try {
      return sessionStorage.getItem(SESSION_NAME_KEY) || '';
    } catch {
      return '';
    }
  });

  const [items, setItems] = useState<SelectedShareItem[]>([]);
  const [pendingMessenger, setPendingMessenger] = useState<MessengerKey | null>(null);
  const [fallbackMessenger, setFallbackMessenger] = useState<MessengerKey | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [showSingleShareHint, setShowSingleShareHint] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const primaryColor = getThemePrimaryColor(event);
  const backdropStyle = getBackdropStyle(
    event.backdropStyle,
    event.themeBackgroundColor,
    primaryColor
  );

  const intlWaNumber = toInternationalWaNumber(event.destinationPhone || '09171973779');
  const cleanTelegramUser = (event.telegramUsername || '').replace(/^@+/, '').trim();

  const canUseWebShareFiles = (() => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
    if (typeof navigator.canShare !== 'function') return true;
    try {
      const testFile = new File(['x'], 'test.jpg', { type: 'image/jpeg' });
      return navigator.canShare({ files: [testFile] });
    } catch {
      return false;
    }
  })();

  const isInIframe = (() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  })();

  const isAppleDevice =
    typeof navigator !== 'undefined' && /iPad|iPhone|iPod|Macintosh/i.test(navigator.userAgent);

  useEffect(() => {
    if (guest) setSenderName(guest.fullName);
  }, [guest]);

  useEffect(() => {
    return () => {
      for (const item of items) {
        if (item.prepared.previewUrl) {
          URL.revokeObjectURL(item.prepared.previewUrl);
        }
      }
    };
  }, []);

  const persistSenderName = (name: string) => {
    setSenderName(name);
    if (!guest) {
      try {
        sessionStorage.setItem(SESSION_NAME_KEY, name);
      } catch {
        // ignore
      }
    }
  };

  const ensureValidSenderName = (): string | null => {
    const clean = (guest ? guest.fullName : senderName).trim();
    if (clean.length < 2) {
      setErrorMessage(
        'لطفاً ابتدا نام و نام خانوادگی خود را بنویسید تا معین و فاطمه بدانند این عکس‌ها از طرف چه کسی است.'
      );
      nameInputRef.current?.focus();
      nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return null;
    }
    return clean;
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    setShowSingleShareHint(false);
    setFallbackMessenger(null);

    const incoming = Array.from(fileList);
    const remainingSlots = event.maxFilesPerBatch - items.length;

    if (remainingSlots <= 0) {
      setErrorMessage(
        `حداکثر ${event.maxFilesPerBatch} عکس در هر نوبت مجاز است. ابتدا عکس‌های فعلی را ارسال یا برخی را حذف کنید.`
      );
      return;
    }

    const candidates = incoming.slice(0, remainingSlots);
    if (incoming.length > remainingSlots) {
      setErrorMessage(
        `فقط ${remainingSlots} عکس اول اضافه شد (سقف مجاز هر نوبت: ${event.maxFilesPerBatch} عکس).`
      );
    }

    setIsPreparing(true);
    let addedCount = 0;
    try {
      for (const file of candidates) {
        if (!isSupportedImageCandidate(file)) {
          setErrorMessage(
            `فایل «${file.name}» پشتیبانی نمی‌شود. لطفاً فقط عکس (JPG، PNG، WebP یا HEIC) انتخاب کنید.`
          );
          continue;
        }

        const itemId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const prepared = await preparePhotoForUpload(file, itemId);

        if (prepared.optimizedSize > event.maxFileSizeMb * 1024 * 1024) {
          if (prepared.previewUrl) URL.revokeObjectURL(prepared.previewUrl);
          setErrorMessage(
            `حجم عکس «${file.name}» بیش از سقف مجاز (${event.maxFileSizeMb} مگابایت) است.`
          );
          continue;
        }

        const shareFile = buildShareFile(prepared);
        setItems((prev) => [...prev, { prepared, shareFile }]);
        addedCount += 1;
      }

      if (addedCount > 0) {
        const clean = (guest ? guest.fullName : senderName).trim();
        if (clean.length < 2) {
          setSuccessMessage(
            pendingMessenger
              ? `عکس‌ها آماده شدند. اکنون نام خود را بنویسید و روی «${messengerLabel(pendingMessenger)}» بزنید.`
              : 'عکس‌ها آماده شدند. لطفاً نام خود را وارد کنید و روش ارسال را انتخاب نمایید.'
          );
          setTimeout(() => nameInputRef.current?.focus(), 100);
        } else if (pendingMessenger) {
          setSuccessMessage(
            `عکس‌ها آماده شدند؛ اکنون برای ارسال خصوصی در ${messengerLabel(pendingMessenger)} روی آیکن آن بزنید.`
          );
        }
      }
    } finally {
      setIsPreparing(false);
      setPendingMessenger(null);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const found = prev.find((i) => i.prepared.id === id);
      if (found?.prepared.previewUrl) {
        URL.revokeObjectURL(found.prepared.previewUrl);
      }
      return prev.filter((i) => i.prepared.id !== id);
    });
  };

  const clearAllItems = () => {
    for (const item of items) {
      if (item.prepared.previewUrl) {
        URL.revokeObjectURL(item.prepared.previewUrl);
      }
    }
    setItems([]);
    setSuccessMessage(null);
    setErrorMessage(null);
    setShowSingleShareHint(false);
    setFallbackMessenger(null);
    setPendingMessenger(null);
  };

  const handleCopyCaption = async () => {
    const cleanName = ensureValidSenderName();
    if (!cleanName) return;
    try {
      await navigator.clipboard.writeText(`فرستنده عکس‌ها: ${cleanName}`);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2500);
    } catch {
      // ignore
    }
  };

  /**
   * Passes real image `File` objects to the phone's OS Share Sheet (`Web Share API`).
   * The guest selects WhatsApp, Telegram, or iMessage and chooses the host's private chat.
   * No photos are uploaded to or stored on any server.
   */
  const triggerNativeShareFlow = async (preferredMessenger?: MessengerKey) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setFallbackMessenger(null);

    if (items.length === 0) {
      if (preferredMessenger) {
        setPendingMessenger(preferredMessenger);
        setSuccessMessage(
          `ابتدا عکس‌های موردنظر خود را انتخاب کنید تا برای ارسال در ${messengerLabel(preferredMessenger)} آماده شوند.`
        );
      } else {
        setErrorMessage('لطفاً ابتدا حداقل یک عکس از گالری یا دوربین انتخاب کنید.');
      }
      galleryInputRef.current?.click();
      return;
    }

    const cleanName = ensureValidSenderName();
    if (!cleanName) return;

    const files = items.map((i) => i.shareFile);
    const title = `${event.coupleTitleFa || 'معین و فاطمه'} — فرستنده: ${cleanName}`;
    const text = `عکس‌های جشن عروسی ${event.coupleTitleFa || 'معین و فاطمه'}\nفرستنده: ${cleanName}`;
    const sharePayload = resolveSharePayload(files, title, text, isAppleDevice);

    if (!sharePayload) {
      if (files.length > 1 && resolveSharePayload([files[0]], title, text, isAppleDevice)) {
        setShowSingleShareHint(true);
        setFallbackMessenger(preferredMessenger || 'whatsapp');
        setErrorMessage(
          'مرورگر گوشی امکان اشتراک‌گذاری هم‌زمان چند فایل را نمی‌دهد. می‌توانید با دکمه «ارسال تکی فایل» کنار هر عکس، عکس‌ها را ارسال کنید.'
        );
        return;
      }

      setFallbackMessenger(preferredMessenger || 'whatsapp');
      setErrorMessage(
        'مرورگر فعلی امکان انتقال مستقیم فایل عکس به منوی اشتراک‌گذاری را ندارد (در آیفون صفحه را مستقیم در Safari باز کنید). از گزینه‌های زیر عکس‌ها را ذخیره کرده و به گفت‌وگوی خصوصی میزبان بفرستید.'
      );
      return;
    }

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(`فرستنده: ${cleanName}`).catch(() => {});
    }

    setIsSharing(true);
    try {
      await navigator.share(sharePayload);

      const targetLabel = preferredMessenger
        ? messengerLabel(preferredMessenger)
        : 'پیام‌رسان انتخابی';
      setSuccessMessage(
        `منوی اشتراک‌گذاری گوشی با ${files.length} فایل عکس باز شد. در ${targetLabel} گفت‌وگوی خصوصی معین را انتخاب و ارسال را تأیید کنید.`
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMessage('اشتراک‌گذاری توسط شما لغو شد و عکسی ارسال نگردید.');
      } else if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setFallbackMessenger(preferredMessenger || 'whatsapp');
        setErrorMessage(
          isInIframe
            ? 'در حالت پیش‌نمایش، مرورگر اجازه باز کردن منوی اشتراک‌گذاری گوشی را نمی‌دهد. لینک مستقیم سایت را در Safari آیفون یا Chrome اندروید باز کنید.'
            : 'مرورگر دسترسی به منوی اشتراک‌گذاری فایل را مسدود کرد. می‌توانید عکس‌ها را روی دستگاه ذخیره کرده و به چت خصوصی میزبان ارسال کنید.'
        );
      } else if (files.length > 1) {
        setShowSingleShareHint(true);
        setFallbackMessenger(preferredMessenger || 'whatsapp');
        setErrorMessage(
          'انتقال یکجای چند فایل در این مرورگر با خطا مواجه شد. دکمه «ارسال تکی فایل» کنار هر عکس را بزنید.'
        );
      } else {
        setFallbackMessenger(preferredMessenger || 'whatsapp');
        setErrorMessage(
          'امکان انتقال خودکار فایل عکس به منوی اشتراک‌گذاری وجود نداشت؛ عکس‌ها را ذخیره کرده و مستقیم به چت خصوصی میزبان بفرستید.'
        );
      }
    } finally {
      setIsSharing(false);
    }
  };

  const handleShareSingleItem = async (item: SelectedShareItem) => {
    setErrorMessage(null);
    const cleanName = ensureValidSenderName();
    if (!cleanName) return;

    const files = [item.shareFile];
    const title = `${event.coupleTitleFa || 'معین و فاطمه'} — فرستنده: ${cleanName}`;
    const text = `عکس جشن عروسی ${event.coupleTitleFa || 'معین و فاطمه'}\nفرستنده: ${cleanName}`;
    const sharePayload = resolveSharePayload(files, title, text, isAppleDevice);

    if (!sharePayload) {
      setFallbackMessenger('whatsapp');
      setErrorMessage('مرورگر فعلی از اشتراک‌گذاری مستقیم فایل پشتیبانی نمی‌کند.');
      return;
    }

    try {
      await navigator.share(sharePayload);
      setSuccessMessage(
        `منوی اشتراک‌گذاری برای عکس «${item.prepared.originalFile.name}» باز شد؛ گفت‌وگوی خصوصی میزبان را انتخاب کنید.`
      );
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setFallbackMessenger('whatsapp');
        setErrorMessage(
          isInIframe
            ? 'در صفحه پیش‌نمایش امکان باز کردن منوی اشتراک‌گذاری گوشی وجود ندارد؛ لینک اصلی را در سافاری باز کنید.'
            : 'امکان باز کردن منوی اشتراک‌گذاری فایل وجود نداشت.'
        );
      }
    }
  };

  const handleSaveToDevice = async () => {
    const cleanName = ensureValidSenderName();
    if (!cleanName) return;
    if (items.length === 0) {
      setErrorMessage('ابتدا حداقل یک عکس انتخاب کنید.');
      return;
    }

    for (const item of items) {
      const url = URL.createObjectURL(item.shareFile);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${cleanName.replace(/\s+/g, '_')}_${item.shareFile.name}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    setSuccessMessage(
      'عکس‌ها روی دستگاه شما ذخیره شدند. اکنون می‌توانید در گفت‌وگوی خصوصی میزبان پیوستشان کنید.'
    );
  };

  const totalSizeBytes = items.reduce((sum, i) => sum + i.shareFile.size, 0);
  const waPrivateChatHref = intlWaNumber
    ? `https://wa.me/${intlWaNumber}?text=${encodeURIComponent(
        `سلام، عکس‌های جشن عروسی ${event.coupleTitleFa || 'معین و فاطمه'} از طرف: ${(
          senderName || 'مهمان'
        ).trim()}`
      )}`
    : null;
  const telegramPrivateChatHref = cleanTelegramUser
    ? `https://t.me/${encodeURIComponent(cleanTelegramUser)}`
    : null;

  const guideSubtitle =
    event.shareGuideText ||
    'نام خود را بنویسید، عکس‌ها را از گالری یا دوربین انتخاب کنید و از منوی اشتراک‌گذاری گوشی، گفت‌وگوی خصوصی میزبان را در واتساپ، تلگرام یا iMessage انتخاب نمایید. عکس‌ها در هیچ سروری ذخیره نمی‌شوند.';

  if (!event.shareEnabled) {
    return (
      <div dir="rtl" style={backdropStyle} className="min-h-[100dvh] w-full text-[#142238] flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-[#2563EB]/12 px-4 sm:px-8 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToInvitation}
            className="inline-flex items-center gap-2 min-h-[44px] px-2 text-sm font-medium text-[#4B6484] hover:text-[#142238] cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به دعوتنامه</span>
          </button>
          <span dir="ltr" className="font-editorial text-lg font-medium text-[#142238]">
            {event.coupleTitle}
          </span>
          <div className="w-16 sm:w-28 shrink-0" aria-hidden="true" />
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md bg-white border border-[#2563EB]/15 rounded-2xl p-6 text-center space-y-3">
            <h1 className="text-lg font-semibold text-[#142238]">بخش اشتراک‌گذاری عکس غیرفعال است</h1>
            <p className="text-sm text-[#4B6484]">
              میزبان موقتاً بخش اشتراک‌گذاری عکس را غیرفعال کرده است.
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div dir="rtl" style={backdropStyle} className="min-h-[100dvh] w-full text-[#142238] pb-40 sm:pb-16">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-[#2563EB]/12 px-4 sm:px-8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToInvitation}
          className="inline-flex items-center gap-2 min-h-[44px] px-2 text-sm font-medium text-[#4B6484] hover:text-[#142238] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>مشاهده دعوتنامه</span>
        </button>

        <span dir="ltr" className="font-editorial text-lg sm:text-xl font-medium text-[#142238] truncate">
          {event.coupleTitle}
        </span>

        <div className="w-20 sm:w-32 shrink-0" aria-hidden="true" />
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 sm:px-8 sm:py-10 space-y-6">
        <section className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#142238]">
            {event.shareTitle || 'اشتراک‌گذاری عکس‌های جشن'}
          </h1>
          <p className="text-sm sm:text-base text-[#4B6484] leading-relaxed">{guideSubtitle}</p>
        </section>

        {/* Step 1: Mandatory Sender Name */}
        <section className="bg-white/95 border border-[#2563EB]/16 rounded-2xl p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-[#142238]">
              ۱. نام و نام خانوادگی فرستنده <span className="text-[#DC2626]">*</span>
            </h2>
            {senderName.trim().length >= 2 && (
              <button
                type="button"
                onClick={handleCopyCaption}
                className="text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                style={{ color: primaryColor }}
              >
                {copiedCaption ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCaption ? 'نام فرستنده کپی شد' : 'کپی نام'}</span>
              </button>
            )}
          </div>

          {guest ? (
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F4F9FF] border border-[#2563EB]/15">
              <UserCheck className="w-5 h-5 text-[#16A34A] shrink-0" />
              <div className="text-sm">
                <span className="text-[#4B6484]">نام شما در دعوتنامه: </span>
                <span className="font-semibold text-[#142238]">{guest.fullName}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <input
                ref={nameInputRef}
                id="senderName"
                type="text"
                required
                value={senderName}
                onChange={(e) => persistSenderName(e.target.value)}
                placeholder="حتماً نام و نام خانوادگی خود را بنویسید (مثال: علی رضایی)"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#2563EB]/22 bg-[#F8FBFF] text-base text-[#142238] placeholder:text-[#7E92AA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
              />
              <p className="text-xs text-[#4B6484]">
                این نام همراه متن اشتراک‌گذاری قرار می‌گیرد تا معین و فاطمه بدانند عکس‌ها را چه کسی فرستاده است.
              </p>
            </div>
          )}
        </section>

        {/* Step 2: Select from Gallery or Take Photo with Camera */}
        <section className="bg-white/95 border border-[#2563EB]/16 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-[#142238]">
              ۲. انتخاب عکس از گالری یا دوربین
            </h2>
            <span className="text-xs text-[#5E7694] tabular-nums">
              {items.length} / {event.maxFilesPerBatch} عکس · حداکثر {event.maxFileSizeMb} مگابایت
            </span>
          </div>

          <input
            ref={galleryInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/heic,image/heif,image/webp,.jpg,.jpeg,.png,.heic,.heif,.webp"
            onChange={(e) => handleFilesSelected(e.target.files)}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => handleFilesSelected(e.target.files)}
            className="hidden"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isPreparing || isSharing}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[96px] rounded-2xl border border-dashed border-[#2563EB]/40 bg-[#F4F9FF] hover:bg-[#E8F2FF] transition-colors flex flex-col items-center justify-center gap-1.5 p-4 text-center cursor-pointer disabled:opacity-60"
            >
              {isPreparing ? (
                <Loader2 className="w-6 h-6 animate-spin" style={{ color: primaryColor }} />
              ) : (
                <ImagePlus className="w-6 h-6" style={{ color: primaryColor }} />
              )}
              <span className="text-sm font-semibold text-[#142238]">
                انتخاب چند عکس از گالری گوشی
              </span>
              <span className="text-xs text-[#5E7694]">JPG، PNG، WebP و HEIC آیفون</span>
            </button>

            <button
              type="button"
              disabled={isPreparing || isSharing}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[96px] rounded-2xl border border-dashed border-[#2563EB]/40 bg-[#F4F9FF] hover:bg-[#E8F2FF] transition-colors flex flex-col items-center justify-center gap-1.5 p-4 text-center cursor-pointer disabled:opacity-60"
            >
              <Camera className="w-6 h-6" style={{ color: primaryColor }} />
              <span className="text-sm font-semibold text-[#142238]">
                باز کردن دوربین و عکس جدید
              </span>
              <span className="text-xs text-[#5E7694]">ثبت فوری لحظه و آماده‌سازی برای ارسال</span>
            </button>
          </div>

          {items.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#4B6484] tabular-nums">
              <span>
                تعداد انتخاب‌شده: <strong className="text-[#142238]">{items.length} عکس</strong> (
                {formatFileSize(totalSizeBytes)})
              </span>
              <button
                type="button"
                onClick={clearAllItems}
                className="inline-flex items-center gap-1 text-[#DC2626] hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>پاک کردن همه</span>
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#DC2626]/8 border border-[#DC2626]/20 text-sm text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="flex items-start gap-2.5 p-4 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/25 text-sm text-[#14532D]">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{successMessage}</span>
            </div>
          )}

          {/* Private Fallback Actions when OS/Browser rejects file share */}
          {fallbackMessenger && items.length > 0 && (
            <div className="p-4 rounded-xl bg-[#F4F9FF] border border-[#2563EB]/20 space-y-3">
              <p className="text-xs sm:text-sm font-medium text-[#142238]">
                اگر گوشی نتوانست فایل را مستقیم تحویل دهد، عکس‌ها را ذخیره کنید و در گفت‌وگوی خصوصی میزبان پیوست نمایید:
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveToDevice}
                  className="min-h-[42px] px-4 rounded-xl bg-white border border-[#2563EB]/25 text-xs font-medium text-[#142238] hover:bg-[#EBF4FF] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" style={{ color: primaryColor }} />
                  <span>ذخیره روی دستگاه</span>
                </button>

                {waPrivateChatHref && (
                  <a
                    href={waPrivateChatHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-4 rounded-xl bg-[#F2FCF5] border border-[#25D366]/30 text-xs font-medium text-[#14532D] hover:bg-[#E4F9EB] inline-flex items-center gap-1.5"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                    <span>چت خصوصی واتساپ میزبان</span>
                  </a>
                )}

                {telegramPrivateChatHref && (
                  <a
                    href={telegramPrivateChatHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-4 rounded-xl bg-[#F2FAFF] border border-[#229ED9]/30 text-xs font-medium text-[#0C4A6E] hover:bg-[#E3F4FF] inline-flex items-center gap-1.5"
                  >
                    <TelegramIcon className="w-4 h-4 text-[#229ED9]" />
                    <span>چت خصوصی تلگرام میزبان</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Selected Photo Preview Grid */}
          {items.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
              {items.map((item, idx) => (
                <div
                  key={item.prepared.id}
                  className="relative rounded-xl border border-[#2563EB]/15 bg-[#F8FBFF] overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-square bg-[#EBF3FF] flex items-center justify-center overflow-hidden">
                    {item.prepared.previewSupported && item.prepared.previewUrl ? (
                      <img
                        src={item.prepared.previewUrl}
                        alt={item.prepared.originalFile.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="p-3 text-center text-xs text-[#4B6484] space-y-1">
                        <span className="block font-semibold">تصویر #{idx + 1}</span>
                        <span className="block truncate max-w-[120px]">
                          {item.prepared.originalFile.name}
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => removeItem(item.prepared.id)}
                      aria-label="حذف این عکس"
                      className="absolute top-2 left-2 min-w-[36px] min-h-[36px] rounded-lg bg-black/65 text-white flex items-center justify-center hover:bg-[#DC2626] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-2.5 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-[#142238]">
                        {item.prepared.originalFile.name}
                      </span>
                      <span className="text-[11px] text-[#5E7694] tabular-nums shrink-0">
                        {formatFileSize(item.shareFile.size)}
                      </span>
                    </div>

                    {(showSingleShareHint || canUseWebShareFiles) && (
                      <button
                        type="button"
                        onClick={() => handleShareSingleItem(item)}
                        className="w-full min-h-[34px] rounded-lg border border-[#2563EB]/25 bg-white text-[11px] font-medium text-[#142238] hover:bg-[#EBF4FF] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3 h-3" style={{ color: primaryColor }} />
                        <span>ارسال تکی فایل</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Step 3: Native Share Bar (WhatsApp, Telegram, iMessage + Device Share Sheet) */}
        <section className="sticky bottom-3 z-20 bg-white/95 backdrop-blur-md border border-[#2563EB]/20 rounded-2xl p-4 sm:p-5 shadow-lg shadow-[#142238]/12 space-y-3">
          {items.length > 0 && canUseWebShareFiles && (
            <button
              type="button"
              disabled={isSharing || isPreparing}
              onClick={() => triggerNativeShareFlow()}
              style={{ backgroundColor: primaryColor }}
              className="w-full min-h-[50px] px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-semibold shadow-sm hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSharing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
              <span>
                {isSharing
                  ? 'در حال باز کردن منوی اشتراک‌گذاری…'
                  : `ارسال خصوصی ${items.length} عکس از منوی گوشی برای معین و فاطمه`}
              </span>
            </button>
          )}

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              disabled={isPreparing || isSharing}
              onClick={() => triggerNativeShareFlow('whatsapp')}
              aria-label="ارسال با واتساپ"
              className="min-h-[60px] rounded-xl border border-[#25D366]/30 bg-[#F2FCF5] hover:bg-[#E4F9EB] active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-1 text-[#128C7E] cursor-pointer disabled:opacity-60"
            >
              <WhatsAppIcon className="w-6 h-6 text-[#25D366]" />
              <span className="text-xs font-semibold text-[#142238]">واتساپ</span>
            </button>

            <button
              type="button"
              disabled={isPreparing || isSharing}
              onClick={() => triggerNativeShareFlow('telegram')}
              aria-label="ارسال با تلگرام"
              className="min-h-[60px] rounded-xl border border-[#229ED9]/30 bg-[#F2FAFF] hover:bg-[#E3F4FF] active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-1 text-[#229ED9] cursor-pointer disabled:opacity-60"
            >
              <TelegramIcon className="w-6 h-6 text-[#229ED9]" />
              <span className="text-xs font-semibold text-[#142238]">تلگرام</span>
            </button>

            <button
              type="button"
              disabled={isPreparing || isSharing}
              onClick={() => triggerNativeShareFlow('imessage')}
              aria-label="ارسال با iMessage"
              className="min-h-[60px] rounded-xl border border-[#34C759]/30 bg-[#F3FCF5] hover:bg-[#E5FAEA] active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-1 text-[#34C759] cursor-pointer disabled:opacity-60"
            >
              <IMessageIcon className="w-6 h-6 text-[#34C759]" />
              <span className="text-xs font-semibold text-[#142238]">iMessage</span>
            </button>
          </div>

          <p className="text-[11px] sm:text-xs text-center text-[#4B6484] leading-relaxed">
            پس از باز شدن منوی اشتراک‌گذاری گوشی، پیام‌رسان موردنظر و سپس گفت‌وگوی خصوصی میزبان را انتخاب کنید. عکس‌ها روی سرور ذخیره نمی‌شوند.
          </p>
        </section>
      </main>
    </div>
  );
}
