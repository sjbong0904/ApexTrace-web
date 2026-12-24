import type { Match } from '../types';
import { groundPathPoints } from './groundPath';
import { getCssPos, isSamePlayer } from './helpers';

/** How a route is split, colored and marked: shared by the share card, the match map and the replay. */

/** `x`/`y`: map percent. `t`: epoch ms, or null when the match has no times. */
export type RoutePoint = { x: number; y: number; t: number | null };
/** One life: a line for each stretch without a tracking gap. */
export type RouteLife = RoutePoint[][];
export type RouteMarker = {
    kind: 'start' | 'respawn' | 'death' | 'win' | 'end';
    point: RoutePoint;
    color: string;
    /** Markers that belong together: `start`, `end`, or `respawn-<life>` for a death and its respawn. */
    group: string;
};

/** Brand gradient from the logo, for the first life. */
export const ROUTE_COLORS = ['#f57535', '#e45f51', '#ff7b8f'] as const;
/** One gradient per life, far apart in hue so that lives stay distinct where they cross. */
const LIFE_COLORS: readonly (readonly string[])[] = [
    ROUTE_COLORS,
    ['#4cc9f0', '#4cb0f5', '#5b93ff'],
    ['#b7e34b', '#8ddf62', '#5fd97a'],
    ['#c79bff', '#d98af5', '#ee7fe0'],
];
export const ROUTE_WIDTH = 1.8;
export const ROUTE_CASING_WIDTH = 4;
export const ROUTE_CASING_OPACITY = 0.85;
/** Dark color behind the route and its markers. */
export const ROUTE_BACKGROUND = '#0f0f10';
const END_MARKER_COLOR = '#ffffff';
const WIN_MARKER_COLOR = '#ffc93c';
/** Marker sizes on the share card in px: icon sizes, and disc radii from the outside in. */
export const ROUTE_MARKER_PX = {
    death: 17,
    win: 20,
    iconCasing: 3,
    respawn: [7, 5.4],
    end: [8.2, 6.6],
    startCore: 4.6,
} as const;
/** Map percent. */
const RESPAWN_GAP = 8;

export const routeLifeColors = (life: number): readonly string[] => LIFE_COLORS[life % LIFE_COLORS.length];

/** The color at `ratio` (0 to 1) along evenly spaced `#rrggbb` colors. */
export function blendColors(colors: readonly string[], ratio: number): string {
    const position = ratio * (colors.length - 1);
    const index = Math.min(Math.floor(position), colors.length - 2);
    const channels = (color: string) => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    const to = channels(colors[index + 1]);
    const mixed = channels(colors[index]).map((from, i) => Math.round(from + (to[i] - from) * (position - index)));
    return `rgb(${mixed.join(', ')})`;
}

/** A line keeps to its own life's colors: only the death and respawn markers show which life comes next. */
export const routeColor = (life: number, ratio: number): string => blendColors(routeLifeColors(life), ratio);

const toMapPercent = (match: Match, point: { x: number; y: number }) =>
    getCssPos(point.x, point.y, match.map, match.startTime ?? match.endTime);

/** The ground route as lives, each split into stretches without a tracking gap. */
export function splitLives<T extends { x: number; y: number; s?: number | null }>(points: T[], match: Match): T[][][] {
    const pointsByLife = new Map<number, T[]>();
    for (const point of points) {
        const id = point.s ?? 0;
        if (!pointsByLife.has(id)) pointsByLife.set(id, []);
        pointsByLife.get(id)!.push(point);
    }
    const lives: T[][][] = [];
    for (const [, lifePoints] of [...pointsByLife].sort(([a], [b]) => a - b)) {
        const life: T[][] = [];
        let previous: { x: number; y: number } | undefined;
        for (const point of groundPathPoints(lifePoints)) {
            const pos = toMapPercent(match, point);
            if (!previous || Math.hypot(pos.x - previous.x, pos.y - previous.y) > RESPAWN_GAP) life.push([]);
            life[life.length - 1].push(point);
            previous = pos;
        }
        if (life.length) lives.push(life);
    }
    // Old matches have no life ids, so a long jump is the only sign of a respawn.
    const hasLifeIds = points.some(point => point.s !== undefined && point.s !== null);
    return hasLifeIds ? lives : lives.flatMap(life => life.map(stretch => [stretch]));
}

export const toRouteLives = (match: Match, lives: { x: number; y: number; t?: number }[][][]): RouteLife[] =>
    lives.map(life => life.map(stretch => stretch.map(point => ({ ...toMapPercent(match, point), t: point.t ?? null }))));

export function matchRouteLives(match: Match): RouteLife[] {
    const path = (Array.isArray(match.path) ? match.path : [])
        .filter(point => Number.isFinite(point?.x) && Number.isFinite(point?.y));
    const lives = toRouteLives(match, splitLives(path, match));
    const stretches = lives.flat();
    return stretches.length === 1 && stretches[0].length < 2 ? [] : lives;
}

const lifeStart = (life: RouteLife) => life[0][0];
const lifeEnd = (life: RouteLife) => life.at(-1)!.at(-1)!;

/** False when the player was still alive at the end, e.g. after leaving the match early. */
export function isDeadAtEnd(match: Match): boolean {
    const lastTime = (type: string) => (Array.isArray(match.events) ? match.events : [])
        .filter(event => event.type === type && isSamePlayer(event.victim, match.playerName))
        .reduce((latest, event) => Math.max(latest, event.timestamp), 0);
    const death = lastTime('death');
    return death > 0 ? death > lastTime('respawn') : match.deaths > 0;
}

function endMarker(match: Match, point: RoutePoint): RouteMarker {
    if (Number(match.placement) === 1) return { kind: 'win', point, color: WIN_MARKER_COLOR, group: 'end' };
    return { kind: isDeadAtEnd(match) ? 'death' : 'end', point, color: END_MARKER_COLOR, group: 'end' };
}

/** In drawing order: where markers overlap, the later one matters more. */
export function routeMarkers(match: Match, lives: RouteLife[]): RouteMarker[] {
    if (!lives.length) return [];
    const respawns = lives.slice(1).map((life, i) => ({
        start: lifeStart(life), death: lifeEnd(lives[i]), color: routeLifeColors(i + 1)[0], group: `respawn-${i + 1}`,
    }));
    return [
        ...respawns.map(({ start, color, group }): RouteMarker => ({ kind: 'respawn', point: start, color, group })),
        ...respawns.map(({ death, color, group }): RouteMarker => ({ kind: 'death', point: death, color, group })),
        { kind: 'start', point: lifeStart(lives[0]), color: ROUTE_COLORS[0], group: 'start' },
        endMarker(match, lifeEnd(lives[lives.length - 1])),
    ];
}
