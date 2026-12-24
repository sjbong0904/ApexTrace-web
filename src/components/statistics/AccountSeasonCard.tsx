import type { AccountStats } from '../../types';
import { formatNumber } from '../../utils/formatNumber';
import { useTranslation } from 'react-i18next';
import type { Season } from '../../utils/match';
import { parseSeasonNumberFromName } from '../../utils/seasonGroups';
import { getWinRateColor, getKdColor, getAvgDamageColor } from '../../utils/helpers';

/**
 * Ranked season totals straight from the account (GEP player_stats, incl. games played
 * without the app). Follows the season picker: the current season comes from
 * br_ranked_latest, past seasons from br_ranked_history.
 * GEP seasons have no split, so every split of that season shows the same numbers.
 */
const AccountSeasonCard = ({ account, selectedSeasonId, seasons }: {
    account: AccountStats;
    selectedSeasonId: number;
    seasons: Season[];
}) => {
    const { t } = useTranslation();

    const seasonNumber = parseSeasonNumberFromName(seasons.find((s) => s.id === selectedSeasonId)?.name);
    const latest = account.br_ranked_latest;
    const ranked = seasonNumber === null
        ? null
        : latest && Number(latest.season) === seasonNumber
            ? latest
            : (account.br_ranked_history ?? []).find((s) => s && Number(s.season) === seasonNumber) ?? null;
    if (!ranked || !(ranked.games > 0)) {
        return null;
    }

    const kd = Number.isFinite(ranked.kill_death_ratio) ? ranked.kill_death_ratio.toFixed(2) : '-';
    const winRate = Number.isFinite(ranked.win_rate) ? ranked.win_rate.toFixed(1) : '0.0';
    const avgDamage = Math.round(ranked.average_damage || 0);
    const top5Rate = ranked.games > 0 ? ((ranked.top_5s / ranked.games) * 100).toFixed(1) : '0.0';

    return (
        <section className="ov-card ov-account">
            <h4>{t('statsUi.accountSeason', { season: ranked.season })}</h4>
            <span>{t('statistics.overview.accountSeasonHint')}</span>
            <div className="ov-line">
                <span>{t('statistics.maps.totalMatches')}<b>{formatNumber(ranked.games)}</b></span>
                <span>{t('statistics.maps.winRate')}<b style={{ color: getWinRateColor(winRate) }}>{winRate}%</b></span>
                <span>{t('statistics.overview.accountTop5')}<b>{top5Rate}%</b></span>
                <span>{t('statistics.legends.kd')}<b style={{ color: getKdColor(kd) }}>{kd}</b></span>
                <span>{t('statistics.maps.avgDamage')}<b style={{ color: getAvgDamageColor(avgDamage) }}>{avgDamage}</b></span>
                {typeof ranked.rank_score === 'number' && (
                    <span>{t('statistics.overview.rankProgressTooltipRp', { score: '' }).trim()}<b style={{ color: 'var(--color-accent)' }}>{formatNumber(ranked.rank_score)}</b></span>
                )}
            </div>
        </section>
    );
};

export default AccountSeasonCard;
