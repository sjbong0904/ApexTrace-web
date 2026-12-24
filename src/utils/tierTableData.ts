import { LEGENDS_LIST } from './gameData';
import { legendName } from './gameIds';
import { legendImage } from './imagePaths';
import { WEAPONS_DB, type WeaponCategory } from './WeaponsData';
import { getWeaponDisplayName, getWeaponSilhouetteUrl, getWeaponTagTheme } from './weaponTheme';

export type TierTableMode = 'legend' | 'weapon';

export interface TierRowDef {
    id: string;
    label: string;
    color?: string;
}

export interface TierTableItem {
    id: string;
    label: string;
    image: string;
}

export interface TierTableState {
    tiers: TierRowDef[];
    assignments: Record<string, string[]>;
    /** Shown above the table in the saved image and used as its file name. */
    title?: string;
}

export const TIER_FALLBACK_IMG = legendImage();
export const APEXTRACE_LOGO = '/icons/IconMouseOver.png';

export const DEFAULT_TIER_LABELS = ['S', 'A', 'B', 'C', 'D', 'F'];

export const TIER_LABEL_MAX_LENGTH = 24;
export const TIER_TITLE_MAX_LENGTH = 120;

/** Row layout shared by the editor and the saved image, so both show the same table. */
export const TIER_LABEL_WIDTH = 96;
export const TIER_COLOR_BAR_WIDTH = 4;
export const TIER_ROW_MIN_HEIGHT = 60;
export const TIER_ROW_GAP = 4;
export const TIER_ITEM_SIZE: Record<TierTableMode, { w: number; h: number }> = {
    legend: { w: 50, h: 50 },
    weapon: { w: 68, h: 48 },
};

/** Scale tier label font down as text length grows (fits TIER_LABEL_WIDTH). */
export const getTierLabelFontSize = (label: string): number => {
    const len = label.trim().length || 1;
    const max = 18;
    const min = 9;
    if (len <= 2) return 26;
    if (len === 3) return max;
    const size = Math.round(max - (len - 3) * 0.65);
    return Math.max(min, Math.min(max, size));
};

/** Matches Weapons tab category grid order. */
const WEAPON_CATEGORY_ORDER: WeaponCategory[] = ['AR', 'SMG', 'LMG', 'MARKSMAN', 'SNIPER', 'SHOTGUN', 'PISTOL'];

export const TIER_COLOR_CYCLE = [
    '#f0737e',
    '#e5935a',
    '#dcb968',
    '#6fbf97',
    '#6f9fd8',
    '#8d97a5',
    '#a99be0',
    '#d98bb0',
    '#5fb8bb',
    '#cf8468',
];

export const TIER_ROW_COLORS: Record<string, string> = Object.fromEntries(
    DEFAULT_TIER_LABELS.map((label, index) => [label, TIER_COLOR_CYCLE[index]]),
);

const TIER_LABEL_TINT_ALPHA = 0.12;

/** Label cell background. rgba() because html2canvas can't paint color-mix(). */
export const getTierLabelTint = (color: string): string => {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return 'transparent';
    const [r, g, b] = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
    return `rgba(${r}, ${g}, ${b}, ${TIER_LABEL_TINT_ALPHA})`;
};

export const buildLegendItems = (): TierTableItem[] =>
    LEGENDS_LIST.map((id) => ({
        id,
        label: legendName(id),
        image: legendImage(id),
    }));

export const buildWeaponItems = (): TierTableItem[] => {
    const seen = new Set<string>();
    const items: TierTableItem[] = [];

    for (const category of WEAPON_CATEGORY_ORDER) {
        for (const weapon of WEAPONS_DB) {
            if (weapon.variant !== 'STANDARD' || weapon.category !== category) continue;
            const baseKey = weapon.baseId ?? weapon.id;
            if (seen.has(baseKey)) continue;
            seen.add(baseKey);
            items.push({
                id: weapon.id,
                label: getWeaponDisplayName(weapon.id),
                // White game-HUD silhouette; the tile behind it carries the ammo colour.
                image: getWeaponSilhouetteUrl(weapon.id),
            });
        }
    }

    return items;
};

/**
 * Tile background for an item. Weapons: dark ammo-tinted gradient so the white silhouette reads
 * in both themes (same look as the Statistics weapon picker). Plain gradients only — the tier
 * screenshot goes through html2canvas, which can't paint color-mix() or CSS masks.
 */
export const getTierItemBackground = (mode: TierTableMode | null, itemId: string, fallback: string): string => {
    if (mode !== 'weapon') return fallback;
    const theme = getWeaponTagTheme(itemId, 'master');
    return `linear-gradient(rgba(0,0,0,0.58), rgba(0,0,0,0.52)), ${theme.bgGradient ?? theme.themeColor}`;
};

export const getItemsForMode = (mode: TierTableMode): TierTableItem[] =>
    mode === 'legend' ? buildLegendItems() : buildWeaponItems();

export const getTierColor = (label: string): string =>
    TIER_ROW_COLORS[label.trim().toUpperCase()] ?? TIER_COLOR_CYCLE[0];

