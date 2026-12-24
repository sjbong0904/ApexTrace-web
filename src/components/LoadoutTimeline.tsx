import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { WeaponTimelineEntry } from '../types';
import { formatMatchElapsedTime } from '../utils/helpers';
import { weaponLabel } from '../utils/displayNames';
import { getLoadoutRowTheme, getWeaponSilhouetteUrl, getWeaponSilhouetteScale, WHITE_SILHOUETTE_FILTER } from '../utils/weaponTheme';
import { MATCH_TIMELINE_CONTENT_HEIGHT, matchTimelineContentStyle, matchTimelineRowGap, matchTimelineRowStyle, matchTimelineTimeStyle } from './matchPanelStyles';
import { fs, space } from '../theme';

const weaponImageWrapStyle = {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
    height: '100%',
} as const;

const WeaponImage = ({ weapon }: { weapon?: string | null }) => {
    const [failed, setFailed] = useState(false);
    const { t } = useTranslation();
    const displayName = weapon ? weaponLabel(t, weapon) : '-';
    const src = weapon ? getWeaponSilhouetteUrl(weapon) : '';

    if (!src || failed) {
        return (
            <div style={weaponImageWrapStyle}>
                <span style={{ color: 'var(--color-text-faint)', fontSize: fs.caption, fontWeight: 700 }}>—</span>
            </div>
        );
    }

    const scale = getWeaponSilhouetteScale(weapon);

    return (
        <div style={weaponImageWrapStyle}>
            <img
                src={src}
                alt={displayName}
                title={displayName}
                style={{
                    maxWidth: '72px',
                    maxHeight: `${MATCH_TIMELINE_CONTENT_HEIGHT}px`,
                    objectFit: 'contain',
                    filter: WHITE_SILHOUETTE_FILTER,
                    transform: scale !== 1 ? `scale(${scale})` : undefined,
                    transformOrigin: 'center',
                }}
                onError={() => setFailed(true)}
            />
        </div>
    );
};

interface LoadoutTimelineProps {
    entries: WeaponTimelineEntry[];
    startTime: number;
}

const LoadoutTimeline = ({ entries, startTime }: LoadoutTimelineProps) => (
    entries.map((entry, index) => {
        const { rowBg, borderColor } = getLoadoutRowTheme(entry.primary, entry.secondary);
        const timeLabel = formatMatchElapsedTime(entry.timestamp - startTime, 'digital');

        return (
            <div
                key={`${entry.timestamp}-${index}`}
                style={{
                    ...matchTimelineRowStyle({
                        background: rowBg,
                        borderLeft: `4px solid ${borderColor}`,
                    }),
                    ...matchTimelineRowGap(index === entries.length - 1),
                }}
            >
                <div style={matchTimelineTimeStyle}>
                    {timeLabel}
                </div>
                <div style={{ ...matchTimelineContentStyle, gap: space[2] }}>
                    <WeaponImage weapon={entry.primary} />
                    <WeaponImage weapon={entry.secondary} />
                </div>
            </div>
        );
    })
);

export default LoadoutTimeline;
