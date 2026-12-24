import type { Match } from '../types';

/** A v2 detail has no summary fields. Live copies must not overwrite synced RP. */
export function mergeStoredDetail(summary: Match, detail: Match): Match {
    const { events, itemUses, path, weaponTimeline, ringRounds, ringUnitsPerMeter } = detail;
    return markMatchDetailLoaded({ ...summary, events, itemUses, path, weaponTimeline, ringRounds, ringUnitsPerMeter });
}

export function hasMatchDetail(match: Partial<Match> | null | undefined): boolean {
    if (!match) return false;
    if (match._detailLoaded) return true;
    if ((match.events?.length ?? 0) > 0) return true;
    if ((match.path?.length ?? 0) > 0) return true;
    if ((match.weaponTimeline?.length ?? 0) > 0) return true;
    return false;
}

/** Live Store matches carry everything the current build captures (ringRounds included). */
export function markMatchDetailLoaded(match: Match): Match {
    return { ...match, _detailLoaded: true };
}
