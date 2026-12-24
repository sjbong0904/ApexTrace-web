import { isSamePlayer } from './helpers';

export const isSelfTeammateEntry = (
    tm: { uid?: string | null; name?: string },
    matchPlayerName: string | undefined,
    profileUid?: string | null,
    profileName?: string | null,
) => {
    if (profileUid && tm.uid && String(tm.uid) === String(profileUid)) return true;
    if (profileName && tm.name && isSamePlayer(tm.name, profileName)) return true;
    if (matchPlayerName && tm.name && isSamePlayer(tm.name, matchPlayerName)) return true;
    return false;
};

export const normalizeTeammateUid = (uid?: string | null): string | null => {
    const value = uid?.trim();
    return value && value !== 'null' ? value : null;
};
