import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { AccountStats, Match } from '../types';
import { legendLabel, mapLabel } from '../utils/displayNames';
import { formatNumber } from '../utils/formatNumber';
import type { MatchHistory, Season } from '../utils/match';
import { matchesStatisticsMode } from '../utils/matchMode';
import { parseSeasonNumberFromName } from '../utils/seasonGroups';
import { parseSplitName } from '../utils/splitPeaks';
import { isKnownLegend } from '../utils/helpers';
import { hasEnoughGames, pickBest } from '../utils/statSample';
import { aggregateLegendStatsForMatches, aggregateMapStatsForMatches } from '../utils/statsAggregation';
import PremiumBlurGate, { type PremiumTeaser } from './PremiumBlurGate';
import Skeleton from './Skeleton';
import { space, radius } from '../theme';
import { StatsScopeContext } from './statistics/context';
import OverviewView from './statistics/OverviewView';
import StatsHeader from './statistics/StatsHeader';
import './statistics/statistics.css';

/** Summary strip, then the panels below it. */
const SKELETON_PANEL_HEIGHTS_PX = [120, 260, 200];
/** Stand-in for a locked tab: tall enough for the lock card. */
const LOCKED_TILE_COUNT = 12;
const LOCKED_TILE_HEIGHT_PX = 150;

const SUB_TABS = ['OVERVIEW', 'MAPS', 'LEGENDS', 'WEAPONS', 'TEAMMATES'] as const;
type SubTab = (typeof SUB_TABS)[number];
type LockedTab = Exclude<SubTab, 'OVERVIEW'>;
type StatisticsMode = 'ALL' | 'RANKED' | 'TRIO' | 'DUO';

interface StatisticsTabProps {
    selectedSeasonId: number;
    seasons: Season[];
    profileUid: string | null;
    account: AccountStats | null;
    /** Matches of the selected season / split, every mode, newest first. */
    matches: Match[];
    /** No stored matches yet and the first sync is running. */
    isLoading: boolean;
    /** Shared with the match history filter. */
    mode: StatisticsMode;
    /** Season picker "Whole season": merge every started split of the selected season. */
    wholeSeason: boolean;
}

