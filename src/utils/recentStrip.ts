type StripLayout = {
    cell: number;
    gap: number;
    groupGap: number;
    summaryWidth: number;
    /** 'below': phones, where the blocks take the whole width. */
    summary: 'column' | 'row' | 'below';
    bars: boolean;
};

const INSET = 13;
const COLUMNS = 10;
const GAPS = COLUMNS - 1;
const CELL_GAP = 3;
const GROUP_GAP = 12;
const MIN_COLUMN_WIDTH = 124;
const MIN_ROW_WIDTH = 240;
const SUMMARY_COLUMNS = 3;
const SUMMARY_GAPS = 12;
const SUMMARY_LABEL_WIDTH = 108;
const MIN_BAR_WIDTH = 56;
const LARGE_CELL_BREAKPOINT = 700;
const LARGE_CELL = 36;
const SMALL_CELL = 30;

export function recentStripLayout(cardWidth: number): StripLayout {
    const innerWidth = cardWidth - INSET * 2;
    const cell = cardWidth >= LARGE_CELL_BREAKPOINT ? LARGE_CELL : SMALL_CELL;
    const summaryWidth = innerWidth - cell * COLUMNS - CELL_GAP * GAPS - GROUP_GAP;
    if (summaryWidth < MIN_COLUMN_WIDTH) {
        const fullWidthCell = Math.max(0, Math.floor((innerWidth - CELL_GAP * GAPS) / COLUMNS));
        const gap = Math.max(0, (innerWidth - fullWidthCell * COLUMNS) / GAPS);
        return { cell: fullWidthCell, gap, groupGap: 0, summaryWidth: innerWidth, summary: 'below', bars: false };
    }
    const summary = summaryWidth >= MIN_ROW_WIDTH ? 'row' : 'column';
    const barWidth = (summaryWidth - SUMMARY_GAPS) / SUMMARY_COLUMNS - SUMMARY_LABEL_WIDTH;
    const bars = summary === 'row' && barWidth >= MIN_BAR_WIDTH;
    return { cell, gap: CELL_GAP, groupGap: GROUP_GAP, summaryWidth, summary, bars };
}
