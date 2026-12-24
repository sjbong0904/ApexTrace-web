import React, { useMemo, useState, useEffect, useRef, useLayoutEffect } from 'react';
import {
    FaStar, FaSkull, FaShieldAlt,
    FaRunning, FaFistRaised, FaMedal, FaCrown, FaCode, FaTrophy,
    FaGem, FaUserTag, FaFire, FaUserSecret, FaHandsHelping, FaSync
} from 'react-icons/fa';
import { GiBullets, GiGunshot } from 'react-icons/gi';
import { useTranslation } from 'react-i18next';
import { hasUsableMatchStats, type MatchHistory } from '../utils/match';
import { legendLabel, rankLabel, weaponLabel } from '../utils/displayNames';
import { isThrowable } from '../utils/gameIds';
import { legendImage, rankImage } from '../utils/imagePaths';
import { formatNumber } from '../utils/formatNumber';
import Skeleton from './Skeleton';
import XpRing from './XpRing';
import { getWeaponTagTheme, type WeaponTagTier } from '../utils/weaponTheme';
import ProfileTagIcon from './ProfileTagIcon';
import ProfileRecordView from './ProfileRecordView';
import type { AccountStats } from '../types';
import { hasAccountRecord } from '../utils/accountRecord';
import { c, font, fs, space, radius } from '../theme';

interface UserData {
    uid: string | null;
    name?: string;
    level?: number;
    prestige?: number;
    rankName?: string;
    rankScore?: number;
    rankDiv?: number | null;
    legend?: string | null;
    role?: string;
    currentXp?: number | null;
    neededXp?: number | null;
    isLevelUnknown?: boolean;
    isRankUnknown?: boolean;
}

interface SidebarProps {
    user: UserData;
    history: MatchHistory[];
    /** Manual refresh, shown to the right of the player name. */
    onRefresh?: () => void;
    isRefreshing?: boolean;
    /** Level, rank and avatar are not final yet. */
    isHeaderLoading?: boolean;
    /** Matches behind the player tags are still on their way. */
    isHistoryLoading?: boolean;
    /** Smaller avatar/padding for narrow side-by-side layouts */
    dense?: boolean;
    /** GEP account totals; only players who have used the app have them. */
    account: AccountStats | null;
}

type CardView = 'PROFILE' | 'RECORD';

/** Stacked profile/record layer: hidden layer still takes space, so the cell height never changes. */
const swapLayerStyle = (active: boolean): React.CSSProperties => ({
    gridArea: '1 / 1',
    width: '100%',
    minWidth: 0,
    alignSelf: 'start',
    opacity: active ? 1 : 0,
    visibility: active ? 'visible' : 'hidden',
    pointerEvents: active ? 'auto' : 'none',
    transition: active ? 'opacity 0.15s ease' : 'opacity 0.15s ease, visibility 0s linear 0.15s',
});
const CARD_VIEW_STORAGE_KEY = 'apex_profile_card_view';
const readCardView = (): CardView => {
    try { return localStorage.getItem(CARD_VIEW_STORAGE_KEY) === 'RECORD' ? 'RECORD' : 'PROFILE'; } catch { return 'PROFILE'; }
};

interface PlayerTag {
    label: string;
    desc: string;
    icon: React.ReactNode;
    color: string;
    score: number;
    bgGradient?: string;
    isRole?: boolean;
    glow?: string;
    themeColor?: string;
    weaponTier?: WeaponTagTier;
    shineGradient?: string;
    imageId?: string;
    imageType?: 'legend' | 'weapon';
}

interface RoleTagConfig {
    label: string;
    icon: React.ReactNode;
    bg: string;
    color: string;
    themeColor: string;
    glow: string;
    score: number;
    isRole: boolean;
}

