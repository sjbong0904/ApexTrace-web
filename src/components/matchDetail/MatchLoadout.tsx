import { useTranslation } from 'react-i18next';
import type { Match } from '../../types';
import { weaponLabel } from '../../utils/displayNames';
import { formatMatchTime } from '../../utils/helpers';
import { cleanLoadoutTimeline, getWeaponRows } from '../../utils/matchLoadout';
import { getWeaponAmmoTint, getWeaponIconFilter, getWeaponSilhouetteUrl } from '../../utils/weaponTheme';
import LoadoutTimeline from '../LoadoutTimeline';

export default function MatchLoadout({ match }: { match: Match }) {
    const { t } = useTranslation();
    const weapons = getWeaponRows(match);
    const longest = Math.max(0, ...weapons.map(row => row.holdMs));
    const entries = cleanLoadoutTimeline(match.weaponTimeline);
    if (!weapons.length && !entries.length) {
        return <p className="md-empty">{t('matchDetails.noLoadoutTimeline', { defaultValue: 'No weapon changes recorded for this match.' })}</p>;
    }

    return (
        <>
            {weapons.length > 0 && (
                <section className="md-section">
                    <h3>{t('matchUi.weapons')}</h3>
                    <table className="md-weapons">
                        <thead>
                            <tr>
                                <th colSpan={3} />
                                <th>{t('matchUi.holdTime')}</th>
                                <th>{t('matchUi.kills')}</th>
                                <th>{t('matchUi.assists')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {weapons.map(({ id, holdMs, kills, assists }) => {
                                const src = getWeaponSilhouetteUrl(id);
                                return (
                                    <tr key={id}>
                                        <td>{src && <img src={src} alt="" style={{ filter: getWeaponIconFilter(id) }}
                                            onError={({ currentTarget }) => { currentTarget.hidden = true; }} />}</td>
                                        <td>{weaponLabel(t, id)}</td>
                                        <td>
                                            {holdMs > 0 && <div><i style={{
                                                width: `${holdMs / longest * 100}%`,
                                                background: getWeaponAmmoTint(id),
                                            }} /></div>}
                                        </td>
                                        <td>{holdMs ? formatMatchTime(holdMs) : '-'}</td>
                                        <td>{kills}</td>
                                        <td>{assists}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </section>
            )}
            {entries.length > 0 && (
                <section className="md-section">
                    <h3>{t('matchDetails.loadoutTimeline')}</h3>
                    <LoadoutTimeline entries={entries} startTime={match.startTime} />
                </section>
            )}
        </>
    );
}
