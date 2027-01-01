// /premium: short link to the Premium page. /premium/*: sign in with Overwolf, then open the Tebex checkout for that account.
// Overwolf sign-in: https://dev.overwolf.com/ow-native/reference/overwolf-oidc/ow-oidc
// Checkout: https://dev.overwolf.com/ow-native/reference/subscriptions-api
// Nothing is stored on the server. Errors and logs must not carry tokens or the user's id.
import { createPkce, openToken, randomToken, sealToken } from './tokens.js';

const OIDC_URL = 'https://id.overwolf.com/oidc';
const SUBSCRIPTIONS_URL = 'https://subscriptions-api.overwolf.com';
const SCOPE = 'openid profile';
const PAGE = '/#/premium';

// Public values, the same as src/constants/premiumPlan.ts in ApexTrace-app.
const APP_ID = 'ggjkcjfcaihmgmpjbmmjmibobemknppegfllpllk';
const STORE_ID = '11b5p-0581147368e34a6abb38977e0441bb58ffc314f5';
const PACKAGES = { monthly: 7226693, annual: 7883968 };

const LOGIN_COOKIE = '__Host-premium-login';
const SESSION_COOKIE = '__Host-premium-session';
const LOGIN_SECONDS = 10 * 60;
/** The privacy policy states this time. */
const SESSION_SECONDS = 60 * 60;
const PLANS_SECONDS = 5 * 60;
const UPSTREAM_TIMEOUT_MS = 8000;
const MAX_USER_ID_LENGTH = 128;

const canLogIn = (env) => Boolean(env.OVERWOLF_CLIENT_ID && env.OVERWOLF_CLIENT_SECRET && env.SESSION_SECRET);
/** Off until someone has checked that the website's Overwolf id is the one the app sends (docs/web-premium.md). */
const canCheckOut = (env) => canLogIn(env) && env.WEB_CHECKOUT === 'on';

const cookie = (name, value, maxAge) => `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
const clearCookie = (name) => cookie(name, '', 0);

function readCookie(request, name) {
    const found = (request.headers.get('Cookie') ?? '').split(/;\s*/).find((part) => part.startsWith(`${name}=`));
    return found ? found.slice(name.length + 1) : '';
}

function redirect(location, cookies = []) {
    const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
    for (const value of cookies) headers.append('Set-Cookie', value);
    return new Response(null, { status: 302, headers });
}

const json = (body, { status = 200, cacheControl = 'no-store' } = {}) =>
    Response.json(body, { status, headers: { 'Cache-Control': cacheControl } });

async function fetchJson(name, url, init) {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`${name} failed: HTTP ${response.status}`);
    return response.json();
}

const callbackUrl = (url) => `${url.origin}/premium/callback`;

async function startLogin(url, env) {
    const state = randomToken();
    const { verifier, challenge } = await createPkce();
    const query = new URLSearchParams({
        response_type: 'code',
        client_id: env.OVERWOLF_CLIENT_ID,
        redirect_uri: callbackUrl(url),
        scope: SCOPE,
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
    });
    const login = await sealToken(env.SESSION_SECRET, 'login', { state, verifier }, LOGIN_SECONDS);
    return redirect(`${OIDC_URL}/auth?${query}`, [cookie(LOGIN_COOKIE, login, LOGIN_SECONDS)]);
}

async function fetchOverwolfUser(url, env, code, verifier) {
    const { access_token: accessToken } = await fetchJson('Overwolf token request', `${OIDC_URL}/token`, {
        method: 'POST',
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: callbackUrl(url),
            client_id: env.OVERWOLF_CLIENT_ID,
            client_secret: env.OVERWOLF_CLIENT_SECRET,
            code_verifier: verifier,
        }),
    });
    if (!accessToken) throw new Error('Overwolf token request returned no access token');
    const claims = await fetchJson('Overwolf user request', `${OIDC_URL}/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (typeof claims.sub !== 'string' || claims.sub === '' || claims.sub.length > MAX_USER_ID_LENGTH) {
        throw new Error('Overwolf user request returned no usable id');
    }
    const name = [claims.username, claims.preferred_username, claims.nickname].find((value) => typeof value === 'string' && value !== '');
    return { id: claims.sub, name: name?.slice(0, 64) ?? null };
}

