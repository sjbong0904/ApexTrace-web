import { useTranslation } from 'react-i18next';
import { ammoLabel, roleLabel } from '../../utils/displayNames';
import { legendRole } from '../../utils/legendRoles';
import { findWeaponByLoadoutId } from '../../utils/weaponTheme';

const marks = import.meta.glob<string>('../../assets/marks/*.webp', { eager: true, import: 'default' });

function mark(icon: string, label: string) {
    const src = marks[`../../assets/marks/${icon}.webp`];
    return src ? <img key={icon} className="stats-mark" src={src} alt={label} title={label} /> : null;
}

export default function TypeMark({ kind, id }: { kind: 'role' | 'ammo'; id: string }) {
    const { t } = useTranslation();
    if (kind === 'role') {
        const role = legendRole(id);
        return role ? mark(`role-${role}`, roleLabel(t, role)) : null;
    }

    const weapon = findWeaponByLoadoutId(id);
    if (!weapon) return null;
    const isMythic = weapon.ammoType.includes('Mythic');
    if (!isMythic) {
        return weapon.ammoType.map(type => mark(`ammo-${type.toLowerCase()}`, ammoLabel(t, type)));
    }

    const types = weapon.id === 'kraber' ? ['Sniper']
        : weapon.baseId && findWeaponByLoadoutId(weapon.baseId)?.ammoType;
    return types && types.map(type => mark(`ammo-mythic-${type.toLowerCase()}`, ammoLabel(t, 'Mythic')));
}
