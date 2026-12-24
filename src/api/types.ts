import type { AccountStats } from '../types';
import type { SplitPeak } from '../utils/splitPeaks';

export type SplitPeaksResponse = { peaks: SplitPeak[] };

export type MetaVersions = {
    seasons: number;
    weapons: number;
    constants: number;
    images: number;
    codes: number;
    languages: Record<string, number>;
};

export type MatchPage = {
    cols: string[];
    rows: unknown[][];
    deleted: string[];
    nextCursor: string | null;
    hasMore: boolean;
    codesV: number;
};

type PlayerRank = {
    rankScore: number | null;
    rankName: string | null;
    rankDiv: number | null;
    level: number | null;
    prestige: number | null;
    legend: string | null;
};

export type PlayerResponse = {
    uid: string;
    profile: PlayerRank & {
        uid: string;
        name: string;
        hw: number | null;
        platformId: string | null;
        currentXp: number | null;
        neededXp: number | null;
        avatar: string | null;
        role: string | null;
        levelSrc: string | null;
        rankSrc: string | null;
        gepSyncedAt: number | null;
        alsSyncedAt: number | null;
        lastSeenAt: number | null;
    } | null;
    accountStats: {
        career: AccountStats['career'];
        brRankedLatest: AccountStats['br_ranked_latest'];
        brUnrankedLatest: AccountStats['br_unranked_latest'];
        brRankedHistory: AccountStats['br_ranked_history'];
        brUnrankedHistory: AccountStats['br_unranked_history'];
        brRankedAt: number | null;
        updatedAt: number;
    } | null;
    rankSnapshots: (PlayerRank & { day: string; source: string })[];
    seasonIds: number[];
    /** pending: stored copy, ask again for the refreshed one. failed: the refresh did not work. */
    als?: 'pending' | 'failed';
};
