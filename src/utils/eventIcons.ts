import { eventImage } from './imagePaths';

/** Combat log event icon file names (without extension). */
export const EVENT_ICON_FILES: Record<string, string> = {
    death: 'death',
    kill: 'kill',
    knockdown: 'knockdown',
    respawn: 'respawn',
    revive: 'revive',
};

export const getEventIconUrl = (type: string): string | null => {
    return Object.hasOwn(EVENT_ICON_FILES, type) ? eventImage(EVENT_ICON_FILES[type]) : null;
};
