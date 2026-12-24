import React, { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MatchHistory } from '../utils/match';
import {
    getRankTierColorFromRp,
    getRankTierNameFromRp,
    RANK_TIER_RP_FLOORS,
} from '../utils/helpers';
import { rankLabel } from '../utils/displayNames';
import { formatNumber } from '../utils/formatNumber';
import { RP_RANGES, rpChartSlots, showRpDots, sliceRpRange, tierRuns, type RpRange } from '../utils/rpRange';
import Skeleton from './Skeleton';
import { font, fs, space, radius, c, controlH, segmentedGroup } from '../theme';

interface SidebarStatsProps {
    history: MatchHistory[];
    /** Tighter cards for narrow side-by-side layouts */
    dense?: boolean;
    /** Season picker is on "Season": the RP chart's widest range is labeled Season instead of Split. */
    wholeSeason?: boolean;
    /** No matches yet, so "no ranked games" would be wrong. */
    isLoading?: boolean;
}

const isRankedMatch = (m: MatchHistory): boolean =>
    String((m as { mode?: string }).mode ?? '').toLowerCase().includes('ranked');

const matchKey = (m: MatchHistory): string | undefined => (m as { matchId?: string }).matchId;

type RpPoint = { match: MatchHistory; rp: number };

/** RP after the game: GEP rank_score pinned on the match, else start RP + processed delta. */
const rpAfterMatch = (m: MatchHistory): number | null => {
    const x = m as { rankScore?: unknown; rpChange?: unknown; rpProcessed?: boolean; rank?: { startScore?: unknown } };
    const score = Number(x.rankScore);
    if (x.rankScore != null && Number.isFinite(score) && score > 0) return score;
    const start = Number(x.rank?.startScore);
    const delta = Number(x.rpChange);
    if (x.rpProcessed && Number.isFinite(start) && start > 0 && Number.isFinite(delta)) return start + delta;
    return null;
};

const GRID_STEPS = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000];

/** Axis label outside the plot's right edge. */
const axisLabelStyle: React.CSSProperties = {
    position: 'absolute', left: 'calc(100% + 4px)', top: 0, transform: 'translateY(-50%)',
    fontSize: fs.micro, fontWeight: 600, color: c.textMuted, whiteSpace: 'nowrap',
    fontFamily: font.num, fontVariantNumeric: 'tabular-nums', pointerEvents: 'none',
};

const rankNameOf = (m: MatchHistory): string | null => (m as { rank?: { name?: string } }).rank?.name ?? null;

