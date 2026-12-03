import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getStaticEventSettings,
  loadWeddingConfigDraft,
  WEDDING_CONFIG,
  type WeddingConfigInput,
} from './config/weddingConfig.ts';
import { InvitationCover } from './components/InvitationCover.tsx';
import { CeremonyDetails } from './components/CeremonyDetails.tsx';
import { GuestUploadPage } from './components/GuestUploadPage.tsx';
import { QrToolsPage, type ManagementTab } from './components/QrToolsPage.tsx';

type AppView = 'cover' | 'details' | 'upload' | 'admin' | 'qr_tools';

function parseHashRoute(): AppView {
  if (typeof window === 'undefined') return 'cover';

  const rawHash = (window.location.hash || '')
    .split('?')[0]
    .replace(/^#\/?/, '')
    .replace(/\/+$/, '')
    .toLowerCase();

  if (rawHash === 'details') return 'details';
  if (rawHash === 'upload') return 'upload';
  if (rawHash === 'admin') return 'admin';
  if (rawHash === 'qr-tools' || rawHash === 'qr') return 'qr_tools';

  if (rawHash === '' || rawHash === 'cover') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === '1') return 'admin';
  }

  return 'cover';
}

function viewToHash(view: AppView): string {
  if (view === 'details') return '#/details';
  if (view === 'upload') return '#/upload';
  if (view === 'admin') return '#/admin';
  if (view === 'qr_tools') return '#/qr-tools';
  return '#/';
}

export default function App() {
  const [configDraft, setConfigDraft] = useState<WeddingConfigInput>(() =>
    loadWeddingConfigDraft()
  );
  const event = useMemo(() => getStaticEventSettings(configDraft), [configDraft]);
  const [view, setView] = useState<AppView>(() => parseHashRoute());

  useEffect(() => {
    const syncFromHash = () => {
      setView(parseHashRoute());
    };
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  const navigateTo = useCallback((nextView: AppView) => {
    const targetHash = viewToHash(nextView);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (view === 'admin' || view === 'qr_tools') {
    const initialTab: ManagementTab = view === 'qr_tools' ? 'card-10x5' : 'settings';
    return (
      <QrToolsPage
        event={event}
        configDraft={configDraft}
        initialTab={initialTab}
        onApplyConfig={(nextConfig) => setConfigDraft(nextConfig)}
        onResetConfig={() => setConfigDraft(WEDDING_CONFIG)}
        onBackToInvitation={() => navigateTo('cover')}
      />
    );
  }

  if (view === 'upload') {
    return (
      <GuestUploadPage
        event={event}
        guest={null}
        onBackToInvitation={() => navigateTo('details')}
      />
    );
  }

  if (view === 'details') {
    return (
      <CeremonyDetails
        event={event}
        guest={null}
        onBackToCover={() => navigateTo('cover')}
        onOpenShare={() => navigateTo('upload')}
      />
    );
  }

  return (
    <InvitationCover
      event={event}
      guest={null}
      onEnter={() => navigateTo('details')}
    />
  );
}
