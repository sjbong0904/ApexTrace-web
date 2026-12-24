import { memo } from 'react';
import { DEATH_ICON_PATH, ICON_VIEW_BOX, TROPHY_ICON_PATH } from '../assets/shareMapIcons';
import type { DrawnBand } from '../utils/mapRouteBands';
import {
    ROUTE_BACKGROUND, ROUTE_CASING_OPACITY, ROUTE_CASING_WIDTH, ROUTE_MARKER_PX, ROUTE_WIDTH, type RouteMarker,
} from '../utils/matchRoute';

const HOVER_SCALE = 1.35;
/** Wider than every marker, so a small dot is easy to hit. */
const HOVER_RADIUS_PX = 14;

const lineProps = {
    fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke',
} as const;

/** One life. Memoized: a replay passes the same bands for every life that is over. */
export const RouteLine = memo(({ bands, scale }: { bands: DrawnBand[]; scale: number }) => {
    if (bands.length === 0) return null;
    return (
        <g>
            {/* A single path: see-through casings per band would add up where they meet. */}
            <path
                d={bands.map(band => band.d).join('')} {...lineProps}
                stroke={ROUTE_BACKGROUND} strokeOpacity={ROUTE_CASING_OPACITY} strokeWidth={ROUTE_CASING_WIDTH / scale}
            />
            {bands.map((band, i) => (
                <path key={i} d={band.d} {...lineProps} stroke={band.color} strokeWidth={ROUTE_WIDTH / scale} />
            ))}
        </g>
    );
});

const MarkerIcon = ({ path, size, color }: { path: string; size: number; color: string }) => {
    const iconScale = size / ICON_VIEW_BOX;
    return (
        <g transform={`translate(${-size / 2} ${-size / 2}) scale(${iconScale})`}>
            {/* Without the even-odd rule this fills the cutouts too, so the route does not show through them. */}
            <path d={path} fill={ROUTE_BACKGROUND} stroke={ROUTE_BACKGROUND} strokeWidth={ROUTE_MARKER_PX.iconCasing * 2 / iconScale} />
            <path d={path} fill={color} fillRule="evenodd" />
        </g>
    );
};

const MarkerShape = ({ kind, color }: Pick<RouteMarker, 'kind' | 'color'>) => {
    if (kind === 'death') return <MarkerIcon path={DEATH_ICON_PATH} size={ROUTE_MARKER_PX.death} color={color} />;
    if (kind === 'win') return <MarkerIcon path={TROPHY_ICON_PATH} size={ROUTE_MARKER_PX.win} color={color} />;
    const [casing, disc] = kind === 'respawn' ? ROUTE_MARKER_PX.respawn : ROUTE_MARKER_PX.end;
    return (
        <>
            <circle r={casing} fill={ROUTE_BACKGROUND} />
            <circle r={disc} fill={kind === 'respawn' ? color : '#ffffff'} />
            {kind === 'start' && <circle r={ROUTE_MARKER_PX.startCore} fill={color} />}
        </>
    );
};

interface RouteMarkersProps {
    markers: RouteMarker[];
    /** viewBox units per marker px. */
    pixel: number;
    hoveredGroup?: string | null;
    onHover?: (group: string | null) => void;
}

export const RouteMarkers = ({ markers, pixel, hoveredGroup = null, onHover }: RouteMarkersProps) => (
    <>
        {markers.map(({ kind, group, point, color }) => (
            <g
                key={`${group}-${kind}`}
                transform={`translate(${point.x} ${point.y}) scale(${pixel})${hoveredGroup === group ? ` scale(${HOVER_SCALE})` : ''}`}
                {...(onHover && {
                    pointerEvents: 'all',
                    style: { cursor: 'pointer' },
                    onMouseEnter: () => onHover(group),
                    onMouseLeave: () => onHover(null),
                })}
            >
                {onHover && <circle r={HOVER_RADIUS_PX} fill="transparent" />}
                <MarkerShape kind={kind} color={color} />
            </g>
        ))}
    </>
);
