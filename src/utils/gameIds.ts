export const slug = (raw?: unknown): string | null => {
    if (typeof raw !== 'string') return null;
    const value = raw.trim().toLowerCase();
    const id = value.replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return id === '' || id === 'unknown' || id === 'none' ? null : id;
};

export function legendId(raw?: unknown): string | null {
    const id = slug(raw);
    return id === 'madmaggie' ? 'mad-maggie' : id;
}

const WEAPON_ALIASES = new Map([
    ['g7scout', 'g7-scout'],
    ['g7scout-cp', 'g7-scout-cp'],
    ['chargerifle', 'charge-rifle'],
    ['tripletake', 'triple-take'],
]);

export function weaponId(raw?: unknown): string | null {
    const id = slug(raw);
    return id && (WEAPON_ALIASES.get(id) ?? id);
}

export const THROWABLE_IDS = ['frag-grenade', 'arc-star', 'thermite-grenade'];

/** Throwables earn kills like guns but have no hold time, so they have no K/D and stay out of gun rankings. */
export function isThrowable(raw?: unknown): boolean {
    const id = weaponId(raw);
    return id !== null && THROWABLE_IDS.includes(id);
}

export function mapId(raw?: unknown): string | null {
    const id = slug(raw);
    if (!id) return null;
    if (id === 'king-canyon') return 'kings-canyon';

    if (id.includes('desertlands') || (id.includes('world') && id.includes('edge'))) return 'worlds-edge';
    if (id.includes('canyonlands') || (id.includes('canyon') && !id.includes('staging'))) return 'kings-canyon';
    if (id.includes('olympus')) return 'olympus';
    if (id.includes('tropic') || id.includes('storm')) return 'storm-point';
    if (id.includes('moon') || id.includes('broken')) return 'broken-moon';
    if (id.includes('district')) return 'e-district';
    return id;
}

const titleCase = (id: string): string =>
    id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

export function legendName(raw?: string | null): string {
    const id = legendId(raw);
    return id ? titleCase(id) : 'Unknown';
}

export function mapName(raw?: string | null): string {
    const id = mapId(raw);
    if (!id) return 'Unknown';
    if (id === 'worlds-edge') return "World's Edge";
    if (id === 'e-district') return 'E-District';
    return titleCase(id);
}
