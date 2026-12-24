import React, { useState, useRef, useMemo, useEffect, useCallback, useId } from 'react';
import { getCssPos, getMapConfig } from '../utils/helpers';
import { buildRingCircles, DEFAULT_RING_UNITS_PER_METER } from '../utils/ringOverlay';
import { routeBands } from '../utils/mapRouteBands';
import { matchRouteLives, routeMarkers } from '../utils/matchRoute';
import {
    INITIAL_MAP_VIEW, MAP_BUTTON_ZOOM, MAP_DOUBLE_CLICK_ZOOM, clampMapView, mapPixel, wheelZoomFactor, zoomMapView,
} from '../utils/mapView';
import type { Match } from '../types';
import { FaSync } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import MapControls from './MapControls';
import { RouteLine, RouteMarkers } from './MapRoute';
import AppOnlyNotice from './AppOnlyNotice';
import { fs, space } from '../theme';

/** The map shows more terrain than the share card, so card-sized markers would cover a short route. */
const MARKER_SCALE = 0.75;
const FULLSCREEN_MARKER_SCALE = 1;
const HOVER_LEAVE_DELAY_MS = 40;

interface MapVisualizerProps {
    match: Match;
}

const MapVisualizer: React.FC<MapVisualizerProps> = ({ match }) => {
    const { t } = useTranslation();
    /** The 4096² map image takes a moment; show a loading state instead of a black box. Keyed by URL. */
    const [loadedMapSrc, setLoadedMapSrc] = useState<string | null>(null);
    const [mapView, setMapView] = useState(INITIAL_MAP_VIEW);
    const { scale } = mapView;
    const [isDragging, setIsDragging] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [hoveredGroup, setHoveredGroup] = useState<string | null>(null);
    /** Shorter side of the map area in px; 0 until measured. */
    const [mapSide, setMapSide] = useState(0);
    const [isRingsOn, setIsRingsOn] = useState(true);
    /** Unique per instance — several expanded maps can be on screen at once. */
    const svgIdBase = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    /** Map images are square (4096²) and fill viewBox 0–100 exactly — clip rings to it. */
    const mapClipId = `map-clip-${svgIdBase}`;
    const hoverClearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    
    const containerRef = useRef<HTMLDivElement>(null);
    const lastDragPoint = useRef({ x: 0, y: 0 });

    const mapSize = useCallback(() => ({
        width: containerRef.current?.clientWidth ?? 0,
        height: containerRef.current?.clientHeight ?? 0,
    }), []);

    /** Zoom around the cursor, or around the center when there is none (buttons). */
    const zoomBy = useCallback((factor: number, cursor?: { clientX: number; clientY: number }) => {
        const rect = containerRef.current?.getBoundingClientRect();
        const point = cursor && rect
            ? { x: cursor.clientX - rect.left - rect.width / 2, y: cursor.clientY - rect.top - rect.height / 2 }
            : undefined;
        setMapView((prev) => zoomMapView(prev, factor, mapSize(), point));
    }, [mapSize]);

    useEffect(() => {
        const handleFullscreenChange = () => {
            const isCurrentlyFullscreen = !!document.fullscreenElement;
            setIsFullscreen(isCurrentlyFullscreen);

            if (!isCurrentlyFullscreen) {
                setMapView(INITIAL_MAP_VIEW);
            }
        };

        // Outside fullscreen the plain wheel belongs to the match list, so zooming there needs Ctrl.
        const handleWheel = (e: WheelEvent) => {
            if (e.deltaY === 0) return;
            if (!document.fullscreenElement && !e.ctrlKey) return;
            // Also keeps Ctrl+wheel from zooming the whole window.
            e.preventDefault();
            zoomBy(wheelZoomFactor(e.deltaY), e);
        };

        const container = containerRef.current;
        container?.addEventListener('wheel', handleWheel, { passive: false });
        // The list, the window or fullscreen can resize the map while it is zoomed.
        const resizeObserver = typeof ResizeObserver === 'undefined' || !container
            ? null
            : new ResizeObserver(() => {
                const size = mapSize();
                setMapSide(Math.min(size.width, size.height));
                setMapView((prev) => clampMapView(prev, size));
            });
        if (container) resizeObserver?.observe(container);

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            const fsEl = document.fullscreenElement;
            if (!fsEl || fsEl !== containerRef.current) return;
            e.preventDefault();
            void document.exitFullscreen?.();
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('keydown', handleKeyDown);
        
        return () => {
            resizeObserver?.disconnect();
            container?.removeEventListener('wheel', handleWheel);
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [mapSize, zoomBy]);

    const toggleFullscreen = async () => {
        if (!document.fullscreenElement) {
            try {
                if (containerRef.current?.requestFullscreen) {
                    await containerRef.current.requestFullscreen();
                }
            } catch (err) {
                console.error(`Error attempting to enable fullscreen: ${err}`);
            }
        } else {
            if (document.exitFullscreen) {
                await document.exitFullscreen();
            }
        }
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (scale > 1) {
            setIsDragging(true);
            lastDragPoint.current = { x: e.clientX, y: e.clientY };
        }
    };
    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        e.preventDefault();
        const dx = e.clientX - lastDragPoint.current.x;
        const dy = e.clientY - lastDragPoint.current.y;
        lastDragPoint.current = { x: e.clientX, y: e.clientY };
        setMapView((prev) => clampMapView({ scale: prev.scale, x: prev.x + dx, y: prev.y + dy }, mapSize()));
    };
    const handleMouseUp = () => setIsDragging(false);

    const hoverGroup = (group: string | null) => {
        if (hoverClearTimer.current) {
            clearTimeout(hoverClearTimer.current);
            hoverClearTimer.current = null;
        }
        if (group) {
            setHoveredGroup(group);
            return;
        }
        hoverClearTimer.current = setTimeout(() => {
            setHoveredGroup(null);
            hoverClearTimer.current = null;
        }, HOVER_LEAVE_DELAY_MS);
    };

    useEffect(() => {
        return () => {
            if (hoverClearTimer.current) clearTimeout(hoverClearTimer.current);
        };
    }, []);

    const matchTimeMs = match.startTime ?? match.endTime ?? null;

    const mapConfig = useMemo(() => getMapConfig(match.map, matchTimeMs), [match.map, matchTimeMs]);

    /** Every ring the zone closed onto, in map viewBox units. */
    const ringCircles = useMemo(() => {
        const unitsPerMeter = match.ringUnitsPerMeter ?? DEFAULT_RING_UNITS_PER_METER;
        return buildRingCircles(match.ringRounds, unitsPerMeter).map((c) => {
            const center = getCssPos(c.x, c.y, match.map, matchTimeMs);
            // Same transform as the path, so radius stays consistent with any map scale/offset.
            const edge = getCssPos(c.x + c.r, c.y, match.map, matchTimeMs);
            return { ...c, cx: center.x, cy: center.y, vr: Math.abs(edge.x - center.x) };
        });
    }, [match.ringRounds, match.ringUnitsPerMeter, match.map, matchTimeMs]);

    const route = useMemo(() => {
        const lives = matchRouteLives(match);
        return { bands: routeBands(lives), markers: routeMarkers(match, lives) };
    }, [match]);
    const pixel = mapPixel(mapSide, scale) * (isFullscreen ? FULLSCREEN_MARKER_SCALE : MARKER_SCALE);

    /** Original map from the image host, then reused from the image cache. */
    const mapImgSrc = mapConfig?.img ?? null;
    const isMapLoading = mapImgSrc !== null && loadedMapSrc !== mapImgSrc;

    return (
        <div
            ref={containerRef}
            style={{ 
                flex: '0 0 auto', 
                height: '100%', 
                width: '100%', 
                position: 'relative', 
                borderRight: isFullscreen ? 'none' : '1px solid var(--color-border)',
                background: '#000', 
                overflow: 'hidden', 
                cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
            }}
            onMouseMove={handleMouseMove} 
            onMouseUp={handleMouseUp} 
            onMouseLeave={handleMouseUp}
        >
            {/* Drag and double-click listen on the map itself, so the controls over it never move the map. */}
            <div
                onMouseDown={handleMouseDown}
                onDoubleClick={(e) => zoomBy(MAP_DOUBLE_CLICK_ZOOM, e)}
                style={{
                    width: '100%', height: '100%', position: 'relative', transform: `translate(${mapView.x}px, ${mapView.y}px) scale(${scale})`, transformOrigin: 'center', transition: isDragging ? 'none' : 'transform 0.2s ease-out'
                }}
            >
                {mapConfig?.img ?
                    <img
                        src={mapImgSrc!}
                        alt="map"
                        decoding="async"
                        onLoad={() => setLoadedMapSrc(mapImgSrc)}
                        onError={() => setLoadedMapSrc(mapImgSrc)}
                        style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            opacity: 0.6,
                            pointerEvents: 'none',
                            userSelect: 'none',
                        }} 
                        onDragStart={(e) => e.preventDefault()} 
                    /> 
                    : <div style={{ color: 'var(--color-text-faint)', textAlign: 'center', paddingTop: '45%', fontSize: fs.bodySm }}>Map image not available</div>
                }

                <svg viewBox="0 0 100 100" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                    <defs>
                        <clipPath id={mapClipId} clipPathUnits="userSpaceOnUse">
                            <rect x="0" y="0" width="100" height="100" />
                        </clipPath>
                    </defs>
                    {isRingsOn && (
                        <g className="map-ring-overlay" clipPath={`url(#${mapClipId})`}>
                            {ringCircles.map((ring) => (
                                <g key={`ring-${ring.kind}-${ring.round}`}>
                                    {/* thin dark halo so the line stays readable on bright map areas */}
                                    <circle
                                        cx={ring.cx} cy={ring.cy} r={ring.vr}
                                        fill="none" stroke="#000" strokeOpacity={0.35}
                                        strokeWidth={2.5}
                                        vectorEffect="non-scaling-stroke"
                                    />
                                    <circle
                                        cx={ring.cx} cy={ring.cy} r={ring.vr}
                                        fill="none" stroke="#fff" strokeOpacity={0.85}
                                        strokeWidth={1.25}
                                        vectorEffect="non-scaling-stroke"
                                    />
                                </g>
                            ))}
                        </g>
                    )}

                    {route.bands.map((bands, i) => (
                        <RouteLine key={`route-${i}`} bands={bands} scale={scale} />
                    ))}
                    <RouteMarkers markers={route.markers} pixel={pixel} hoveredGroup={hoveredGroup} onHover={hoverGroup} />
                </svg>
            </div>

            <MapControls
                hasRings={ringCircles.length > 0}
                isRingsOn={isRingsOn}
                scale={scale}
                isFullscreen={isFullscreen}
                onToggleRings={() => setIsRingsOn((prev) => !prev)}
                onZoomIn={() => zoomBy(MAP_BUTTON_ZOOM)}
                onZoomOut={() => zoomBy(1 / MAP_BUTTON_ZOOM)}
                onResetZoom={() => setMapView(INITIAL_MAP_VIEW)}
                onToggleFullscreen={() => void toggleFullscreen()}
            />

            {isMapLoading && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: space[4], color: 'rgba(255,255,255,0.75)', fontSize: fs.label, background: 'var(--color-bg-deep)', pointerEvents: 'none', zIndex: 50 }}>
                    <FaSync className="spin-animation" size={16} />
                    {t('map.loading', { defaultValue: 'Loading map…' })}
                </div>
            )}

            {route.bands.length > 0 && !isMapLoading && (
                <div className="map-replay-lock">
                    <AppOnlyNotice text={t('webLock.replay', { defaultValue: 'Match replay is available in the ApexTrace app' })} />
                </div>
            )}
        </div>
    );
};

export default MapVisualizer;