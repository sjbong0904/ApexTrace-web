import { legendId, mapId, slug, weaponId } from './gameIds';

export const LOCAL_IMAGE_ROOT = '/images';
export const TARGET_MAPS = ['worlds-edge', 'kings-canyon', 'olympus', 'storm-point', 'broken-moon', 'e-district'];

const RANK_IDS = new Set(['rookie', 'bronze', 'silver', 'gold', 'platinum', 'diamond', 'master', 'predator', 'unranked']);

function fileStem(value?: string | null): string {
    if (typeof value !== 'string') return '';
    const file = value.trim().split(/[?#]/, 1)[0].split('/').pop() ?? '';
    try {
        return decodeURIComponent(file).replace(/\.(png|webp)$/i, '');
    } catch {
        return '';
    }
}

export function legendImage(name?: string | null): string {
    return `${LOCAL_IMAGE_ROOT}/legends/${legendId(name) ?? 'unknown'}.png`;
}

export function rankImage(tier?: string | null): string {
    const firstWord = typeof tier === 'string' ? tier.trim().toLowerCase().split(/\s+/, 1)[0] : '';
    const id = firstWord === 'apex' ? 'predator' : firstWord;
    return `${LOCAL_IMAGE_ROOT}/ranks/${RANK_IDS.has(id) ? id : 'unranked'}.png`;
}

export function weaponImage(value: string): string {
    const id = weaponId(fileStem(value));
    return id ? `${LOCAL_IMAGE_ROOT}/weapons/${id}.png` : '';
}

export function weaponSilhouette(value: string): string {
    const id = weaponId(fileStem(value).replace(/_silhouette$/i, ''));
    return id ? `${LOCAL_IMAGE_ROOT}/weapon-silhouettes/${id}.png` : '';
}

export function mapImage(value?: string | null): string | null {
    // Image filenames distinguish the layouts before and after Season 30.
    const stem = slug(fileStem(value));
    return stem ? `${LOCAL_IMAGE_ROOT}/maps/${stem}.webp` : null;
}

export function mapThumbnail(map: string): string {
    const id = mapId(map);
    return `${LOCAL_IMAGE_ROOT}/map-thumbnails/${id && TARGET_MAPS.includes(id) ? id : 'kings-canyon'}.webp`;
}

export function itemImage(id: string): string {
    return `${LOCAL_IMAGE_ROOT}/items/${slug(id)}.png`;
}

/** Returns '' without a legend so the caller can fall back to a portrait. */
export function ultimateImage(legend?: string | null): string {
    const id = legendId(legend);
    return id ? `${LOCAL_IMAGE_ROOT}/ultimates/${id}.png` : '';
}

export function eventImage(name: string): string {
    const stem = fileStem(name);
    return `${LOCAL_IMAGE_ROOT}/events/${stem === 'death1' ? 'death' : slug(stem)}.png`;
}
