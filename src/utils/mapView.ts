/** Zoom and pan of the match map. Offsets are screen px from the center of the map area. */
export interface MapView {
    scale: number;
    x: number;
    y: number;
}

export interface MapSize {
    width: number;
    height: number;
}

export const MAP_MIN_ZOOM = 1;
export const MAP_MAX_ZOOM = 12;
export const MAP_BUTTON_ZOOM = 1.5;
export const MAP_DOUBLE_CLICK_ZOOM = 2;
const WHEEL_ZOOM = 1.25;
/** deltaY of one mouse wheel notch at the Windows default of three lines. */
const WHEEL_NOTCH_DELTA = 100;
/** Repeated in/out steps leave a rounding error; treat it as the original size. */
const MIN_ZOOM_TOLERANCE = 0.001;

export const INITIAL_MAP_VIEW: MapView = { scale: MAP_MIN_ZOOM, x: 0, y: 0 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Keep the square map covering the area; an axis it does not fill stays centered. */
export const clampMapView = (view: MapView, size: MapSize): MapView => {
    const side = Math.min(size.width, size.height) * view.scale;
    const maxX = Math.max(0, (side - size.width) / 2);
    const maxY = Math.max(0, (side - size.height) / 2);
    // `|| 0` turns the -0 from clamping to an empty range into 0.
    return { scale: view.scale, x: clamp(view.x, -maxX, maxX) || 0, y: clamp(view.y, -maxY, maxY) || 0 };
};

/** Map side assumed before the first measurement. */
const DEFAULT_MAP_SIDE_PX = 480;

/** One screen px in units of the map's 0–100 viewBox. */
export const mapPixel = (mapSide: number, scale: number): number => 100 / (mapSide || DEFAULT_MAP_SIDE_PX) / scale;

export const zoomMapView = (
    view: MapView, factor: number, size: MapSize, cursor: { x: number; y: number } = { x: 0, y: 0 },
): MapView => {
    const scale = clamp(view.scale * factor, MAP_MIN_ZOOM, MAP_MAX_ZOOM);
    if (scale - MAP_MIN_ZOOM < MIN_ZOOM_TOLERANCE) return INITIAL_MAP_VIEW;
    const ratio = scale / view.scale;
    return clampMapView({
        scale,
        x: cursor.x - (cursor.x - view.x) * ratio,
        y: cursor.y - (cursor.y - view.y) * ratio,
    }, size);
};

/** One notch is one step; a touchpad pinch sends many small deltas, so those zoom proportionally. */
export const wheelZoomFactor = (deltaY: number): number =>
    WHEEL_ZOOM ** clamp(-deltaY / WHEEL_NOTCH_DELTA, -1, 1);
