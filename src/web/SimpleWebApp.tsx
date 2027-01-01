import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FaAngleDoubleUp } from 'react-icons/fa';
import { LuChartLine, LuLink, LuList } from 'react-icons/lu';
import InlineProfileSection from '../components/InlineProfileSection';
import RecentStrip from '../components/RecentStrip';
import StatisticsTab from '../components/StatisticsTab';
import TierTableTab from '../components/TierTableTab';
import PlayerSelectionModal from '../components/PlayerSelectionModal';
import SearchBar from '../components/SearchBar';
import SeasonPicker from '../components/SeasonPicker';
import HomePage from './HomePage';
import MatchCard from './MatchCard';
import PremiumPage from './PremiumPage';
import { MatchListEmpty, MatchListSkeleton, MatchPager } from './MatchList';
import { navigateTo, parseRoute, routeToHash } from './routes';
import SiteFooter from './SiteFooter';
import { SiteNavEnd, SiteNavMenu } from './SiteNav';
import './playerShell.css';
import { rangesFor, useRecentMatches, useSeasonMatches } from '../hooks/useSeasonMatches';
import { CONTENT_MAX_WIDTH, NARROW_LAYOUT_WIDTH } from '../hooks/useWindowAutoResize';
import { loadMatchDetail } from '../storage/matchStore';
import { segmentedGroup, space } from '../theme';
import type { AccountStats, Match } from '../types';
import type { MatchHistory } from '../utils/match';
import { legendId } from '../utils/gameIds';
import { matchesHistoryTab, type HistoryTab } from '../utils/matchMode';
import { resolveCurrentSeasonId } from '../utils/seasons';
import { useSeasonsWithData } from '../utils/seasonAvailability';
import { readWholeSeason, storeWholeSeason } from '../utils/seasonGroups';
import {
    fetchPlayerProfile,
    fetchSeasons,
    searchCandidates,
    type PlayerProfile,
    type SearchCandidate,
    type SeasonConfig,
} from './api';
import {
    clearRecentSearches,
    loadRecentSearches,
    pushRecentSearch,
    removeRecentSearch,
    type RecentSearchProfile,
} from '../utils/recentSearches';
import WebAdRail, { WEB_ADS_MIN_VIEWPORT } from './WebAdRail';

type MainTab = 'DASHBOARD' | 'STATISTICS' | 'TIER_TABLE' | 'PREMIUM';

const WEB_NAV_TABS = ['DASHBOARD', 'STATISTICS'] as const;
const MATCHES_PER_PAGE = 20;
/** Phone breakpoint, same as the 640px media query in playerShell.css. */
const PHONE_LAYOUT_MAX_WIDTH = 640;
/** Page padding, and the room under the list that keeps the last card clear of the collapse button. */
const PAGE_PADDING_PX = 30;
const NARROW_PAGE_PADDING_PX = 16;
const COLLAPSE_ALL_CLEARANCE_PX = 68;
const CORE_TABS = ['BR', 'RANKED', 'TRIO', 'DUO'] as const satisfies readonly HistoryTab[];
const HISTORY_TABS = [...CORE_TABS, 'EVENT'] as const;

const FALLBACK_SEASONS: SeasonConfig[] = [
    { id: 1, name: 'Season 32 : Split 1', startTime: new Date('2027-02-09T18:00:00Z').getTime(), endTime: null },
    { id: 0, name: 'Season 31 : Split 2', startTime: new Date('2026-12-15T18:00:00Z').getTime(), endTime: new Date('2027-02-09T18:00:00Z').getTime() },
];

type WebUser = {
    uid: string | null;
    name: string;
    level: number;
    prestige: number;
    rankName: string;
    rankScore: number;
    legend: string | null;
    role?: string;
    currentXp: number | null;
    neededXp: number | null;
    isLevelUnknown: boolean;
    isRankUnknown: boolean;
    account: AccountStats | null;
};

const emptyUser = (name: string): WebUser => ({
    uid: null,
    name,
    level: 0,
    prestige: 0,
    rankName: '-',
    rankScore: 0,
    legend: null,
    currentXp: null,
    neededXp: null,
    isLevelUnknown: true,
    isRankUnknown: true,
    account: null,
});

