import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FaSync } from 'react-icons/fa';
import { LuChartLine, LuChevronDown, LuLink, LuList } from 'react-icons/lu';
import InlineProfileSection from '../components/InlineProfileSection';
import MapVisualizer from '../components/MapVisualizer';
import CombatLog from '../components/CombatLog';
import MatchDetailTabs, { MatchLoadoutPanel, MatchStatsPanel } from '../components/MatchDetailTabs';
import StatisticsTab from '../components/StatisticsTab';
import TierTableTab from '../components/TierTableTab';
import PlayerSelectionModal from '../components/PlayerSelectionModal';
import SearchBar from '../components/SearchBar';
import HomePage from './HomePage';
import { navigateTo, parseRoute, routeToHash } from './routes';
import { SiteNavEnd, SiteNavMenu } from './SiteNav';
import './playerShell.css';
import './matchRow.css';
import { rangesFor, useRecentMatches, useSeasonMatches } from '../hooks/useSeasonMatches';
import { CONTENT_MAX_WIDTH, NARROW_LAYOUT_WIDTH } from '../hooks/useWindowAutoResize';
import { loadMatchDetail } from '../storage/matchStore';
import { isIncompleteMatchStats } from '../utils/match';
import type { Match } from '../types';
import { formatRelativeTime, getRelativeTime } from '../utils/helpers';
import { legendImage } from '../utils/imagePaths';
import { legendId, legendName, mapName } from '../utils/gameIds';
import { getModeColor, getModeDisplayLabel, matchesHistoryTab } from '../utils/matchMode';
import { resolveCurrentSeasonId } from '../utils/seasons';
import { useSeasonsWithData } from '../utils/seasonAvailability';
import { readWholeSeason, storeWholeSeason } from '../utils/seasonGroups';
import SeasonPicker from '../components/SeasonPicker';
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

const WEB_NAV_TABS = ['DASHBOARD', 'STATISTICS'] as const;
const MATCHES_PER_PAGE = 20;
/** Phone breakpoint, same as the 640px media query in playerShell.css. */
const PHONE_LAYOUT_MAX_WIDTH = 640;
/** Fixed height for the phone match-detail tabs so switching tabs does not jump the page. */
const PHONE_DETAIL_HEIGHT = 'min(70dvh, 520px)';
const noop = () => {};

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
    avatar?: string | null;
};

const emptyUser = (defaultName: string): WebUser => ({
    uid: null,
    name: defaultName,
    level: 0,
    prestige: 0,
    rankName: '-',
    rankScore: 0,
    legend: null,
    avatar: null,
});

const toWebUser = (candidate: SearchCandidate, profile: PlayerProfile | null): WebUser => ({
    uid: profile?.uid ?? candidate.uid,
    name: profile?.name || candidate.name,
    level: profile?.level ?? candidate.level ?? 0,
    prestige: profile?.prestige ?? 0,
    rankName: profile?.rankName || candidate.rankName || 'Unranked',
    rankScore: profile?.rankScore ?? candidate.rankScore ?? 0,
    legend: profile?.legend === undefined ? legendId(candidate.legend) : profile.legend,
    avatar: profile?.avatar,
});

