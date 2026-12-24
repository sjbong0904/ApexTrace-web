import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FaCamera, FaPlus, FaTimes, FaGripVertical } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { weaponLabel } from '../utils/displayNames';
import {
    createDefaultTableState,
    getItemsForMode,
    getTierLabelFontSize,
    getTierLabelTint,
    getTierRowColor,
    getUnplacedItems,
    loadTableState,
    loadLastMode,
    moveItemToTier,
    reorderTierRow,
    saveLastMode,
    saveTableState,
    getTierItemBackground,
    TIER_COLOR_BAR_WIDTH,
    TIER_COLOR_CYCLE,
    TIER_FALLBACK_IMG,
    TIER_ITEM_SIZE,
    TIER_LABEL_MAX_LENGTH,
    TIER_LABEL_WIDTH,
    TIER_ROW_GAP,
    TIER_ROW_MIN_HEIGHT,
    TIER_TITLE_MAX_LENGTH,
    type TierTableItem,
    type TierTableMode,
    type TierTableState,
} from '../utils/tierTableData';
import TierTableScreenshotPreview from './TierTableScreenshotPreview';
import { TIER_CAPTURE_PAD_X } from './TierTableWatermarkOverlay';
import { fs, space, radius, c, controlH, segmentedGroup } from '../theme';

const DRAG_MIME = 'application/x-apex-tier-item';
const ROW_DRAG_MIME = 'application/x-apex-tier-row';
const POOL_DROP_ID = '__pool__';

const POOL_ITEM_SIZE: Record<TierTableMode, { w: number; h: number }> = {
    legend: { w: 44, h: 44 },
    weapon: { w: 60, h: 44 },
};
const POOL_VISIBLE_ROWS = 3;
const POOL_ROW_GAP = 6;
const POOL_MIN_HEIGHT = POOL_ITEM_SIZE.legend.h;
const POOL_MAX_HEIGHT = POOL_MIN_HEIGHT * POOL_VISIBLE_ROWS + POOL_ROW_GAP * (POOL_VISIBLE_ROWS - 1);
const ROW_DROP_GAP_ACTIVE = 16;

const MODES: { id: TierTableMode; labelKey: string; label: string }[] = [
    { id: 'legend', labelKey: 'tierTable.legendPool', label: 'Legends' },
    { id: 'weapon', labelKey: 'tierTable.weaponPool', label: 'Weapons' },
];

