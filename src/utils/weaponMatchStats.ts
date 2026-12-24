import type {
    MatchEvent,
    WeaponCombatEntry,
    WeaponCombatMap,
    WeaponThreatMap,
    WeaponTimelineEntry,
} from '../types';
import { weaponId as toWeaponId } from './gameIds';

export type MatchWeaponStatsInput = {
    startTime?: number;
    endTime?: number;
    playerName?: string | null;
    placement?: number | string | null;
    loadout?: { primary?: string | null; secondary?: string | null } | null;
    weaponTimeline?: WeaponTimelineEntry[] | null;
    events?: MatchEvent[] | null;
    weaponCombat?: unknown;
};

const ensureEntry = (map: WeaponCombatMap, weapon: string): WeaponCombatEntry => {
    if (!map[weapon]) {
        map[weapon] = { holdMs: 0, kills: 0, deaths: 0, assists: 0, qualify: false };
    }
    return map[weapon];
};

export const normalizeWeaponCombat = (value: unknown): WeaponCombatMap => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const out: WeaponCombatMap = Object.create(null);
    for (const [rawKey, rawEntry] of Object.entries(value as Record<string, unknown>)) {
        const id = toWeaponId(rawKey);
        if (!id) continue;
        const entry = rawEntry && typeof rawEntry === 'object' && !Array.isArray(rawEntry)
            ? rawEntry as Record<string, unknown>
            : {};
        const kills = Number(entry.kills) || 0;
        const assists = Number(entry.assists) || 0;
        const deaths = Number(entry.deaths) || 0;
        const holdMs = Number(entry.holdMs) || 0;
        const qualify = Boolean(entry.qualify);
        if (holdMs === 0 && kills === 0 && deaths === 0 && !qualify && assists === 0) continue;
        const merged = ensureEntry(out, id);
        merged.holdMs += holdMs;
        merged.kills += kills;
        merged.deaths += deaths;
        merged.assists += assists;
        merged.qualify ||= qualify;
    }
    return out;
};

/** Weapon with the most kills (then assists, then hold time) this match, or null when none is known. */
export const getBestWeapon = (
    match: Pick<MatchWeaponStatsInput, 'weaponCombat'>,
): ({ id: string } & WeaponCombatEntry) | null => {
    const entries = Object.entries(normalizeWeaponCombat(match.weaponCombat)).filter(([id]) => id && id.toLowerCase() !== 'unknown');
    if (entries.length === 0) return null;
    entries.sort(([, a], [, b]) =>
        (b.kills - a.kills) || ((b.assists || 0) - (a.assists || 0)) || ((b.holdMs || 0) - (a.holdMs || 0)));
    const [id, entry] = entries[0];
    return { id, ...entry };
};

export const normalizeWeaponThreats = (value: unknown): WeaponThreatMap => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const out: WeaponThreatMap = Object.create(null);
    for (const [rawKey, rawEntry] of Object.entries(value as Record<string, unknown>)) {
        const id = toWeaponId(rawKey);
        if (!id) continue;
        const entry = rawEntry && typeof rawEntry === 'object' && !Array.isArray(rawEntry)
            ? rawEntry as Record<string, unknown>
            : {};
        const kills = Number(entry.kills) || 0;
        const knockdowns = Number(entry.knockdowns) || 0;
        if (kills === 0 && knockdowns === 0) continue;
        const merged = out[id] ??= { kills: 0, knockdowns: 0 };
        merged.kills += kills;
        merged.knockdowns += knockdowns;
    }
    return out;
};

/** Format milliseconds as hh:mm (table-friendly; seconds omitted). */
export const formatHoldDuration = (ms: number): string => {
    const totalMin = Math.max(0, Math.floor((Number(ms) || 0) / 60000));
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/** Integer match count for weapon usage display. */
export const formatUsageGames = (usageGames: number): string =>
    String(Math.max(0, Math.round(Number.isFinite(usageGames) ? usageGames : 0)));
