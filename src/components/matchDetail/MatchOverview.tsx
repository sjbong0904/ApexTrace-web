import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Match } from '../../types';
import { c, space } from '../../theme';
import { formatMatchElapsedTime, formatMatchTime } from '../../utils/helpers';
import { legendLabel, weaponLabel } from '../../utils/displayNames';
import { getBestWeapon } from '../../utils/weaponMatchStats';
import { getWeaponSilhouetteScale, getWeaponSilhouetteUrl, getWeaponCardBackground, getWeaponIconFilter } from '../../utils/weaponTheme';
import { getRevivesReceived, getTimeOutsideRingMs, getTimesKnocked } from '../../utils/matchDetailStats';
import { getSquadKills } from '../../utils/squadKills';
import { classifyPlaystyle, computePlaystyleBase, extractPlaystyleSignals, PLAYSTYLE_VISUALS } from '../../utils/playstyle';
import LegendIcon from './LegendIcon';
import PlaystyleIcon from '../PlaystyleIcon';

const MINUTE_MS = 60_000;
const RING_WARNING_MS = 30_000;
const MEMBER_COLORS = [c.accent, c.textMuted];
const WEAPON_IMAGE_WIDTH = '46%';
const WEAPON_IMAGE_OPACITY = 0.9;
const WEAPON_IMAGE_BEHIND_NAME_OPACITY = 0.3;

interface OverviewProps {
    match: Match;
    seasonHistory?: readonly Match[];
    onUserSelect?: (user: { uid: string; name: string }) => void;
}

