/* AI-assisted: drafted with Claude (Anthropic). See docs/ai-usage.md. */
import { HeroGlobe } from '@/views/components/HeroGlobe';
import { lazy, Suspense, useEffect, useState } from 'react';
import { NdviPlayButton } from '@/views/components/NdviPlayButton';
import { useReducedMotion } from '@/views/useReducedMotion';
import { Link, useSearchParams } from 'react-router-dom';
import { latestCompleteYear, midMonthCompositeDate } from '@/config/map';
import { NdviLegend } from '@/views/components/NdviLegend';
import { MonthSlider } from '@/views/components/MonthSlider';
import type { MapLayer } from '@/views/components/FieldMap';
import { ArrowRight, CheckCircle, Crosshair, Farm, Flask, MapPin, NavigationArrow, Scales } from '@phosphor-icons/react';
import { useTour } from '@/views/tour/Tour';
import { useTranslation } from 'react-i18next';
import { useFieldPicker } from '@/controllers/useFieldPicker';
import { CoordinateForm } from '@/views/components/CoordinateForm';
import { ErrorText } from '@/views/components/ErrorText';
import { PlaceSearch } from '@/views/components/PlaceSearch';

const FieldMap = lazy(() => import('@/views/components/FieldMap'));

const STEP_LINKS = ['/field', '/farm', '/overview'] as const;

