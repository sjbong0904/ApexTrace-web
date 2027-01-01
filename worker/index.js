import { handlePremium } from './premium.js';

// apextrace-web: serves the built site, forwards /api/* to the apextrace-api Worker (service binding)
// and runs the Premium sign-in and checkout links.
export default {
    async fetch(request, env) {
        const { pathname } = new URL(request.url);
        if (pathname.startsWith('/api/')) return env.API.fetch(request);
        if (pathname === '/premium' || pathname.startsWith('/premium/')) return handlePremium(request, env);
        return env.ASSETS.fetch(request);
    },
};
