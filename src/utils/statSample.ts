/** One or two games can show a 100% win rate or a huge K/D, so rates and averages need more. */
const MIN_SAMPLE_GAMES = 3;

export const hasEnoughGames = (games: number): boolean => games >= MIN_SAMPLE_GAMES;

/** First ranked row with enough games, else the most played one. */
export function pickBest<T extends { games: number }>(ranked: readonly T[]): T | null {
    let mostPlayed: T | null = null;
    for (const row of ranked) {
        if (hasEnoughGames(row.games)) return row;
        if (!mostPlayed || row.games > mostPlayed.games) mostPlayed = row;
    }
    return mostPlayed;
}
