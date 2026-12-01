/* AI-assisted: drafted with Claude (Anthropic). See docs/ai-usage.md. */
import { ArrowDown, ArrowRight, ArrowUp, Drop, Equals, Scales, Sun, type Icon } from '@phosphor-icons/react';
import { CROPS, SCORED_PRIORITIES, type HazardMonths, type Priority, type Provenance } from '@orbisol/core';
import { useTranslation } from 'react-i18next';
import type { StrategyView } from '@/controllers/useRotationComparison';
import { formatInt } from '@/views/format';
import { NoteList } from './NoteList';
import { CitedNotes } from './CitedNotes';
import { SaltNote } from './SaltNote';
import { PlainLine, Science } from './Science';
import { barePlain, tradeoffText, waterPlain } from '@/views/plain';
import { SourceTag } from './SourceTag';
import { WaterFitDetail } from './WaterFitDetail';
import { CropYearTimeline } from './CropYearTimeline';

interface Props {
  s: StrategyView;
  weights: { priority: Priority; weight: number }[];
  climate?: Provenance;
  hazards?: HazardMonths;
  peers: StrategyView[];
  salty?: boolean | null;
}

function WaterHeadline({ s }: { s: StrategyView }) {
  const { t } = useTranslation();
  if (s.plan.kind === 'existing') return <p className="headline-number">{t('rotations.baseline')}</p>;
  const pct = s.waterPct;
  const I: Icon = pct <= -3 ? ArrowDown : pct >= 3 ? ArrowUp : Equals;
  const text = pct <= -3 ? t('rotations.lessWater', { pct: -pct }) : pct >= 3 ? t('rotations.moreWater', { pct }) : t('rotations.sameWater');
  return (
    <p className="headline-number">
      <Drop size={24} weight="duotone" aria-hidden />
      <I size={20} weight="bold" aria-hidden />
      <span>{text}</span>
      <span className="headline-sub">{t('rotations.waterVs')}</span>
    </p>
  );
}

function standing(v: number, all: number[]): 'same' | 'best' | 'jointBest' | 'lowest' | 'middle' {
  const r = (x: number) => Math.round(x * 1000);
  const max = Math.max(...all.map(r));
  const min = Math.min(...all.map(r));
  if (max === min) return 'same';
  if (r(v) === max) return all.filter((x) => r(x) === max).length > 1 ? 'jointBest' : 'best';
  if (r(v) === min) return 'lowest';
  return 'middle';
}

export function RotationCard({ s, weights, climate, hazards, peers, salty }: Props) {
  const { t } = useTranslation();
  const existing = s.plan.kind === 'existing';
  const topPick = !existing && s.rank === 1;
  const title = s.plan.slots.map((x) => t('crops.' + x.crop));

  const fao: Provenance = { source: 'FAO-56 Kc × NASA POWER ET0', kind: 'model', date: '1991–2020' };

  return (
    <article
      className={'card light rotation-card' + (existing ? ' is-existing' : '') + (topPick ? ' is-top-pick' : '')}
      data-plan={s.plan.id}
    >
      <header className="rotation-head">
        <span className="tag">{existing ? t('rotations.existing') : t('rotations.alternative')}</span>
        <span className="rank">{t('rotations.rank', { rank: s.rank })}</span>
      </header>

      <h2 className="rotation-title">
        {title.map((c, i) => (
          <span key={c + i}>
            {i > 0 && <ArrowRight size={16} aria-label="then" />} {c}
          </span>
        ))}
      </h2>

      {existing ? (
        <PlainLine icon={Sun}>{barePlain(t, s.metrics.bareHotDays)}</PlainLine>
      ) : (
        <PlainLine icon={Drop}>{waterPlain(t, s.waterPct, title.join(' → '))}</PlainLine>
      )}

      <WaterHeadline s={s} />

      <Science>
        <p className="small" style={{ marginBottom: 4 }}>
          {t('rotations.mmEstimate', { mm: formatInt(s.metrics.water.mm), low: formatInt(s.metrics.water.low), high: formatInt(s.metrics.water.high) })}
        </p>
        <p style={{ marginBottom: 8 }}>
          <SourceTag provenance={fao} />
        </p>

        <ul className="delta-list">
          <li>
            {existing
              ? t('rotations.bareDays', { days: s.metrics.bareDays })
              : s.bareDelta > 0
                ? t('rotations.bareMore', { days: s.bareDelta })
                : s.bareDelta < 0
                  ? t('rotations.bareLess', { days: -s.bareDelta })
                  : t('rotations.bareSame')}
          </li>
          {!existing && s.legumeDaysDelta !== 0 && (
            <li>
              {s.legumeDaysDelta > 0
                ? t('rotations.legumeMore', { days: s.legumeDaysDelta })
                : t('rotations.legumeLess', { days: -s.legumeDaysDelta })}
            </li>
          )}
        </ul>
      </Science>

      {!existing && (
        <p className="tradeoff">
          <Scales size={20} aria-hidden />
          <span>{tradeoffText(t, s)}</span>
        </p>
      )}

      {salty === true && <SaltNote crops={s.plan.slots.map((x) => x.crop)} />}

      <WaterFitDetail fit={s.fit} fitWith={s.fitWith} climate={climate} />

      <Science>
        <div>
          <h3 className="small-head">{t('rotations.yearStrip')}</h3>
          <CropYearTimeline slots={s.plan.slots} bare={s.metrics.bare} hazards={hazards} compact />
        </div>

        <div>
          <h3 className="small-head">{t('rotations.scoresTitle')}</h3>
          <p className="small" style={{ marginBottom: 8 }}>{t('rotations.scoresHint', { n: peers.length })}</p>
          <ul className="score-list">
            {(weights.length ? weights : SCORED_PRIORITIES.map((p) => ({ priority: p, weight: 1 }))).map(({ priority, weight }) => {
              const v = s.scores[priority];
              const all = peers.map((p) => p.scores[priority]).filter((x): x is number => x !== null);
              const place = v === null ? null : t('rotations.place.' + standing(v, all), { n: all.length });
              return (
                <li key={priority}>
                  <span className="score-label">
                    {t(`priorities.${priority}.name`)} <span className="chip-weight">×{weight}</span>
                  </span>
                  {v === null ? (
                    <span className="small">{t('rotations.notScored')}</span>
                  ) : (
                    <span className="score-bar" role="img" aria-label={t('rotations.placeAria', { place, pct: Math.round(v * 100) })}>
                      <span style={{ width: `${Math.max(4, Math.round(v * 100))}%` }} />
                      <em>{place}</em>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </Science>

      {s.risks.length > 0 && (
        <details className="note-section risks">
          <summary>
            ⚑ {t('rotations.risks')} ({s.risks.length})
          </summary>
          <NoteList notes={s.risks} climate={climate} />
        </details>
      )}

      {peers[0] && <CitedNotes s={s} current={peers[0]} />}

      <Science>
        {(
          [
            ['why', s.why],
            ['evidence', s.evidence],
            ['benefits', s.benefits],
            ['gaps', s.gaps],
          ] as const
        ).map(([k, notes]) =>
          notes.length ? (
            <details key={k} className="note-section">
              <summary>
                {t('rotations.' + k)} ({notes.length})
              </summary>
              <NoteList notes={notes} climate={climate} />
            </details>
          ) : null,
        )}
      </Science>
      <p className="sr-only">{s.plan.slots.map((x) => CROPS[x.crop].name).join(' then ')}</p>
    </article>
  );
}
