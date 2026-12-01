// apextrace-web: serves the built site and forwards /api/* to the apextrace-api Worker (service binding).
export default {
    async fetch(request, env) {
        const { pathname } = new URL(request.url);
        if (pathname.startsWith('/api/')) return env.API.fetch(request);
        return env.ASSETS.fetch(request);
    },
};
