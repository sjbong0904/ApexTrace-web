import { useLayoutEffect, useRef, useState } from 'react';
import type { Match } from '../types';
import MapVisualizer from './MapVisualizer';
import MatchDetailTabs from './MatchDetailTabs';

/** Below this detail width the map stacks above the tabs instead of beside them. */
const STACK_BELOW_PX = 900;
/** Below this detail width (phones) the map is square and the tabs get most of the screen height. */
const PHONE_BELOW_PX = 610;
const PHONE_TABS_HEIGHT = 'min(70dvh, 520px)';
/** Side-by-side height (map + tabs). */
const ROW_HEIGHT_PX = 440;
/** Stacked: map height follows width, clamped. Tabs keep their own fixed height. */
const STACKED_MAP_MIN_PX = 300;
const STACKED_MAP_MAX_PX = 400;
const STACKED_MAP_RATIO = 0.6;
const STACKED_TABS_PX = 330;

interface MatchDetailBodyProps {
    match: Match;
    seasonHistory: readonly Match[];
    /** False while the accordion is still animating open: the map (4096² image) mounts after it. */
    mapReady: boolean;
    onUserSelect: (user: { uid: string; name: string }) => void;
}

/**
 * Expanded match: the map is the main view at every size; Overview / Details / Combat log /
 * Loadout tabs sit beside it (wide) or under it (narrow). Measured on the detail itself, so the
 * ad rails pick the right layout in the same window.
 */
const MatchDetailBody = ({ match, seasonHistory, mapReady, onUserSelect }: MatchDetailBodyProps) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);

    useLayoutEffect(() => {
        const el = rootRef.current;
        if (!el) return;
        // Measure before first paint: the body mounts when the row opens, and a 0-width
        // first frame would flip side-by-side → stacked mid-animation.
        setWidth(Math.round(el.getBoundingClientRect().width));
        const observer = new ResizeObserver((entries) => {
            const box = entries[0]?.contentRect;
            if (box) setWidth(Math.round(box.width));
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const stacked = width > 0 && width < STACK_BELOW_PX;
    const isPhone = width > 0 && width < PHONE_BELOW_PX;
    const mapRatio = isPhone ? 1 : STACKED_MAP_RATIO;
    const mapHeight = Math.min(STACKED_MAP_MAX_PX, Math.max(STACKED_MAP_MIN_PX, Math.round(width * mapRatio)));

    return (
        <div
            ref={rootRef}
            style={{
                display: 'flex',
                flexDirection: stacked ? 'column' : 'row',
                height: stacked ? undefined : ROW_HEIGHT_PX,
                borderTop: '1px solid var(--color-border)',
                background: 'var(--color-bg-sub-header)',
                minWidth: 0,
            }}
        >
            <div style={{
                flex: stacked ? '0 0 auto' : '1.2 1 0',
                height: stacked ? mapHeight : undefined,
                minWidth: 0,
                position: 'relative',
                overflow: 'hidden',
                borderRight: stacked ? 'none' : '1px solid var(--color-border)',
                borderBottom: stacked ? '1px solid var(--color-border)' : 'none',
            }}>
                {mapReady && <MapVisualizer match={match} />}
            </div>
            <div style={{
                flex: stacked ? '0 0 auto' : '1 1 0',
                height: isPhone ? PHONE_TABS_HEIGHT : stacked ? STACKED_TABS_PX : undefined,
                minWidth: 0,
                overflow: 'hidden',
            }}>
                <MatchDetailTabs seasonHistory={seasonHistory} match={match} onUserSelect={onUserSelect} />
            </div>
        </div>
    );
};

export default MatchDetailBody;