export const getTierRowColor = (tier: TierRowDef, index: number): string => {
    if (tier.color) return tier.color;
    const fromLabel = TIER_ROW_COLORS[tier.label.trim().toUpperCase()];
    if (fromLabel) return fromLabel;
    return TIER_COLOR_CYCLE[index % TIER_COLOR_CYCLE.length];
};

const normalizeTierRows = (tiers: TierRowDef[]): TierRowDef[] =>
    tiers.map((tier, index) => ({
        ...tier,
        color: tier.color
            ?? TIER_ROW_COLORS[tier.label.trim().toUpperCase()]
            ?? TIER_COLOR_CYCLE[index % TIER_COLOR_CYCLE.length],
    }));

export const createDefaultTableState = (): TierTableState => ({
    tiers: DEFAULT_TIER_LABELS.map((label, index) => ({
        id: `tier-${index}-${label.toLowerCase()}`,
        label,
        color: TIER_ROW_COLORS[label] ?? TIER_COLOR_CYCLE[index % TIER_COLOR_CYCLE.length],
    })),
    assignments: {},
});

export const loadTableState = (mode: TierTableMode): TierTableState => {
    try {
        const raw = localStorage.getItem(`apex-tier-table:${mode}`);
        if (!raw) return createDefaultTableState();
        const parsed = JSON.parse(raw) as TierTableState;
        if (!parsed?.tiers?.length) return createDefaultTableState();
        return {
            tiers: normalizeTierRows(parsed.tiers),
            assignments: parsed.assignments ?? {},
            title: typeof parsed.title === 'string' ? parsed.title.slice(0, TIER_TITLE_MAX_LENGTH) : '',
        };
    } catch {
        return createDefaultTableState();
    }
};

export const saveTableState = (mode: TierTableMode, state: TierTableState): void => {
    localStorage.setItem(`apex-tier-table:${mode}`, JSON.stringify(state));
};

const LAST_MODE_KEY = 'apex-tier-table:last-mode';

export const loadLastMode = (): TierTableMode => {
    return localStorage.getItem(LAST_MODE_KEY) === 'weapon' ? 'weapon' : 'legend';
};

export const saveLastMode = (mode: TierTableMode): void => {
    localStorage.setItem(LAST_MODE_KEY, mode);
};

export const reorderTierRow = (
    state: TierTableState,
    tierId: string,
    targetIndex: number,
): TierTableState => {
    const tiers = [...state.tiers];
    const fromIndex = tiers.findIndex((tier) => tier.id === tierId);
    if (fromIndex === -1) return state;

    const clampedTarget = Math.max(0, Math.min(targetIndex, tiers.length));
    let insertIndex = clampedTarget;
    if (fromIndex < insertIndex) insertIndex -= 1;
    if (fromIndex === insertIndex) return state;

    const [moved] = tiers.splice(fromIndex, 1);
    tiers.splice(insertIndex, 0, moved);
    return { ...state, tiers };
};

export const findItemTierId = (state: TierTableState, itemId: string): string | null => {
    for (const tier of state.tiers) {
        if (state.assignments[tier.id]?.includes(itemId)) return tier.id;
    }
    return null;
};

/** Items in no tier, in their original order. */
export const getUnplacedItems = (state: TierTableState, items: TierTableItem[]): TierTableItem[] => {
    const placed = new Set(state.tiers.flatMap((tier) => state.assignments[tier.id] ?? []));
    return items.filter((item) => !placed.has(item.id));
};

export const moveItemToTier = (
    state: TierTableState,
    itemId: string,
    targetTierId: string | null,
    insertIndex?: number,
): TierTableState => {
    if (!targetTierId) {
        const assignments: Record<string, string[]> = {};
        for (const tier of state.tiers) {
            assignments[tier.id] = (state.assignments[tier.id] ?? []).filter((id) => id !== itemId);
        }
        return { ...state, assignments };
    }

    const targetList = state.assignments[targetTierId] ?? [];
    return insertItemInTier(state, itemId, targetTierId, insertIndex ?? targetList.length);
};

export const insertItemInTier = (
    state: TierTableState,
    itemId: string,
    targetTierId: string,
    insertIndex: number,
): TierTableState => {
    const sourceTierId = findItemTierId(state, itemId);
    const assignments: Record<string, string[]> = {};

    for (const tier of state.tiers) {
        assignments[tier.id] = [...(state.assignments[tier.id] ?? [])];
    }

    let fromIndex = -1;
    if (sourceTierId) {
        fromIndex = assignments[sourceTierId].indexOf(itemId);
        if (fromIndex !== -1) {
            assignments[sourceTierId] = assignments[sourceTierId].filter((id) => id !== itemId);
        }
    }

    const targetList = assignments[targetTierId] ?? [];
    let index = Math.max(0, Math.min(insertIndex, targetList.length));
    if (sourceTierId === targetTierId && fromIndex !== -1 && fromIndex < index) {
        index -= 1;
    }

    targetList.splice(index, 0, itemId);
    assignments[targetTierId] = targetList;
    return { ...state, assignments };
};
