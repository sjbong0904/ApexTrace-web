import type { TFunction } from 'i18next';
import englishNames from './englishNames.json';
import type { LegendRole } from './legendRoles';
import { getWeaponDisplayName } from './weaponTheme';
import { isThrowable, legendId, legendName, mapId, mapName, weaponId } from './gameIds';
import { formatFullRankName } from './helpers';
import { getModeDisplayLabel, matchesHistoryTab } from './matchMode';

export function rankLabel(t: TFunction, rankName?: string | null, rankDiv?: number | null): string {
    const full = formatFullRankName(rankName, rankDiv);
    const division = full.match(/\s+(IV|III|II|I)$/i)?.[0] ?? '';
    const tier = full.slice(0, full.length - division.length);
    const name = tier === 'Apex Predator' ? 'Predator' : tier;
    return t(`names.rank.${name.toLowerCase()}`, { defaultValue: name }) + division;
}

export function legendLabel(t: TFunction, raw?: string | null): string {
    const id = legendId(raw);
    const defaultValue = legendName(raw);
    return id ? t(`names.legend.${id}`, { defaultValue }) : defaultValue;
}

export function mapLabel(t: TFunction, raw?: string | null): string {
    const id = mapId(raw);
    const defaultValue = mapName(raw);
    return id ? t(`names.map.${id}`, { defaultValue }) : defaultValue;
}

const WEAPON_NAMES = new Map(Object.entries(englishNames.weapon));
const AMMO_NAMES = new Map(Object.entries(englishNames.ammo));

export function weaponLabel(t: TFunction, raw?: string | null): string {
    const id = weaponId(raw);
    if (id && isThrowable(id)) return t(`matchUi.item.${id.replaceAll('-', '_')}`, { defaultValue: getWeaponDisplayName(id) });
    const defaultValue = id && WEAPON_NAMES.get(id);
    if (!defaultValue) return getWeaponDisplayName(raw ?? '');
    return t(`names.weapon.${id}`, { defaultValue });
}

export function roleLabel(t: TFunction, role: LegendRole): string {
    return t(`names.role.${role}`, { defaultValue: englishNames.role[role] });
}

export function ammoLabel(t: TFunction, ammo: string): string {
    const id = ammo.toLowerCase();
    return t(`names.ammo.${id}`, { defaultValue: AMMO_NAMES.get(id) ?? ammo });
}

export function modeLabel(t: TFunction, mode?: string | null): string {
    const label = getModeDisplayLabel(mode);
    if (matchesHistoryTab(label, 'RANKED')) return t('statistics.modes.ranked', { defaultValue: 'Ranked' });
    if (matchesHistoryTab(label, 'TRIO')) return t('statistics.modes.trio', { defaultValue: 'Trio' });
    if (matchesHistoryTab(label, 'DUO')) return t('statistics.modes.duo', { defaultValue: 'Duo' });
    return label;
}
