import type { Match, WeaponTimelineEntry } from '../types';
import { normalizeWeaponCombat } from './weaponMatchStats';

const MIN_LOADOUT_MS = 15_000;

export type WeaponRow = { id: string; holdMs: number; kills: number; assists: number };

export function getWeaponRows(match: Match): WeaponRow[] {
    const rows = new Map<string, WeaponRow>();
    for (const [weapon, stats] of Object.entries(normalizeWeaponCombat(match.weaponCombat))) {
        if (!stats.holdMs && !stats.kills && !stats.assists) continue;
        const id = weapon.replace(/-akimbo$/, '');
        const row = rows.get(id) ?? { id, holdMs: 0, kills: 0, assists: 0 };
        row.holdMs += stats.holdMs;
        row.kills += stats.kills;
        row.assists += stats.assists;
        rows.set(id, row);
    }
    return [...rows.values()].sort((a, b) => b.kills - a.kills || b.holdMs - a.holdMs);
}

export function cleanLoadoutTimeline(entries: WeaponTimelineEntry[] = []): WeaponTimelineEntry[] {
    const sorted = [...entries].sort((a, b) => a.timestamp - b.timestamp)
        .filter(entry => entry.primary || entry.secondary);
    const rows: WeaponTimelineEntry[] = [];
    let previousWeapons: string | undefined;
    for (const [index, entry] of sorted.entries()) {
        const next = sorted[index + 1];
        if (next && next.timestamp - entry.timestamp < MIN_LOADOUT_MS) continue;
        const weapons = [entry.primary, entry.secondary].filter(Boolean).sort().join(',');
        if (weapons === previousWeapons) continue;
        rows.push(entry);
        previousWeapons = weapons;
    }
    return rows;
}
