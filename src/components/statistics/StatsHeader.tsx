import { useContext } from 'react';
import { FaSync } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { StatsScopeContext } from './context';

export default function StatsHeader({ title }: { title: string }) {
    const { t } = useTranslation();
    const scope = useContext(StatsScopeContext);
    return (
        <header className="stats-header">
            <h3>{title}</h3>
            {scope && (
                <div className="stats-scope">
                    <span>{t('statistics.showingStatsFor')} <b>{scope.seasonName}</b></span>
                    <span>{scope.modeName}</span>
                    {scope.isLoading
                        ? <FaSync className="stats-loading" aria-hidden="true" />
                        : <span>{t('statsUi.gameCount', { count: scope.count, defaultValue: '{{count}} games' })}</span>}
                </div>
            )}
        </header>
    );
}
