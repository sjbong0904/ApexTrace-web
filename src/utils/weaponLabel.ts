import type { TFunction } from 'i18next';
import { isThrowable, weaponId } from './gameIds';
import { getWeaponDisplayName } from './weaponTheme';

export function weaponLabel(t: TFunction, raw: string): string {
    const id = weaponId(raw);
    const name = getWeaponDisplayName(raw);
    return id && isThrowable(id) ? t(`matchUi.item.${id.replaceAll('-', '_')}`, { defaultValue: name }) : name;
}
