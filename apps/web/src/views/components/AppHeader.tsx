/* AI-assisted: drafted with Claude (Anthropic). See docs/ai-usage.md. */
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowsClockwise, CalendarDots, CloudSun, Farm, Info, MapPin, NavigationArrow, Question, SquaresFour, type Icon } from '@phosphor-icons/react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useTour } from '@/views/tour/Tour';
import { useFieldStore } from '@/stores/fieldStore';

export const NAV_ITEMS: { to: string; key: string; icon: Icon }[] = [
  { to: '/field', key: 'nav.field', icon: MapPin },
  { to: '/farm', key: 'nav.farm', icon: Farm },
  { to: '/overview', key: 'nav.overview', icon: SquaresFour },
  { to: '/rotations', key: 'nav.rotations', icon: ArrowsClockwise },
  { to: '/calendar', key: 'nav.calendar', icon: CalendarDots },
  { to: '/season', key: 'nav.season', icon: CloudSun },
];

export function AppHeader() {
  const { t } = useTranslation();
  const { start } = useTour();
  const pin = useFieldStore((s) => s.pin);
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const pinText = pin ? (pin.label ?? `${pin.lat.toFixed(2)}, ${pin.lon.toFixed(2)}`) : t('field.noPin');

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Link to="/" className="brand" aria-label={t('app.name')}>
          <img src="/favicon.svg" alt="" width={30} height={30} />
          <span className="brand-text">
            <span className="brand-name">{t('app.name')}</span>
            <span className="brand-sub">{t('app.tagline')}</span>
          </span>
        </Link>

        <nav className="desktop-nav" aria-label="Main">
          {NAV_ITEMS.map(({ to, key, icon: I }) => (
            <NavLink key={to} to={to} className="nav-pill">
              {({ isActive }) => (
                <>
                  <I size={17} weight={isActive ? 'fill' : 'regular'} aria-hidden />
                  <span>{t(key)}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <Link to="/field" className="header-pin-chip" title={pinText}>
            <MapPin size={15} weight="fill" aria-hidden />
            <span>{pinText}</span>
          </Link>

          <div className="info-menu" ref={wrap}>
            <button
              ref={btn}
              type="button"
              className="icon-btn"
              aria-label={t('nav.info')}
              title={t('nav.info')}
              aria-expanded={open}
              aria-controls={menuId}
              onClick={() => setOpen((o) => !o)}
            >
              <Info size={19} aria-hidden />
              <span className="icon-btn-label">Help</span>
            </button>
            {open && (
              <ul id={menuId} className="info-menu-list">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      btn.current?.focus();
                      start();
                    }}
                  >
                    <NavigationArrow size={18} aria-hidden /> {t('tour.start')}
                  </button>
                </li>
                <li>
                  <Link to="/about" onClick={() => setOpen(false)}>
                    <Question size={18} aria-hidden /> {t('nav.about')}
                  </Link>
                </li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
