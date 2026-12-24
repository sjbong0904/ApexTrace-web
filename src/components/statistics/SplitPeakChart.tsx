import { useTranslation } from 'react-i18next';
import { rankLabel } from '../../utils/displayNames';
import { getRankTierColorFromRp, getRankTierNameFromRp } from '../../utils/helpers';
import type { SplitPeakPoint } from '../../utils/splitPeaks';

const BASELINE = 82;
const PLOT_HEIGHT = 52;

export default function SplitPeakChart({ points }: { points: SplitPeakPoint[] }) {
    const { t } = useTranslation();
    if (points.length < 2) return null;

    const scores = points.map(point => point.rankScore);
    const low = Math.min(...scores);
    const range = Math.max(...scores) - low || 1;
    const plot = points.map(({ seasonId, season, split, rankScore }, index) => ({
        seasonId,
        season: t('statsUi.peaks.season', { n: season }),
        split: t('statsUi.peaks.split', { n: split }),
        score: rankScore,
        x: (index + 0.5) / points.length * 100,
        y: BASELINE - (rankScore - low) / range * PLOT_HEIGHT,
    }));

    return (
        <section className="ov-card ov-peaks">
            <div className="ov-row">
                <h4>{t('statsUi.peaks.title')}</h4>
                <span>{t('statsUi.peaks.hint')}</span>
            </div>
            <div className="ov-plot">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <polyline points={plot.map(({ x, y }) => `${x},${y}`).join(' ')} fill="none"
                        stroke="var(--color-text-muted)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                </svg>
                {plot.map(({ seasonId, season, split, score, x, y }) => {
                    const tier = rankLabel(t, getRankTierNameFromRp(score));
                    const rp = t('statistics.overview.rankProgressTooltipRp', { score });
                    return (
                        <span key={seasonId} className="ov-point" title={[season, split, tier, rp].join(' - ')}
                            style={{ left: `${x}%`, top: `${y}%`, color: getRankTierColorFromRp(score) }}>
                            <b>{score}</b><i />
                        </span>
                    );
                })}
            </div>
            <div className="ov-ticks">
                {plot.map(({ seasonId, season, split }) => (
                    <span key={seasonId}>{season}<small>{split}</small></span>
                ))}
            </div>
        </section>
    );
}