/** Weapon with the most kills (then assists, then hold time) this match. */
const BestWeaponCard = ({ match }: { match: Match }) => {
    const { t } = useTranslation();
    const [imgFailed, setImgFailed] = useState(false);

    const best = useMemo(() => getBestWeapon(match), [match]);
    const nameRef = useRef<HTMLSpanElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const [isNameOverImage, setIsNameOverImage] = useState(false);
    const weaponId = best?.id;
    // The name and the silhouette are both white, so the silhouette fades where a long name covers it.
    useLayoutEffect(() => {
        const nameEl = nameRef.current;
        const card = nameEl?.closest('.md-card');
        if (!nameEl || !card) return;
        const measure = () => {
            const image = imageRef.current;
            setIsNameOverImage(image != null
                && nameEl.getBoundingClientRect().right > image.getBoundingClientRect().left);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(nameEl);
        observer.observe(card);
        return () => observer.disconnect();
    }, [weaponId]);

    if (!best) {
        return (
            <div className="md-card md-hero">
                <span className="md-label">{t('matchStats.bestWeapon', { defaultValue: 'Best weapon' })}</span>
                <strong>—</strong>
            </div>
        );
    }

    const name = weaponLabel(t, best.id);
    const scale = getWeaponSilhouetteScale(best.id);
    const silhouette = getWeaponSilhouetteUrl(best.id);
    const holdMin = best.holdMs > 0 ? Math.max(1, Math.round(best.holdMs / MINUTE_MS)) : null;

    return (
        // In-game ammo icon colour under the silhouette, darkening toward the white text on the left.
        <div className="md-card md-hero md-colored" style={{ background: getWeaponCardBackground(best.id) }}>
            <span className="md-label">{t('matchStats.bestWeapon', { defaultValue: 'Best weapon' })}</span>
            {silhouette && !imgFailed && (
                <img
                    ref={imageRef}
                    src={silhouette}
                    alt=""
                    aria-hidden
                    onError={() => setImgFailed(true)}
                    style={{
                        position: 'absolute',
                        right: space[6],
                        top: '50%',
                        transform: `translateY(-50%) scale(${scale})`,
                        width: WEAPON_IMAGE_WIDTH,
                        height: '62%',
                        objectFit: 'contain',
                        filter: getWeaponIconFilter(best.id),
                        opacity: isNameOverImage ? WEAPON_IMAGE_BEHIND_NAME_OPACITY : WEAPON_IMAGE_OPACITY,
                        pointerEvents: 'none',
                    }}
                />
            )}
            <div>
                <strong><span ref={nameRef} className="md-weapon-name" title={name}>{name}</span></strong>
                <small style={{ display: 'block', maxWidth: `calc(100% - ${WEAPON_IMAGE_WIDTH} - ${space[2]})` }}>
                    <span className="md-weapon-line">
                        <span>{t('matchUi.weaponKills', { count: best.kills })}</span>
                        <span>{t('matchUi.weaponAssists', { count: best.assists || 0 })}</span>
                        {holdMin && <span>{t('matchStats.heldMinutes', { count: holdMin })}</span>}
                    </span>
                </small>
            </div>
        </div>
    );
};

function SquadKills({ match, seasonHistory, onUserSelect }: OverviewProps) {
    const { t } = useTranslation();
    const { members, total } = useMemo(() => getSquadKills(match, seasonHistory), [match, seasonHistory]);
    if (!members.length) return null;
    return (
        <div className="md-card md-squad">
            <div className="md-squad-heading md-label">
                <span>{t('matchUi.squadKills')} <b>{t('matchUi.squadKillTotal', { count: total, defaultValue: '{{count}} total' })}</b></span>
                <span>{t('matchUi.gamesTogether', { defaultValue: 'Games together' })}</span>
                <span>{t('matchUi.kills')}</span>
            </div>
            <div className="md-members">
                {members.map(({ name, uid, legend, kills, games }, index) => {
                    const content = <>
                        <span className="md-member-info">
                            <LegendIcon key={legend} legend={legend} outlineColor={MEMBER_COLORS[index]} />
                            <span>
                                <span title={name}>{name}</span>
                                <small>{legend ? legendLabel(t, legend) : '-'}</small>
                            </span>
                        </span>
                        <b>{games}</b>
                        <b>{kills ?? '-'}</b>
                        {total > 0 && kills != null && (
                            <span className="md-kill-bar" aria-hidden="true">
                                <i style={{ width: `${kills / total * 100}%`, background: MEMBER_COLORS[index] }} />
                            </span>
                        )}
                    </>;
                    return uid && onUserSelect ? (
                        <button type="button" className="md-member" key={index} title={t('matchStats.clickToViewProfile')}
                            onClick={() => onUserSelect({ uid, name })}>{content}</button>
                    ) : <div className="md-member" key={index}>{content}</div>;
                })}
            </div>
        </div>
    );
}

export default function MatchOverview({ match, seasonHistory, onUserSelect }: OverviewProps) {
    const { t } = useTranslation();
    const [openedAt] = useState(Date.now);
    const base = useMemo(() => computePlaystyleBase(match, openedAt), [match, openedAt]);
    const outside = useMemo(() => getTimeOutsideRingMs(match), [match]);
    const signals = useMemo(() => extractPlaystyleSignals(match, outside), [match, outside]);
    const key = classifyPlaystyle(base, signals);
    const visual = PLAYSTYLE_VISUALS[key];
    const support = getRevivesReceived(match);
    const stats = [
        { label: t('matchStats.survivalTime'), value: formatMatchElapsedTime((match.endTime || openedAt) - match.startTime) },
        { label: t('matchStats.travelDistance'), value: base.dist, suffix: t('matchStats.mSuffix') },
        { label: t('matchUi.timesKnocked', { defaultValue: 'Downs' }), value: getTimesKnocked(match), suffix: t('matchStats.timesSuffix') },
        { label: t('matchUi.revivedRespawned', { defaultValue: 'Revived / Respawned' }), value: support && `${support.revives} / ${support.respawns}` },
        { label: t('matchStats.timeOutsideRing'), value: outside === null ? null : formatMatchTime(outside),
            isDanger: outside !== null && outside >= RING_WARNING_MS },
    ];

    return (
        <div className="md-overview">
            <div className={`md-card md-hero md-colored ps-card ps-tier-${visual.tier}`}
                style={{ background: visual.background, ['--ps-glow' as string]: visual.glow }}>
                <span className="ps-deco" aria-hidden="true"><PlaystyleIcon playstyle={key} className="ps-icon" /></span>
                <span className="md-label">{t('matchStats.playedLike')}</span>
                <div>
                    <strong>{t(`playstyles.${key}.name`, { lng: 'en' })}</strong>
                    <small>{t(`matchUi.playstyle.${key}`)}</small>
                </div>
            </div>
            <BestWeaponCard match={match} />
            <div className="md-card md-survival">
                {stats.map(({ label, value, suffix, isDanger }) => (
                    <div key={label} title={value === null ? t('matchStats.notCollected') : undefined}>
                        <span className="md-label">{label}</span>
                        <b style={{ color: isDanger ? c.danger : undefined }}>
                            {value ?? '-'}{value !== null && suffix && <small>{suffix}</small>}
                        </b>
                    </div>
                ))}
            </div>
            <SquadKills match={match} seasonHistory={seasonHistory} onUserSelect={onUserSelect} />
        </div>
    );
}
