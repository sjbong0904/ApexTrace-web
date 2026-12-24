import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MatchHistory } from '../../utils/match';
import { defaultHighlightIndex, highlightBars, highlightGames, MAX_HIGHLIGHT_GAMES, type HighlightMetric } from '../../utils/matchHighlight';
import { getMatchPlacement } from '../../utils/statsAggregation';
import { legendLabel, mapLabel } from '../../utils/displayNames';
import { legendImage, mapThumbnail } from '../../utils/imagePaths';
import { useLocalImage } from '../../utils/imageSource';

function gameKey(game: MatchHistory & { matchId?: string }) {
    return game.matchId || `time:${game.startTime ?? 0}`;
}

export default function MatchHighlight({ matches }: { matches: MatchHistory[] }) {
    const { t } = useTranslation();
    const [selection, setSelection] = useState<string | null>(null);
    const [metric, setMetric] = useState<HighlightMetric>('damage');
    const games = highlightGames(matches);
    const index = games.findIndex(game => gameKey(game) === selection);
    if (selection !== null && index < 0) setSelection(null);
    const selected = index < 0 ? defaultHighlightIndex(games) : index;
    const game = games[selected];
    const background = useLocalImage(game?.map ? mapThumbnail(game.map) : '');
    const portrait = useLocalImage(legendImage(game?.legend));
    if (!game) return null;

    const metrics = {
        damage: t('statistics.overview.chartDamage'),
        kills: t('statistics.overview.chartKills'),
        assists: t('statistics.overview.chartAssists'),
    };
    const when = (n: number) => n ? t('statsUi.highlight.gamesAgo', { n }) : t('statsUi.highlight.latest');
    const bars = highlightBars(games, metric);
    const place = getMatchPlacement(game);
    return (
        <section className="ov-card ov-highlight" style={{ backgroundImage: background ? `url("${background}")` : undefined }}>
            <div className="ov-row"><b>{t('statsUi.highlight.title')}</b><span>{when(selected)}</span></div>
            <div className="ov-result">
                {place === 1 ? <span>{t('statsUi.highlight.champion')}</span> : <b>#{place}</b>}
                <span className="ov-damage"><b>{game.damage ?? 0}</b><small>{t('statsUi.highlight.damage', { damage: '' })}</small></span>
            </div>
            <div className="ov-player">
                {portrait && <img src={portrait} alt="" />}
                <div>
                    {legendLabel(t, game.legend)}{game.map && ` - ${mapLabel(t, game.map)}`}
                    <small>
                        {metrics.kills}<b>{game.kills ?? 0}</b>
                        {metrics.assists}<b>{game.assists ?? 0}</b>
                        {t('match.col.knocks')}<b>{game.knocks ?? t('statistics.common.na')}</b>
                    </small>
                </div>
            </div>
            <div className="ov-row ov-controls">
                <b>{t('statsUi.highlight.recent', { count: games.length })}</b>
                <div className="ov-metrics">
                    {(Object.keys(metrics) as HighlightMetric[]).map(key => (
                        <button type="button" key={key} aria-pressed={key === metric} onClick={() => setMetric(key)}>
                            {metrics[key]}
                        </button>
                    ))}
                </div>
            </div>
            <div className="ov-bars" style={{ gridTemplateColumns: `repeat(${MAX_HIGHLIGHT_GAMES}, minmax(0, 1fr))` }}>
                {games.map((match, i) => {
                    const placement = getMatchPlacement(match);
                    const tip = t('statsUi.highlight.barTip', {
                        when: when(i), place: placement, kills: match.kills ?? 0,
                        assists: match.assists ?? 0, damage: match.damage ?? 0,
                    });
                    return (
                        <button type="button" key={gameKey(match)} className={placement === 1 ? 'winner' : undefined}
                            aria-pressed={i === selected} aria-label={tip} title={tip}
                            onClick={() => setSelection(gameKey(match))}>
                            {match[metric] ?? 0}<i style={{ height: Math.max(3, bars[i] * 100) }} /><small>#{placement}</small>
                        </button>
                    );
                })}
                {Array.from({ length: MAX_HIGHLIGHT_GAMES - games.length }, (_, i) => (
                    <span key={`empty-${i}`} className="ov-bar-empty" aria-hidden="true" />
                ))}
            </div>
            <div className="ov-axis">
                <span>{when(0)}</span>
                {games.length === MAX_HIGHLIGHT_GAMES && <span>{when(games.length - 1)}</span>}
            </div>
        </section>
    );
}
