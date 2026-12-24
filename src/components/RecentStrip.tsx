import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { c, font, fs, radius, space } from '../theme';
import { formatNumber } from '../utils/formatNumber';
import { getAvgDamageColor, getAvgPlacementColor, getKdColor, isKnownLegend } from '../utils/helpers';
import { hasUsableMatchStats, type MatchHistory } from '../utils/match';
import { recentStripLayout } from '../utils/recentStrip';
import PlacementCell from './PlacementCell';

const RECENT_COUNT = 20;
const COLUMNS = 10;

function placement(match: MatchHistory): number | null {
    const place = parseInt(String(match.placement), 10);
    return Number.isFinite(place) && place > 0 ? place : null;
}

function Bars({ values, color }: { values: number[]; color: string }) {
    const max = Math.max(1, ...values);
    return (
        <div aria-hidden style={{
            display: 'grid', gridTemplateColumns: `repeat(${RECENT_COUNT}, 1fr)`,
            alignItems: 'end', gap: space[1], height: '55%', flex: 1, opacity: 0.55,
        }}>
            {values.map((value, i) => (
                <div key={i} style={{ height: `${100 * value / max}%`, background: color }} />
            ))}
        </div>
    );
}

interface RecentStripProps {
    history: MatchHistory[];
}

export default function RecentStrip({ history }: RecentStripProps) {
    const { t } = useTranslation();
    const games = useMemo(() => history
        .filter(m => isKnownLegend(m.legend) && hasUsableMatchStats(m))
        .slice(0, RECENT_COUNT), [history]);
    const root = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    const count = games.length;
    useLayoutEffect(() => {
        const el = root.current;
        if (!el) return;
        const measure = () => setWidth(el.getBoundingClientRect().width);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, [count]);

    const { cell, gap, groupGap, summaryWidth, summary, bars } = recentStripLayout(width);
    const height = Math.round(cell * 2 + gap);
    if (!count) return null;

    const isBelow = summary === 'below';
    const isRow = summary === 'row' || isBelow;
    const places = games.map(m => placement(m) ?? 20);
    const damage = games.map(m => m.damage ?? 0);
    const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / count;
    const avgPlacement = average(places).toFixed(1);
    const avgDamage = Math.round(average(damage));
    const kills = games.reduce((total, m) => total + (m.kills ?? 0), 0);
    const deaths = games.reduce((total, m) => total + m.deaths, 0);
    const kd = (kills / Math.max(1, deaths)).toFixed(2);
    const stats = [
        { label: t('sidebarStats.avgPlacement'), value: `#${avgPlacement}`, color: getAvgPlacementColor(avgPlacement),
            values: places.map(place => Math.max(0, 21 - place)) },
        { label: t('statistics.legends.kd', { defaultValue: 'K/D' }), value: kd, color: getKdColor(kd),
            values: bars ? games.map(m => (m.kills ?? 0) / Math.max(1, m.deaths)) : [] },
        { label: t('sidebarStats.avgDamageShort', { defaultValue: t('sidebarStats.avgDamage') }),
            value: formatNumber(avgDamage), color: getAvgDamageColor(avgDamage), values: damage },
    ];
    const valueSize = isRow ? ((summaryWidth - 12) / stats.length <= 170 ? fs.titleLg : fs.heading) : fs.title;

    return (
        <div data-recent-strip ref={root} style={{
            display: 'flex', flexDirection: isBelow ? 'column' : 'row', width: '100%', boxSizing: 'border-box', padding: space[6],
            background: c.bgCard, border: `1px solid ${c.border}`, borderRadius: radius.xl,
            fontVariantNumeric: 'tabular-nums', gap: space[3],
        }}>
            <div style={{
                display: 'grid', gridTemplateColumns: `repeat(${COLUMNS}, ${cell}px)`,
                gap, marginRight: isBelow ? 0 : `calc(${groupGap}px - ${space[3]})`,
            }}>
                {Array.from({ length: RECENT_COUNT }, (_, i) => {
                    const game = games[i];
                    const place = game ? placement(game) : null;
                    return (
                        <PlacementCell key={i} place={place} size={cell}
                            title={game ? t('sidebarStats.placementBlockTip', {
                                n: i + 1, place: place ?? '-', kills: game.kills ?? 0,
                                damage: formatNumber(game.damage ?? 0),
                                defaultValue: '{{n}} games ago - #{{place}} - {{kills}} kills - {{damage}} dmg',
                            }) : undefined}
                        />
                    );
                })}
            </div>
            <div style={{ display: 'flex', flexDirection: isRow ? 'row' : 'column', gap: isRow ? space[3] : 0,
                width: Math.max(0, summaryWidth), height: isBelow ? undefined : height, background: isRow ? undefined : c.bgWell, borderRadius: radius.md }}>
                {stats.map(({ label, value, color, values }) => (
                    <div key={label} style={{
                        display: 'flex', flex: 1, minWidth: 0, alignItems: 'center',
                        paddingInline: space[4], borderRadius: radius.md, background: c.bgWell,
                    }}>
                        <div style={{
                            display: 'flex', flexDirection: isRow ? 'column' : 'row', alignItems: 'center',
                            lineHeight: isRow ? undefined : 1, justifyContent: 'space-between', width: bars ? 92 : '100%', whiteSpace: 'nowrap',
                        }}>
                            <span style={{ color: c.textMuted, fontSize: fs.label }}>{label}</span>
                            <span style={{ color, fontFamily: font.num, fontSize: valueSize, fontWeight: 700 }}>{value}</span>
                        </div>
                        {bars && <Bars values={values} color={color} />}
                    </div>
                ))}
            </div>
        </div>
    );
}
