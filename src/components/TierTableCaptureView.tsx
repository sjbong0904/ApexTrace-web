import React from 'react';
import {
    getTierRowColor,
    getTierLabelFontSize,
    getTierLabelTint,
    getTierItemBackground,
    TIER_COLOR_BAR_WIDTH,
    TIER_FALLBACK_IMG,
    TIER_ITEM_SIZE,
    TIER_LABEL_WIDTH,
    TIER_ROW_GAP,
    TIER_ROW_MIN_HEIGHT,
    type TierTableItem,
    type TierTableMode,
    type TierTableState,
} from '../utils/tierTableData';
import TierTableWatermarkOverlay, { TIER_CAPTURE_PAD_X } from './TierTableWatermarkOverlay';

const CAPTURE_PAD_TOP = 16;
const CAPTURE_PAD_BOTTOM = 32;
const WATERMARK_INSET_BOTTOM = 8;

/** Reserved top slot — grows with wrapped title text; min height balances watermark area. */
const TITLE_SLOT_STYLE: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    boxSizing: 'border-box',
    minHeight: 28,
    paddingBottom: 14,
    marginBottom: 2,
    flexShrink: 0,
};

const TITLE_TEXT_STYLE: React.CSSProperties = {
    width: '100%',
    maxWidth: '100%',
    fontSize: 20,
    fontWeight: 700,
    fontFamily: 'inherit',
    color: 'var(--color-text-primary)',
    textAlign: 'center',
    lineHeight: 1.3,
    whiteSpace: 'normal',
    wordBreak: 'break-word',
    overflowWrap: 'break-word',
};

type TierTableCaptureViewProps = {
    mode: TierTableMode;
    tableState: TierTableState;
    itemMap: Map<string, TierTableItem>;
    width?: number | string;
    captureRootRef?: React.RefObject<HTMLDivElement | null>;
};

const TierTableCaptureView: React.FC<TierTableCaptureViewProps> = ({
    mode,
    tableState,
    itemMap,
    width = '100%',
    captureRootRef,
}) => {
    const tierSize = TIER_ITEM_SIZE[mode];
    const displayTitle = tableState.title?.trim();
    const panelBg =
        getComputedStyle(document.documentElement).getPropertyValue('--color-bg-panel').trim() || '#141820';

    return (
        <div
            ref={captureRootRef}
            data-tier-capture-root
            style={{
                position: 'relative',
                width,
                boxSizing: 'border-box',
                background: panelBg,
                padding: `${CAPTURE_PAD_TOP}px ${TIER_CAPTURE_PAD_X}px ${CAPTURE_PAD_BOTTOM}px`,
            }}
        >
            <div style={TITLE_SLOT_STYLE} aria-hidden={!displayTitle}>
                {displayTitle ? <span style={TITLE_TEXT_STYLE}>{displayTitle}</span> : null}
            </div>
            {tableState.tiers.map((tier, index) => {
                const tierColor = getTierRowColor(tier, index);
                const tierItemIds = tableState.assignments[tier.id] ?? [];
                const tierItems = tierItemIds
                    .map((id) => itemMap.get(id))
                    .filter((item): item is TierTableItem => !!item);

                return (
                    <div
                        key={tier.id}
                        style={{
                            display: 'grid',
                            gridTemplateColumns: `${TIER_LABEL_WIDTH}px 1fr`,
                            minHeight: TIER_ROW_MIN_HEIGHT,
                            marginBottom: index < tableState.tiers.length - 1 ? TIER_ROW_GAP : 0,
                            borderRadius: 6,
                            overflow: 'hidden',
                            background: 'var(--color-bg-table-header)',
                        }}
                    >
                        <div
                            style={{
                                background: getTierLabelTint(tierColor),
                                borderLeft: `${TIER_COLOR_BAR_WIDTH}px solid ${tierColor}`,
                                boxSizing: 'border-box',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                minWidth: 0,
                                padding: '4px 14px',
                            }}
                        >
                            <span
                                style={{
                                    color: tierColor,
                                    fontWeight: 800,
                                    fontSize: getTierLabelFontSize(tier.label),
                                    lineHeight: 1.2,
                                    textAlign: 'center',
                                    wordBreak: 'keep-all',
                                    overflowWrap: 'anywhere',
                                    maxWidth: '100%',
                                }}
                            >
                                {tier.label}
                            </span>
                        </div>
                        <div
                            style={{
                                // Same inner width as the editor row, so items wrap at the same place.
                                padding: '5px 44px 5px 10px',
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                gap: 6,
                            }}
                        >
                            {tierItems.map((item) => (
                                <div
                                    key={`${tier.id}-${item.id}`}
                                    title={item.label}
                                    style={{
                                        width: tierSize.w,
                                        height: tierSize.h,
                                        boxSizing: 'border-box',
                                        borderRadius: mode === 'legend' ? '50%' : 6,
                                        border: '1px solid var(--color-border-light)',
                                        background: getTierItemBackground(mode, item.id, 'var(--color-bg-sub-header)'),
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        overflow: 'hidden',
                                        flexShrink: 0,
                                    }}
                                >
                                    <img
                                        src={item.image}
                                        alt={item.label}
                                        crossOrigin="anonymous"
                                        draggable={false}
                                        style={{
                                            maxWidth: mode === 'legend' ? '100%' : '92%',
                                            maxHeight: mode === 'legend' ? '100%' : '88%',
                                            objectFit: mode === 'legend' ? 'cover' : 'contain',
                                            transform: mode === 'legend' ? 'scale(1.06)' : undefined,
                                            pointerEvents: 'none',
                                        }}
                                        onError={(e) => { e.currentTarget.src = TIER_FALLBACK_IMG; }}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}
            <TierTableWatermarkOverlay
                insetRight={TIER_CAPTURE_PAD_X}
                insetBottom={WATERMARK_INSET_BOTTOM}
            />
        </div>
    );
};

export default TierTableCaptureView;
