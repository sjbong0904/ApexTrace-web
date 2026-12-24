import { useTranslation } from 'react-i18next';
import type { Match } from '../../types';
import { legendLabel } from '../../utils/displayNames';
import { itemImage } from '../../utils/imagePaths';
import { getMatchUsage } from '../../utils/itemUses';
import LegendIcon from './LegendIcon';

export default function MatchUsage({ match }: { match: Match }) {
    const { t } = useTranslation();
    const usage = getMatchUsage(match);
    if (usage.ultimates === null && usage.items !== 'recorded') {
        return usage.items === 'loading' ? null : (
            <p className="md-empty">{t('matchUi.notRecorded')}<br />{t('matchUi.recordedLater')}</p>
        );
    }

    return (
        <>
            {usage.ultimates !== null && (
                <section className="md-section md-ultimate">
                    <LegendIcon key={match.legend} legend={match.legend} isUltimate />
                    <span>
                        <b>{usage.ultimates}<small>{t('matchStats.timesSuffix')}</small></b>
                        {match.legend && legendLabel(t, match.legend)} {t('matchStats.ultimatesUsed')}
                    </span>
                </section>
            )}
            {usage.items === 'missing' && <p className="md-note">{t('matchStats.notCollected')}</p>}
            {usage.items === 'recorded' && usage.groups.map(({ key, items }) => (
                <section className="md-section" key={key}>
                    <h3>{t(`matchUi.${key}`)}</h3>
                    <div className="md-items">
                        {items.map(({ id, count }) => (
                            <div key={id}>
                                <img src={itemImage(id)} alt="" onError={({ currentTarget }) => { currentTarget.hidden = true; }} />
                                <span><b>{count}</b>{t(`matchUi.item.${id}`)}</span>
                            </div>
                        ))}
                    </div>
                </section>
            ))}
        </>
    );
}
