import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import MatchAccordion from '../components/MatchAccordion';
import MatchDetailBody from '../components/MatchDetailBody';
import PlacementCell from '../components/PlacementCell';
import { c } from '../theme';
import type { Match } from '../types';
import { legendLabel, mapLabel, modeLabel } from '../utils/displayNames';
import { formatNumber } from '../utils/formatNumber';
import { formatRelativeTime, getAvgDamageColor, getRelativeTime } from '../utils/helpers';
import { legendImage } from '../utils/imagePaths';
import { getMatchColumnWidths } from '../utils/layoutWidth';
import { isIncompleteMatchStats } from '../utils/match';
import { getModeColor, matchesHistoryTab } from '../utils/matchMode';
import './matchCard.css';

const PLACEMENT_SIZE_PX = 40;
const PHONE_PLACEMENT_SIZE_PX = 36;

interface ColumnProps {
    label: string;
    value?: string;
    color?: string;
    title?: string;
    canWrap?: boolean;
    /** Text width the column needs; the free space is added on top, equally for every column. */
    width?: number;
}

const Column = ({ label, value, color, title, canWrap, width }: ColumnProps) => (
    <div className="match-col" style={width == null ? undefined : { flex: `1 1 ${width}px` }}>
        <span className="match-label">{label}</span>
        {value != null && (
            <span className={canWrap ? 'match-value can-wrap' : 'match-value'} title={title} style={{ color }}>{value}</span>
        )}
    </div>
);

const IncompleteMark = ({ tooltip }: { tooltip: string }) => (
    <span className="match-incomplete" role="img" title={tooltip} aria-label={tooltip} onClick={(e) => e.stopPropagation()}>
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
            <path fill="#e74c3c" stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" d="M12 2.2L22.8 21.2H1.2L12 2.2z" />
            <rect x="11" y="8.2" width="2" height="7.2" rx="0.6" fill="#fff" />
            <rect x="11" y="17.2" width="2" height="2.2" rx="0.6" fill="#fff" />
        </svg>
    </span>
);

interface MatchCardProps {
    match: Match;
    seasonHistory: readonly Match[];
    isPhone: boolean;
    isEventList: boolean;
    isExpanded: boolean;
    isLoadingDetail: boolean;
    onToggle: (matchId: string) => void;
    onUserSelect: (user: { uid: string; name: string }) => void;
}

const scrollCardIntoView = (panel: HTMLDivElement) => {
    panel.closest('.match-card')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};

const MatchCard = ({
    match, seasonHistory, isPhone, isEventList, isExpanded, isLoadingDetail, onToggle, onUserSelect,
}: MatchCardProps) => {
    const { t, i18n } = useTranslation();
    const widths = getMatchColumnWidths(i18n.language, isEventList);
    const isIncomplete = isIncompleteMatchStats(match);
    const mode = modeLabel(t, match.mode);
    const modeColor = getModeColor(match.mode);
    const map = mapLabel(t, match.map);
    const timeLabel = formatRelativeTime(getRelativeTime(match.endTime || match.startTime), t);
    const rpChange = match.rpProcessed && typeof match.rpChange === 'number' && matchesHistoryTab(match.mode, 'RANKED')
        ? match.rpChange : null;
    const rpLabel = rpChange == null ? undefined : `${rpChange > 0 ? '+' : ''}${formatNumber(rpChange)} RP`;
    const rpColor = !rpChange ? c.textMuted : rpChange > 0 ? c.compareUp : c.compareDown;
    const rpTitle = typeof match.rankScore === 'number' ? `${formatNumber(match.rankScore)} RP` : undefined;
    const knownDamage = isIncomplete ? null : match.damage;
    const damage = knownDamage == null ? '-' : formatNumber(Math.round(knownDamage));
    const damageColor = knownDamage == null ? c.textFaint : getAvgDamageColor(knownDamage);
    const statColor = isIncomplete ? c.textFaint : c.textPrimary;
    const formatStat = (value: number | null | undefined) => (isIncomplete || value == null ? '-' : formatNumber(value));

    const missingSignals = (match.missingSignals ?? [])
        .map((signal) => t(`match.missingSignals.${signal}`, { defaultValue: signal }))
        .join(', ');
    const incompleteTooltip = missingSignals
        ? t('match.dataQualityTooltip', { signals: missingSignals })
        : t('match.dataQualityIncomplete');

    let columns: ReactNode;
    if (isPhone) {
        columns = (
            <>
                <div className="match-col match-summary">
                    <span className="match-value" title={map}>{map}</span>
                    <span className="match-label">
                        <span style={{ color: modeColor }}>{mode}</span>
                        <span>{timeLabel}</span>
                        {rpLabel && <span style={{ color: rpColor }} title={rpTitle}>{rpLabel}</span>}
                    </span>
                </div>
                <Column label={t('match.col.damage', { defaultValue: 'Damage' })} value={damage} color={damageColor} />
                <Column label={t('match.col.kills', { defaultValue: 'Kills' })} value={formatStat(match.kills)} color={statColor} />
            </>
        );
    } else {
        columns = (
            <>
                <Column label={timeLabel} width={widths.time} value={rpLabel} color={rpColor} title={rpTitle} />
                <Column label={t('match.col.mode', { defaultValue: 'Mode' })} width={widths.mode} value={mode} color={modeColor} title={mode} canWrap />
                <Column label={t('match.col.map', { defaultValue: 'Map' })} width={widths.map} value={map} color={c.textDim} title={map} canWrap />
                <Column label={t('match.col.damage', { defaultValue: 'Damage' })} width={widths.damage} value={damage} color={damageColor} />
                <Column label={t('match.col.kills', { defaultValue: 'Kills' })} width={widths.kills} value={formatStat(match.kills)} color={statColor} />
                <Column label={t('match.col.assists', { defaultValue: 'Assists' })} width={widths.assists} value={formatStat(match.assists)} color={statColor} />
                <Column label={t('match.col.knocks', { defaultValue: 'Knocks' })} width={widths.knocks} value={formatStat(match.knocks)} color={statColor} />
            </>
        );
    }

    return (
        <article className="match-card">
            <div
                className="match-row"
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                aria-busy={isLoadingDetail}
                onClick={() => onToggle(match.matchId)}
                onKeyDown={(e) => {
                    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
                    e.preventDefault();
                    onToggle(match.matchId);
                }}
            >
                <div className="match-place">
                    <PlacementCell
                        place={Number(match.placement) || null}
                        size={isPhone ? PHONE_PLACEMENT_SIZE_PX : PLACEMENT_SIZE_PX}
                        incomplete={isIncomplete}
                    />
                    {isIncomplete && <IncompleteMark tooltip={incompleteTooltip} />}
                </div>
                <div className="match-portrait">
                    <img
                        src={legendImage(match.legend)}
                        alt={legendLabel(t, match.legend)}
                        onError={(e) => { e.currentTarget.src = legendImage(); }}
                    />
                </div>
                <div className="match-cols">{columns}</div>
                <span className="match-chevron" aria-hidden>▼</span>
            </div>
            <MatchAccordion open={isExpanded} onOpened={scrollCardIntoView}>
                {(settled) => (
                    <MatchDetailBody match={match} seasonHistory={seasonHistory} mapReady={settled} onUserSelect={onUserSelect} />
                )}
            </MatchAccordion>
        </article>
    );
};

export default MatchCard;