async function finishLogin(request, url, env) {
    const done = [clearCookie(LOGIN_COOKIE)];
    const login = await openToken(env.SESSION_SECRET, 'login', readCookie(request, LOGIN_COOKIE));
    if (!login || url.searchParams.get('state') !== login.state) return redirect(`${PAGE}?login=failed`, done);
    const code = url.searchParams.get('code');
    if (!code) {
        const isCancelled = url.searchParams.get('error') === 'access_denied';
        return redirect(`${PAGE}?login=${isCancelled ? 'cancelled' : 'failed'}`, done);
    }
    try {
        const user = await fetchOverwolfUser(url, env, code, login.verifier);
        const session = await sealToken(env.SESSION_SECRET, 'session', user, SESSION_SECONDS);
        // Before checkout is switched on, only the owner signs in, to compare the id with the app's.
        const next = canCheckOut(env) ? PAGE : '/premium/session';
        return redirect(next, [...done, cookie(SESSION_COOKIE, session, SESSION_SECONDS)]);
    } catch (error) {
        console.error('[premium] sign-in failed', error);
        return redirect(`${PAGE}?login=failed`, done);
    }
}

const readSession = async (request, env) =>
    canLogIn(env) ? openToken(env.SESSION_SECRET, 'session', readCookie(request, SESSION_COOKIE)) : null;

async function getSession(request, env) {
    const user = await readSession(request, env);
    return json({ isOpen: canCheckOut(env), user: user && { id: user.id, name: user.name } });
}

async function openCheckout(request, url, env) {
    const packageId = PACKAGES[url.searchParams.get('period')];
    const user = await readSession(request, env);
    if (!packageId || !user || !canCheckOut(env)) return redirect(user ? PAGE : `${PAGE}?login=expired`);
    const query = new URLSearchParams({ extensionId: APP_ID, userId: user.id });
    return redirect(`${SUBSCRIPTIONS_URL}/checkout/${STORE_ID}/${packageId}?${query}`);
}

/** Only packages the store lists now. Overwolf sends no CORS headers, so the page cannot ask for them itself. */
async function getPlans() {
    try {
        const rows = await fetchJson('Packages request', `${SUBSCRIPTIONS_URL}/packages/${STORE_ID}?extensionId=${APP_ID}`, {
            cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': PLANS_SECONDS, '300-599': 0 } },
        });
        const plans = Object.entries(PACKAGES).flatMap(([period, id]) => {
            const row = rows.find((item) => Number(item.id) === id);
            if (!row || typeof row.total_price !== 'number') return [];
            return [{ period, price: row.total_price, currency: row.currency ?? 'USD', trialDays: row.trial?.days ?? 0 }];
        });
        return json({ plans }, { cacheControl: `public, max-age=${PLANS_SECONDS}` });
    } catch (error) {
        console.error('[premium] plans failed', error);
        return json({ error: 'plans_unavailable' }, { status: 502 });
    }
}

export async function handlePremium(request, env) {
    const url = new URL(request.url);
    const route = `${request.method} ${url.pathname.replace(/\/$/, '')}`;
    switch (route) {
        case 'GET /premium': return redirect(PAGE);
        case 'GET /premium/plans': return getPlans();
        case 'GET /premium/session': return getSession(request, env);
        case 'GET /premium/checkout': return openCheckout(request, url, env);
        case 'POST /premium/logout': return new Response(null, { status: 204, headers: { 'Set-Cookie': clearCookie(SESSION_COOKIE), 'Cache-Control': 'no-store' } });
        case 'GET /premium/login': return canLogIn(env) ? startLogin(url, env) : redirect(PAGE);
        case 'GET /premium/callback': return canLogIn(env) ? finishLogin(request, url, env) : redirect(PAGE);
        default: return json({ error: 'not_found' }, { status: 404 });
    }
}
