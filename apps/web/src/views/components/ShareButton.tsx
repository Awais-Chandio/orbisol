/* AI-assisted: drafted with Claude (Anthropic). See docs/ai-usage.md. */
import { WhatsappLogo } from '@phosphor-icons/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { StrategyView } from '@/controllers/useRotationComparison';
import { monthName } from '@/views/format';
import { useNoteText } from './NoteList';

function appLink(): string {
  return window.location.origin + '/';
}

export function useShareText(strategies: StrategyView[]): string | null {
  const { t } = useTranslation();
  const noteText = useNoteText();
  const top = strategies.find((s) => s.rank === 1);
  if (!top) return null;
  const crops = top.plan.slots.map((x) => t('crops.' + x.crop)).join(' → ');
  const water =
    top.plan.kind === 'existing'
      ? t('share.waterExisting')
      : top.waterPct <= -3
        ? t('share.waterLess', { pct: -top.waterPct })
        : top.waterPct >= 3
          ? t('share.waterMore', { pct: top.waterPct })
          : t('share.waterSame');
  let risk: string | null = null;
  if (top.fit?.overMonths.length)
    risk = t('share.riskCanal', { days: top.fit.intervalDays, months: top.fit.overMonths.map((m) => monthName(m)).join(', ') });
  else {
    const r = top.risks.find((n) => n.key !== 'risk.newCrop') ?? top.risks[0];
    if (r) risk = noteText(r);
  }
  return [
    t('share.head'),
    t(top.plan.kind === 'existing' ? 'share.topExisting' : 'share.top', { crops }),
    water,
    risk ? t('share.risk', { risk }) : t('share.noRisk'),
    t('share.check'),
    t('share.link', { url: appLink() }),
  ].join('\n');
}

export function ShareButton({ strategies }: { strategies: StrategyView[] }) {
  const { t } = useTranslation();
  const text = useShareText(strategies);
  const [status, setStatus] = useState<string | null>(null);
  if (!text) return null;
  const share = async () => {
    setStatus(null);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Orbisol', text });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    const w = window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
    if (!w) setStatus(t('share.blocked'));
  };
  return (
    <div className="card share-card">
      <div className="share-card-top">
        <div>
          <h3 style={{ marginBottom: 4 }}>{t('share.button')}</h3>
          <p className="small">{t('share.hint')}</p>
        </div>
        <button type="button" className="btn share-btn" onClick={() => void share()}>
          <WhatsappLogo size={20} weight="fill" aria-hidden /> {t('share.button')}
        </button>
      </div>
      <details className="share-preview">
        <summary>{t('share.preview')}</summary>
        <pre>{text}</pre>
      </details>
      {status && <p className="small" role="status">{status}</p>}
    </div>
  );
}
