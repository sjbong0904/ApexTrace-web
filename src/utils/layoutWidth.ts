export interface MatchColumnWidths {
    time: number;
    mode: number;
    map: number;
    damage: number;
    kills: number;
    assists: number;
    knocks: number;
}

/**
 * Text width (px) each match row column needs, measured 2026-12-22 with uicheck --eval.
 * Columns get this width plus an equal share of the free space, so the visible gaps between
 * texts match. Ratio columns left the largest gaps after the shortest texts (time, map).
 */
const MATCH_COLUMN_WIDTHS: Record<'en' | 'ja' | 'ko' | 'zh', MatchColumnWidths> = {
    en: { time: 61, mode: 52, map: 92, damage: 45, kills: 22, assists: 38, knocks: 39 },
    ja: { time: 61, mode: 45, map: 120, damage: 47, kills: 24, assists: 48, knocks: 36 },
    ko: { time: 61, mode: 38, map: 80, damage: 38, kills: 19, assists: 41, knocks: 31 },
    zh: { time: 61, mode: 30, map: 58, damage: 38, kills: 24, assists: 24, knocks: 24 },
};

/** Event modes keep their English names; "Deathmatch" is the longest word that has to fit on one line. */
const EVENT_MODE_WIDTH = 76;

/** Widths for a UI language code such as `ko` or `zh-TW`; unknown codes use English. */
export function getMatchColumnWidths(language: string, isEventList = false): MatchColumnWidths {
    const base = language.split('-')[0];
    const widths = base === 'ja' || base === 'ko' || base === 'zh' ? MATCH_COLUMN_WIDTHS[base] : MATCH_COLUMN_WIDTHS.en;
    return isEventList ? { ...widths, mode: EVENT_MODE_WIDTH } : widths;
}
