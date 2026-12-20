import { useMemo } from 'react';
import { resolveCurrentSeason, type SeasonBoundary } from './seasons';
import { parseSeasonNumberFromName } from './seasonGroups';

/**
 * Season rows for the dropdown, limited to seasons where this player has stored matches.
 * A season counts when any of its splits has data, and all of that season's splits stay
 * (the split buttons keep their own "not started" handling). The current season is always kept.
 *
 * Falls back to the full list when there are no season ids.
 */
export function useSeasonsWithData<T extends SeasonBoundary>(ids: ReadonlySet<number> | null, seasons: T[]): T[] {
    return useMemo(() => {
        if (!ids || ids.size === 0) return seasons;
        const keyOf = (s: T) => {
            const n = parseSeasonNumberFromName(s.name);
            return n != null ? `s${n}` : `id:${s.id}`;
        };
        const keep = new Set<string>();
        for (const s of seasons) {
            if (ids.has(s.id)) keep.add(keyOf(s));
        }
        const current = resolveCurrentSeason(seasons);
        if (current) keep.add(keyOf(current));
        return seasons.filter((s) => keep.has(keyOf(s)));
    }, [ids, seasons]);
}
