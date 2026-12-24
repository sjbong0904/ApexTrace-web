import { useSyncExternalStore } from 'react';

const revisions = new Map<string, number>();
const listeners = new Set<() => void>();

/** Call after /players/{uid} finished, so views that read the stored response read it again. */
export function notifyPlayerUpdated(uid: string): void {
    revisions.set(uid, (revisions.get(uid) ?? 0) + 1);
    listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

export function usePlayerRevision(uid: string | null | undefined): number {
    return useSyncExternalStore(subscribe, () => (uid ? revisions.get(String(uid)) ?? 0 : 0));
}
