import React, { useState, useMemo } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
import ChartContainer from '../ChartContainer';
import { legendLabel, mapLabel } from '../../utils/displayNames';
import { formatNumber } from '../../utils/formatNumber';
import { useTranslation } from 'react-i18next';
import { getAvgPlacementColor, getKdColor, getKadColor, getAvgDamageColor } from '../../utils/helpers';
import { formatDuration, getMatchPlacement, calculateStats } from '../../utils/statsAggregation';
import { type MatchWithMeta, getMatchSurvivalSec, computeOverviewAnalytics } from '../../utils/statsScoring';
import { fs, fsPx, space, radius, CHART_COLORS } from '../../theme';

type RadarAxisKey = 'combat' | 'damage' | 'macro' | 'team' | 'peak';

const RADAR_OUTER_RADIUS_RATIO = 0.78;

const polarPointFromTopCw = (cx: number, cy: number, r: number, degFromTopCw: number) => {
    const rad = (degFromTopCw * Math.PI) / 180;
    return {
        x: cx + r * Math.sin(rad),
        y: cy - r * Math.cos(rad),
    };
};

const buildRadarWedgePath = (cx: number, cy: number, r: number, index: number, count: number) => {
    const slice = 360 / count;
    const startDeg = (index - 0.5) * slice;
    const endDeg = (index + 0.5) * slice;
    const start = polarPointFromTopCw(cx, cy, r, startDeg);
    const end = polarPointFromTopCw(cx, cy, r, endDeg);
    return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 0 1 ${end.x} ${end.y} Z`;
};

const getMatchSurvivalLabel = (m: MatchWithMeta): string | null => {
    const sec = getMatchSurvivalSec(m);
    if (sec <= 0) return null;
    return formatDuration(sec * 1000);
};

const RadarTooltipRow = ({ label, value, color }: { label: string; value: React.ReactNode; color?: string }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: space[6], fontSize: fs.label, lineHeight: 1.45 }}>
        <span style={{ color: 'var(--color-text-muted)' }}>{label}</span>
        <span style={{ color: color ?? 'var(--color-text-primary)', fontWeight: 600, textAlign: 'right' }}>{value}</span>
    </div>
);

const OverviewRadarChart = ({
    radarData,
    stats,
    radarScores,
    bestPeakMatch,
}: {
    radarData: Array<{ subject: string; A: number; fullMark: number; key: RadarAxisKey }>;
    stats: NonNullable<ReturnType<typeof calculateStats>>;
    radarScores: ReturnType<typeof computeOverviewAnalytics>['radarScores'];
    bestPeakMatch: MatchWithMeta | null;
}) => {
    const { t } = useTranslation();
    const [chartSize, setChartSize] = useState({ w: 0, h: 0 });
    const [hoveredKey, setHoveredKey] = useState<RadarAxisKey | null>(null);
    const hoverSubject = hoveredKey ? radarData.find(d => d.key === hoveredKey)?.subject : null;

    const wedgeLayers = useMemo(() => {
        if (chartSize.w <= 0 || chartSize.h <= 0) return [];
        const cx = chartSize.w / 2;
        const cy = chartSize.h / 2;
        const outerR = (Math.min(chartSize.w, chartSize.h) / 2) * RADAR_OUTER_RADIUS_RATIO;
        return radarData.map((entry, index) => ({
            key: entry.key,
            path: buildRadarWedgePath(cx, cy, outerR, index, radarData.length),
        }));
    }, [chartSize, radarData]);

    const renderAngleAxisTick = (props: {
        x?: string | number;
        y?: string | number;
        payload?: { value: string };
        textAnchor?: 'inherit' | 'end' | 'start' | 'middle';
    }) => {
        const x = Number(props.x ?? 0);
        const y = Number(props.y ?? 0);
        const { payload } = props;
        const labelWidth = (payload?.value?.length ?? 0) * fsPx.label;
        const inset = Math.min(labelWidth / 2 + 2, chartSize.w / 2);
        const point = radarData.find(d => d.subject === payload?.value);
        const isHovered = point?.key != null && point.key === hoveredKey;
        return (
            <text
                x={Math.max(inset, Math.min(x, chartSize.w - inset))}
                y={y}
                textAnchor="middle"
                fill={isHovered ? 'var(--color-accent)' : 'var(--color-text-dim)'}
                fontSize={fsPx.label}
                fontWeight={600}
            >
                {payload?.value}
            </text>
        );
    };

    const tooltipBody = useMemo(() => {
        if (!hoveredKey) return null;
        const score = Math.round(radarScores[hoveredKey]);
        const title = hoverSubject ?? '';
        const rows: React.ReactNode[] = [];

        const header = (
            <div key="header" style={{ marginBottom: '6px', paddingBottom: '6px', borderBottom: '1px solid var(--color-border)' }}>
                <div style={{ fontSize: fs.bodySm, fontWeight: 700, color: 'var(--color-accent)' }}>{title}</div>
                <div style={{ fontSize: fs.caption, color: 'var(--color-text-muted)', marginTop: '2px' }}>
                    {t('statistics.overview.radarTooltipScore', { score })}
                </div>
            </div>
        );

        switch (hoveredKey) {
            case 'combat':
                rows.push(
                    <RadarTooltipRow key="kd" label={t('statistics.legends.kd')} value={stats.kd} color={getKdColor(stats.kd)} />,
                    <RadarTooltipRow key="kad" label={t('statistics.weapons.kad')} value={stats.kda} color={getKadColor(stats.kda)} />,
                );
                break;
            case 'damage':
                rows.push(
                    <RadarTooltipRow key="avg" label={t('statistics.maps.avgDamage')} value={formatNumber(stats.avgDamage)} color={getAvgDamageColor(stats.avgDamage)} />,
                    <div key="total" style={{ fontSize: fs.caption, color: 'var(--color-text-faint)', marginTop: '2px' }}>
                        {t('statistics.overview.totalDamage', { count: stats.totalDamage })}
                    </div>,
                );
                break;
            case 'macro':
                rows.push(
                    <RadarTooltipRow key="place" label={t('statistics.common.avgPlacementShort')} value={`#${stats.avgPlacement}`} color={getAvgPlacementColor(stats.avgPlacement)} />,
                    <RadarTooltipRow key="time" label={t('statistics.maps.avgSurvival')} value={stats.avgTime} color="var(--color-text-primary)" />,
                );
                break;
            case 'team':
                rows.push(
                    <RadarTooltipRow key="contrib" label={t('statistics.overview.killContributeShort')} value={stats.lograte === null ? t('statistics.common.na') : `${stats.lograte}%`} color="var(--color-text-primary)" />,
                    <RadarTooltipRow key="kills" label={t('statistics.legends.totalKills')} value={stats.kills} color="var(--color-danger)" />,
                    <RadarTooltipRow key="ast" label={t('statistics.overview.radarTooltipCombatAssists')} value={stats.assists} />,
                );
                break;
            case 'peak':
                if (bestPeakMatch) {
                    const peakLegend = bestPeakMatch.legend ? legendLabel(t, bestPeakMatch.legend) : '-';
                    const peakMap = bestPeakMatch.map ? mapLabel(t, bestPeakMatch.map) : null;
                    const survival = getMatchSurvivalLabel(bestPeakMatch);
                    rows.push(
                        <RadarTooltipRow key="kills" label={t('statistics.overview.chartKills')} value={bestPeakMatch.kills ?? 0} color="var(--color-danger)" />,
                        <RadarTooltipRow key="place" label={t('statistics.overview.chartPlacement')} value={`#${getMatchPlacement(bestPeakMatch)}`} color={getAvgPlacementColor(getMatchPlacement(bestPeakMatch))} />,
                        <RadarTooltipRow key="dmg" label={t('statistics.overview.chartDamage')} value={formatNumber(bestPeakMatch.damage ?? 0)} color={CHART_COLORS.damage} />,
                        <RadarTooltipRow key="legend" label={t('statistics.maps.legendColumn')} value={peakLegend} />,
                        peakMap ? <RadarTooltipRow key="map" label={t('statistics.overview.radarTooltipCarryMap')} value={peakMap} /> : null,
                        survival ? <RadarTooltipRow key="surv" label={t('statistics.maps.avgSurvival')} value={survival} /> : null,
                    );
                } else {
                    rows.push(
                        <div key="empty" style={{ fontSize: fs.label, color: 'var(--color-text-faint)' }}>
                            {t('statistics.overview.radarTooltipCarryNoData')}
                        </div>,
                    );
                }
                break;
        }

        return (
            <>
                {header}
                {rows.filter(Boolean)}
            </>
        );
    }, [hoveredKey, hoverSubject, radarScores, stats, bestPeakMatch, t]);

    return (
        <>
            {hoveredKey && (
                <div style={{
                    position: 'absolute',
                    top: 10,
                    left: 12,
                    zIndex: 5,
                    minWidth: '168px',
                    maxWidth: '220px',
                    padding: '10px 12px',
                    borderRadius: radius.md,
                    background: 'rgba(0,0,0,0.85)',
                    border: '1px solid var(--color-border)',
                    backdropFilter: 'blur(6px)',
                    pointerEvents: 'none',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                }}>
                    {tooltipBody}
                </div>
            )}
            <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            <ChartContainer
                height="100%"
                minHeight={236}
                style={{ width: '100%', height: '100%' }}
                onSizeChange={({ width, height }) => setChartSize({ w: width, h: height })}
            >
                    <RadarChart
                        cx="50%"
                        cy="50%"
                        outerRadius="78%"
                        data={radarData}
                        onClick={() => {}}
                    >
                        <PolarGrid stroke="var(--color-border-light)" />
                        <PolarAngleAxis dataKey="subject" tick={renderAngleAxisTick} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar
                            name={t('statistics.overview.analytics')}
                            dataKey="A"
                            stroke="var(--color-accent)"
                            strokeWidth={2}
                            fill="var(--color-accent)"
                            fillOpacity={0.26}
                            isAnimationActive={false}
                            dot={false}
                        />
                    </RadarChart>
            </ChartContainer>
                {wedgeLayers.length > 0 && (
                    <svg
                        viewBox={`0 0 ${chartSize.w} ${chartSize.h}`}
                        style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            pointerEvents: 'none',
                        }}
                        aria-hidden
                    >
                        <g style={{ pointerEvents: 'all' }}>
                            {wedgeLayers.map(wedge => (
                                <path
                                    key={wedge.key}
                                    d={wedge.path}
                                    fill="transparent"
                                    stroke="none"
                                    style={{ cursor: 'default' }}
                                    onMouseEnter={() => setHoveredKey(wedge.key)}
                                    onMouseLeave={() => setHoveredKey(null)}
                                />
                            ))}
                        </g>
                    </svg>
                )}
            </div>
        </>
    );
};

export default OverviewRadarChart;
