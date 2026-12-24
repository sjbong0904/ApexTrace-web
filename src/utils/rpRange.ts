/**
 * Range options for the sidebar RP chart (20 / 50 / whole selected split or season).
 * The placement blocks and summary under the chart stay on the last 20 games; only the chart
 * and its RP numbers follow this range. "all" = every ranked game in the history the chart
 * receives, which App already narrows to the selected split (or whole season).
 */
export type RpRange = 20 | 50 | 'all';

export const RP_RANGES: readonly RpRange[] = [20, 50, 'all'];

/** Minimum x slots, so a short history keeps the same point spacing as the 20 view. */
export const RP_CHART_MIN_SLOTS = 20;

/** Above this many slots the per-game dots are hidden (only the newest dot is drawn). */
export const RP_CHART_MAX_DOT_SLOTS = 50;

/** Newest-first list → the games inside the range (still newest-first). */
export function sliceRpRange<T>(newestFirst: readonly T[], range: RpRange): T[] {
    return range === 'all' ? [...newestFirst] : newestFirst.slice(0, range);
}

/**
 * Number of x slots on the chart: one per game, at least 20, at most the range.
 * Under 20 games the line starts at the left and the right side stays empty (same spacing as the
 * 20 view). Between 20 and the range the games fill the width, so a 50 view with 27 games is
 * not squeezed into the left half.
 */
export function rpChartSlots(gameCount: number, range: RpRange): number {
    const fitted = Math.max(RP_CHART_MIN_SLOTS, gameCount);
    return range === 'all' ? fitted : Math.min(range, fitted);
}

export function showRpDots(slots: number): boolean {
    return slots <= RP_CHART_MAX_DOT_SLOTS;
}

type TierRun = { from: number; to: number; color: string };

/** A match's ending tier colors the segment leading to it. Runs share their boundary point. */
export function tierRuns(colors: string[]): TierRun[] {
    const runs: TierRun[] = [];
    for (let i = 1; i < colors.length; i++) {
        const color = colors[i];
        const previous = runs[runs.length - 1];
        if (previous?.color === color) previous.to = i;
        else runs.push({ from: i - 1, to: i, color });
    }
    return runs;
}
