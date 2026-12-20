import { ApiError, apiGet } from '../api/client';
import type { PlayerResponse } from '../api/types';
import { committed, openDb, resultOf, STORES } from './db';

/** Matches of older players are dropped so a visitor's browser does not fill up. */
const MAX_STORED_PLAYERS = 20;
type OpenedPlayer = { uid: string; openedAt: number };

async function rememberPlayer(uid: string): Promise<void> {
    const matchStores = [STORES.rows, STORES.details, STORES.scopes];
    const tx = (await openDb()).transaction([STORES.players, ...matchStores], 'readwrite');
    const players = tx.objectStore(STORES.players);
    const opened = await resultOf<OpenedPlayer[]>(players.index('openedAt').getAll());
    players.put({ uid, openedAt: Date.now() });
    const others = opened.filter((row) => row.uid !== uid);
    for (const old of others.slice(0, Math.max(0, others.length + 1 - MAX_STORED_PLAYERS))) {
        players.delete(old.uid);
        const bounds = IDBKeyRange.bound([old.uid], [old.uid, []]);
        for (const store of matchStores) tx.objectStore(store).delete(bounds);
    }
    await committed(tx);
}

/**
 * Null when the server does not know the player.
 * `shouldDefer` returns the stored copy without waiting for ALS; `als: 'pending'` then means a plain call has newer values.
 */
export async function fetchPlayer(uid: string, shouldDefer: boolean): Promise<PlayerResponse | null> {
    try {
        const player = await apiGet<PlayerResponse>(`/players/${encodeURIComponent(uid)}${shouldDefer ? '?als=defer' : ''}`);
        await rememberPlayer(player.uid);
        return player;
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
    }
}