const TierTableTab: React.FC = () => {
    const { t } = useTranslation();
    const [mode, setMode] = useState<TierTableMode>(loadLastMode);
    const [tableState, setTableState] = useState<TierTableState>(() => loadTableState(mode));
    const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
    const [itemDropTarget, setItemDropTarget] = useState<{ tierId: string; index: number } | null>(null);
    const [draggingRowId, setDraggingRowId] = useState<string | null>(null);
    const [rowDropIndex, setRowDropIndex] = useState<number | null>(null);
    const [editingLabel, setEditingLabel] = useState<{ tierId: string; original: string } | null>(null);
    const [isPoolPanning, setIsPoolPanning] = useState(false);
    const [isCapturing, setIsCapturing] = useState(false);
    const [screenshotPreviewOpen, setScreenshotPreviewOpen] = useState(false);
    const [screenshotCaptureWidth, setScreenshotCaptureWidth] = useState<number | null>(null);
    const captureRef = useRef<HTMLDivElement>(null);
    const poolScrollRef = useRef<HTMLDivElement>(null);
    const draggingItemIdRef = useRef<string | null>(null);
    const draggingRowIdRef = useRef<string | null>(null);
    const poolPanRef = useRef<{ active: boolean; startY: number; startScrollTop: number }>({
        active: false,
        startY: 0,
        startScrollTop: 0,
    });

    const items = useMemo(() => getItemsForMode(mode), [mode]);
    const itemMap = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
    const unplacedItems = useMemo(() => getUnplacedItems(tableState, items), [tableState, items]);

    // Mode switch: load that mode's saved table during render, so the save effect below never
    // writes the previous mode's table under the new mode's key.
    const [loadedMode, setLoadedMode] = useState(mode);
    if (loadedMode !== mode) {
        setLoadedMode(mode);
        setTableState(loadTableState(mode));
    }

    useEffect(() => {
        saveTableState(mode, tableState);
    }, [mode, tableState]);

    useEffect(() => {
        saveLastMode(mode);
    }, [mode]);

    useEffect(() => {
        const onMouseMove = (e: MouseEvent) => {
            if (!poolPanRef.current.active || !poolScrollRef.current) return;
            const delta = e.clientY - poolPanRef.current.startY;
            poolScrollRef.current.scrollTop = poolPanRef.current.startScrollTop - delta;
        };
        const onMouseUp = () => {
            poolPanRef.current.active = false;
            setIsPoolPanning(false);
        };
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        };
    }, []);

    const selectMode = (nextMode: TierTableMode) => {
        setMode(nextMode);
    };

    const updateTitle = (title: string) => {
        setTableState((prev) => ({ ...prev, title }));
    };

    const updateTierLabel = (tierId: string, label: string) => {
        setTableState((prev) => ({
            ...prev,
            tiers: prev.tiers.map((tier) => (tier.id === tierId ? { ...tier, label } : tier)),
        }));
    };

    const onLabelKeyDown = (event: React.KeyboardEvent, tierId: string) => {
        // Enter also confirms an IME candidate while typing Korean, Japanese or Chinese.
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape' && editingLabel) updateTierLabel(tierId, editingLabel.original);
        if (event.key === 'Enter' || event.key === 'Escape') setEditingLabel(null);
    };

    const addTierRow = () => {
        setTableState((prev) => {
            const id = `tier-custom-${Date.now()}`;
            const color = TIER_COLOR_CYCLE[prev.tiers.length % TIER_COLOR_CYCLE.length];
            return {
                ...prev,
                tiers: [...prev.tiers, { id, label: t('tierTable.newTier', { defaultValue: 'New' }), color }],
                assignments: { ...prev.assignments, [id]: [] },
            };
        });
        // Reveal the new bottom row even when the list was scrolled up.
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                const el = captureRef.current;
                if (el) el.scrollTop = el.scrollHeight;
            });
        });
    };

    const removeTierRow = (tierId: string) => {
        setTableState((prev) => {
            if (prev.tiers.length <= 1) return prev;
            const restAssignments = { ...prev.assignments };
            delete restAssignments[tierId];
            return {
                ...prev,
                tiers: prev.tiers.filter((tier) => tier.id !== tierId),
                assignments: restAssignments,
            };
        });
    };

    const handleDrop = (targetTierId: string | null, itemId: string, insertIndex?: number) => {
        if (targetTierId === POOL_DROP_ID || !targetTierId) {
            setTableState((prev) => moveItemToTier(prev, itemId, null));
        } else {
            setTableState((prev) => moveItemToTier(prev, itemId, targetTierId, insertIndex));
        }
        draggingItemIdRef.current = null;
        setDraggingItemId(null);
        setItemDropTarget(null);
    };

    const getDragTypes = (event: React.DragEvent): string[] =>
        Array.from(event.dataTransfer?.types ?? []);

    const isItemDragEvent = (event: React.DragEvent): boolean => {
        if (draggingItemIdRef.current) return true;
        // A dragged row carries text/plain too: it must not be read as an item.
        if (isRowDragEvent(event)) return false;
        const types = getDragTypes(event);
        return types.includes(DRAG_MIME) || types.includes('text/plain');
    };

    const isRowDragEvent = (event: React.DragEvent): boolean => {
        if (draggingRowIdRef.current) return true;
        return getDragTypes(event).includes(ROW_DRAG_MIME);
    };

    const resolveItemInsertIndex = (clientX: number, container: HTMLElement): number => {
        const children = container.querySelectorAll('[data-tier-item="true"]');
        if (children.length === 0) return 0;

        for (let i = 0; i < children.length; i += 1) {
            const rect = (children[i] as HTMLElement).getBoundingClientRect();
            const mid = rect.left + rect.width / 2;
            if (clientX < mid) return i;
        }
        return children.length;
    };

    const updateItemDropTarget = (event: React.DragEvent, tierId: string, container: HTMLElement) => {
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = 'move';
        const index = resolveItemInsertIndex(event.clientX, container);
        setItemDropTarget({ tierId, index });
    };

    const onTierItemsDragOver = (event: React.DragEvent, tierId: string) => {
        if (!isItemDragEvent(event)) return;
        updateItemDropTarget(event, tierId, event.currentTarget as HTMLElement);
    };

    const onTierItemsDrop = (event: React.DragEvent, tierId: string) => {
        if (isRowDragEvent(event)) return;
        event.preventDefault();
        event.stopPropagation();
        const itemId = parseDragItemId(event);
        if (!itemId) return;
        const index = resolveItemInsertIndex(event.clientX, event.currentTarget as HTMLElement);
        handleDrop(tierId, itemId, index);
    };

    const parseDragItemId = (event: React.DragEvent): string | null => {
        const raw = event.dataTransfer.getData(DRAG_MIME);
        if (raw) {
            try {
                const parsed = JSON.parse(raw) as { itemId?: string };
                if (parsed.itemId) return parsed.itemId;
            } catch {
                // fall through
            }
        }
        const plain = event.dataTransfer.getData('text/plain');
        return plain || draggingItemIdRef.current;
    };

    const onDragStart = (event: React.DragEvent, itemId: string) => {
        draggingItemIdRef.current = itemId;
        event.dataTransfer.setData(DRAG_MIME, JSON.stringify({ itemId }));
        event.dataTransfer.setData('text/plain', itemId);
        event.dataTransfer.effectAllowed = 'move';
        setDraggingItemId(itemId);
        setItemDropTarget(null);
    };

    const onItemDragEnd = () => {
        draggingItemIdRef.current = null;
        setDraggingItemId(null);
        setItemDropTarget(null);
    };

    const onDragOver = (event: React.DragEvent) => {
        if (!isItemDragEvent(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    };

    const autoScrollPool = (clientY: number) => {
        const el = poolScrollRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const edge = 24;
        const speed = 12;
        if (clientY < rect.top + edge) el.scrollTop -= speed;
        else if (clientY > rect.bottom - edge) el.scrollTop += speed;
    };

    const onPoolDragOver = (event: React.DragEvent) => {
        onDragOver(event);
        setItemDropTarget(null);
        autoScrollPool(event.clientY);
    };

    const onPoolPanStart = (event: React.MouseEvent<HTMLDivElement>) => {
        if (event.button !== 0 || !poolScrollRef.current) return;
        if (draggingItemIdRef.current) return;
        if ((event.target as HTMLElement).closest('[data-pool-item="true"]')) return;
        poolPanRef.current = {
            active: true,
            startY: event.clientY,
            startScrollTop: poolScrollRef.current.scrollTop,
        };
        setIsPoolPanning(true);
        event.preventDefault();
    };

    const onRowDragStart = (event: React.DragEvent, tierId: string) => {
        draggingRowIdRef.current = tierId;
        event.dataTransfer.setData(ROW_DRAG_MIME, JSON.stringify({ tierId }));
        event.dataTransfer.setData('text/plain', tierId);
        event.dataTransfer.effectAllowed = 'move';
        setDraggingRowId(tierId);
        setRowDropIndex(null);
    };

    const onRowDragOver = (event: React.DragEvent, index: number) => {
        if (!isRowDragEvent(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setRowDropIndex(index);
    };

    const resolveRowInsertIndex = (clientY: number, rowEl: HTMLElement, index: number): number => {
        const rect = rowEl.getBoundingClientRect();
        const relativeY = clientY - rect.top;
        return relativeY < rect.height / 2 ? index : index + 1;
    };

    const onRowSurfaceDragOver = (event: React.DragEvent, index: number, tierId: string) => {
        if (isRowDragEvent(event)) {
            event.preventDefault();
            event.stopPropagation();
            event.dataTransfer.dropEffect = 'move';
            const insertIndex = resolveRowInsertIndex(event.clientY, event.currentTarget as HTMLElement, index);
            setRowDropIndex(insertIndex);
            return;
        }
        if (!isItemDragEvent(event)) return;
        const itemsEl = (event.currentTarget as HTMLElement).querySelector('[data-tier-items="true"]');
        if (!(itemsEl instanceof HTMLElement)) return;
        updateItemDropTarget(event, tierId, itemsEl);
    };

    const onRowSurfaceDrop = (event: React.DragEvent, index: number, tierId: string) => {
        if (isRowDragEvent(event)) {
            event.preventDefault();
            event.stopPropagation();
            const insertIndex = resolveRowInsertIndex(event.clientY, event.currentTarget as HTMLElement, index);
            onRowDrop(event, insertIndex);
            return;
        }
        if (!isItemDragEvent(event)) return;
        const itemsEl = (event.currentTarget as HTMLElement).querySelector('[data-tier-items="true"]');
        if (!(itemsEl instanceof HTMLElement)) return;
        event.preventDefault();
        event.stopPropagation();
        const itemId = parseDragItemId(event);
        if (!itemId) return;
        const insertIndex = resolveItemInsertIndex(event.clientX, itemsEl);
        handleDrop(tierId, itemId, insertIndex);
    };

    const onRowDrop = (event: React.DragEvent, targetIndex: number) => {
        event.preventDefault();
        const raw = event.dataTransfer.getData(ROW_DRAG_MIME);
        let tierId: string | null = null;
        if (raw) {
            try {
                const parsed = JSON.parse(raw) as { tierId?: string };
                tierId = parsed.tierId ?? null;
            } catch {
                // fall through
            }
        }
        if (!tierId) {
            tierId = event.dataTransfer.getData('text/plain') || draggingRowIdRef.current;
        }
        if (!tierId) return;
        setTableState((prev) => reorderTierRow(prev, tierId!, targetIndex));
        draggingRowIdRef.current = null;
        setDraggingRowId(null);
        setRowDropIndex(null);
    };

    const onRowDragEnd = () => {
        draggingRowIdRef.current = null;
        setDraggingRowId(null);
        setRowDropIndex(null);
    };

    const onDropZone = (event: React.DragEvent, targetTierId: string | null) => {
        event.preventDefault();
        const itemId = parseDragItemId(event);
        if (itemId) handleDrop(targetTierId, itemId);
    };

    const resetTable = () => {
        setTableState(createDefaultTableState());
    };

    const captureScreenshot = useCallback(() => {
        if (!captureRef.current || isCapturing) return;
        const el = captureRef.current;
        const style = getComputedStyle(el);
        const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
        const tableWidth = el.clientWidth - padX;
        setScreenshotCaptureWidth(Math.max(320, tableWidth + TIER_CAPTURE_PAD_X * 2));
        setIsCapturing(true);
        setScreenshotPreviewOpen(true);
    }, [isCapturing]);

    const closeScreenshotPreview = useCallback(() => {
        setScreenshotPreviewOpen(false);
        setIsCapturing(false);
    }, []);

    const tierSize = TIER_ITEM_SIZE[mode];
    const poolItemSize = POOL_ITEM_SIZE[mode];

    const itemLabel = (item: TierTableItem) => mode === 'weapon' ? weaponLabel(t, item.id) : item.label;

    const renderPoolItem = (item: TierTableItem) => {
        return (
            <div
                key={item.id}
                data-pool-item="true"
                draggable
                onDragStart={(e) => onDragStart(e, item.id)}
                onDragEnd={onItemDragEnd}
                title={itemLabel(item)}
                style={{
                    width: poolItemSize.w,
                    height: poolItemSize.h,
                    borderRadius: mode === 'legend' ? '50%' : radius.md,
                    boxSizing: 'border-box',
                    border: '1px solid var(--color-border-light)',
                    background: getTierItemBackground(mode, item.id, 'var(--color-bg-card)'),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'grab',
                    opacity: draggingItemId === item.id ? 0.4 : 1,
                    transition: 'opacity 0.15s',
                    overflow: 'hidden',
                    flexShrink: 0,
                }}
            >
                <img
                    src={item.image}
                    alt={itemLabel(item)}
                    crossOrigin="anonymous"
                    draggable={false}
                    style={{
                        maxWidth: mode === 'legend' ? '100%' : '90%',
                        maxHeight: mode === 'legend' ? '100%' : '85%',
                        objectFit: mode === 'legend' ? 'cover' : 'contain',
                        transform: mode === 'legend' ? 'scale(1.08)' : undefined,
                        pointerEvents: 'none',
                    }}
                    onError={(e) => { e.currentTarget.src = TIER_FALLBACK_IMG; }}
                />
            </div>
        );
    };

    const renderTierItem = (item: TierTableItem, tierId: string) => (
        <div
            key={`${tierId}-${item.id}`}
            data-tier-item="true"
            className="tier-item"
            draggable
            onDragStart={(e) => onDragStart(e, item.id)}
            onDragEnd={onItemDragEnd}
            title={itemLabel(item)}
            style={{
                position: 'relative',
                width: tierSize.w,
                height: tierSize.h,
                boxSizing: 'border-box',
                opacity: draggingItemId === item.id ? 0.4 : 1,
                borderRadius: mode === 'legend' ? '50%' : radius.sm,
                border: '1px solid var(--color-border-light)',
                background: getTierItemBackground(mode, item.id, 'var(--color-bg-sub-header)'),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'grab',
                overflow: 'hidden',
                flexShrink: 0,
            }}
        >
            <button
                type="button"
                className="tier-hover-control"
                onClick={() => handleDrop(POOL_DROP_ID, item.id)}
                style={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    border: 'none',
                    background: 'rgba(0,0,0,0.65)',
                    color: c.textOnColor,
                    fontSize: fs.micro,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 2,
                    padding: 0,
                }}
                aria-label={t('tierTable.removeItem', { defaultValue: 'Remove' })}
            >
                <FaTimes />
            </button>
            <img
                src={item.image}
                alt={itemLabel(item)}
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
    );

    return (
        <div style={{ width: '100%', height: '100%', background: 'var(--color-bg-panel)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <TierTableScreenshotPreview
                open={screenshotPreviewOpen}
                mode={mode}
                tableState={tableState}
                itemMap={itemMap}
                captureWidth={screenshotCaptureWidth ?? undefined}
                onClose={closeScreenshotPreview}
                onCaptureComplete={() => setIsCapturing(false)}
            />
            {/* The size container wraps only the toolbar: around the preview dialog it would trap position: fixed. */}
            <div style={{ containerType: 'inline-size', flexShrink: 0 }}>
                <div className="tier-toolbar" style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--color-border)',
                }}>
                    <div role="group" aria-label={t('nav.tierTable')} style={{ ...segmentedGroup, justifySelf: 'start' }}>
                        {MODES.map(({ id, labelKey, label }) => (
                            <button
                                key={id}
                                type="button"
                                className="btn-tab"
                                aria-pressed={mode === id}
                                onClick={() => selectMode(id)}
                                style={{
                                    padding: '0 16px',
                                    minHeight: controlH.sm,
                                    border: 'none',
                                    borderRadius: radius.xs,
                                    background: mode === id ? c.bgCardHover : 'transparent',
                                    color: mode === id ? c.textPrimary : c.textMuted,
                                    cursor: 'pointer',
                                    fontWeight: 700,
                                    fontSize: fs.label,
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {t(labelKey, { defaultValue: label })}
                            </button>
                        ))}
                    </div>

                    <input
                        type="text"
                        className="tier-title"
                        value={tableState.title ?? ''}
                        onChange={(e) => updateTitle(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur();
                        }}
                        maxLength={TIER_TITLE_MAX_LENGTH}
                        placeholder={t('tierTable.screenshotTitle', { defaultValue: 'Title' })}
                        aria-label={t('tierTable.screenshotTitle', { defaultValue: 'Title' })}
                        style={{
                            width: '100%',
                            minWidth: 0,
                            height: controlH.group,
                            boxSizing: 'border-box',
                            padding: '0 12px',
                            borderRadius: radius.md,
                            background: c.bgInput,
                            color: c.textPrimary,
                            fontFamily: 'inherit',
                            fontSize: fs.bodyLg,
                            fontWeight: 700,
                            textAlign: 'center',
                            textOverflow: 'ellipsis',
                            outline: 'none',
                        }}
                    />

                    <div style={{ display: 'flex', gap: space[4], alignItems: 'center', justifySelf: 'end' }}>
                        <button
                            type="button"
                            onClick={resetTable}
                            style={{
                                padding: '8px 12px',
                                borderRadius: radius.md,
                                border: '1px solid transparent',
                                background: 'transparent',
                                color: 'var(--color-text-muted)',
                                cursor: 'pointer',
                                fontSize: fs.bodySm,
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {t('tierTable.reset', { defaultValue: 'Reset' })}
                        </button>
                        <button
                            type="button"
                            onClick={captureScreenshot}
                            disabled={isCapturing}
                            style={{
                                padding: '8px 12px',
                                borderRadius: radius.md,
                                border: '1px solid var(--color-accent)',
                                background: 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-dark) 100%)',
                                color: c.onAccent,
                                cursor: isCapturing ? 'wait' : 'pointer',
                                fontWeight: 600,
                                fontSize: fs.body,
                                display: 'flex',
                                alignItems: 'center',
                                gap: space[3],
                                opacity: isCapturing ? 0.7 : 1,
                                whiteSpace: 'nowrap',
                            }}
                        >
                            <FaCamera size={14} />
                            {t('tierTable.screenshot', { defaultValue: 'Screenshot' })}
                        </button>
                    </div>
                </div>
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
                    <div
                        ref={captureRef}
                        style={{
                            flex: 1,
                            overflowY: 'auto',
                            minHeight: 0,
                            padding: '8px 16px',
                        }}
                    >
                    {tableState.tiers.map((tier, index) => {
                        const tierColor = getTierRowColor(tier, index);
                        const tierItemIds = tableState.assignments[tier.id] ?? [];
                        const tierItems = tierItemIds
                            .map((id) => itemMap.get(id))
                            .filter((item): item is TierTableItem => !!item);
                        const isRowDragging = draggingRowId === tier.id;
                        const isItemTarget = itemDropTarget?.tierId === tier.id;
                        const isEditingLabel = editingLabel?.tierId === tier.id;

                        return (
                            <React.Fragment key={tier.id}>
                                <div
                                    onDragOver={(e) => onRowDragOver(e, index)}
                                    onDrop={(e) => onRowDrop(e, index)}
                                    style={{
                                        height: rowDropIndex === index ? ROW_DROP_GAP_ACTIVE : TIER_ROW_GAP,
                                        borderRadius: radius.xs,
                                        background: rowDropIndex === index ? 'var(--color-accent)' : 'transparent',
                                        transition: 'height 0.12s, background 0.12s',
                                    }}
                                />
                                <div
                                    className="tier-row"
                                    onDragOver={(e) => onRowSurfaceDragOver(e, index, tier.id)}
                                    onDrop={(e) => onRowSurfaceDrop(e, index, tier.id)}
                                    style={{
                                        position: 'relative',
                                        display: 'grid',
                                        gridTemplateColumns: `${TIER_LABEL_WIDTH}px 1fr`,
                                        minHeight: TIER_ROW_MIN_HEIGHT,
                                        borderRadius: radius.sm,
                                        overflow: 'hidden',
                                        background: isItemTarget ? c.border : c.bgTableHeader,
                                        transition: 'background 0.12s',
                                        opacity: isRowDragging ? 0.45 : 1,
                                    }}
                                >
                                    {tableState.tiers.length > 1 && (
                                        <button
                                            type="button"
                                            className="tier-hover-control"
                                            onClick={() => removeTierRow(tier.id)}
                                            aria-label={t('tierTable.removeTier', { defaultValue: 'Remove' })}
                                            title={t('tierTable.removeTier', { defaultValue: 'Remove' })}
                                            style={{
                                                position: 'absolute',
                                                top: '50%',
                                                right: 8,
                                                transform: 'translateY(-50%)',
                                                width: controlH.icon,
                                                height: controlH.icon,
                                                borderRadius: radius.sm,
                                                border: 'none',
                                                background: 'transparent',
                                                color: c.textMuted,
                                                fontSize: fs.label,
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                padding: 0,
                                            }}
                                        >
                                            <FaTimes />
                                        </button>
                                    )}
                                    <div style={{
                                        background: getTierLabelTint(tierColor),
                                        borderLeft: `${TIER_COLOR_BAR_WIDTH}px solid ${tierColor}`,
                                        boxSizing: 'border-box',
                                        position: 'relative',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        minWidth: 0,
                                        padding: '4px 14px',
                                    }}>
                                        <div
                                            className="tier-hover-control"
                                            draggable
                                            onDragStart={(e) => onRowDragStart(e, tier.id)}
                                            onDragEnd={onRowDragEnd}
                                            title={t('tierTable.dragRow', { defaultValue: 'Drag to reorder' })}
                                            style={{
                                                position: 'absolute',
                                                top: 0,
                                                bottom: 0,
                                                left: 0,
                                                width: 14,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                cursor: 'grab',
                                                color: c.textMuted,
                                            }}
                                        >
                                            <FaGripVertical size={10} />
                                        </div>
                                        {isEditingLabel ? (
                                            <input
                                                autoFocus
                                                value={tier.label}
                                                onChange={(e) => updateTierLabel(tier.id, e.target.value)}
                                                onFocus={(e) => e.currentTarget.select()}
                                                onBlur={() => setEditingLabel(null)}
                                                onKeyDown={(e) => onLabelKeyDown(e, tier.id)}
                                                maxLength={TIER_LABEL_MAX_LENGTH}
                                                style={{
                                                    width: '100%',
                                                    boxSizing: 'border-box',
                                                    background: c.bgInput,
                                                    border: `1px solid ${c.borderLight}`,
                                                    borderRadius: radius.xs,
                                                    color: tierColor,
                                                    fontFamily: 'inherit',
                                                    fontWeight: 800,
                                                    fontSize: fs.bodyLg,
                                                    lineHeight: 1.2,
                                                    textAlign: 'center',
                                                    padding: '6px 2px',
                                                    outline: 'none',
                                                }}
                                            />
                                        ) : (
                                            <button
                                                type="button"
                                                className="tier-label"
                                                onClick={() => setEditingLabel({ tierId: tier.id, original: tier.label })}
                                                style={{
                                                    width: '100%',
                                                    minHeight: controlH.sm,
                                                    border: 'none',
                                                    borderRadius: radius.xs,
                                                    color: tierColor,
                                                    fontFamily: 'inherit',
                                                    fontWeight: 800,
                                                    fontSize: getTierLabelFontSize(tier.label),
                                                    lineHeight: 1.2,
                                                    textAlign: 'center',
                                                    wordBreak: 'keep-all',
                                                    overflowWrap: 'anywhere',
                                                    padding: 0,
                                                    cursor: 'text',
                                                }}
                                            >
                                                {tier.label}
                                            </button>
                                        )}
                                    </div>
                                    <div
                                        data-tier-items="true"
                                        onDragOver={(e) => onTierItemsDragOver(e, tier.id)}
                                        onDrop={(e) => onTierItemsDrop(e, tier.id)}
                                        style={{
                                            // The right side is kept free for the row's remove button.
                                            padding: '5px 44px 5px 10px',
                                            display: 'flex',
                                            flexWrap: 'wrap',
                                            alignItems: 'center',
                                            gap: space[3],
                                        }}
                                    >
                                        {index === 0 && unplacedItems.length === items.length && !draggingItemId && (
                                            <span style={{ color: c.textFaint, fontSize: fs.bodySm }}>
                                                {t('tierTable.dropHere', { defaultValue: 'Drag items here' })}
                                            </span>
                                        )}
                                        {tierItems.map((item, itemIndex) => (
                                            <React.Fragment key={`${tier.id}-${item.id}-slot`}>
                                                {itemDropTarget?.tierId === tier.id && itemDropTarget.index === itemIndex && (
                                                    <div
                                                        style={{
                                                            width: 4,
                                                            height: tierSize.h,
                                                            borderRadius: 2,
                                                            background: 'var(--color-accent)',
                                                            flexShrink: 0,
                                                        }}
                                                    />
                                                )}
                                                {renderTierItem(item, tier.id)}
                                            </React.Fragment>
                                        ))}
                                        {itemDropTarget?.tierId === tier.id && itemDropTarget.index === tierItems.length && (
                                            <div
                                                style={{
                                                    width: 4,
                                                    height: tierSize.h,
                                                    borderRadius: 2,
                                                    background: 'var(--color-accent)',
                                                    flexShrink: 0,
                                                }}
                                            />
                                        )}
                                    </div>
                                </div>
                            </React.Fragment>
                        );
                    })}

                    <div
                        onDragOver={(e) => onRowDragOver(e, tableState.tiers.length)}
                        onDrop={(e) => onRowDrop(e, tableState.tiers.length)}
                        style={{
                            height: rowDropIndex === tableState.tiers.length ? ROW_DROP_GAP_ACTIVE : TIER_ROW_GAP,
                            borderRadius: radius.xs,
                            background: rowDropIndex === tableState.tiers.length ? 'var(--color-accent)' : 'transparent',
                            transition: 'height 0.12s, background 0.12s',
                        }}
                    />

                    <button
                        type="button"
                        onClick={addTierRow}
                        style={{
                            minHeight: controlH.sm,
                            padding: '0 12px',
                            borderRadius: radius.sm,
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--color-text-muted)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: space[3],
                            fontSize: fs.bodySm,
                        }}
                    >
                        <FaPlus size={10} /> {t('tierTable.addTier', { defaultValue: 'Add tier row' })}
                    </button>
                    </div>
                </div>

                <div
                    onDragOver={onPoolDragOver}
                    onDrop={(e) => onDropZone(e, POOL_DROP_ID)}
                    style={{
                        flexShrink: 0,
                        borderTop: '1px solid var(--color-border)',
                        background: 'var(--color-bg-sub-header)',
                        padding: '10px 16px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                        position: 'relative',
                        zIndex: 2,
                    }}
                >
                    <div style={{
                        fontSize: fs.label,
                        color: c.textSecondary,
                        marginBottom: 8,
                        fontWeight: 600,
                        flexShrink: 0,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                    }}>
                        {mode === 'legend'
                            ? t('tierTable.legendPool', { defaultValue: 'Legends' })
                            : t('tierTable.weaponPool', { defaultValue: 'Weapons' })}
                        {' '}{unplacedItems.length}
                        <span style={{ fontWeight: 400, marginLeft: 8, color: c.textFaint }}>
                            {t('tierTable.poolHint', { defaultValue: 'Drag into tiers above / Drop here to unassign' })}
                        </span>
                    </div>
                    <div
                        ref={poolScrollRef}
                        onMouseDown={onPoolPanStart}
                        onDragOver={onPoolDragOver}
                        style={{
                            minHeight: POOL_MIN_HEIGHT,
                            maxHeight: POOL_MAX_HEIGHT,
                            overflowY: 'auto',
                            overflowX: 'hidden',
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: POOL_ROW_GAP,
                            alignContent: 'flex-start',
                            cursor: isPoolPanning ? 'grabbing' : 'default',
                            userSelect: 'none',
                        }}
                    >
                        {unplacedItems.map(renderPoolItem)}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TierTableTab;
