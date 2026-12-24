import type { Season } from './match';

export type SplitPeak = { seasonId: number; rankScore: number };
export type SplitPeakPoint = SplitPeak & { season: number; split: number };

const MIN_POINTS = 2;
const MAX_POINTS = 10;
const SPLIT_NAME = /^Season\s*(\d+)\s*:\s*Split\s*(\d+)$/i;

export function parseSplitName(name: string | undefined): { season: number; split: number } | null {
    const match = name?.match(SPLIT_NAME);
    return match ? { season: Number(match[1]), split: Number(match[2]) } : null;
}

export function splitPeakPoints(peaks: SplitPeak[], seasons: Season[]): SplitPeakPoint[] {
    const names = new Map(seasons.map(season => [season.id, season.name]));
    const points: SplitPeakPoint[] = [];
    for (const peak of peaks) {
        if (peak.rankScore <= 0) continue;
        const parsed = parseSplitName(names.get(peak.seasonId));
        if (!parsed) continue;
        points.push({ ...peak, ...parsed });
    }

    if (points.length < MIN_POINTS) return [];
    return points
        .sort((a, b) => a.season - b.season || a.split - b.split)
        .slice(-MAX_POINTS);
}
