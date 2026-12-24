import type { Match } from '../types';
import { hasMatchDetail } from './matchDetail';
import { getUltimatesUsed } from './matchDetailStats';

export const ITEM_GROUPS = [
    ['healing', ['shield_cell', 'shield_battery', 'syringe', 'med_kit', 'phoenix_kit']],
    ['ordnance', ['frag_grenade', 'arc_star', 'thermite_grenade']],
    ['other', ['ultimate_accelerant', 'evac_tower']],
] as const;
export type ItemGroup = { key: 'healing' | 'ordnance' | 'other'; items: { id: string; count: number }[] };
export type MatchUsageState = { ultimates: number | null } & (
    | { items: 'recorded'; groups: ItemGroup[] }
    | { items: 'missing' } | { items: 'loading' });

export function getMatchUsage(match: Match): MatchUsageState {
    const ultimates = getUltimatesUsed(match);
    if (!Array.isArray(match.itemUses)) {
        return { ultimates, items: hasMatchDetail(match) ? 'missing' : 'loading' };
    }

    const counts = new Map<string, number>();
    for (const { id } of match.itemUses) counts.set(id, (counts.get(id) ?? 0) + 1);

    const groups = ITEM_GROUPS.map(([key, ids]) => ({
        key,
        items: ids.map(id => ({ id, count: counts.get(id) ?? 0 })),
    }));
    return { ultimates, items: 'recorded', groups };
}
