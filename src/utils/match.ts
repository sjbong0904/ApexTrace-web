import type { MatchEvent, WeaponCombatMap } from '../types';

export interface MatchHistory {
    kills?: number | null;
    damage?: number | null;
    assists?: number | null;
    knocks?: number | null;
    /** Team kills incl. the player (0 when it was not recorded). */
    squadKills?: number | null;
    /** Combat-log death count. */
    deaths: number;
    /** Throwable damage of all kinds; null when the build did not record it. */
    grenadeDamage?: number | null;
    placement?: number | string | null;
    legend?: string | null;
    playerName?: string;
    map?: string | null;
    teamStats?: Array<{ name?: string; uid?: string | null; legend?: string | null }>;
    startTime?: number;
    endTime?: number;
    loadout?: {
        primary?: string | null;
        secondary?: string | null;
    };
    /** Per-weapon combat summary (summary-safe). */
    weaponCombat?: WeaponCombatMap;
    /** Weapons that knocked / eliminated the local player (summary-safe). */
    weaponThreats?: import('../types').WeaponThreatMap;
    weaponTimeline?: import('../types').WeaponTimelineEntry[];
    /** Present on detail-loaded matches. */
    events?: MatchEvent[];
    /** GEP signals missing/estimated at capture; shown in the incomplete-badge tooltip. */
    missingSignals?: string[];
}

type MatchStatsLike = {
    placement?: number | string | null;
    kills?: number | null;
    assists?: number | null;
    damage?: number | null;
};

/**
 * Untrusted tab stats — exclude from averages and WR.
 * The background nulls placement/kills/assists/damage when the scoreboard was
 * unreliable, so null stats are the incomplete marker.
 */
export const hasUsableMatchStats = (match?: MatchStatsLike | null): boolean => {
    if (!match) return false;
    if (match.placement == null) return false;
    if (match.kills == null && match.assists == null && match.damage == null) return false;
    return true;
};

export const isIncompleteMatchStats = (match?: MatchStatsLike | null): boolean =>
    !hasUsableMatchStats(match);

export interface Season {
    id: number;
    name: string;
    startTime: number | null;
    /** Epoch ms exclusive end; null/undefined = open-ended or unknown */
    endTime?: number | null;
}