export function FieldScreen() {
  const { t } = useTranslation();
  const { pin, status, gpsError, locate, pickOnMap, enterManually, useDemoField, useDemoPunjab } = useFieldPicker();
  const tour = useTour();
  // Map layer and month live in the URL, so other screens can link straight to the greenness map.
  const [params, setParams] = useSearchParams();
  const layer: MapLayer = params.get('layer') === 'ndvi' ? 'ndvi' : 'true';
  const monthParam = Number(params.get('month'));
  // Greenness opens at January (start of the year's story); ?month= still picks a month.
  const month = monthParam >= 1 && monthParam <= 12 ? monthParam : 1;
  const year = latestCompleteYear();
  const [ndviFailed, setNdviFailed] = useState(false);
  const showNdvi = layer === 'ndvi' && !ndviFailed;
  const setLayer = (l: MapLayer) => {
    if (l === 'ndvi') setNdviFailed(false);
    const next = new URLSearchParams(params);
    if (l === 'ndvi') next.set('layer', 'ndvi');
    else next.delete('layer');
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const setMonth = (m: number) => {
    const next = new URLSearchParams(params);
    next.set('month', String(m));
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const compositeDate = midMonthCompositeDate(year, month);

  // Greenness time-lapse: step Jan -> Dec, waiting for each month's tiles, then hold ~1 s; stops after December.
  const reduceMotion = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const [pausedMidRun, setPausedMidRun] = useState(false);
  const [idleDate, setIdleDate] = useState<string | null>(null);
  const tilesIn = idleDate === compositeDate;
  useEffect(() => {
    if (!playing) return;
    if (!showNdvi || reduceMotion) {
      setPlaying(false);
      return;
    }
    const step = () => (month >= 12 ? setPlaying(false) : setMonth(month + 1));
    const timer = setTimeout(step, tilesIn ? 1000 : 8000);
    return () => clearTimeout(timer);
  }, [playing, tilesIn, month, showNdvi, reduceMotion]);
  const onPlayPress = () => {
    if (reduceMotion) return setMonth(month >= 12 ? 1 : month + 1);
    if (playing) {
      setPlaying(false);
      setPausedMidRun(month < 12);
      return;
    }
    if (!pausedMidRun || month >= 12) setMonth(1);
    setPausedMidRun(false);
    setPlaying(true);
  };

  return (
    <section className="screen">
      <div className="field-hero-banner">
        <div className="field-hero-top">
          <div className="field-hero-copy">
            <h1>{t('field.title')}</h1>
            <p className="value-line">{t('field.value')}</p>
            <div className="btn-row">
              <button type="button" className="btn btn-dark-outline btn-small" onClick={tour.start}>
                <NavigationArrow size={17} aria-hidden /> {t('tour.start')}
              </button>
              {pin && (
                <Link to="/overview" className="btn btn-accent btn-small">
                  {t('nav.overview')} <ArrowRight size={16} aria-hidden />
                </Link>
              )}
            </div>
          </div>
          <div className="field-hero-visual">
            <HeroGlobe />
          </div>
        </div>

        <ol className="steps" aria-label={t('field.stepsLabel')}>
          {[MapPin, Farm, Scales].map((I, i) => (
            <li key={i} className={i === 0 ? 'is-current' : ''} aria-current={i === 0 ? 'step' : undefined}>
              <Link to={STEP_LINKS[i]!} className="step-link">
                <span className="step-num">{i + 1}</span>
                <I size={18} aria-hidden />
                <span>{t('field.steps.' + i)}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>

      <div className="field-workspace">
        <div className="card field-map-card field-map-wrap">
          <div className="field-map-toolbar">
            <div className="segmented map-switch" role="group" aria-label={t('map.layerLabel')}>
              {(['true', 'ndvi'] as const).map((l) => (
                <button key={l} type="button" aria-pressed={(l === 'ndvi') === showNdvi} onClick={() => setLayer(l)}>
                  {t('map.layer.' + l)}
                </button>
              ))}
            </div>
            <span className="small">{t('field.tapHint')}</span>
          </div>

          {showNdvi && (
            <div className="ndvi-panel">
              <NdviPlayButton playing={playing} waiting={!tilesIn} reduceMotion={reduceMotion} onPress={onPlayPress} />
              <MonthSlider
                month={month}
                year={year}
                compositeDate={compositeDate}
                onChange={(m) => {
                  setPlaying(false);
                  setPausedMidRun(false);
                  setMonth(m);
                }}
              />
              <NdviLegend />
            </div>
          )}

          {ndviFailed && layer === 'ndvi' && <p className="small form-error" role="status">{t('map.ndviFailed')}</p>}

          <Suspense fallback={<div className="field-map map-loading">{t('field.mapLoading')}</div>}>
            <FieldMap
              pin={pin}
              onPick={pickOnMap}
              layer={showNdvi ? 'ndvi' : 'true'}
              ndviDate={compositeDate}
              onNdviError={() => setNdviFailed(true)}
              onIdle={setIdleDate}
            />
          </Suspense>
        </div>

        <div className="field-controls">
          <div className={'card pin-status-card' + (pin ? ' is-pinned' : '')} aria-live="polite">
            {pin ? (
              <>
                <p className="pin-status">
                  <CheckCircle size={22} weight="fill" aria-hidden />
                  <strong>{t('field.pinned')}</strong>
                  <span className="small">({t('field.source.' + pin.source)})</span>
                </p>
                <p className="mono pin-coords">
                  {pin.lat.toFixed(4)}, {pin.lon.toFixed(4)}
                  {pin.label ? ' · ' + pin.label : ''}
                </p>
                {pin.accuracyM !== undefined && <p className="small">{t('field.accuracy', { m: pin.accuracyM })}</p>}
                <div className="btn-row">
                  <Link to="/farm" className="btn btn-primary btn-small">
                    {t('next.label', { screen: t('nav.farm') })} <ArrowRight size={16} aria-hidden />
                  </Link>
                  <Link to="/overview" className="btn btn-secondary btn-small">
                    {t('nav.overview')}
                  </Link>
                </div>
              </>
            ) : (
              <>
                <p className="pin-status">
                  <MapPin size={20} aria-hidden />
                  <strong>{t('field.noPin')}</strong>
                </p>
                <p className="small" style={{ marginBottom: 0 }}>
                  {t('field.tapHint')}
                </p>
              </>
            )}
          </div>

          <div className="card field-picker-card">
            <button
              className="btn btn-primary btn-block"
              onClick={() => void locate()}
              disabled={status === 'locating'}
            >
              <Crosshair size={20} aria-hidden />
              {status === 'locating' ? t('field.locating') : t('field.useGps')}
            </button>
            {gpsError && <ErrorText>{t('field.gpsError.' + gpsError)}</ErrorText>}

            <div className="divider-label">Try a demo farm</div>
            <div className="demo-grid">
              <button type="button" className="demo-btn" onClick={useDemoField}>
                <span className="demo-btn-head">
                  <Flask size={16} weight="duotone" aria-hidden />
                  Tando Jam, Sindh
                </span>
                <span className="demo-btn-sub">Full NASA case-study layers</span>
              </button>
              <button type="button" className="demo-btn btn-demo2" onClick={useDemoPunjab}>
                <span className="demo-btn-head">
                  <Flask size={16} weight="duotone" aria-hidden />
                  Faisalabad, Punjab
                </span>
                <span className="demo-btn-sub">Live NASA POWER data</span>
              </button>
            </div>

            <div className="divider-label">Or search a location</div>
            <PlaceSearch />

            <details className="manual">
              <summary>{t('field.manualTitle')}</summary>
              <CoordinateForm key={pin ? pin.lat + ',' + pin.lon : 'none'} initial={pin} onSubmit={enterManually} />
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}
