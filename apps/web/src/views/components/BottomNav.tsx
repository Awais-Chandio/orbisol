/* AI-assisted: drafted with Claude (Anthropic). See docs/ai-usage.md. */
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { NAV_ITEMS } from './AppHeader';

export function BottomNav() {
  const { t } = useTranslation();
  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      {NAV_ITEMS.map(({ to, key, icon: I }) => (
        <NavLink key={to} to={to} className="nav-item">
          {({ isActive }) => (
            <>
              <I size={22} weight={isActive ? 'fill' : 'regular'} aria-hidden />
              <span>{t(key)}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
