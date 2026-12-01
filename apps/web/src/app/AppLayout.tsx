/* AI-assisted: drafted with Claude (Anthropic). See docs/ai-usage.md. */
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { Farm, MapPin, PencilSimple } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppHeader } from '@/views/components/AppHeader';
import { BottomNav } from '@/views/components/BottomNav';
import { JudgmentNotice } from '@/views/components/JudgmentNotice';
import { NextStep } from '@/views/components/NextStep';
import { ScienceProvider } from '@/views/components/Science';
import { useFieldStore } from '@/stores/fieldStore';
import { useFarmStore } from '@/stores/farmStore';
import { OfflineBanner } from '@/views/components/OfflineBanner';
import { TourProvider } from '@/views/tour/Tour';

function ContextBar({ pathname }: { pathname: string }) {
  const { t } = useTranslation();
  const pin = useFieldStore((s) => s.pin);
  const rotation = useFarmStore((s) => s.farm.rotation);
  if (!pin || pathname === '/field' || pathname === '/report' || pathname === '/about') return null;

  const fieldName = pin.label ?? `${pin.lat.toFixed(4)}, ${pin.lon.toFixed(4)}`;
  const rotText = rotation.map((s) => t('crops.' + s.crop)).join(' → ');

  return (
    <div className="context-bar">
      <div className="context-bar-inner">
        <div className="context-items">
          <span className="context-item">
            <MapPin size={15} weight="fill" aria-hidden />
            <strong>{fieldName}</strong>
          </span>
          {rotText && (
            <span className="context-item">
              <Farm size={15} weight="duotone" aria-hidden />
              <span>{rotText}</span>
            </span>
          )}
        </div>
        <div className="context-actions">
          <Link to="/field" className="context-link">
            <PencilSimple size={14} aria-hidden /> {t('nav.field')}
          </Link>
          {pathname !== '/farm' && (
            <Link to="/farm" className="context-link">
              <PencilSimple size={14} aria-hidden /> {t('nav.farm')}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function AppLayout() {
  // The overview carries its own judgment line, so the shared notice is not repeated there.
  const { pathname } = useLocation();
  const pinned = useFieldStore((s) => s.pin !== null);
  return (
    <ScienceProvider>
      <TourProvider>
        <div className="app-shell">
          <AppHeader />
          <OfflineBanner />
          <ContextBar pathname={pathname} />
          <main className="app-main container">
            <Outlet />
            {pinned && pathname !== '/report' && <NextStep pathname={pathname} />}
            {pathname !== '/overview' && pathname !== '/report' && <JudgmentNotice />}
          </main>
          <BottomNav />
          <ScrollRestoration />
        </div>
      </TourProvider>
    </ScienceProvider>
  );
}
