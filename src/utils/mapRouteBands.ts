import { routeColor, type RouteLife, type RoutePoint } from './matchRoute';

/** Gradient steps per life. SVG has no gradient along a path, and one element per point is too many for a replay. */
export const ROUTE_BANDS = 24;

export interface DrawnBand { color: string; d: string }
/** A piece of a life in one color. `lines` are apart where tracking was lost. */
export interface RouteBand extends DrawnBand { lines: RoutePoint[][]; startT: number; endT: number }

const pathOf = (lines: { x: number; y: number }[][]) =>
    lines.map(line => line.map((point, i) => `${i === 0 ? 'M' : 'L'}${point.x} ${point.y}`).join('')).join('');

const timeOf = (point: RoutePoint) => point.t ?? 0;

const distance = (from: RoutePoint, to: RoutePoint) => Math.hypot(to.x - from.x, to.y - from.y);

/** Colors follow the distance of the whole life, so a place keeps its color while a replay goes on. */
export function routeBands(lives: RouteLife[]): RouteBand[][] {
    return lives.map((life, lifeIndex) => {
        const steps = life.flatMap(stretch => stretch.slice(1).map((to, i) => ({ from: stretch[i], to, isStretchStart: i === 0 })));
        const total = steps.reduce((sum, { from, to }) => sum + distance(from, to), 0);
        const linesByBand = new Map<number, RoutePoint[][]>();
        let travelled = 0;
        for (const { from, to, isStretchStart } of steps) {
            travelled += distance(from, to);
            const index = total > 0 ? Math.min(ROUTE_BANDS - 1, Math.floor(travelled / total * ROUTE_BANDS)) : 0;
            const lines = linesByBand.get(index);
            if (!lines) linesByBand.set(index, [[from, to]]);
            else if (isStretchStart) lines.push([from, to]);
            else lines[lines.length - 1].push(to);
        }
        return [...linesByBand].map(([index, lines]) => ({
            color: routeColor(lifeIndex, (index + 0.5) / ROUTE_BANDS),
            lines,
            d: pathOf(lines),
            startT: timeOf(lines[0][0]),
            endT: timeOf(lines.at(-1)!.at(-1)!),
        }));
    });
}
