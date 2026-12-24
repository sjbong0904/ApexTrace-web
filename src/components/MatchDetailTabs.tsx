import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Match } from '../types';
import CombatLog from './CombatLog';
import MatchOverview from './matchDetail/MatchOverview';
import MatchUsage from './matchDetail/MatchUsage';
import MatchLoadout from './matchDetail/MatchLoadout';
import { MATCH_PANEL_HEADER, matchPanelTabStyle } from './matchPanelStyles';
import './matchDetail/matchDetail.css';

const TABS = [
    ['overview', 'matchDetails.overview'],
    ['stats', 'matchUi.details'],
    ['combat', 'combatLog.title'],
    ['loadout', 'matchDetails.loadout'],
] as const;

interface MatchDetailTabsProps {
    match: Match;
    seasonHistory?: readonly Match[];
    onUserSelect?: (user: { uid: string; name: string }) => void;
}

export default function MatchDetailTabs({ match, seasonHistory, onUserSelect }: MatchDetailTabsProps) {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<typeof TABS[number][0]>('overview');

    return (
        <div className="md-tabs">
            <div style={{ ...MATCH_PANEL_HEADER, padding: 0 }}>
                {TABS.map(([id, label]) => (
                    <button type="button" key={id} data-match-tab={id} aria-pressed={activeTab === id}
                        onClick={() => setActiveTab(id)} style={matchPanelTabStyle(activeTab === id)}>
                        {t(label)}
                    </button>
                ))}
            </div>
            <div className="md-pane" key={activeTab}>
                {activeTab === 'overview' && <MatchOverview match={match} seasonHistory={seasonHistory} onUserSelect={onUserSelect} />}
                {activeTab === 'stats' && <MatchUsage match={match} />}
                {activeTab === 'combat' && <CombatLog match={match} />}
                {activeTab === 'loadout' && <MatchLoadout match={match} />}
            </div>
        </div>
    );
}
