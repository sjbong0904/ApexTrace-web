/** Map image + world→percent transform. Remote (background BG_MAP_DATA) rows share this shape. */
export interface MapConfig {
    img: string | null;
    scale: number;
    xOffset: number;
    yOffset: number;
}

/**
 * Full map images are WebP (4096², ~1.2–2 MB) since 2026-12-03; the bucket still has the old
 * 12–24 MB `.png` files for builds that shipped before. Remote map data may still name the `.png`
 * files, so getMapConfig swaps them through mapImageFile().
 */
export const MAP_IMAGES_WEBP: ReadonlySet<string> = new Set([
    'broken_moon', 'e_district', 'kings_canyon', 'olympus', 'storm_point', 'worlds_edge_s29', 'worlds_edge_s30',
]);

/** `broken_moon.png` → `broken_moon.webp` for maps that have a WebP; anything else unchanged. */
export function mapImageFile(img: string | null): string | null {
    if (!img) return img;
    const m = /^(.*)\.png$/i.exec(img);
    return m && MAP_IMAGES_WEBP.has(m[1]) ? `${m[1]}.webp` : img;
}

export const MAP_DATA: Record<string, MapConfig> = {
    "Broken Moon": { "img": "broken_moon.webp", "scale": 8.5, "xOffset": 2.5, "yOffset": 1 },
    "World's Edge": { "img": "worlds_edge_s30.webp", "scale": 9.0, "xOffset": 0, "yOffset": 0 },
    "Olympus": { "img": "olympus.webp", "scale": 9.0, "xOffset": 8, "yOffset": 3.5 },
    "Storm Point": { "img": "storm_point.webp", "scale": 10.175, "xOffset": -0.6, "yOffset": 0.95 },
    "Kings Canyon": { "img": "kings_canyon.webp", "scale": 8.2, "xOffset": 0, "yOffset": 0 },
    "E-District": { "img": "e_district.webp", "scale": 8.5, "xOffset": 0, "yOffset": 0 },
    "Unknown": { img: null, scale: 10, xOffset: 0, yOffset: 0 }
};