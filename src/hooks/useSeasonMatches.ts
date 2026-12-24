import { useEffect, useRef, useState } from 'react';
import { readMatches, readRecentMatches, syncMatches, type MatchRange } from '../storage/matchStore';
import type { Match } from '../types';
import { isEventMode } from '../utils/matchMode';
import { findSeasonGroup, groupSeasons } from '../utils/seasonGroups';
import { resolveSeasonEndMs, type SeasonBoundary } from '../utils/seasons';

/** `matches` feeds every statistic; `eventMatches` is only for the event tab. */
type MatchGroups = { matches: Match[]; eventMatches: Match[] };
export type SeasonMatches = MatchGroups & { isSettled: boolean };
const NO_MATCHES: Match[] = [];
const NO_GROUPS: MatchGroups = { matches: NO_MATCHES, eventMatches: NO_MATCHES };

function splitEventMatches(all: Match[]): MatchGroups {
    return {
        matches: all.filter((match) => !isEventMode(match.mode)),
        eventMatches: all.filter((match) => isEventMode(match.mode)),
    };
}

/** One range per split: the selected split, or every started split of its season. */
export function rangesFor(seasons: SeasonBoundary[], seasonId: number, wholeSeason: boolean): MatchRange[] {
    const season = seasons.find((s) => s.id === seasonId);
    if (!season) return [];
    const splits = wholeSeason ? findSeasonGroup(groupSeasons(seasons), seasonId)?.splits ?? [season] : [season];
    return splits.map((split) => ({ from: split.startTime ?? 0, to: resolveSeasonEndMs(seasons, split.id) }));
}

/**
 * Publishes the stored matches, then the synced ones. The returned function drops every later result,
 * so a slow answer for the previous player or season never reaches the screen.
 */
export function loadSeasonMatches(
    uid: string,
    ranges: MatchRange[],
    force: boolean,
    publish: (value: SeasonMatches) => void,
): () => void {
    let isCancelled = false;
    const read = async () => splitEventMatches((await Promise.all(ranges.map((range) => readMatches(uid, range))))
        .flat().sort((a, b) => b.startTime - a.startTime));
    let groups = NO_GROUPS;
    const run = async () => {
        groups = await read();
        if (isCancelled) return;
        publish({ ...groups, isSettled: false });
        const results = await Promise.allSettled(ranges.map((range) => syncMatches(uid, range, { force })));
        for (const result of results) {
            if (result.status === 'rejected') console.warn('Match sync failed, keeping stored matches', result.reason);
        }
        if (isCancelled) return;
        // A failed later page can still have saved earlier ones.
        if (results.some((result) => result.status === 'rejected' || result.value.changed)) groups = await read();
        if (!isCancelled) publish({ ...groups, isSettled: true });
    };
    run().catch((error: unknown) => {
        console.error('Reading stored matches failed', error);
        if (!isCancelled) publish({ ...groups, isSettled: true });
    });
    return () => { isCancelled = true; };
}

/** Stored matches of the selected ranges; a new refreshToken forces a sync. */
export function useSeasonMatches(uid: string | null, ranges: MatchRange[], refreshToken: number): {
    matches: Match[];
    eventMatches: Match[];
    isLoading: boolean;
    hasLoaded: boolean;
} {
    const key = uid && ranges.length > 0 ? `${uid}|${ranges.map((r) => `${r.from}:${r.to ?? ''}`).join()}` : null;
    const [loaded, setLoaded] = useState<SeasonMatches & { key: string | null }>(
        { key: null, ...NO_GROUPS, isSettled: false },
    );
    const lastToken = useRef(refreshToken);

    useEffect(() => {
        if (!uid || !key) return;
        const isForced = lastToken.current !== refreshToken;
        lastToken.current = refreshToken;
        return loadSeasonMatches(uid, ranges, isForced, (value) => setLoaded({ ...value, key }));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` holds the range values; a new array is not a new range
    }, [uid, key, refreshToken]);

    const current = key !== null && loaded.key === key ? loaded : null;
    const { matches, eventMatches } = current ?? NO_GROUPS;
    const hasLoaded = !!current && (current.isSettled || matches.length > 0 || eventMatches.length > 0);
    return { matches, eventMatches, hasLoaded, isLoading: !!uid && !hasLoaded };
}

const RECENT_MATCHES = 20;

/** Newest stored matches of any season (player tags do not follow the season picker). */
export function useRecentMatches(uid: string | null, seasonMatches: Match[]): Match[] {
    const [loaded, setLoaded] = useState<{ uid: string | null; matches: Match[] }>({ uid: null, matches: NO_MATCHES });
    useEffect(() => {
        if (!uid) return;
        let isCancelled = false;
        readRecentMatches(uid, RECENT_MATCHES)
            .then((matches) => { if (!isCancelled) setLoaded({ uid, matches }); })
            .catch((error: unknown) => console.error('Reading recent matches failed', error));
        return () => { isCancelled = true; };
    }, [uid, seasonMatches]);
    return loaded.uid === uid ? loaded.matches : NO_MATCHES;
}
