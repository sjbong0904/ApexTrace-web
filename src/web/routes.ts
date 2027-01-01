export type WebRoute =
    | { view: 'home' }
    | { view: 'tierTable' }
    | { view: 'premium' }
    | { view: 'history' | 'statistics'; uid: string };

export const parseRoute = (hash: string): WebRoute => {
    if (hash === '#/tier-table') {
        return { view: 'tierTable' };
    }
    // The Worker adds ?login=... after a sign-in.
    if (/^#\/premium(\?|$)/.test(hash)) {
        return { view: 'premium' };
    }
    const match = hash.match(/^#\/(history|statistics|player)\/([^/?]+)/);
    if (match) {
        const uid = decodeURIComponent(match[2]);
        if (match[1] === 'statistics') {
            return { view: 'statistics', uid };
        }
        return { view: 'history', uid };
    }
    return { view: 'home' };
};

export const routeToHash = (route: WebRoute): string => {
    if (route.view === 'home') return '';
    if (route.view === 'tierTable') return '#/tier-table';
    if (route.view === 'premium') return '#/premium';
    if (route.view === 'history') return `#/history/${encodeURIComponent(route.uid)}`;
    return `#/statistics/${encodeURIComponent(route.uid)}`;
};

export const navigateTo = (route: WebRoute, mode: 'push' | 'replace'): void => {
    const url = window.location.pathname + window.location.search + routeToHash(route);
    if (url === window.location.pathname + window.location.search + window.location.hash) return;
    if (mode === 'push') {
        window.history.pushState(null, '', url);
    } else {
        window.history.replaceState(null, '', url);
    }
};
