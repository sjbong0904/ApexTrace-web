export const formatWeaponWinRate = (winRate: string, hasWinRate?: boolean) => {
    if (hasWinRate === false || winRate === '-') return '-';
    return `${winRate}%`;
};

export const formatKdNumber = (value: number) => value.toFixed(2);

export const formatWeaponKd = (
    value: number | null | undefined,
    hasKd: boolean | undefined,
    naLabel: string,
) => {
    if (hasKd === false || value == null) {
        // Fallback if locale pack/cache is missing the key (i18n returns the key path).
        return naLabel.includes('.') ? 'N/A' : naLabel;
    }
    return formatKdNumber(value);
};
