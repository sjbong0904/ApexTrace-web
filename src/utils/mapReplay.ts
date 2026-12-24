import type { Match, RingRound } from '../types';
import { DEFAULT_RING_UNITS_PER_METER, resolveRingCenter } from './ringOverlay';
import { isDeadAtEnd, splitLives } from './matchRoute';

/**
 * Premium map replay timeline. Everything is in epoch ms (path.t and ring sample t share the
 * same Date.now() clock) and location meters (rings are divided by ringUnitsPerMeter).
 */

export interface ReplayPoint { t: number; x: number; y: number }
export interface ReplayLife {
    points: ReplayPoint[];
    /** The same points, split where tracking was lost. */
    stretches: ReplayPoint[][];
    startT: number;
    endT: number;
}
export interface ReplayRingSample { t: number; x: number; y: number; r: number }
/** One announced ring per round (a match has exactly one ring per round). */
export interface ReplayNextRing {
    /** Revealed at (GEP next_ring receipt). */
    t: number;
    round: number;
    /** null when the center was never captured (player gone before it closed, or GEP bug). */
    x: number | null;
    y: number | null;
    r: number;
    /** Has a known center and isn't the final point-sized ring. */
    drawable: boolean;
}

export interface MapReplay {
    startT: number;
    endT: number;
    lives: ReplayLife[];
    activeSamples: ReplayRingSample[];
    nextRings: ReplayNextRing[];
    /** Won or left the match alive → the last life never "dies" at the end of the timeline. */
    survived: boolean;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

type RawPoint = { x?: unknown; y?: unknown; t?: unknown; s?: unknown; p?: unknown };

const validRingSample = (s: { x?: unknown; y?: unknown; r?: unknown; t?: unknown }) =>
    isNum(s.t) && isNum(s.x) && isNum(s.y) && isNum(s.r) && !(s.x === 0 && s.y === 0);

export const buildMapReplay = (match: Match): MapReplay | null => {
    const rawPath = (Array.isArray(match.path) ? match.path : []) as RawPoint[];
    const timed = rawPath
        .filter((pt) => pt && isNum(pt.x) && isNum(pt.y) && isNum(pt.t))
        .map((pt) => ({ x: pt.x as number, y: pt.y as number, t: pt.t as number, s: isNum(pt.s) ? pt.s : undefined, p: pt.p }))
        .sort((a, b) => a.t - b.t);
    if (timed.length < 2) return null;

    const lives: ReplayLife[] = splitLives(timed, match).map((life) => {
        const stretches = life.map((stretch) => stretch.map(({ t, x, y }) => ({ t, x, y })));
        const points = stretches.flat();
        return { points, stretches, startT: points[0].t, endT: points[points.length - 1].t };
    });
    if (lives.length === 0) return null;

    const k = match.ringUnitsPerMeter && match.ringUnitsPerMeter > 0
        ? match.ringUnitsPerMeter
        : DEFAULT_RING_UNITS_PER_METER;
    const rounds: RingRound[] = Array.isArray(match.ringRounds) ? match.ringRounds : [];

    const activeSamples: ReplayRingSample[] = rounds
        .flatMap((rd) => (Array.isArray(rd.activeSamples) ? rd.activeSamples : []))
        .filter(validRingSample)
        .map((s) => ({ t: s.t, x: s.x / k, y: s.y / k, r: s.r / k }))
        .sort((a, b) => a.t - b.t);

    const nextRings: ReplayNextRing[] = rounds
        .filter((rd) => isNum(rd.revealedAt) && isNum(rd.nextRingRadius))
        .map((rd) => {
            // GEP next_ring x/y are garbage — center comes from the round's final active_ring.
            const center = resolveRingCenter(rd);
            const hasCenter = center != null;
            const r = (rd.nextRingRadius as number) / k;
            return {
                t: rd.revealedAt as number,
                round: rd.round,
                x: center ? center.x / k : null,
                y: center ? center.y / k : null,
                r,
                // Final "ring" (radius ≈ 1 unit) is a point — nothing to show.
                drawable: hasCenter && r >= 1,
            };
        })
        .sort((a, b) => a.t - b.t);

    // Timeline starts at the start marker (first landed point). A ring revealed earlier is still
    // shown from t=0 because frames look up the latest event at or before t.
    const startT = lives[0].startT;
    const endTimes = [lives[lives.length - 1].endT];
    if (activeSamples.length > 0) endTimes.push(activeSamples[activeSamples.length - 1].t);
    const endT = Math.max(...endTimes);
    if (!(endT > startT)) return null;

    return { startT, endT, lives, activeSamples, nextRings, survived: Number(match.placement) === 1 || !isDeadAtEnd(match) };
};
