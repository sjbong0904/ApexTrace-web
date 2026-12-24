import type { Match } from '../types';
import { isSelfTeammateEntry, normalizeTeammateUid } from './teammateStats';
import { isSamePlayer } from './helpers';

const MAX_TEAMMATES = 2;

type Teammate = Match['teamStats'][number];

function countGamesTogether(member: Teammate, match: Match, history: readonly Match[]) {
    const uid = normalizeTeammateUid(member.uid);
    let games = 1;
    for (const game of history) {
        if (game === match || (match.matchId && game.matchId === match.matchId)) continue;
        const playedTogether = game.teamStats?.some(other => {
            const otherUid = normalizeTeammateUid(other.uid);
            return uid && otherUid ? uid === otherUid : isSamePlayer(member.name, other.name);
        });
        if (playedTogether) games++;
    }
    return games;
}

export function getSquadKills(match: Match, history: readonly Match[] = []) {
    const members = match.teamStats
        .filter(member => !isSelfTeammateEntry(member, match.playerName, match.platformId))
        .sort((a, b) => (b.kills ?? -1) - (a.kills ?? -1))
        .slice(0, MAX_TEAMMATES)
        .map(member => ({
            ...member,
            kills: member.kills ?? null,
            games: countGamesTogether(member, match, history),
        }));
    const total = members.reduce((sum, member) => sum + (member.kills ?? 0), match.kills ?? 0);
    return { total, members };
}
