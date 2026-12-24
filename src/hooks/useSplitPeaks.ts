import { useEffect, useState } from 'react';
import { fetchSplitPeaks } from '../storage/playerStore';
import { usePlayerRevision } from '../utils/playerUpdates';
import type { SplitPeak } from '../utils/splitPeaks';

export function useSplitPeaks(uid: string | null): SplitPeak[] {
    const [loaded, setLoaded] = useState<{ uid: string; peaks: SplitPeak[] } | null>(null);
    const revision = usePlayerRevision(uid);

    useEffect(() => {
        if (!uid) return;
        let cancelled = false;
        const load = async () => {
            try {
                const peaks = await fetchSplitPeaks(uid);
                if (!cancelled) setLoaded({ uid, peaks });
            } catch (error) {
                console.warn('Failed to load split peaks', error);
                if (!cancelled) setLoaded({ uid, peaks: [] });
            }
        };
        void load();
        return () => { cancelled = true; };
    }, [uid, revision]);

    return loaded?.uid === uid ? loaded.peaks : [];
}
