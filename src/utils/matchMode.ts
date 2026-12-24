/** Saved when GEP never provided game_mode but the match clearly happened. */
export const UNKNOWN_MODE_FALLBACK = 'BR';

export function isMissingGameMode(mode?: string | null): boolean {
    const normalized = (mode ?? '').trim().toLowerCase();
    return !normalized || normalized === 'unknown';
}

export function isUnknownModeFallback(mode?: string | null): boolean {
    return (mode ?? '').trim().toUpperCase() === UNKNOWN_MODE_FALLBACK;
}

type CoreMode = 'BR' | 'RANKED' | 'TRIO' | 'DUO';
export type HistoryTab = CoreMode | 'EVENT';

/** Exact names only: a limited-time mode can have "trio" or "duo" in its name. */
const CORE_MODE_PATTERNS: readonly [CoreMode, RegExp][] = [
    ['RANKED', /^ranked( leagues| trios?| duos?)?$/],
    ['TRIO', /^trios?$/],
    ['DUO', /^duos?$/],
    ['BR', /^(br|battle royale)$/],
];

function coreModeOf(mode?: string | null): CoreMode | null {
    const normalized = (mode ?? '').trim().toLowerCase();
    return CORE_MODE_PATTERNS.find(([, pattern]) => pattern.test(normalized))?.[0] ?? null;
}

/** Ranked and normal BR modes: the only ones in the "All" list and the statistics. */
export function isSupportedMode(mode?: string | null): boolean {
    return coreModeOf(mode) !== null;
}

/** Limited-time and unrecognized modes. A new mode lands here without an app update. */
export function isEventMode(mode?: string | null): boolean {
    return !isSupportedMode(mode) && !isMissingGameMode(mode) && !/firing|training/i.test(mode ?? '');
}

export function matchesHistoryTab(mode: string | undefined, tab: HistoryTab): boolean {
    if (tab === 'EVENT') return isEventMode(mode);
    return tab === 'BR' ? isSupportedMode(mode) : coreModeOf(mode) === tab;
}

export function matchesStatisticsMode(
    mode: string | undefined,
    selectedMode: 'ALL' | 'RANKED' | 'TRIO' | 'DUO',
): boolean {
    return matchesHistoryTab(mode, selectedMode === 'ALL' ? 'BR' : selectedMode);
}

export function getModeColor(mode?: string | null): string {
    const coreMode = coreModeOf(mode);
    if (coreMode === 'RANKED') return 'var(--color-mode-ranked)';
    if (coreMode === 'TRIO') return 'var(--color-mode-trio)';
    if (coreMode === 'DUO') return 'var(--color-mode-duo)';
    return 'var(--color-mode-other)';
}

/** A mode GEP has no name for is saved as its raw token: `PL_BRAND_NEW` → `Brand New`. */
function readableModeName(mode: string): string {
    if (!/^[A-Z0-9]+(_[A-Z0-9]+)+$/.test(mode)) return mode;
    return mode.replace(/^(PL|GAME_MODE)_/, '').toLowerCase()
        .replace(/_/g, ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

export function getModeDisplayLabel(mode?: string | null): string {
    if (isUnknownModeFallback(mode)) return UNKNOWN_MODE_FALLBACK;
    if (isMissingGameMode(mode)) return 'Unknown';
    return readableModeName(mode ?? 'Unknown');
}
