import { legendId } from './gameIds';
import { hasUsableMatchStats, type MatchHistory } from './match';

export type HighlightMetric = 'damage' | 'kills' | 'assists';

export const MAX_HIGHLIGHT_GAMES = 20;

export function highlightGames(matches: MatchHistory[]): MatchHistory[] {
    return matches
        .filter(match => hasUsableMatchStats(match) && legendId(match.legend))
        .sort((a, b) => (b.startTime ?? 0) - (a.startTime ?? 0))
        .slice(0, MAX_HIGHLIGHT_GAMES);
}

export function defaultHighlightIndex(games: MatchHistory[]): number {
    let bestIndex = 0;
    for (let i = 1; i < games.length; i++) {
        if ((games[i].damage ?? 0) > (games[bestIndex].damage ?? 0)) bestIndex = i;
    }
    return bestIndex;
}

export function highlightBars(games: MatchHistory[], metric: HighlightMetric): number[] {
    const values = games.map(game => Math.max(0, game[metric] ?? 0));
    const maximum = Math.max(0, ...values);
    return values.map(value => maximum > 0 ? value / maximum : 0);
}
