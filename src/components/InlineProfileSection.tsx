import type { CSSProperties, ComponentProps, ReactNode } from 'react';
import type { Match } from '../types';
import type { MatchHistory } from '../utils/match';
import Sidebar from './Sidebar';
import SidebarStats from './SidebarStats';
import { fs, space, radius } from '../theme';

interface InlineProfileSectionProps extends Omit<ComponentProps<typeof Sidebar>, 'dense'> {
    /** Season and split picker above the RP chart: it scopes the chart and everything below. */
    seasonSlot: ReactNode;
    statusMessage?: string;
    /** Season-filtered matches of every mode, for the RP chart: the mode filter must not empty it. */
    rpHistory: Match[];
    /** Season picker is on "Season" (labels the RP chart's widest range). */
    wholeSeason: boolean;
    compact: boolean;
    /** Phones: the RP chart goes below the profile card. */
    stacked: boolean;
}

/** Profile : stats, the stats column holds the RP chart. */
const PROFILE_STATS_COLUMNS = 'minmax(0, 1fr) minmax(0, 1.75fr)';

const CARD: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    minHeight: 0,
    boxSizing: 'border-box',
    overflow: 'hidden',
    borderRadius: radius.xl,
    border: '1px solid var(--color-border)',
    background: 'var(--color-bg-card)',
};

const InlineProfileSection = ({
    seasonSlot, statusMessage, rpHistory, wholeSeason, compact, stacked, ...profile
}: InlineProfileSectionProps) => (
    <div id="inline-profile" style={{ marginBottom: compact ? space[7] : space[9] }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: space[4], marginBottom: compact ? space[5] : space[6] }}>
            {statusMessage && (
                <div role="status" style={{ color: 'var(--color-danger)', fontSize: fs.label, fontWeight: 'bold' }}>{statusMessage}</div>
            )}
            <div style={{ marginLeft: 'auto', width: stacked ? '100%' : undefined, minWidth: 0 }}>{seasonSlot}</div>
        </div>
        <div style={{
            display: 'grid',
            gridTemplateColumns: stacked ? 'minmax(0, 1fr)' : PROFILE_STATS_COLUMNS,
            gap: space[6],
        }}>
            <div style={CARD}><Sidebar {...profile} dense={compact} /></div>
            <div style={CARD}>
                <SidebarStats
                    history={rpHistory as unknown as MatchHistory[]}
                    dense={compact}
                    wholeSeason={wholeSeason}
                    isLoading={profile.isHistoryLoading}
                />
            </div>
        </div>
    </div>
);

export default InlineProfileSection;