const ProfileLoadingOverlay = ({ label }: { label: string }) => (
    <div
        aria-busy
        style={{
            position: 'absolute',
            inset: 0,
            zIndex: 50,
            background: 'color-mix(in srgb, var(--color-bg-main) 88%, transparent)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            backdropFilter: 'blur(2px)',
            pointerEvents: 'auto',
        }}
    >
        <FaSync className="spin-animation" size={22} color="var(--color-warning)" />
        <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 'bold' }}>{label}</span>
    </div>
);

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
    const [mainTab, setMainTab] = useState(() => (parseRoute(window.location.hash).view === 'tierTable' ? 'TIER_TABLE' : 'DASHBOARD'));
    const loadedUidRef = useRef<string | null>(null);
    const mainTabRef = useRef(mainTab);
    const [activeTab, setActiveTab] = useState('BR');
    const [currentPage, setCurrentPage] = useState(1);
    const [expandedMatchIds, setExpandedMatchIds] = useState<string[]>([]);
    const [loadingDetailMatchId, setLoadingDetailMatchId] = useState<string | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [isProfileLoading, setIsProfileLoading] = useState(false);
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
    const { matches: seasonMatches, isLoading: isMatchListLoading } = useSeasonMatches(user.uid, matchRanges, refreshToken);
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
            setStatusMessage(t('search.failedLoad', { defaultValue: 'Failed to load player data.' }));
        } finally {
            setIsProfileLoading(false);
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
                setStatusMessage(t('search.noResults', { defaultValue: 'No players found.' }));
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

    useEffect(() => {
        const applyRoute = async () => {
            const route = parseRoute(window.location.hash);
            if (route.view === 'home') {
                if (loadedUidRef.current !== null || mainTabRef.current === 'TIER_TABLE') {
                    resetHomeState();
                }
                return;
            }
            if (route.view === 'tierTable') {
                setMainTab('TIER_TABLE');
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
                setStatusMessage(t('search.failedLoad', { defaultValue: 'Failed to load player from URL.' }));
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

    const filteredHistory = useMemo(
        () => seasonMatches.filter((match) => matchesHistoryTab(match.mode, activeTab as 'BR' | 'RANKED' | 'TRIO' | 'DUO')),
        [seasonMatches, activeTab],
    );

    const totalPages = Math.max(1, Math.ceil(filteredHistory.length / MATCHES_PER_PAGE));
    const effectiveCurrentPage = Math.min(currentPage, totalPages);
    const currentMatches = useMemo(() => {
        const startIndex = (effectiveCurrentPage - 1) * MATCHES_PER_PAGE;
        return filteredHistory.slice(startIndex, startIndex + MATCHES_PER_PAGE);
    }, [filteredHistory, effectiveCurrentPage]);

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

    const collapseAll = () => setExpandedMatchIds([]);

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

    const isContentLoading = isProfileLoading || isMatchListLoading;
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
                    onOpenTierList={() => {
                        setMainTab('TIER_TABLE');
                        navigateTo({ view: 'tierTable' }, 'push');
                    }}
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
                fontFamily: 'var(--font-sans)',
                overflow: 'hidden',
                color: 'var(--color-text-primary)',
                boxSizing: 'border-box',
            }}
        >
            <style>{`
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .spin-animation {
                    animation: spin 1s linear infinite;
                }
            `}</style>

            <div className="shell-bar">
                <div className="shell-bar-inner">
                    <button type="button" className="shell-logo" onClick={goHome} aria-label="ApexTrace home">
                        <img src="/brand/apextrace-mark-192.png" alt="" width={28} height={28} />
                        ApexTrace
                    </button>
                    <SiteNavMenu active={mainTab === 'TIER_TABLE' ? 'tierTable' : 'search'} onSelectSearch={goHome} onSelectTierTable={() => { setMainTab('TIER_TABLE'); navigateTo({ view: 'tierTable' }, 'push'); }} />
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
            {mainTab !== 'TIER_TABLE' && (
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
                        {isContentLoading && (mainTab === 'DASHBOARD' || mainTab === 'STATISTICS') && (
                            <ProfileLoadingOverlay label={t('search.loadingProfile')} />
                        )}

                        <div
                            ref={mainScrollRef}
                            style={{
                                padding: isNarrowLayout ? '16px' : '30px',
                                overflowY: (
                                    mainTab === 'TIER_TABLE'
                                    || (isContentLoading && (mainTab === 'DASHBOARD' || mainTab === 'STATISTICS'))
                                ) ? 'hidden' : 'auto',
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
                        }} data-catalog-bounds="content">
                            {(mainTab === 'DASHBOARD' || mainTab === 'STATISTICS') && (
                                <InlineProfileSection
                                    showFavoritePin={false}
                                    modeTabsSlot={(
                                        <div
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'flex-end',
                                                flexWrap: 'wrap',
                                                columnGap: 12,
                                                rowGap: 8,
                                                borderBottom: '1px solid var(--color-border)',
                                                paddingBottom: 0,
                                                minWidth: 0,
                                            }}
                                        >
                                            {mainTab === 'DASHBOARD' ? (
                                                <div className="mode-filters">
                                                    {(['BR', 'RANKED', 'TRIO', 'DUO'] as const).map((tab) => (
                                                        <button
                                                            key={tab}
                                                            type="button"
                                                            className={`mode-filter${activeTab === tab ? ' is-active' : ''}`}
                                                            onMouseDown={(e) => e.preventDefault()}
                                                            onClick={() => setActiveTab(tab)}
                                                        >
                                                            {t(`statistics.modes.${tab.toLowerCase()}`)}
                                                        </button>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div style={{ minWidth: 0, flex: 1 }} />
                                            )}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: isNarrowLayout ? 8 : 12, flexShrink: 0, paddingBottom: 4 }}>
                                                <SeasonPicker
                                                    seasons={pickerSeasons}
                                                    selectedSeasonId={selectedSeasonId}
                                                    wholeSeason={wholeSeason}
                                                    compact={isNarrowLayout}
                                                    onChange={({ seasonId, wholeSeason: whole }) => {
                                                        setSelectedSeasonId(seasonId);
                                                        setWholeSeason(whole);
                                                        storeWholeSeason(whole);
                                                        mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    )}
                                    statusMessage={statusMessage}
                                    user={user}
                                    history={recentMatches}
                                    trendHistory={filteredHistory}
                                    isFavorite={false}
                                    isPinned={false}
                                    hasPinnedUser={false}
                                    onReturnToPinned={noop}
                                    onToggleFavorite={noop}
                                    onTogglePin={noop}
                                    onRefresh={user.uid && !isProfileLoading ? () => void handleManualRefresh() : undefined}
                                    compact={isNarrowLayout}
                                    stacked={isPhoneLayout}
                                />
                            )}

                            {mainTab === 'STATISTICS' ? (
                                <StatisticsTab
                                    isPremium={false}
                                    overviewOnly
                                    selectedSeasonId={selectedSeasonId}
                                    wholeSeason={wholeSeason}
                                    seasons={seasons}
                                    matches={seasonMatches}
                                    isLoading={isMatchListLoading}
                                    profileUid={user.uid}
                                    profileName={user.name}
                                />
                            ) : mainTab === 'TIER_TABLE' ? (
                                <div style={{ width: '100%', height: '100%', minHeight: 0, overflow: 'hidden' }}>
                                    <TierTableTab />
                                </div>
                            ) : (
                                <>
                                    {expandedMatchIds.length > 0 && (
                                        // Sticky: follows the scroll so a long expanded list can be collapsed from anywhere.
                                        <div style={{ position: 'sticky', top: 8, zIndex: 30, display: 'flex', justifyContent: 'flex-end', marginBottom: 12, pointerEvents: 'none' }}>
                                            <button
                                                type="button"
                                                onClick={collapseAll}
                                                style={{
                                                    pointerEvents: 'auto',
                                                    background: 'var(--color-bg-card)',
                                                    border: '1px solid var(--color-border-light)',
                                                    color: 'var(--color-text-secondary)',
                                                    padding: '5px 12px',
                                                    cursor: 'pointer',
                                                    borderRadius: 999,
                                                    fontSize: 11,
                                                    fontWeight: 700,
                                                    boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
                                                }}
                                            >
                                                {t('controls.collapseAll')}
                                            </button>
                                        </div>
                                    )}

                                    {filteredHistory.length === 0 ? (
                                        <div
                                            style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                textAlign: 'center',
                                                padding: '40px',
                                                color: 'var(--color-text-subtle)',
                                                border: '2px dashed var(--color-border)',
                                                borderRadius: '10px',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            <div
                                                style={{
                                                    marginBottom: '15px',
                                                    fontSize: '14px',
                                                    lineHeight: '1.5',
                                                    color: 'var(--color-text-muted)',
                                                }}
                                            >
                                                {user.uid
                                                    ? <>{t('match.emptyTitle')}<br />{t('match.emptyDesc')}</>
                                                    : t('search.placeholder')}
                                            </div>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '8px' }}>
                                            {currentMatches.map((summary) => {
                                                const { matchId } = summary;
                                                const match = openedDetails.get(matchId) ?? summary;
                                                const isIncomplete = isIncompleteMatchStats(match);
                                                const displayRank = (match.placement === 1 || match.placement === '1') ? 1 : match.placement;
                                                const isExpanded = expandedMatchIds.includes(matchId);
                                                const portrait = legendImage(match.legend);
                                                const timePart = getRelativeTime(match.endTime || match.startTime);
                                                const timeLabel = formatRelativeTime(timePart, t);
                                                const gameMode = getModeDisplayLabel(match.mode);
                                                const modeColor = getModeColor(match.mode);
                                                const formatStat = (value: number | null | undefined) =>
                                                    isIncomplete || value == null ? '-' : value;
                                                const incompleteSignals = Array.isArray(match.missingSignals)
                                                    ? match.missingSignals
                                                        .map((signal: string) => t(`match.missingSignals.${signal}`, { defaultValue: signal }))
                                                        .filter(Boolean)
                                                        .join(', ')
                                                    : '';
                                                const incompleteTooltip = incompleteSignals
                                                    ? t('match.dataQualityTooltip', { signals: incompleteSignals })
                                                    : t('match.dataQualityIncomplete');

                                                return (
                                                    <div key={matchId} style={{ position: 'relative', borderRadius: '8px' }}>
                                                        {isIncomplete && (
                                                            <span
                                                                title={incompleteTooltip}
                                                                onClick={(e) => e.stopPropagation()}
                                                                aria-label={incompleteTooltip}
                                                                style={{
                                                                    position: 'absolute',
                                                                    left: '3px',
                                                                    top: 0,
                                                                    zIndex: 5,
                                                                    width: '18px',
                                                                    height: '18px',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    transform: 'translate(-50%, -45%)',
                                                                    cursor: 'help',
                                                                    pointerEvents: 'auto',
                                                                }}
                                                            >
                                                                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden style={{ display: 'block', flexShrink: 0, filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.75))' }}>
                                                                    <path fill="#e74c3c" stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" d="M12 2.2L22.8 21.2H1.2L12 2.2z" />
                                                                    <rect x="11" y="8.2" width="2" height="7.2" rx="0.6" fill="#fff" />
                                                                    <rect x="11" y="17.2" width="2" height="2.2" rx="0.6" fill="#fff" />
                                                                </svg>
                                                            </span>
                                                        )}
                                                        <div className="mr-card">
                                                            <div
                                                                className="mr-head"
                                                                role="button"
                                                                tabIndex={0}
                                                                aria-expanded={isExpanded}
                                                                aria-busy={loadingDetailMatchId === matchId}
                                                                onClick={() => void handleMatchToggle(matchId)}
                                                                onKeyDown={(event) => {
                                                                    if (event.key === 'Enter' || event.key === ' ') {
                                                                        event.preventDefault();
                                                                        void handleMatchToggle(matchId);
                                                                    }
                                                                }}
                                                                style={isNarrowLayout ? { padding: '12px', gap: '12px' } : undefined}
                                                            >
                                                                <span
                                                                    className={
                                                                        isIncomplete
                                                                            ? 'mr-place is-incomplete'
                                                                            : displayRank === 1
                                                                                ? 'mr-place is-first'
                                                                                : Number(displayRank) >= 2 && Number(displayRank) <= 5
                                                                                    ? 'mr-place is-top5'
                                                                                    : 'mr-place'
                                                                    }
                                                                    style={isNarrowLayout ? { width: '32px', height: '32px' } : undefined}
                                                                >
                                                                    {isIncomplete || !displayRank ? '–' : displayRank}
                                                                </span>
                                                                <div
                                                                    className="mr-legend"
                                                                    style={isNarrowLayout ? { width: '32px', height: '32px' } : undefined}
                                                                >
                                                                    <img
                                                                        src={portrait}
                                                                        alt={legendName(match.legend)}
                                                                        onError={(e) => {
                                                                            e.currentTarget.src = legendImage();
                                                                        }}
                                                                    />
                                                                </div>
                                                                <div className="mr-meta">
                                                                    <div className="mr-map" title={mapName(match.map)}>
                                                                        {mapName(match.map)}
                                                                    </div>
                                                                    <div className="mr-sub">
                                                                        <span style={{ color: modeColor }}>{gameMode}</span>
                                                                        {' · '}
                                                                        {timeLabel}
                                                                    </div>
                                                                </div>
                                                                <div className="mr-stat" style={isNarrowLayout ? { width: '56px' } : undefined}>
                                                                    <span className="mr-label">{t('match.damage')}</span>
                                                                    <span className="mr-value" style={isIncomplete ? { color: 'var(--color-text-faint)' } : undefined}>
                                                                        {isIncomplete || match.damage == null ? '-' : Math.round(match.damage)}
                                                                    </span>
                                                                </div>
                                                                <div className="mr-stat" style={isNarrowLayout ? { width: '56px' } : undefined}>
                                                                    <span className="mr-label">{t('match.kills')}</span>
                                                                    <span className="mr-value" style={isIncomplete ? { color: 'var(--color-text-faint)' } : undefined}>
                                                                        {formatStat(match.kills)}
                                                                    </span>
                                                                </div>
                                                                {!isNarrowLayout && (
                                                                    <>
                                                                        <div className="mr-stat">
                                                                            <span className="mr-label">{t('match.assists')}</span>
                                                                            <span className="mr-value" style={isIncomplete ? { color: 'var(--color-text-faint)' } : undefined}>
                                                                                {formatStat(match.assists)}
                                                                            </span>
                                                                        </div>
                                                                        <div className="mr-stat">
                                                                            <span className="mr-label">{t('match.knocks')}</span>
                                                                            <span className="mr-value" style={isIncomplete ? { color: 'var(--color-text-faint)' } : undefined}>
                                                                                {formatStat(match.knocks)}
                                                                            </span>
                                                                        </div>
                                                                    </>
                                                                )}
                                                                <LuChevronDown className="mr-chevron" size={16} />
                                                            </div>

                                                            <div className={`match-accordion ${isExpanded ? 'open' : ''}`}>
                                                                <div className="match-accordion-inner">
                                                                    <div
                                                                        style={{
                                                                            height: isNarrowLayout ? 'auto' : '420px',
                                                                            display: 'flex',
                                                                            flexDirection: isNarrowLayout ? 'column' : 'row',
                                                                            borderTop: '1px solid var(--color-border)',
                                                                            background: 'var(--color-bg-sub-header)',
                                                                            minWidth: 0,
                                                                        }}
                                                                    >
                                                                        {isPhoneLayout ? (
                                                                            /* Phone: map on top, every panel behind tabs below. */
                                                                            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, width: '100%' }}>
                                                                                <div
                                                                                    style={{
                                                                                        position: 'relative',
                                                                                        height: 'min(calc(100vw - 32px), 420px)',
                                                                                        minWidth: 0,
                                                                                        borderBottom: '1px solid var(--color-border)',
                                                                                        overflow: 'hidden',
                                                                                    }}
                                                                                >
                                                                                    {isExpanded && <MapVisualizer match={match} />}
                                                                                </div>
                                                                                <div style={{ height: PHONE_DETAIL_HEIGHT, minWidth: 0, overflow: 'hidden' }}>
                                                                                    <MatchDetailTabs match={match} onUserSelect={handleSelectFromMatch} includeCombatLog />
                                                                                </div>
                                                                            </div>
                                                                        ) : isNarrowLayout ? (
                                                                            /* Narrow: 2×2 (+) — Map | Combat / Loadout | Stats */
                                                                            <div
                                                                                style={{
                                                                                    display: 'grid',
                                                                                    gridTemplateColumns: '1fr 1fr',
                                                                                    gridTemplateRows: 'minmax(260px, 300px) minmax(260px, 300px)',
                                                                                    minWidth: 0,
                                                                                    width: '100%',
                                                                                }}
                                                                            >
                                                                                <div
                                                                                    style={{
                                                                                        minWidth: 0,
                                                                                        position: 'relative',
                                                                                        borderRight: '1px solid var(--color-border)',
                                                                                        borderBottom: '1px solid var(--color-border)',
                                                                                        overflow: 'hidden',
                                                                                    }}
                                                                                >
                                                                                    {isExpanded && <MapVisualizer match={match} />}
                                                                                </div>
                                                                                <div
                                                                                    style={{
                                                                                        minWidth: 0,
                                                                                        display: 'flex',
                                                                                        flexDirection: 'column',
                                                                                        borderBottom: '1px solid var(--color-border)',
                                                                                        zIndex: 10,
                                                                                        overflow: 'hidden',
                                                                                    }}
                                                                                >
                                                                                    <CombatLog match={match} />
                                                                                </div>
                                                                                <div
                                                                                    style={{
                                                                                        minWidth: 0,
                                                                                        borderRight: '1px solid var(--color-border)',
                                                                                        overflow: 'hidden',
                                                                                    }}
                                                                                >
                                                                                    <MatchLoadoutPanel match={match} />
                                                                                </div>
                                                                                <div style={{ minWidth: 0, overflow: 'hidden' }}>
                                                                                    <MatchStatsPanel match={match} onUserSelect={handleSelectFromMatch} />
                                                                                </div>
                                                                            </div>
                                                                        ) : (
                                                                            <>
                                                                                <div
                                                                                    style={{
                                                                                        flex: 4,
                                                                                        minWidth: 0,
                                                                                        position: 'relative',
                                                                                        borderRight: '1px solid var(--color-border)',
                                                                                        overflow: 'hidden',
                                                                                    }}
                                                                                >
                                                                                    {isExpanded && <MapVisualizer match={match} />}
                                                                                </div>
                                                                                <div
                                                                                    style={{
                                                                                        flex: 3,
                                                                                        minWidth: 0,
                                                                                        borderRight: '1px solid var(--color-border)',
                                                                                        display: 'flex',
                                                                                        flexDirection: 'column',
                                                                                        zIndex: 10,
                                                                                        overflow: 'hidden',
                                                                                    }}
                                                                                >
                                                                                    <CombatLog match={match} />
                                                                                </div>
                                                                                <div
                                                                                    style={{
                                                                                        flex: 5,
                                                                                        minWidth: 0,
                                                                                        display: 'flex',
                                                                                        flexDirection: 'column',
                                                                                        background: 'var(--color-bg-sub-header)',
                                                                                        overflow: 'hidden',
                                                                                    }}
                                                                                >
                                                                                    <MatchDetailTabs match={match} onUserSelect={handleSelectFromMatch} />
                                                                                </div>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}

                                            {totalPages > 1 && (
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        justifyContent: 'center',
                                                        alignItems: 'center',
                                                        gap: '15px',
                                                        marginTop: '10px',
                                                        padding: '15px 0',
                                                        borderTop: '1px solid var(--color-border)',
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setCurrentPage(1);
                                                            mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                                                        }}
                                                        disabled={effectiveCurrentPage === 1}
                                                        style={{
                                                            padding: '8px 14px',
                                                            background: effectiveCurrentPage === 1 ? 'var(--color-bg-card-hover)' : 'var(--color-border-light)',
                                                            color: effectiveCurrentPage === 1 ? 'var(--color-text-faint)' : 'var(--color-text-primary)',
                                                            border: 'none',
                                                            borderRadius: '6px',
                                                            cursor: effectiveCurrentPage === 1 ? 'not-allowed' : 'pointer',
                                                            fontWeight: 'bold',
                                                        }}
                                                    >
                                                        {t('controls.first', { defaultValue: '« First' })}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setCurrentPage((p) => Math.max(1, p - 1));
                                                            mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                                                        }}
                                                        disabled={effectiveCurrentPage === 1}
                                                        style={{
                                                            padding: '8px 20px',
                                                            background: effectiveCurrentPage === 1 ? 'var(--color-bg-card-hover)' : 'var(--color-border-light)',
                                                            color: effectiveCurrentPage === 1 ? 'var(--color-text-faint)' : 'var(--color-text-primary)',
                                                            border: 'none',
                                                            borderRadius: '6px',
                                                            cursor: effectiveCurrentPage === 1 ? 'not-allowed' : 'pointer',
                                                            fontWeight: 'bold',
                                                        }}
                                                    >
                                                        {t('controls.prev', { defaultValue: 'Prev' })}
                                                    </button>
                                                    <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
                                                        {effectiveCurrentPage} / {totalPages}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setCurrentPage((p) => Math.min(totalPages, p + 1));
                                                            mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                                                        }}
                                                        disabled={effectiveCurrentPage === totalPages}
                                                        style={{
                                                            padding: '8px 20px',
                                                            background: effectiveCurrentPage === totalPages ? 'var(--color-bg-card-hover)' : 'var(--color-border-light)',
                                                            color: effectiveCurrentPage === totalPages ? 'var(--color-text-faint)' : 'var(--color-text-primary)',
                                                            border: 'none',
                                                            borderRadius: '6px',
                                                            cursor: effectiveCurrentPage === totalPages ? 'not-allowed' : 'pointer',
                                                            fontWeight: 'bold',
                                                        }}
                                                    >
                                                        {t('controls.next', { defaultValue: 'Next' })}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                        </div>
                    </div>
                </div>
                </div>

                {showSideAds && <WebAdRail side="right" />}
            </div>

            {candidateModal}
        </div>
    );
}
