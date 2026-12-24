import { apiGet } from '../api/client';
import type { PlayerResponse } from '../api/types';
import type { AccountStats } from '../types';
import { getMeta } from '../storage/metaStore';
import { fetchPlayer } from '../storage/playerStore';
import { legendId } from '../utils/gameIds';
import { formatFullRankName } from '../utils/helpers';

export interface SearchCandidate {
    uid: string;
    name: string;
    hw?: string | number | null;
    rankScore?: number;
    rankName?: string;
    level?: number;
    legend?: string | null;
    updatedAt?: string | null;
}

export interface PlayerProfile {
    /** Main uid: a linked platform id resolves to it. */
    uid: string;
    name?: string;
    level?: number;
    prestige?: number;
    rankName?: string;
    rankScore?: number;
    legend?: string | null;
    role?: string;
    currentXp: number | null;
    neededXp: number | null;
    account: AccountStats | null;
    seasonIds: number[];
    /** This is the stored copy; a call without `shouldDefer` has newer values. */
    isPending: boolean;
}

export interface SeasonConfig {
    id: number;
    name: string;
    startTime: number;
    endTime: number | null;
}

type ProfileRow = NonNullable<PlayerResponse['profile']>;
type SearchHit = Pick<ProfileRow, 'uid' | 'name' | 'hw' | 'level' | 'rankName' | 'rankDiv' | 'rankScore' | 'legend'> & {
    updatedAt: number | null;
};

const rankLabel = ({ rankName, rankDiv }: Pick<ProfileRow, 'rankName' | 'rankDiv'>): string | undefined =>
    rankName ? formatFullRankName(rankName, rankDiv) : undefined;

export const searchCandidates = async (query: string): Promise<SearchCandidate[]> => {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const { results, als } = await apiGet<{ results: SearchHit[]; als?: 'failed' }>(`/search?${new URLSearchParams({ q: trimmed })}`);
    // "failed" is a lookup that did not finish, not an unknown name.
    if (als === 'failed') throw new Error('Player lookup failed');
    return results.map((hit) => ({
        uid: hit.uid,
        name: hit.name,
        hw: hit.hw,
        rankScore: hit.rankScore ?? undefined,
        rankName: rankLabel(hit),
        level: hit.level ?? undefined,
        legend: legendId(hit.legend),
        updatedAt: hit.updatedAt == null ? null : new Date(hit.updatedAt).toISOString(),
    }));
};

function toAccountStats({ uid, accountStats: stats }: PlayerResponse): AccountStats | null {
    if (!stats) return null;
    return {
        uid,
        gep_season: stats.brRankedLatest?.season ?? null,
        career: stats.career,
        br_ranked_latest: stats.brRankedLatest,
        br_unranked_latest: stats.brUnrankedLatest,
        br_ranked_history: stats.brRankedHistory,
        br_unranked_history: stats.brUnrankedHistory,
        captured_at: new Date(stats.updatedAt).toISOString(),
    };
}

/** Null when the server does not know the player. */
export const fetchPlayerProfile = async (uid: string, shouldDefer: boolean): Promise<PlayerProfile | null> => {
    const player = await fetchPlayer(uid, shouldDefer);
    if (!player) return null;
    const { profile, seasonIds } = player;
    return {
        uid: player.uid,
        name: profile?.name,
        level: profile?.level ?? undefined,
        prestige: profile?.prestige ?? undefined,
        rankName: profile ? rankLabel(profile) : undefined,
        rankScore: profile?.rankScore ?? undefined,
        legend: profile?.legend ? legendId(profile.legend) : undefined,
        role: profile?.role ?? undefined,
        currentXp: profile?.currentXp ?? null,
        neededXp: profile?.neededXp ?? null,
        account: toAccountStats(player),
        seasonIds,
        isPending: player.als === 'pending',
    };
};

export const fetchSeasons = async (): Promise<SeasonConfig[]> => {
    const seasons = await getMeta<SeasonConfig[]>('seasons');
    return [...seasons ?? []].sort((a, b) => b.startTime - a.startTime);
};
