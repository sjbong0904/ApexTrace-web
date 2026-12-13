import { mapImage } from './imagePaths';

/** Map image and world-to-percent transform. Remote BG_MAP_DATA uses legacy image filenames. */
export interface MapConfig {
    img: string | null;
    scale: number;
    xOffset: number;
    yOffset: number;
}

export const MAP_DATA: Record<string, MapConfig> = {
    "broken-moon": { "img": mapImage('broken-moon.webp'), "scale": 8.5, "xOffset": 2.5, "yOffset": 1 },
    "worlds-edge": { "img": mapImage('worlds-edge-s30.webp'), "scale": 9.0, "xOffset": 0, "yOffset": 0 },
    "olympus": { "img": mapImage('olympus.webp'), "scale": 9.0, "xOffset": 8, "yOffset": 3.5 },
    "storm-point": { "img": mapImage('storm-point.webp'), "scale": 10.175, "xOffset": -0.6, "yOffset": 0.95 },
    "kings-canyon": { "img": mapImage('kings-canyon.webp'), "scale": 8.2, "xOffset": 0, "yOffset": 0 },
    "e-district": { "img": mapImage('e-district.webp'), "scale": 8.5, "xOffset": 0, "yOffset": 0 },
};
export const UNKNOWN_MAP_CONFIG: MapConfig = { img: null, scale: 10, xOffset: 0, yOffset: 0 };