const StatisticsTab = ({
    selectedSeasonId, seasons, profileUid, account, matches, isLoading, mode, wholeSeason,
}: StatisticsTabProps) => {
    const { t } = useTranslation();
    const [activeSubTab, setActiveSubTab] = useState<SubTab>('OVERVIEW');

    const tabLabels: Record<SubTab, string> = {
        OVERVIEW: t('statistics.tabs.overview'),
        MAPS: t('statistics.tabs.maps'),
        LEGENDS: t('statistics.tabs.legends'),
        WEAPONS: t('statistics.tabs.weapons'),
        TEAMMATES: t('statistics.tabs.teammates'),
    };

    const selectedSeason = seasons.find((s) => s.id === selectedSeasonId);
    const splitName = parseSplitName(selectedSeason?.name);
    const selectedSplitName = splitName
        ? `${t('statsUi.peaks.season', { n: splitName.season })} - ${t('statsUi.peaks.split', { n: splitName.split })}`
        : selectedSeason?.name ?? '';
    const seasonName = wholeSeason
        ? t('statsUi.wholeSeason', { season: parseSeasonNumberFromName(selectedSeason?.name) ?? '' })
        : selectedSplitName;

    const modeMatches = useMemo(
        () => matches.filter((m) => matchesStatisticsMode(m.mode, mode)) as unknown as MatchHistory[],
        [matches, mode],
    );
    const statsHistory = useMemo(() => modeMatches.filter((m) => isKnownLegend(m.legend)), [modeMatches]);

    /** One free row of the player's own data on the locked tab. */
    const teaserOf = (tab: LockedTab): PremiumTeaser | null => {
        if (tab !== 'MAPS' && tab !== 'LEGENDS') return null;
        const top = tab === 'MAPS'
            ? pickBest(aggregateMapStatsForMatches(statsHistory))
            : pickBest(aggregateLegendStatsForMatches(statsHistory));
        if (!top || !hasEnoughGames(top.games)) return null;
        return {
            label: tab === 'MAPS'
                ? t('statistics.premiumLock.bestMap', { defaultValue: 'Your best map' })
                : t('statistics.premiumLock.bestLegend', { defaultValue: 'Your best legend' }),
            name: tab === 'MAPS' ? mapLabel(t, top.name) : legendLabel(t, top.name),
            stats: [
                `${t('statistics.premiumLock.avgDamage', { defaultValue: 'Avg dmg' })} ${formatNumber(top.avgDamage)}`,
                `${t('statistics.premiumLock.avgPlace', { defaultValue: 'Avg place' })} #${top.avgPlacement}`,
                t('statistics.premiumLock.games', { count: top.games, defaultValue: '{{count}} games' }),
            ],
        };
    };

    const lockCopy: Record<LockedTab, { headline: string; bullets: string[] }> = {
        MAPS: {
            headline: t('premiumUi.mapsHeadline', { defaultValue: 'Compare your stats on each map' }),
            bullets: [t('statsUi.lock.mapsB1'), t('statsUi.lock.mapsB2')],
        },
        LEGENDS: {
            headline: t('premiumUi.legendsHeadline', { defaultValue: 'Find out which legend suits you best' }),
            bullets: [
                t('statsUi.lock.legendsB1'),
                t('statistics.premiumLock.legendsB2', { defaultValue: 'Ranked by your own results, not pick rate' }),
            ],
        },
        WEAPONS: {
            headline: t('premiumUi.weaponsHeadline', { defaultValue: 'Which weapon feels best in your hands?' }),
            bullets: [
                t('statsUi.lock.weaponsB1'),
                t('statistics.premiumLock.weaponsB2', { defaultValue: 'Which weapons you die to most' }),
            ],
        },
        TEAMMATES: {
            headline: t('premiumUi.teammatesHeadline', { defaultValue: 'Check the stats to see which teammate you play best with' }),
            bullets: [
                t('statistics.premiumLock.teammatesB1', { defaultValue: 'Placement and win rate with each teammate' }),
                t('statsUi.lock.teammatesB2'),
            ],
        },
    };

    let content: ReactNode;
    if (activeSubTab !== 'OVERVIEW') {
        content = (
            <>
                <StatsHeader title={tabLabels[activeSubTab]} />
                <PremiumBlurGate {...lockCopy[activeSubTab]} teaser={teaserOf(activeSubTab)}>
                    <div className="stats-locked-tiles">
                        {Array.from({ length: LOCKED_TILE_COUNT }, (_, i) => (
                            <Skeleton key={i} height={LOCKED_TILE_HEIGHT_PX} borderRadius={radius.xl} />
                        ))}
                    </div>
                </PremiumBlurGate>
            </>
        );
    } else if (isLoading) {
        content = (
            <>
                <StatsHeader title={tabLabels.OVERVIEW} />
                <div aria-busy aria-label={t('statistics.loadingServerStats', { defaultValue: 'Loading season statistics…' })}
                    style={{ display: 'grid', gap: space[6] }}>
                    {SKELETON_PANEL_HEIGHTS_PX.map((height, i) => <Skeleton key={i} height={height} borderRadius={radius.xl} />)}
                </div>
            </>
        );
    } else {
        content = (
            <OverviewView
                highlightKey={`${profileUid}:${selectedSeasonId}:${wholeSeason}:${mode}`}
                data={statsHistory}
                showRankProgress={mode === 'ALL' || mode === 'RANKED'}
                profileUid={profileUid}
                account={account}
                selectedSeasonId={selectedSeasonId}
                seasons={seasons}
                wholeSeason={wholeSeason}
            />
        );
    }

    return (
        <div className="stats-root">
            <div className="stats-controls">
                <div className="stats-subtab-scroll">
                    <div className="stats-subtabs" role="tablist">
                        {SUB_TABS.map((tab) => (
                            <button
                                key={tab}
                                type="button"
                                role="tab"
                                aria-selected={activeSubTab === tab}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => setActiveSubTab(tab)}
                            >
                                {tabLabels[tab]}
                                {tab !== 'OVERVIEW' && <span className="stats-pro">PRO</span>}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <StatsScopeContext.Provider value={{
                seasonName,
                modeName: mode === 'ALL' ? t('statistics.allBrModes') : t(`statistics.modes.${mode.toLowerCase()}`),
                count: modeMatches.length,
                isLoading,
            }}>
                {content}
            </StatsScopeContext.Provider>
        </div>
    );
};

export default StatisticsTab;