const getDynamicGradient = (name: string): string => {
    const gradients = [
        'linear-gradient(135deg, #4158D0 0%, #C850C0 46%, #FFCC70 100%)',
        'linear-gradient(135deg, #00dbde 0%, #fc00ff 100%)',
        'linear-gradient(135deg, #f12711 0%, #f5af19 100%)',
        'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'linear-gradient(135deg, #ff0844 0%, #ffb199 100%)',
        'linear-gradient(135deg, #FDC830 0%, #F37335 100%)',
        'linear-gradient(135deg, #00c6ff 0%, #0072ff 100%)',
        'linear-gradient(135deg, #141E30 0%, #243B55 100%)',
        'linear-gradient(135deg, #870000 0%, #190A05 100%)',
        'linear-gradient(135deg, #232526 0%, #414345 100%)',
        'linear-gradient(135deg, #757F9A 0%, #D7DDE8 100%)',
        'linear-gradient(135deg, #0BA360 0%, #3CBA92 100%)',
        'linear-gradient(135deg, #5C258D 0%, #4389A2 100%)',
        'linear-gradient(135deg, #3E5151 0%, #DECBA4 100%)',
    ];
    let hash = 2166136261;
    for (let i = 0; i < name.length; i++) {
        hash ^= name.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return gradients[Math.abs(hash) % gradients.length];
};

const ROLE_ICONS: Record<string, React.ReactNode> = {
    dev: <FaCode />,
    pro: <FaTrophy />,
    tester: <FaGem />,
    contributor: <FaStar />,
    default: <FaUserTag />,
};

const getRoleTagConfig = (role: string): RoleTagConfig => {
    const lower = role.toLowerCase();
    if (['dev', 'developer', 'admin'].includes(lower))
        return { label: 'DEVELOPER', icon: ROLE_ICONS.dev, bg: 'linear-gradient(110deg, #021a1c 25%, #00f2fe 50%, #021a1c 75%)', color: '#e0fbff', themeColor: '#00f2fe', glow: 'rgba(0, 242, 254, 0.7)', score: 9999, isRole: true };
    if (['pro', 'predator', 'player'].includes(lower))
        return { label: 'PRO PLAYER', icon: ROLE_ICONS.pro, bg: 'linear-gradient(110deg, #2b0505 25%, #ff0844 50%, #2b0505 75%)', color: '#ffebef', themeColor: '#ff0844', glow: 'rgba(255, 8, 68, 0.7)', score: 9999, isRole: true };
    if (['tester', 'test', 'alpha'].includes(lower))
        return { label: 'ALPHA USER', icon: ROLE_ICONS.tester, bg: 'linear-gradient(110deg, #2b2005 25%, #FDC830 50%, #2b2005 75%)', color: '#fff9e6', themeColor: '#FDC830', glow: 'rgba(253, 200, 48, 0.7)', score: 9999, isRole: true };
    if (['contributor', 'partner', 'creator'].includes(lower))
        return { label: 'Partner', icon: ROLE_ICONS.contributor, bg: 'linear-gradient(110deg, #1a052b 25%, #b224ef 50%, #1a052b 75%)', color: '#faedff', themeColor: '#b224ef', glow: 'rgba(178, 36, 239, 0.7)', score: 9999, isRole: true };
    return { label: role.toUpperCase(), icon: ROLE_ICONS.default, bg: 'linear-gradient(110deg, #1a1a1a 25%, #bdc3c7 50%, #1a1a1a 75%)', color: '#f0f0f0', themeColor: '#bdc3c7', glow: 'rgba(189, 195, 199, 0.7)', score: 9999, isRole: true };
};

/*
 * Badge shine sweeps once when the badge appears and again on hover — never on an infinite loop.
 * background-position is not compositor-animated: an infinite animation kept the renderer producing
 * frames (~270/s) while the app sat idle, and on high-refresh monitors those presents showed up as
 * white flicker. At 200% the repeating 200%-wide gradient lines up with 0%, so no fill-mode is needed.
 * The hover keyframes are a copy under another name so the animation restarts on hover.
 */
const SIDEBAR_STYLES = `
    @keyframes roleShine {
        from { background-position: -200% center; }
        to { background-position: 200% center; }
    }
    @keyframes roleShineHover {
        from { background-position: -200% center; }
        to { background-position: 200% center; }
    }
    .role-badge { background-size: 200% auto !important; animation: roleShine 2s linear 1; }
    .role-badge:hover { animation: roleShineHover 2s linear 1; }
    .weapon-god-badge {
        background-size: 200% auto !important;
        animation: roleShine 0.9s linear 1;
    }
    .weapon-god-badge:hover { animation: roleShineHover 0.9s linear 1; }
    .tag-item:hover { transform: translateY(-2px); transition: transform 0.2s; }
    .sidebar-refresh-btn:not(:disabled):hover { color: var(--color-text-primary) !important; transform: rotate(180deg); }
`;

const MIN_NAME_FONT_SIZE = 11;
/** Typical tags (one performance, two weapons), so the placeholders wrap like the real ones. */
const SKELETON_TAG_WIDTHS_PX = [84, 116, 110];
const TAG_HEIGHT_PX = 28;

const Sidebar: React.FC<SidebarProps> = ({
    user, history, account,
    onRefresh, isRefreshing = false,
    isHeaderLoading = false,
    isHistoryLoading = false,
    dense = false,
}) => {
    const { t } = useTranslation();
    const [storedCardView, setStoredCardView] = useState<CardView>(readCardView);
    const canShowRecord = hasAccountRecord(account);
    // Falls back to the profile when this account has no GEP snapshot.
    const cardView: CardView = canShowRecord ? storedCardView : 'PROFILE';
    const chooseCardView = (next: CardView) => {
        setStoredCardView(next);
        try { localStorage.setItem(CARD_VIEW_STORAGE_KEY, next); } catch { /* per-viewer convenience only */ }
    };
    const [viewMode, setViewMode] = useState<'compact' | 'medium'>(() =>
        typeof window !== 'undefined' && window.innerHeight <= 800 ? 'compact' : 'medium',
    );
    const nameRef = useRef<HTMLDivElement>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const [avatarSize, setAvatarSize] = useState(68);
    const effectiveMode = dense || viewMode === 'compact' ? 'compact' : 'medium';
    /** Min-height windows: fewer tags so profile card height stays near stats card. */
    const maxTags = effectiveMode === 'compact' ? 3 : 5;

    const playerTags = useMemo((): PlayerTag[] => {
        const tags: PlayerTag[] = [];

        if (user.role) {
            const config = getRoleTagConfig(user.role);
            tags.push({
                label: config.label,
                desc: "Special identity in ApexTrace",
                icon: config.icon,
                color: config.color,
                score: config.score,
                bgGradient: config.bg,
                isRole: config.isRole,
                glow: config.glow,
                themeColor: config.themeColor
            });
        }

        if (!history || history.length < 3) return tags.slice(0, maxTags);
        const recent = history.slice(0, 20);
        const totalGames = recent.length;

        let totalKills = 0, totalDamage = 0, totalPlacement = 0, totalWins = 0, totalTop5 = 0, totalAssists = 0;
        const legendStats: Record<string, { count: number; kills: number; placement: number }> = Object.create(null);
        const weaponStats: Record<string, { count: number; kills: number; damage: number }> = Object.create(null);

        recent.forEach(match => {
            if (!hasUsableMatchStats(match)) return;
            const k = match.kills || 0;
            const d = match.damage || 0;
            const a = match.assists || 0;
            const p = typeof match.placement === 'number' ? match.placement : 20;
            totalKills += k; totalDamage += d; totalPlacement += p; totalAssists += a;
            if (p === 1) totalWins++;
            if (p <= 5) totalTop5++;
            // Unknown/missing legend buckets pollute tags; volume (kills/games) still counts above.
            const legend = match.legend;
            if (legend) {
                if (!legendStats[legend]) legendStats[legend] = { count: 0, kills: 0, placement: 0 };
                legendStats[legend].count++;
                legendStats[legend].kills += k;
                legendStats[legend].placement += p;
            }
            [match.loadout?.primary, match.loadout?.secondary].forEach(id => {
                if (!id) return;
                if (!weaponStats[id]) weaponStats[id] = { count: 0, kills: 0, damage: 0 };
                weaponStats[id].count++;
                weaponStats[id].damage += d;
            });
            Object.entries(match.weaponCombat ?? {}).forEach(([key, combat]) => {
                if (isThrowable(key)) return;
                if (!weaponStats[key]) weaponStats[key] = { count: 0, kills: 0, damage: 0 };
                // Dropped weapons with kills still count as a pick for tag math.
                if (weaponStats[key].count === 0) weaponStats[key].count = 1;
                weaponStats[key].kills += combat.kills;
            });
        });

        const avgKills = totalKills / totalGames;
        const avgDmg = totalDamage / totalGames;
        const avgRank = totalPlacement / totalGames;
        const avgAssists = totalAssists / totalGames;
        const winRate = totalWins / totalGames;
        const top5Rate = totalTop5 / totalGames;

        if (avgKills >= 6 || avgDmg >= 2000)
            tags.push({ label: t('sidebar.tags.playstyle.grimReaper.label'), desc: t('sidebar.tags.playstyle.grimReaper.desc'), icon: <FaSkull />, color: '#fff', score: 110, bgGradient: 'linear-gradient(135deg, #870000 0%, #190a05 100%)' });
        if (winRate >= 0.20)
            tags.push({ label: t('sidebar.tags.playstyle.champion.label'), desc: t('sidebar.tags.playstyle.champion.desc'), icon: <FaTrophy />, color: '#fff', score: 105, bgGradient: 'linear-gradient(135deg, #FDC830 0%, #F37335 100%)' });
        if (avgKills >= 4)
            tags.push({ label: t('sidebar.tags.playstyle.killMove.label'), desc: t('sidebar.tags.playstyle.killMove.desc'), icon: <FaFistRaised />, color: '#fff', score: 95, bgGradient: 'linear-gradient(135deg, #cb2d3e 0%, #ef473a 100%)' });
        else if (avgKills >= 2)
            tags.push({ label: t('sidebar.tags.playstyle.fighter.label'), desc: t('sidebar.tags.playstyle.fighter.desc'), icon: <FaFistRaised />, color: '#e67e22', score: 70 });
        if (avgDmg >= 1200)
            tags.push({ label: t('sidebar.tags.playstyle.mainDps.label'), desc: t('sidebar.tags.playstyle.mainDps.desc'), icon: <GiBullets />, color: '#fff', score: 92, bgGradient: 'linear-gradient(135deg, #ff7e5f 0%, #feb47b 100%)' });
        else if (avgDmg >= 700)
            tags.push({ label: t('sidebar.tags.playstyle.bruiser.label'), desc: t('sidebar.tags.playstyle.bruiser.desc'), icon: <GiBullets />, color: '#ff9ff3', score: 65 });
        if (avgAssists >= 3.5)
            tags.push({ label: t('sidebar.tags.playstyle.teamPlayer.label'), desc: t('sidebar.tags.playstyle.teamPlayer.desc'), icon: <FaHandsHelping />, color: '#fff', score: 85, bgGradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' });
        if (top5Rate >= 0.5)
            tags.push({ label: t('sidebar.tags.playstyle.top5Machine.label'), desc: t('sidebar.tags.playstyle.top5Machine.desc'), icon: <FaShieldAlt />, color: '#fff', score: 90, bgGradient: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)' });
        else if (top5Rate >= 0.3)
            tags.push({ label: t('sidebar.tags.playstyle.consistent.label'), desc: t('sidebar.tags.playstyle.consistent.desc'), icon: <FaRunning />, color: '#2ecc71', score: 60 });
        if (avgRank >= 14 && avgDmg >= 600)
            tags.push({ label: t('sidebar.tags.playstyle.hotDropper.label'), desc: t('sidebar.tags.playstyle.hotDropper.desc'), icon: <FaFire />, color: '#e74c3c', score: 75 });
        if (avgRank <= 8 && avgDmg <= 250)
            tags.push({ label: t('sidebar.tags.playstyle.survivor.label'), desc: t('sidebar.tags.playstyle.survivor.desc'), icon: <FaUserSecret />, color: '#95a5a6', score: 60 });

        Object.entries(weaponStats).forEach(([key, wstats]) => {
            const pickRate = wstats.count / totalGames;
            const avgWpnKills = wstats.kills / wstats.count;
            const avgWpnDmg = wstats.damage / wstats.count;
            const weaponLocalizedName = weaponLabel(t, key);

            if (pickRate >= 0.3 && (avgWpnKills >= 5 || avgWpnDmg >= 1200)) {
                const theme = getWeaponTagTheme(key, 'god');
                tags.push({
                    label: `${weaponLocalizedName}${t('sidebar.tags.suffix.god')}`,
                    desc: t('sidebar.tags.desc.weaponGod'),
                    icon: <FaCrown />,
                    color: theme.color,
                    score: 97,
                    bgGradient: theme.bgGradient,
                    shineGradient: theme.shineGradient,
                    themeColor: theme.themeColor,
                    weaponTier: 'god',
                    imageId: key,
                    imageType: 'weapon',
                });
            } else if (pickRate >= 0.3 && (avgWpnKills >= 2.5 || avgWpnDmg >= 700)) {
                const theme = getWeaponTagTheme(key, 'master');
                tags.push({
                    label: `${weaponLocalizedName}${t('sidebar.tags.suffix.master')}`,
                    desc: t('sidebar.tags.desc.weaponMaster'),
                    icon: <GiGunshot />,
                    color: theme.color,
                    score: 90,
                    bgGradient: theme.bgGradient,
                    themeColor: theme.themeColor,
                    weaponTier: 'master',
                    imageId: key,
                    imageType: 'weapon',
                });
            } else if (pickRate >= 0.35) {
                const theme = getWeaponTagTheme(key, 'user');
                tags.push({
                    label: `${weaponLocalizedName}${t('sidebar.tags.suffix.user')}`,
                    desc: t('sidebar.tags.desc.weaponUser'),
                    icon: <GiGunshot />,
                    color: theme.color,
                    score: 72,
                    themeColor: theme.themeColor,
                    weaponTier: 'user',
                    imageId: key,
                    imageType: 'weapon',
                });
            }
        });

        Object.entries(legendStats).forEach(([name, lstats]) => {
            const pickRate = lstats.count / totalGames;
            const avgLegRank = lstats.placement / lstats.count;
            const avgLegKills = lstats.kills / lstats.count;
            const legendKey = name.replace(/[^a-z]/g, '');
            const legendLocalizedName = legendLabel(t, name);

            if (pickRate >= 0.8)
                tags.push({ label: `${legendLocalizedName}${t('sidebar.tags.suffix.oneTrick')}`, desc: t('sidebar.tags.desc.legendOneTrick'), icon: <FaGem />, color: '#fff', score: 98, bgGradient: getDynamicGradient(legendKey), imageId: name, imageType: 'legend' });
            else if (pickRate >= 0.3 && (avgLegRank <= 5 || avgLegKills >= 3))
                tags.push({ label: `${legendLocalizedName}${t('sidebar.tags.suffix.master')}`, desc: t('sidebar.tags.desc.legendMaster'), icon: <FaMedal />, color: '#fff', score: 96, bgGradient: getDynamicGradient(legendKey), imageId: name, imageType: 'legend' });
            else if (pickRate >= 0.4)
                tags.push({ label: `${legendLocalizedName}${t('sidebar.tags.suffix.main')}`, desc: t('sidebar.tags.desc.legendMain'), icon: <FaStar />, color: '#a29bfe', score: 76, imageId: name, imageType: 'legend' });
        });

        const MAX_WEAPON_TAGS = 2;
        const MAX_LEGEND_TAGS = 1;
        let weaponCount = 0;
        let legendCount = 0;

        return tags
            .sort((a, b) => b.score - a.score)
            .filter((tag) => {
                if (tag.imageType === 'weapon') {
                    if (weaponCount >= MAX_WEAPON_TAGS) return false;
                    weaponCount += 1;
                } else if (tag.imageType === 'legend') {
                    if (legendCount >= MAX_LEGEND_TAGS) return false;
                    legendCount += 1;
                }
                return true;
            })
            .slice(0, maxTags);
    }, [history, user.role, t, maxTags]);

    useEffect(() => {
        // Desktop min_size.height is 780 — treat near-min as compact for layout + tag cap.
        const handleResize = () => {
            setViewMode(window.innerHeight <= 800 ? 'compact' : 'medium');
        };
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const hasRefreshButton = Boolean(onRefresh);
    useLayoutEffect(() => {
        const el = nameRef.current;
        const root = rootRef.current;
        if (!el || !root) return;
        const fitName = () => {
            let currentSize = effectiveMode === 'compact' ? 18 : 24;
            el.style.fontSize = `${currentSize}px`;
            while (el.scrollWidth > el.clientWidth && currentSize > MIN_NAME_FONT_SIZE) {
                currentSize--;
                el.style.fontSize = `${currentSize}px`;
            }
        };
        fitName();
        let isMounted = true;
        document.fonts.ready.then(() => {
            if (isMounted) fitName();
        });
        const observer = new ResizeObserver(() => {
            setAvatarSize(root.clientWidth > 480 ? 78 : 68);
            fitName();
        });
        observer.observe(root);
        return () => {
            isMounted = false;
            observer.disconnect();
        };
    }, [user.uid, user.name, effectiveMode, hasRefreshButton, cardView]);

    const rankIcon = rankImage(user.rankName);
    const displayRankName = rankLabel(t, user.rankName, user.rankDiv);
    const displayImage = legendImage(user.legend);
    const rankIconSize = dense ? '24px' : effectiveMode === 'compact' ? '28px' : '40px';
    /** Refresh button next to the name: one control height in both densities. */
    const btnSize = 28;
    const btnGap = dense ? 6 : 8;
    const totalLevel = ((user.prestige || 0) * 500) + (user.level || 0);
    // GEP player_stats only (local player, or someone who has used the app).
    const hasXp = !isHeaderLoading && typeof user.currentXp === 'number' && typeof user.neededXp === 'number' && user.neededXp > 0;
    const xpLabel = hasXp
        ? t('favorites.xpProgress', {
            current: formatNumber(user.currentXp!),
            needed: formatNumber(user.neededXp!),
            defaultValue: '{{current}} / {{needed}} XP',
        })
        : '';

    const cardPadding = dense ? '12px 10px' : effectiveMode === 'compact' ? '14px 12px' : '20px 16px';
    return (
        <div
            id="sidebar-profile"
            ref={rootRef}
            aria-busy={isHeaderLoading}
            aria-label={isHeaderLoading ? t('search.loadingProfile') : undefined}
            style={{
                width: '100%',
                height: '100%',
                background: 'transparent',
                color: 'var(--color-text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
            }}
        >
            <style>{SIDEBAR_STYLES}</style>

            <div style={{ padding: cardPadding, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>

                <XpRing size={avatarSize} current={user.currentXp ?? 0} needed={hasXp ? user.neededXp! : 0} label={xpLabel}>
                    <div style={{ width: avatarSize, height: avatarSize, borderRadius: radius.full, overflow: 'hidden', background: c.bgDeep }}>
                        {isHeaderLoading
                            ? <Skeleton height="100%" borderRadius={radius.full} />
                            : <img src={displayImage} alt="Legend" style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.1)' }} />}
                    </div>
                </XpRing>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', marginBottom: '4px', position: 'relative' }}>
                    {onRefresh && <div style={{ width: `${btnSize}px`, marginRight: `${btnGap}px`, flexShrink: 0 }} />}
                    <div
                        ref={nameRef}
                        title={user.name ?? undefined}
                        style={{ fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%', lineHeight: '1.2', textAlign: 'center' }}
                    >
                        {user.name || (isHeaderLoading ? <Skeleton width={120} height="1.2em" /> : '-')}
                    </div>
                    {onRefresh && (
                        <button
                            onClick={onRefresh}
                            disabled={isRefreshing}
                            title={t('controls.refresh')}
                            aria-label={t('controls.refresh')}
                            className="sidebar-refresh-btn"
                            style={{ width: `${btnSize}px`, height: `${btnSize}px`, minWidth: `${btnSize}px`, minHeight: `${btnSize}px`, marginLeft: `${btnGap}px`, borderRadius: '50%', background: 'transparent', border: 'none', color: 'var(--color-text-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, cursor: 'pointer', flexShrink: 0, transition: 'color 0.2s, transform 0.2s' }}
                        >
                            <FaSync className={isRefreshing ? 'spin-animation' : undefined} size={dense ? 12 : 14} />
                        </button>
                    )}
                </div>

                <div style={{ fontSize: dense ? fs.label : fs.body, color: 'var(--color-text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                    {isHeaderLoading
                        ? <Skeleton width={64} height="1lh" />
                        : <>{t('favorites.level')} {user.isLevelUnknown ? '-' : totalLevel}</>}
                </div>

                {hasXp && (
                    <div style={{ fontSize: dense ? fs.captionSm : fs.caption, color: c.textMuted, fontVariantNumeric: 'tabular-nums' }}>
                        {xpLabel}
                    </div>
                )}
                {canShowRecord && (
                    <div
                        role="tablist"
                        aria-label={t('profileRecord.switchLabel', { defaultValue: 'Profile card view' })}
                        style={{
                            display: 'inline-flex', marginTop: space[2], padding: 2, gap: space[1], borderRadius: radius.full, flexShrink: 0,
                            background: 'var(--color-bg-deep)', border: '1px solid var(--color-border)',
                        }}
                    >
                        {(['PROFILE', 'RECORD'] as const).map((v) => {
                            const active = cardView === v;
                            return (
                                <button
                                    key={v}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => chooseCardView(v)}
                                    style={{
                                        padding: dense ? '1px 7px' : '2px 9px', borderRadius: radius.full, border: 'none', cursor: 'pointer',
                                        fontSize: dense ? fs.captionSm : fs.caption, fontWeight: 700, lineHeight: 1.3, whiteSpace: 'nowrap',
                                        background: active ? 'var(--color-accent)' : 'transparent',
                                        color: active ? c.onAccent : 'var(--color-text-muted)',
                                    }}
                                >
                                    {v === 'PROFILE'
                                        ? t('profileRecord.tabProfile', { defaultValue: 'Profile' })
                                        : t('profileRecord.tabRecord', { defaultValue: 'Record' })}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Both views share one grid cell: the cell keeps the taller one's height,
                    so switching never resizes the card (or the stats card beside it). */}
                <div style={{ display: 'grid', width: '100%', marginTop: space[3] }}>
                {canShowRecord ? (
                    <div
                        aria-hidden={cardView !== 'RECORD'}
                        style={swapLayerStyle(cardView === 'RECORD')}
                    >
                        <ProfileRecordView account={account} dense={dense || effectiveMode === 'compact'} />
                    </div>
                ) : null}
                <div
                    aria-hidden={cardView !== 'PROFILE'}
                    style={{ ...swapLayerStyle(cardView === 'PROFILE'), display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                >

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: dense ? space[3] : space[5], marginBottom: space[3], background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', padding: dense ? '6px 10px' : '8px 15px', borderRadius: radius.md, width: '100%', boxSizing: 'border-box' }}>
                    {isHeaderLoading
                        ? <Skeleton width={rankIconSize} height={rankIconSize} borderRadius={radius.full} />
                        : <img src={rankIcon} alt="Rank" style={{ width: rankIconSize, height: rankIconSize, objectFit: 'contain' }} />}
                    <div style={{ textAlign: 'left', minWidth: 0 }}>
                        <div style={{ fontSize: dense ? fs.bodySm : fs.titleSm, fontWeight: 'bold', color: 'var(--color-text-secondary)', lineHeight: '1.2', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {isHeaderLoading
                                ? <Skeleton width={84} height="1lh" />
                                : user.isRankUnknown ? '-' : displayRankName || t('favorites.unranked')}
                        </div>
                        <div style={{ fontSize: dense ? fs.label : fs.bodySm, color: c.accent, fontFamily: font.num, fontVariantNumeric: 'tabular-nums', fontWeight: '600' }}>
                            {isHeaderLoading
                                ? <Skeleton width={60} height="1lh" />
                                : `${user.isRankUnknown ? '-' : formatNumber(user.rankScore || 0)} RP`}
                        </div>
                    </div>
                </div>

                {isHistoryLoading ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: space[3], width: '100%' }}>
                        {SKELETON_TAG_WIDTHS_PX.map((width) => <Skeleton key={width} width={width} height={TAG_HEIGHT_PX} />)}
                    </div>
                ) : playerTags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: space[3], width: '100%' }}>
                        {playerTags.map((tag, idx) => {
                            const isWeaponGod = tag.weaponTier === 'god';
                            const isWeaponMaster = tag.weaponTier === 'master';
                            const isWeaponUser = tag.weaponTier === 'user';
                            const accent = tag.themeColor ?? tag.color;
                            const useGradientBg = isWeaponGod || isWeaponMaster || (!!tag.bgGradient && !isWeaponUser);
                            const iconColor = tag.isRole
                                ? accent
                                : isWeaponUser
                                    ? accent
                                    : useGradientBg
                                        ? '#fff'
                                        : tag.color;
                            const labelColor = tag.isRole
                                ? tag.color
                                : isWeaponUser
                                    ? accent
                                    : useGradientBg
                                        ? '#fff'
                                        : tag.color;

                            return (
                            <div
                                key={idx}
                                className={`tag-item ${tag.isRole ? 'role-badge' : ''} ${isWeaponGod ? 'weapon-god-badge' : ''}`}
                                title={tag.desc}
                                style={{
                                    display: 'flex', alignItems: 'center',
                                    background: isWeaponGod
                                        ? tag.shineGradient
                                        : isWeaponMaster
                                            ? tag.bgGradient
                                            : isWeaponUser
                                                ? 'transparent'
                                                : tag.bgGradient ?? `${tag.color}22`,
                                    padding: '4px 10px', borderRadius: radius.sm,
                                    border: tag.isRole || isWeaponUser || isWeaponGod
                                        ? `1px solid ${accent}`
                                        : useGradientBg
                                            ? '1px solid transparent'
                                            : `1px solid ${tag.color}`,
                                    fontSize: fs.label, cursor: 'help',
                                    boxShadow: tag.isRole
                                        ? `0 0 10px ${tag.glow}, inset 0 0 5px ${tag.glow}`
                                        : isWeaponGod
                                            ? `0 0 10px ${accent}66, inset 0 0 5px ${accent}33`
                                            : isWeaponMaster
                                                ? '0 2px 6px rgba(0,0,0,0.3)'
                                                : 'none',
                                    letterSpacing: tag.isRole ? '1px' : 'normal',
                                }}
                            >
                                <span style={{
                                    color: iconColor,
                                    marginRight: '6px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    filter: tag.isRole || isWeaponGod
                                        ? `drop-shadow(0 0 3px ${accent})`
                                        : 'none',
                                }}>
                                    {tag.imageId && tag.imageType ? (
                                        <ProfileTagIcon
                                            imageId={tag.imageId}
                                            imageType={tag.imageType}
                                            color={labelColor}
                                            fallback={tag.icon}
                                        />
                                    ) : (
                                        tag.icon
                                    )}
                                </span>
                                <span style={{
                                    color: labelColor,
                                    fontWeight: '600',
                                    textShadow: tag.isRole
                                        ? `0 0 6px ${tag.glow}, 0 0 2px #000`
                                        : useGradientBg && !isWeaponUser
                                            ? '0 1px 2px rgba(0,0,0,0.4)'
                                            : 'none',
                                }}>
                                    {tag.label}
                                </span>
                            </div>
                            );
                        })}
                    </div>
                )}
                </div>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