const toWebUser = (candidate: SearchCandidate, profile: PlayerProfile | null): WebUser => {
    const level = profile?.level ?? candidate.level;
    const rankName = profile?.rankName || candidate.rankName;
    const rankScore = profile?.rankScore ?? candidate.rankScore;
    return {
        uid: profile?.uid ?? candidate.uid,
        name: profile?.name || candidate.name,
        level: level ?? 0,
        prestige: profile?.prestige ?? 0,
        rankName: rankName || 'Unranked',
        rankScore: rankScore ?? 0,
        legend: profile?.legend === undefined ? legendId(candidate.legend) : profile.legend,
        role: profile?.role,
        currentXp: profile?.currentXp ?? null,
        neededXp: profile?.neededXp ?? null,
        isLevelUnknown: level == null,
        isRankUnknown: rankName == null && rankScore == null,
        account: profile?.account ?? null,
    };
};

export default function SimpleWebApp() {
    const { t } = useTranslation();
    const mainScrollRef = useRef<HTMLDivElement>(null);

    const [seasons, setSeasons] = useState<SeasonConfig[]>(FALLBACK_SEASONS);
    const [user, setUser] = useState<WebUser>(() => emptyUser('Player'));
    const [seasonIds, setSeasonIds] = useState<ReadonlySet<number> | null>(null);
    /** Downloaded details of the viewed player's opened matches, by match id. */
    const [openedDetails, setOpenedDetails] = useState<ReadonlyMap<string, Match>>(new Map());
    const [hasSeasons, setHasSeasons] = useState(false);
    const [refreshToken, setRefreshToken] = useState(0);
    const [selectedSeasonId, setSelectedSeasonId] = useState<number>(
        () => resolveCurrentSeasonId(FALLBACK_SEASONS) ?? FALLBACK_SEASONS[0].id,
    );
    const [wholeSeason, setWholeSeason] = useState<boolean>(readWholeSeason);
    const [mainTab, setMainTab] = useState<MainTab>(() => {
        const { view } = parseRoute(window.location.hash);
        if (view === 'tierTable') return 'TIER_TABLE';
        return view === 'premium' ? 'PREMIUM' : 'DASHBOARD';
    });
    const loadedUidRef = useRef<string | null>(null);
    const mainTabRef = useRef(mainTab);
    const [activeTab, setActiveTab] = useState<HistoryTab>('BR');
    const [currentPage, setCurrentPage] = useState(1);
    const [expandedMatchIds, setExpandedMatchIds] = useState<string[]>([]);
    const [loadingDetailMatchId, setLoadingDetailMatchId] = useState<string | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [isProfileLoading, setIsProfileLoading] = useState(false);
    /** Name of the player on the way; null while the shown player stays (also during a refresh). */
    const [openingName, setOpeningName] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState('');
    const [candidates, setCandidates] = useState<SearchCandidate[]>([]);
    const [searchResetKey, setSearchResetKey] = useState(0);
    const [copied, setCopied] = useState(false);
    const [recentSearches, setRecentSearches] = useState<RecentSearchProfile[]>(() => loadRecentSearches('web'));
    const [windowWidth, setWindowWidth] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth : 1680,
    );
    const isNarrowLayout = windowWidth < NARROW_LAYOUT_WIDTH;
    /** Phones (matches the 640px breakpoint in playerShell.css). */
    const isPhoneLayout = windowWidth <= PHONE_LAYOUT_MAX_WIDTH;
    const showSideAds = windowWidth >= WEB_ADS_MIN_VIEWPORT;

    /** Dropdown seasons: only those where the viewed player has stored matches (+ the current season). */
    const pickerSeasons = useSeasonsWithData(seasonIds, seasons);
    useEffect(() => {
        if (pickerSeasons.some((s) => s.id === selectedSeasonId)) return;
        const next = resolveCurrentSeasonId(pickerSeasons);
        if (next != null) setSelectedSeasonId(next);
    }, [pickerSeasons, selectedSeasonId]);

    useEffect(() => {
        const onResize = () => setWindowWidth(window.innerWidth);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        void (async () => {
            try {
                const seasonList = await fetchSeasons();
                if (!seasonList.length) return;
                setSeasons(seasonList);
                const currentId = resolveCurrentSeasonId(seasonList);
                if (currentId != null) setSelectedSeasonId(currentId);
            } catch (error) {
                console.warn('Using built-in seasons', error);
            } finally {
                setHasSeasons(true);
            }
        })();
    }, []);

    // Wait for the season list: the built-in one can ask for a wrong range.
    const matchRanges = useMemo(
        () => (hasSeasons ? rangesFor(seasons, selectedSeasonId, wholeSeason) : []),
        [hasSeasons, seasons, selectedSeasonId, wholeSeason],
    );
    const { matches: seasonMatches, eventMatches, isLoading: isSeasonLoading } = useSeasonMatches(user.uid, matchRanges, refreshToken);
    const recentMatches = useRecentMatches(user.uid, seasonMatches);

    useEffect(() => {
        setUser((prev) => (prev.uid ? prev : emptyUser(t('search.defaultName'))));
    }, [t]);

    const showProfile = (candidate: SearchCandidate, profile: PlayerProfile | null) => {
        const next = toWebUser(candidate, profile);
        setUser(next);
        setSeasonIds(profile ? new Set(profile.seasonIds) : null);
        setRecentSearches(pushRecentSearch('web', {
            uid: next.uid ?? candidate.uid,
            name: next.name,
            rankName: next.rankName,
            rankScore: next.rankScore,
            level: next.level,
            prestige: next.prestige,
            legend: next.legend ?? '',
        }));
    };

    /** The server answered with its stored copy; replace it once the ALS lookup is done. */
    const refreshProfile = async (candidate: SearchCandidate, uid: string) => {
        try {
            const profile = await fetchPlayerProfile(uid, false);
            if (profile && loadedUidRef.current === uid) showProfile(candidate, profile);
        } catch (error) {
            console.warn('Profile refresh failed, keeping the stored copy', error);
        }
    };

    const loadPlayer = async (candidate: SearchCandidate, updateHash = true, tab: 'DASHBOARD' | 'STATISTICS' = 'DASHBOARD') => {
        setIsProfileLoading(true);
        // A name taken from the URL is only the uid.
        if (candidate.uid !== loadedUidRef.current) setOpeningName(candidate.name === candidate.uid ? '' : candidate.name);
        setStatusMessage('');
        setExpandedMatchIds([]);
        setCurrentPage(1);
        setMainTab(tab);
        try {
            const profile = await fetchPlayerProfile(candidate.uid, true);
            const uid = profile?.uid ?? candidate.uid;
            if (loadedUidRef.current !== uid) setOpenedDetails(new Map());
            loadedUidRef.current = uid;
            showProfile(candidate, profile);
            setCandidates([]);
            // A linked platform id in the URL is replaced by the main uid it resolved to.
            if (updateHash || uid !== candidate.uid) {
                navigateTo({ view: tab === 'STATISTICS' ? 'statistics' : 'history', uid }, updateHash ? 'push' : 'replace');
            }
            if (profile?.isPending) void refreshProfile(candidate, uid);
        } catch {
            setStatusMessage(t('search.failedToLoad'));
        } finally {
            setIsProfileLoading(false);
            setOpeningName(null);
            setIsSearching(false);
        }
    };

    const handleSearch = async (query: string) => {
        const trimmed = query.trim();
        if (!trimmed) return;

        setIsSearching(true);
        setStatusMessage('');
        setCandidates([]);
        try {
            const found = await searchCandidates(trimmed);
            if (found.length === 0) {
                setStatusMessage(t('search.notFoundExact'));
                return;
            }
            if (found.length === 1) {
                await loadPlayer(found[0]);
                return;
            }
            setCandidates(found.slice(0, 10));
        } catch {
            setStatusMessage(t('search.error', { defaultValue: 'Search failed.' }));
        } finally {
            setIsSearching(false);
        }
    };

    useEffect(() => {
        mainTabRef.current = mainTab;
    }, [mainTab]);

    /** The lock card that leads here sits far down the statistics, in the same scroll area. */
    useEffect(() => {
        if (mainTab === 'PREMIUM') mainScrollRef.current?.scrollTo({ top: 0 });
    }, [mainTab]);

    const resetHomeState = () => {
        setUser(emptyUser(t('search.defaultName')));
        setSeasonIds(null);
        setOpenedDetails(new Map());
        setCandidates([]);
        setStatusMessage('');
        setExpandedMatchIds([]);
        setMainTab('DASHBOARD');
        loadedUidRef.current = null;
    };

    const goHome = () => {
        resetHomeState();
        navigateTo({ view: 'home' }, 'push');
    };

    const openTierTable = () => {
        setMainTab('TIER_TABLE');
        navigateTo({ view: 'tierTable' }, 'push');
    };

    const openPremium = () => {
        setMainTab('PREMIUM');
        navigateTo({ view: 'premium' }, 'push');
    };

    useEffect(() => {
        const applyRoute = async () => {
            const route = parseRoute(window.location.hash);
            if (route.view === 'home') {
                if (loadedUidRef.current !== null || mainTabRef.current !== 'DASHBOARD') {
                    resetHomeState();
                }
                return;
            }
            if (route.view === 'tierTable') {
                setMainTab('TIER_TABLE');
                return;
            }
            if (route.view === 'premium') {
                setMainTab('PREMIUM');
                return;
            }
            const tab = route.view === 'statistics' ? 'STATISTICS' : 'DASHBOARD';
            if (route.uid === loadedUidRef.current) {
                setMainTab(tab);
                return;
            }
            setIsSearching(true);
            try {
                await loadPlayer({ uid: route.uid, name: route.uid }, false, tab);
            } catch {
                setStatusMessage(t('search.failedToLoad'));
            } finally {
                setIsSearching(false);
            }
        };

        if (/^#\/player\//.test(window.location.hash)) {
            const route = parseRoute(window.location.hash);
            if (route.view === 'history') {
                navigateTo(route, 'replace');
            }
        }

        void applyRoute();
        const onHashChange = () => {
            void applyRoute();
        };
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- hash bootstrap once; loadPlayer is stable enough for web
    }, []);

    /** Statistics have no event mode; the filter returns to it on the match list. */
    const coreTab = activeTab === 'EVENT' ? 'BR' : activeTab;
    const isEventList = mainTab === 'DASHBOARD' && activeTab === 'EVENT';
    const filteredHistory = useMemo(
        () => seasonMatches.filter((match) => matchesHistoryTab(match.mode, coreTab)),
        [seasonMatches, coreTab],
    );
    const listedHistory = isEventList ? eventMatches : filteredHistory;

    const totalPages = Math.max(1, Math.ceil(listedHistory.length / MATCHES_PER_PAGE));
    const effectiveCurrentPage = Math.min(currentPage, totalPages);
    const currentMatches = useMemo(() => {
        const startIndex = (effectiveCurrentPage - 1) * MATCHES_PER_PAGE;
        return listedHistory.slice(startIndex, startIndex + MATCHES_PER_PAGE);
    }, [listedHistory, effectiveCurrentPage]);

    useEffect(() => {
        if (currentPage > totalPages) setCurrentPage(totalPages);
    }, [currentPage, totalPages]);

    useEffect(() => {
        setCurrentPage(1);
        setExpandedMatchIds([]);
    }, [activeTab, selectedSeasonId, wholeSeason, user.uid]);

    const handleMatchToggle = async (matchId: string) => {
        if (expandedMatchIds.includes(matchId)) {
            setExpandedMatchIds((prev) => prev.filter((id) => id !== matchId));
            return;
        }
        const uid = user.uid;
        if (uid && !openedDetails.has(matchId)) {
            setLoadingDetailMatchId(matchId);
            try {
                const detail = await loadMatchDetail(uid, matchId);
                if (loadedUidRef.current !== uid) return;
                if (detail) setOpenedDetails((prev) => new Map(prev).set(matchId, detail));
            } catch (error) {
                // The summary still opens; closing and opening it again retries.
                console.warn('Match detail failed', error);
                if (loadedUidRef.current !== uid) return;
            } finally {
                setLoadingDetailMatchId((current) => (current === matchId ? null : current));
            }
        }
        setExpandedMatchIds((prev) => (prev.includes(matchId) ? prev : [...prev, matchId]));
    };

    const handleSelectFromMatch = (selected: { uid: string; name: string }) => {
        if (!selected?.uid) return;
        void loadPlayer({
            uid: selected.uid,
            name: selected.name || selected.uid,
            rankName: 'Unranked',
            rankScore: 0,
            level: 0,
            legend: null,
        });
        setSearchResetKey((k) => k + 1);
    };

    const handleCopyProfileLink = async () => {
        if (!user.uid) return;
        const link = `${window.location.origin}${window.location.pathname}${routeToHash({ view: mainTab === 'STATISTICS' ? 'statistics' : 'history', uid: user.uid })}`;
        try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            setStatusMessage(t('search.copyFailed', { defaultValue: 'Failed to copy link.' }));
        }
    };

    const handleManualRefresh = async () => {
        if (!user.uid || isProfileLoading) return;
        setRefreshToken((token) => token + 1);
        await loadPlayer({
            uid: user.uid,
            name: user.name,
            rankName: user.rankName,
            rankScore: user.rankScore,
            level: user.level,
            legend: user.legend,
        }, false, mainTab === 'STATISTICS' ? 'STATISTICS' : 'DASHBOARD');
    };

    const isOpeningPlayer = openingName !== null;
    const shownUser = isOpeningPlayer ? emptyUser(openingName) : user;
    const isListLoading = isOpeningPlayer || isSeasonLoading;
    const showsProfile = mainTab === 'DASHBOARD' || mainTab === 'STATISTICS';
    const showCollapseAll = mainTab === 'DASHBOARD' && expandedMatchIds.length > 0;
    const pagePadding = isNarrowLayout ? NARROW_PAGE_PADDING_PX : PAGE_PADDING_PX;
    const scrollToTop = () => mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    const showHome = !user.uid && !isProfileLoading && mainTab === 'DASHBOARD' && parseRoute(window.location.hash).view === 'home';

    const candidateModal = candidates.length > 0 && (
        <PlayerSelectionModal
            candidates={candidates}
            onSelect={(selected) => {
                void loadPlayer(selected);
                setSearchResetKey((k) => k + 1);
            }}
            onClose={() => setCandidates([])}
            onSearchApi={async () => {}}
        />
    );

    if (showHome) {
        return (
            <>
                <HomePage
                    onSearch={(query) => void handleSearch(query)}
                    isSearching={isSearching}
                    statusMessage={statusMessage}
                    recent={recentSearches}
                    onSelectRecent={(profile) => {
                        setSearchResetKey((k) => k + 1);
                        void loadPlayer({
                            uid: profile.uid,
                            name: profile.name,
                            rankName: profile.rankName,
                            rankScore: profile.rankScore,
                            level: profile.level,
                            legend: profile.legend,
                        });
                    }}
                    onOpenTierList={openTierTable}
                    onOpenPremium={openPremium}
                />
                {candidateModal}
            </>
        );
    }

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                width: '100vw',
                height: '100dvh',
                background: 'var(--color-bg-main)',
                fontFamily: 'var(--font-body)',
                overflow: 'hidden',
                color: 'var(--color-text-primary)',
                boxSizing: 'border-box',
            }}
        >
            <div className="shell-bar">
                <div className="shell-bar-inner">
                    <button type="button" className="shell-logo" onClick={goHome} aria-label="ApexTrace home">
                        <img src="/brand/apextrace-wordmark.svg" alt="" width={168} height={29} />
                    </button>
                    <SiteNavMenu
                        active={mainTab === 'TIER_TABLE' ? 'tierTable' : mainTab === 'PREMIUM' ? 'premium' : 'search'}
                        onSelectSearch={goHome}
                        onSelectTierTable={openTierTable}
                        onSelectPremium={openPremium}
                    />
                    <div className="shell-search">
                        <SearchBar
                            onSearch={(q) => void handleSearch(q)}
                            isSearching={isSearching}
                            resetKey={searchResetKey}
                            recent={recentSearches}
                            onSelectRecent={(profile) => {
                                setSearchResetKey((k) => k + 1);
                                void loadPlayer({
                                    uid: profile.uid,
                                    name: profile.name,
                                    rankName: profile.rankName,
                                    rankScore: profile.rankScore,
                                    level: profile.level,
                                    legend: profile.legend,
                                });
                            }}
                            onRemoveRecent={(uid) => setRecentSearches(removeRecentSearch('web', uid))}
                            onClearRecent={() => setRecentSearches(clearRecentSearches('web'))}
                        />
                    </div>
                    <div className="shell-actions">
                        {user.uid && (
                            <button
                                type="button"
                                className="shell-copy"
                                onClick={() => void handleCopyProfileLink()}
                                title={t('controls.copyLink', { defaultValue: 'Copy profile link' })}
                            >
                                <LuLink size={14} />
                                {copied ? t('controls.copied', { defaultValue: 'Copied' }) : t('controls.copyLink', { defaultValue: 'Link' })}
                            </button>
                        )}
                        <SiteNavEnd />
                    </div>
                </div>
            </div>
            {showsProfile && (
            <div className="shell-tabs" role="tablist">
                <div className="shell-tabs-inner">
                    {WEB_NAV_TABS.map((id) => {
                        const selected = mainTab === id;
                        const Icon = id === 'DASHBOARD' ? LuList : LuChartLine;
                        const label = id === 'DASHBOARD' ? t('nav.matchHistory') : t('nav.statistics');
                        return (
                            <button
                                key={id}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                className={selected ? 'shell-tab is-active' : 'shell-tab'}
                                onClick={() => {
                                    setMainTab(id);
                                    if (user.uid) {
                                        navigateTo({ view: id === 'STATISTICS' ? 'statistics' : 'history', uid: user.uid }, 'push');
                                    }
                                }}
                            >
                                <Icon size={18} />
                                {label}
                            </button>
                        );
                    })}
                </div>
            </div>
            )}

            <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
                {showSideAds && <WebAdRail side="left" />}

                <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minWidth: 0 }}>
                <div
                    style={{
                        flex: 8,
                        display: 'flex',
                        flexDirection: 'column',
                        background: 'var(--color-bg-panel)',
                        minWidth: 0,
                        position: 'relative',
                        overflow: 'hidden',
                    }}
                >

                    <div
                        style={{
                            flex: 1,
                            minHeight: 0,
                            minWidth: 0,
                            position: 'relative',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                        }}
                    >
                        <div
                            ref={mainScrollRef}
                            style={{
                                padding: `${pagePadding}px ${pagePadding}px ${showCollapseAll ? COLLAPSE_ALL_CLEARANCE_PX : pagePadding}px`,
                                overflowY: mainTab === 'TIER_TABLE' ? 'hidden' : 'auto',
                                scrollbarGutter: mainTab === 'TIER_TABLE' ? undefined : 'stable',
                                overflowX: 'hidden',
                                flex: 1,
                                height: '100%',
                                minHeight: 0,
                                position: 'relative',
                                minWidth: 0,
                                boxSizing: 'border-box',
                            }}
                        >
                        <div style={{
                            width: '100%',
                            maxWidth: CONTENT_MAX_WIDTH,
                            marginLeft: 'auto',
                            marginRight: 'auto',
                            boxSizing: 'border-box',
                            minWidth: 0,
                            height: mainTab === 'TIER_TABLE' ? '100%' : undefined,
                        }}>
                            {showsProfile && (
                                <>
                                    <InlineProfileSection
                                        seasonSlot={(
                                            <SeasonPicker
                                                fill={isPhoneLayout}
                                                seasons={pickerSeasons}
                                                selectedSeasonId={selectedSeasonId}
                                                wholeSeason={wholeSeason}
                                                compact={isNarrowLayout}
                                                onChange={({ seasonId, wholeSeason: whole }) => {
                                                    setSelectedSeasonId(seasonId);
                                                    setWholeSeason(whole);
                                                    storeWholeSeason(whole);
                                                    scrollToTop();
                                                }}
                                            />
                                        )}
                                        statusMessage={statusMessage}
                                        user={shownUser}
                                        account={shownUser.account}
                                        history={(isOpeningPlayer ? [] : recentMatches) as unknown as MatchHistory[]}
                                        rpHistory={isOpeningPlayer ? [] : seasonMatches}
                                        wholeSeason={wholeSeason}
                                        onRefresh={shownUser.uid ? () => void handleManualRefresh() : undefined}
                                        isRefreshing={isProfileLoading}
                                        isHeaderLoading={isOpeningPlayer}
                                        isHistoryLoading={isListLoading}
                                        compact={isNarrowLayout}
                                        stacked={isPhoneLayout}
                                    />
                                    {/* Mode filter: changes only what is below it, the RP chart above keeps every ranked match. */}
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: space[6] }}>
                                        <div className="mode-filters" style={{ ...segmentedGroup, flexShrink: 1 }}>
                                            {(mainTab === 'DASHBOARD' ? HISTORY_TABS : CORE_TABS).map((tab) => (
                                                <button
                                                    key={tab}
                                                    type="button"
                                                    aria-pressed={(isEventList ? activeTab : coreTab) === tab}
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onClick={() => setActiveTab(tab)}
                                                >
                                                    {t(`statistics.modes.${tab === 'BR' ? 'all' : tab.toLowerCase()}`)}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}

                            {mainTab === 'STATISTICS' ? (
                                <StatisticsTab
                                    selectedSeasonId={selectedSeasonId}
                                    wholeSeason={wholeSeason}
                                    seasons={seasons}
                                    matches={seasonMatches}
                                    isLoading={isListLoading}
                                    profileUid={shownUser.uid}
                                    account={shownUser.account}
                                    mode={coreTab === 'BR' ? 'ALL' : coreTab}
                                />
                            ) : mainTab === 'TIER_TABLE' ? (
                                <div style={{ width: '100%', height: '100%', minHeight: 0, overflow: 'hidden' }}>
                                    <TierTableTab />
                                </div>
                            ) : mainTab === 'PREMIUM' ? (
                                <PremiumPage />
                            ) : isListLoading ? (
                                <MatchListSkeleton />
                            ) : (
                                <>
                                    {!isEventList && filteredHistory.length > 0 && (
                                        <div style={{ marginBottom: space[8] }}>
                                            <RecentStrip history={filteredHistory as unknown as MatchHistory[]} />
                                        </div>
                                    )}
                                    {listedHistory.length === 0 ? (
                                        <MatchListEmpty>
                                            {user.uid
                                                ? <>{t('match.emptyTitle')}<br />{t('match.emptyDesc')}</>
                                                : t('search.placeholder')}
                                        </MatchListEmpty>
                                    ) : (
                                        <div className="match-list">
                                            {currentMatches.map((summary) => (
                                                <MatchCard
                                                    key={summary.matchId}
                                                    match={openedDetails.get(summary.matchId) ?? summary}
                                                    seasonHistory={seasonMatches}
                                                    isPhone={isPhoneLayout}
                                                    isEventList={isEventList}
                                                    isExpanded={expandedMatchIds.includes(summary.matchId)}
                                                    isLoadingDetail={loadingDetailMatchId === summary.matchId}
                                                    onToggle={(matchId) => void handleMatchToggle(matchId)}
                                                    onUserSelect={handleSelectFromMatch}
                                                />
                                            ))}
                                            {totalPages > 1 && (
                                                <MatchPager
                                                    page={effectiveCurrentPage}
                                                    totalPages={totalPages}
                                                    onChange={(page) => { setCurrentPage(page); scrollToTop(); }}
                                                />
                                            )}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                        {mainTab !== 'TIER_TABLE' && <div style={{ marginTop: pagePadding }}><SiteFooter /></div>}
                        </div>
                        {showCollapseAll && (
                            <button type="button" className="collapse-all" onClick={() => setExpandedMatchIds([])}>
                                <FaAngleDoubleUp aria-hidden />
                                {t('controls.collapseAll')}
                            </button>
                        )}
                    </div>
                </div>
                </div>

                {showSideAds && <WebAdRail side="right" />}
            </div>
            {mainTab === 'TIER_TABLE' && <SiteFooter isCompact />}

            {candidateModal}
        </div>
    );
}
