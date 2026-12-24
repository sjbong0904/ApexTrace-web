import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { radius } from '../../theme';
import { legendLabel, mapLabel, weaponLabel } from '../../utils/displayNames';
import { legendImage, mapThumbnail } from '../../utils/imagePaths';
import { useLocalImage } from '../../utils/imageSource';
import { getWeaponImageUrl } from '../../utils/weaponTheme';
import { hasUsableMatchStats, type MatchHistory, type Season } from '../../utils/match';
import { isKnownLegend, getAvgPlacementColor, getWinRateColor, getKdColor, getKadColor, getAvgDamageColor, getAvgKnocksColor } from '../../utils/helpers';
import { aggregateLegendStatsForMatches, aggregateWeaponStatsForMatches, aggregateMapStatsForMatches, calculateStats } from '../../utils/statsAggregation';
import { hasEnoughGames, pickBest } from '../../utils/statSample';
import { computeOverviewAnalytics } from '../../utils/statsScoring';
import { formatKdNumber, formatWeaponKd, formatWeaponWinRate } from './statsViewUtils';
import StatsHeader from './StatsHeader';
import TypeMark from './TypeMark';
import MatchHighlight from './MatchHighlight';
import OverviewRadarChart from './PlaystyleCard';
import type { AccountStats } from '../../types';
import AccountSeasonCard from './AccountSeasonCard';
import { useSplitPeaks } from '../../hooks/useSplitPeaks';
import { splitPeakPoints } from '../../utils/splitPeaks';
import SplitPeakChart from './SplitPeakChart';
import './overview.css';

type Summary = NonNullable<ReturnType<typeof calculateStats>>;

function SeasonSummary({ stats }: { stats: Summary }) {
    const { t } = useTranslation();
    const na = t('statistics.common.na');
    return (
        <section className="ov-card">
            <div className="ov-strip">
                <div>{t('statistics.legends.matches')}<b>{stats.matches}</b></div>
                <div>{t('statistics.maps.winRate')}<b style={{ color: getWinRateColor(stats.winRate) }}>{stats.winRate}%</b></div>
                <div>{t('statistics.overview.accountTop5')}<b>{stats.top5Rate}%</b></div>
                <div>{t('statistics.common.avgPlacement')}<b style={{ color: getAvgPlacementColor(stats.avgPlacement) }}>#{stats.avgPlacement}</b></div>
                <div>{t('statistics.legends.kd')}<b style={{ color: getKdColor(stats.kd) }}>{stats.kd}</b></div>
                <div>{t('statistics.maps.avgDamage')}<b style={{ color: getAvgDamageColor(stats.avgDamage) }}>{stats.avgDamage}</b></div>
            </div>
            <div className="ov-line">
                <span>{t('statistics.weapons.kad')}<b style={{ color: getKadColor(stats.kda) }}>{stats.kda}</b></span>
                <span>{t('sidebarStats.avgKnocks')}<b style={{ color: stats.avgKnocks != null ? getAvgKnocksColor(stats.avgKnocks) : undefined }}>{stats.avgKnocks ?? na}</b></span>
                <span>{t('matchStats.knockToKill')}<b>{stats.knockToKillRate != null ? `${stats.knockToKillRate}%` : na}</b></span>
                <span>{t('statistics.maps.avgSurvival')}<b>{stats.avgTime}</b></span>
            </div>
        </section>
    );
}

type PickStats = {
    games: number;
    usageLabel?: string;
    qualifyGames?: number;
    winRate: string;
    kd: number | null;
    hasWinRate?: boolean;
    hasKd?: boolean;
};

function BestCard({ kind, id, image, stats }: {
    kind: 'legend' | 'map' | 'weapon';
    id?: string;
    image: string;
    stats?: PickStats | null;
}) {
    const { t } = useTranslation();
    const label = { legend: 'recent.bestLegend', map: 'recent.bestMap', weapon: 'recent.bestWeapon' };
    const name = { legend: legendLabel, map: mapLabel, weapon: weaponLabel };
    const displayName = id ? name[kind](t, id) : undefined;
    const showWinRate = stats != null && hasEnoughGames(stats.qualifyGames ?? stats.games);
    const showKd = stats != null && hasEnoughGames(stats.games);
    return (
        <div className="ov-card ov-pick">
            {image && <span className={`ov-art ov-${kind}`} style={{ backgroundImage: `url("${image}")` }} />}
            <span>{t(label[kind])}</span>
            <h4>
                {id && kind !== 'map' && <TypeMark kind={kind === 'legend' ? 'role' : 'ammo'} id={id} />}
                <span className="ov-pick-name" title={displayName}>{displayName ?? '—'}</span>
            </h4>
            {stats && (
                <dl>
                    <div><dt>{t('statistics.legends.matches')}</dt><dd>{stats.usageLabel ?? stats.games}</dd></div>
                    <div><dt>{t('statistics.legends.winRate')}</dt>
                        <dd style={{ color: getWinRateColor(stats.winRate, { hasValue: showWinRate && stats.hasWinRate }) }}>
                            {!showWinRate ? '—' : kind === 'weapon' ? formatWeaponWinRate(stats.winRate, stats.hasWinRate) : `${stats.winRate}%`}
                        </dd>
                    </div>
                    <div><dt>{t('statistics.legends.kd')}</dt>
                        <dd style={{ color: getKdColor(!showKd || stats.hasKd === false ? null : stats.kd) }}>
                            {!showKd ? '—' : kind === 'weapon' ? formatWeaponKd(stats.kd, stats.hasKd, t('statistics.common.na')) : formatKdNumber(stats.kd ?? 0)}
                        </dd>
                    </div>
                </dl>
            )}
        </div>
    );
}