/** Actual RP per ranked game, oldest → newest; line, dots and tier floors use tier colors. */
const RpChangeChart = ({ games, dense, slots, toggle, isLoading }: { games: RpPoint[]; dense: boolean; slots: number; toggle?: React.ReactNode; isLoading: boolean }) => {
    const { t } = useTranslation();
    const gradientId = useId();
    const dots = showRpDots(slots);
    const values = games.map((g) => g.rp);
    const deltas = games.map((g, i) => {
        const d = Number((g.match as { rpChange?: unknown }).rpChange);
        if (Number.isFinite(d) && (g.match as { rpProcessed?: boolean }).rpProcessed) return d;
        return i > 0 ? g.rp - games[i - 1].rp : null;
    });
    const colors = games.map((g) => getRankTierColorFromRp(g.rp, rankNameOf(g.match)));
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 0;
    const pad = Math.max(40, Math.round((max - min) * 0.15));
    const lo = Math.max(0, min - pad);
    const hi = max + pad;
    const xOf = (i: number) => ((i + 0.5) / slots) * 100;
    const yOf = (rp: number) => 100 - ((rp - lo) / (hi - lo)) * 100;
    const floors = RANK_TIER_RP_FLOORS.filter((f) => f.rp > lo && f.rp < hi);
    // ~4 horizontal grid lines on a round RP step; skip ones that would sit on a tier floor.
    const step = GRID_STEPS.find((s) => s >= (hi - lo) / 4) ?? GRID_STEPS[GRID_STEPS.length - 1];
    // ~14% of plot height ≈ one label line on the short sidebar chart.
    const tooClose = (v: number, other: number) => Math.abs(yOf(v) - yOf(other)) < 14;
    const gridLines: number[] = [];
    for (let v = Math.ceil(lo / step) * step; v < hi; v += step) {
        if (floors.some((f) => tooClose(v, f.rp))) continue;
        gridLines.push(v);
    }
    const latest = games[games.length - 1];
    const net = games.length > 1 ? latest.rp - games[0].rp : 0;
    const fmtDelta = (v: number) => (v > 0 ? `+${formatNumber(v)}` : formatNumber(v));
    const trendTitle = t('sidebarStats.rpTrendTitle', { count: games.length, defaultValue: 'RP: last {{count}} ranked' });

    // Min height keeps a ~100px plot when the row is short (compact profile card).
    return (
        <div style={{ flex: 1, minHeight: dense ? 136 : 140, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {/* Header row: current RP + net change (left), range toggle (right). The "RP: last N ranked"
                caption is the tooltip, since the toggle already says which range is shown. */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: space[4], marginBottom: 6, flexShrink: 0, minWidth: 0 }}>
                {latest ? (
                    <span
                        title={trendTitle}
                        style={{ display: 'inline-flex', gap: space[3], alignItems: 'baseline', minWidth: 0, fontFamily: font.num, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                    >
                        <span style={{ fontSize: fs.label, fontWeight: 'bold', color: colors[colors.length - 1] }}>
                            {formatNumber(latest.rp)} RP
                        </span>
                        {games.length > 1 ? (
                            <span style={{ fontSize: fs.caption, fontWeight: 700, color: net > 0 ? c.compareUp : net < 0 ? c.compareDown : 'var(--color-text-faint)' }}>
                                {fmtDelta(net)}
                            </span>
                        ) : null}
                    </span>
                ) : isLoading ? (
                    <Skeleton width={120} height={14} />
                ) : (
                    <span style={{ fontSize: fs.caption, fontWeight: 600, color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {trendTitle}
                    </span>
                )}
                {toggle}
            </div>
            {isLoading ? (
                <Skeleton height="auto" borderRadius={radius.md} style={{ flex: 1 }} />
            ) : games.length === 0 ? (
                <div style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: fs.label, color: 'var(--color-text-faint)',
                    border: '1px dashed var(--color-border)', borderRadius: radius.md,
                }}>
                    {t('sidebarStats.rpNoRanked', { defaultValue: 'No ranked games with RP yet' })}
                </div>
            ) : (
                <div style={{
                    flex: 1,
                    minHeight: 0,
                    // Right gutter holds the RP axis labels.
                    padding: '10px 40px 10px 6px',
                    borderRadius: radius.md,
                    border: '1px solid var(--color-border)',
                    background: c.bgWell,
                    boxSizing: 'border-box',
                    display: 'flex',
                }}>
                    <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
                        {/* Round-step RP grid. */}
                        {gridLines.map((v) => (
                            <div key={`grid-${v}`} style={{ position: 'absolute', left: 0, right: 0, top: `${yOf(v)}%`, pointerEvents: 'none' }}>
                                <div style={{ borderTop: '1px solid color-mix(in srgb, var(--color-border) 70%, transparent)' }} />
                                <span style={axisLabelStyle}>{formatNumber(v)}</span>
                            </div>
                        ))}
                        {/* Tier floors inside the visible RP range. */}
                        {floors.map((f) => {
                            const color = getRankTierColorFromRp(f.rp);
                            return (
                                <div key={f.key} style={{ position: 'absolute', left: 0, right: 0, top: `${yOf(f.rp)}%`, pointerEvents: 'none' }}>
                                    <div style={{ borderTop: `1px dashed color-mix(in srgb, ${color} 55%, transparent)` }} />
                                    <span style={{
                                        position: 'absolute', left: 2, bottom: 1,
                                        fontSize: fs.micro, fontWeight: 700, color, opacity: 0.85, whiteSpace: 'nowrap',
                                    }}>
                                        {rankLabel(t, f.name)} <span style={{ fontFamily: font.num, fontVariantNumeric: 'tabular-nums' }}>{formatNumber(f.rp)}</span>
                                    </span>
                                </div>
                            );
                        })}
                        <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            aria-hidden
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}
                        >
                            {tierRuns(colors).map(({ from, to, color }, index) => {
                                const id = `${gradientId}-${index}`;
                                const points = values.slice(from, to + 1)
                                    .map((value, i) => `${xOf(from + i)},${yOf(value)}`).join(' ');
                                return (
                                    <g key={id}>
                                        <defs>
                                            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={yOf(max)} y2={100}>
                                                <stop offset="0" style={{ stopColor: color }} stopOpacity={0.42} />
                                                <stop offset="0.55" style={{ stopColor: color }} stopOpacity={0.13} />
                                                <stop offset="1" style={{ stopColor: color }} stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <polygon points={`${points} ${xOf(to)},100 ${xOf(from)},100`} fill={`url(#${id})`} />
                                        <polyline points={points} fill="none" stroke={color} strokeWidth={2.5}
                                            strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                                    </g>
                                );
                            })}
                        </svg>
                        {games.map((g, i) => {
                            const color = colors[i];
                            const d = deltas[i];
                            const tier = rankLabel(t, getRankTierNameFromRp(g.rp, rankNameOf(g.match)));
                            const isLast = i === games.length - 1;
                            return (
                                <div
                                    key={`${matchKey(g.match) ?? i}`}
                                    title={`${tier} - ${formatNumber(g.rp)} RP${d != null ? ` (${fmtDelta(d)})` : ''}`}
                                    style={{
                                        position: 'absolute',
                                        left: `${xOf(i)}%`,
                                        top: `${yOf(g.rp)}%`,
                                        width: isLast ? 16 : 14,
                                        height: isLast ? 16 : 14,
                                        transform: 'translate(-50%, -50%)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'default',
                                    }}
                                >
                                    {/* Long ranges hide the per-game dots; the hover area and tooltip stay. */}
                                    {isLast ? (
                                        <div style={{
                                            width: 16, height: 16, borderRadius: radius.full, boxSizing: 'border-box',
                                            background: c.bgWell, border: `2px solid ${c.accent}`, display: 'grid', placeItems: 'center',
                                        }}>
                                            <div style={{ width: 7, height: 7, borderRadius: radius.full, background: c.textPrimary }} />
                                        </div>
                                    ) : dots ? (
                                        <div style={{ width: 5, height: 5, borderRadius: radius.full, background: color }} />
                                    ) : null}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

const SidebarStats: React.FC<SidebarStatsProps> = ({
    history,
    dense = false,
    wholeSeason = false,
    isLoading = false,
}) => {
    const { t } = useTranslation();
    const [rpRange, setRpRange] = useState<RpRange>(20);
    /** Every ranked game with a known post-game RP in the given history (already split/season-filtered), newest first. */
    const allRpGames = useMemo(
        () => history
            .map((m) => ({ match: m, rp: rpAfterMatch(m) }))
            .filter((p): p is RpPoint => p.rp != null && isRankedMatch(p.match)),
        [history],
    );

    /** Ranked games with a known post-game RP, oldest → newest for the chart. */
    const rpGames = useMemo(
        () => sliceRpRange(allRpGames, rpRange).reverse(),
        [allRpGames, rpRange],
    );

    /** RP range toggle (20 / 50 / split or season), shown on the chart header row. */
    const rangeToggle = allRpGames.length > 0 ? (
                    <div role="group" aria-label="RP" style={{ ...segmentedGroup, height: 'auto' }}>
                        {RP_RANGES.map((r) => {
                            const active = rpRange === r;
                            return (
                                <button
                                    key={String(r)}
                                    type="button"
                                    className="btn-tab"
                                    aria-pressed={rpRange === r}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => setRpRange(r)}
                                    style={{ padding: '2px 10px', minHeight: controlH.xs, display: 'inline-flex', alignItems: 'center', fontSize: fs.caption, fontWeight: 'bold', border: 'none', borderRadius: radius.xs, cursor: 'pointer', background: active ? 'var(--color-bg-card-hover)' : 'transparent', color: active ? 'var(--color-text-primary)' : 'var(--color-text-faint)', whiteSpace: 'nowrap', flexShrink: 0 }}
                                >
                                    {r === 'all'
                                        ? (wholeSeason ? t('seasonPicker.wholeSeason', { defaultValue: 'Season' }) : t('seasonPicker.splitGroup', { defaultValue: 'Split' }))
                                        : String(r)}
                                </button>
                            );
                        })}
                    </div>
            ) : null;

    return (
        <div style={{
            width: '100%',
            height: '100%',
            padding: dense ? '10px 8px' : '12px 12px 10px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
        }}>
            <RpChangeChart games={rpGames} dense={dense} slots={rpChartSlots(rpGames.length, rpRange)} toggle={rangeToggle} isLoading={isLoading} />
        </div>
    );
};

export default SidebarStats;