function ProfileSplitPeaks({ uid, seasons }: { uid: string; seasons: Season[] }) {
    const peaks = useSplitPeaks(uid);
    return <SplitPeakChart points={splitPeakPoints(peaks, seasons)} />;
}

const OverviewView = ({
    data,
    highlightKey,
    showRankProgress,
    profileUid,
    account,
    selectedSeasonId,
    seasons,
    wholeSeason,
}: {
    highlightKey: string;
    data: MatchHistory[];
    showRankProgress: boolean;
    profileUid: string | null;
    account: AccountStats | null;
    selectedSeasonId: number;
    seasons: Season[];
    /** Account (GEP) numbers are whole-season only, so the card shows only with "Season" picked. */
    wholeSeason: boolean;
}) => {
    const { t } = useTranslation();
    const stats = useMemo(() => calculateStats(data), [data]);
    const analytics = useMemo(() => (stats ? computeOverviewAnalytics(stats, data) : null), [stats, data]);
    const bestPicks = useMemo(() => {
        const usable = data.filter((m) => isKnownLegend(m.legend) && hasUsableMatchStats(m));
        // Aggregators already sort by hybrid rankScore (volume × KD with prior), but one huge game can still lead.
        return {
            legend: pickBest(aggregateLegendStatsForMatches(usable)),
            map: pickBest(aggregateMapStatsForMatches(usable)),
            weapon: pickBest(aggregateWeaponStatsForMatches(usable)),
        };
    }, [data]);

    const bestLegendBg = useLocalImage(bestPicks.legend ? legendImage(bestPicks.legend.id) : '');
    const bestMapBg = useLocalImage(bestPicks.map ? mapThumbnail(bestPicks.map.name) : '');
    const { legend, map, weapon } = bestPicks;
    const bestWeaponBg = useLocalImage(weapon ? getWeaponImageUrl(weapon.id) : '');
    const radarData = useMemo(() => {
        if (!analytics) return [];
        const { radarScores } = analytics;
        return [
            { subject: t('statistics.overview.radarCombat'), A: radarScores.combat, fullMark: 100, key: 'combat' as const },
            { subject: t('statistics.overview.radarDamage'), A: radarScores.damage, fullMark: 100, key: 'damage' as const },
            { subject: t('statistics.overview.radarMacro'), A: radarScores.macro, fullMark: 100, key: 'macro' as const },
            { subject: t('statistics.overview.radarTeam'), A: radarScores.team, fullMark: 100, key: 'team' as const },
            { subject: t('statistics.overview.radarPeak'), A: radarScores.peak, fullMark: 100, key: 'peak' as const },
        ];
    }, [analytics, t]);


    return (
        <div className="stats-overview">
            <StatsHeader title={t('statsUi.seasonSummary')} />
            {stats && analytics ? <>
                <SeasonSummary stats={stats} />
                <MatchHighlight key={highlightKey} matches={data} />
                <div className="ov-picks">
                    <section className="ov-card ov-radar">
                        <div className="ov-chart overview-radar-chart">
                            <OverviewRadarChart radarData={radarData} stats={stats}
                                radarScores={analytics.radarScores} bestPeakMatch={analytics.bestPeakMatch} />
                        </div>
                        <div className="ov-scores">
                            {radarData.map(axis => (
                                <div key={axis.key}>
                                    {axis.subject}
                                    <span className="ov-track"><i style={{ width: `${axis.A}%` }} /></span>
                                    <b>{Math.round(axis.A)}</b>
                                </div>
                            ))}
                        </div>
                        <div className="ov-tier">{t('statistics.overview.tier')}<b>{analytics.totalTier}</b>{analytics.totalScore}/100</div>
                    </section>
                    <BestCard kind="legend" id={legend?.id} image={bestLegendBg} stats={legend} />
                    <BestCard kind="map" id={map?.name} image={bestMapBg} stats={map} />
                    <BestCard kind="weapon" id={weapon?.id} image={bestWeaponBg} stats={weapon} />
                </div>
            </> : <div style={{ padding: '60px', textAlign: 'center', color: 'var(--color-text-faint)', border: '2px dashed var(--color-border)', borderRadius: radius.lg }}>
                <h3>{t('statistics.emptyState.title')}</h3>
            </div>}
            {wholeSeason && showRankProgress && account && (
                <AccountSeasonCard account={account} selectedSeasonId={selectedSeasonId} seasons={seasons} />
            )}
            {showRankProgress && profileUid && <ProfileSplitPeaks uid={profileUid} seasons={seasons} />}
        </div>
    );
};

export default OverviewView;
