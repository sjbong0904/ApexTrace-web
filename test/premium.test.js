import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { afterEach, mock, test } from 'node:test';
import worker from '../worker/index.js';

const SITE = 'https://apextrace.sinizlab.com';
const KEYS = { OVERWOLF_CLIENT_ID: 'client', OVERWOLF_CLIENT_SECRET: 'client-secret', SESSION_SECRET: 'session-secret' };
const OPEN = { ...KEYS, WEB_CHECKOUT: 'on' };
const CLOSED = { ...KEYS, WEB_CHECKOUT: 'off' };

const call = (path, { env = OPEN, cookies = '', method = 'GET' } = {}) =>
    worker.fetch(new Request(SITE + path, { method, headers: { Cookie: cookies } }), env);
const cookiesOf = (response) => response.headers.getSetCookie().map((value) => value.split(';')[0]).filter((value) => !value.endsWith('=')).join('; ');

/** Overwolf's token and user endpoints. */
function stubOverwolf({ claims = { sub: 'OW_user 1', username: 'SiNiz' }, tokenStatus = 200 } = {}) {
    const requests = [];
    mock.method(globalThis, 'fetch', async (url, init) => {
        requests.push({ url, init });
        if (url.endsWith('/token')) return Response.json({ access_token: 'access' }, { status: tokenStatus });
        return Response.json(claims);
    });
    return requests;
}

async function signIn(env = OPEN) {
    const start = await call('/premium/login', { env });
    const state = new URL(start.headers.get('Location')).searchParams.get('state');
    return call(`/premium/callback?code=abc&state=${state}`, { env, cookies: cookiesOf(start) });
}

afterEach(() => mock.restoreAll());

test('short link opens the Premium page', async () => {
    for (const path of ['/premium', '/premium/']) {
        assert.equal((await call(path)).headers.get('Location'), '/#/premium');
    }
});

test('login sends PKCE and state to Overwolf', async () => {
    const response = await call('/premium/login');
    const location = new URL(response.headers.get('Location'));
    assert.equal(location.origin + location.pathname, 'https://id.overwolf.com/oidc/auth');
    assert.equal(location.searchParams.get('redirect_uri'), `${SITE}/premium/callback`);
    assert.equal(location.searchParams.get('code_challenge_method'), 'S256');
    assert.ok(location.searchParams.get('state').length >= 43);
    assert.match(response.headers.getSetCookie()[0], /^__Host-premium-login=.+; Path=\/; Max-Age=600; HttpOnly; Secure; SameSite=Lax$/);
});

test('callback signs in, and checkout uses that Overwolf id', async () => {
    const requests = stubOverwolf();
    const start = await call('/premium/login');
    const query = new URL(start.headers.get('Location')).searchParams;
    const callback = await call(`/premium/callback?code=abc&state=${query.get('state')}`, { cookies: cookiesOf(start) });
    assert.equal(callback.headers.get('Location'), '/#/premium');

    const verifier = requests[0].init.body.get('code_verifier');
    assert.equal(createHash('sha256').update(verifier).digest('base64url'), query.get('code_challenge'));
    assert.equal(requests[1].init.headers.Authorization, 'Bearer access');

    const cookies = cookiesOf(callback);
    const session = await (await call('/premium/session', { cookies })).json();
    assert.deepEqual(session, { isOpen: true, user: { id: 'OW_user 1', name: 'SiNiz' } });

    const checkout = new URL((await call('/premium/checkout?period=annual', { cookies })).headers.get('Location'));
    assert.equal(checkout.pathname, '/checkout/11b5p-0581147368e34a6abb38977e0441bb58ffc314f5/7883968');
    assert.equal(checkout.searchParams.get('userId'), 'OW_user 1');
    assert.equal(checkout.searchParams.get('extensionId'), 'ggjkcjfcaihmgmpjbmmjmibobemknppegfllpllk');
});

test('callback rejects a wrong state without asking Overwolf', async () => {
    const requests = stubOverwolf();
    const start = await call('/premium/login');
    for (const cookies of [cookiesOf(start), '']) {
        const response = await call('/premium/callback?code=abc&state=other', { cookies });
        assert.equal(response.headers.get('Location'), '/#/premium?login=failed');
        assert.equal(cookiesOf(response), '');
    }
    assert.equal(requests.length, 0);
});

test('callback reports a cancelled and a failed sign-in', async () => {
    const start = await call('/premium/login');
    const state = new URL(start.headers.get('Location')).searchParams.get('state');
    const cancelled = await call(`/premium/callback?error=access_denied&state=${state}`, { cookies: cookiesOf(start) });
    assert.equal(cancelled.headers.get('Location'), '/#/premium?login=cancelled');

    mock.method(console, 'error', () => {});
    for (const answer of [{ tokenStatus: 400 }, { claims: { username: 'no id' } }]) {
        stubOverwolf(answer);
        const failed = await signIn();
        assert.equal(failed.headers.get('Location'), '/#/premium?login=failed');
        assert.equal(cookiesOf(failed), '');
    }
});

test('checkout needs a valid, unexpired session and a known period', async () => {
    stubOverwolf();
    const cookies = cookiesOf(await signIn());
    assert.equal((await call('/premium/checkout?period=weekly', { cookies })).headers.get('Location'), '/#/premium');

    const expired = '/#/premium?login=expired';
    assert.equal((await call('/premium/checkout?period=monthly')).headers.get('Location'), expired);
    const [body, signature] = cookies.split('=')[1].split('.');
    const forgedBody = Buffer.from(Buffer.from(body, 'base64url').toString().replace('OW_user 1', 'OW_user 2')).toString('base64url');
    assert.equal((await call('/premium/checkout?period=monthly', { cookies: `__Host-premium-session=${forgedBody}.${signature}` })).headers.get('Location'), expired);
    const login = cookiesOf(await call('/premium/login')).replace('premium-login', 'premium-session');
    assert.equal((await call('/premium/checkout?period=monthly', { cookies: login })).headers.get('Location'), expired);

    mock.timers.enable({ apis: ['Date'], now: Date.now() + 61 * 60 * 1000 });
    assert.equal((await call('/premium/checkout?period=monthly', { cookies })).headers.get('Location'), expired);
    mock.timers.reset();
});

test('without keys nothing signs in', async () => {
    for (const path of ['/premium/login', '/premium/callback?code=abc&state=x']) {
        assert.equal((await call(path, { env: {} })).headers.get('Location'), '/#/premium');
    }
    assert.deepEqual(await (await call('/premium/session', { env: {} })).json(), { isOpen: false, user: null });
});

test('with checkout off, sign-in only shows the id to compare', async () => {
    stubOverwolf();
    const callback = await signIn(CLOSED);
    assert.equal(callback.headers.get('Location'), '/premium/session');
    const cookies = cookiesOf(callback);
    assert.deepEqual(await (await call('/premium/session', { env: CLOSED, cookies })).json(), { isOpen: false, user: { id: 'OW_user 1', name: 'SiNiz' } });
    assert.equal((await call('/premium/checkout?period=monthly', { env: CLOSED, cookies })).headers.get('Location'), '/#/premium');
});

test('logout clears the session', async () => {
    const response = await call('/premium/logout', { method: 'POST' });
    assert.equal(response.status, 204);
    assert.match(response.headers.get('Set-Cookie'), /^__Host-premium-session=; Path=\/; Max-Age=0/);
    assert.equal((await call('/premium/logout')).status, 404);
});

test('plans list only the packages on sale', async () => {
    mock.method(globalThis, 'fetch', async () => Response.json([
        { id: 7883968, total_price: 34.99, currency: 'USD', trial: { days: 7 } },
        { id: 1, total_price: 1, currency: 'USD' },
    ]));
    const response = await call('/premium/plans', { env: {} });
    assert.deepEqual(await response.json(), { plans: [{ period: 'annual', price: 34.99, currency: 'USD', trialDays: 7 }] });
    assert.match(response.headers.get('Cache-Control'), /max-age=300/);

    mock.method(console, 'error', () => {});
    mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
    const failed = await call('/premium/plans', { env: {} });
    assert.equal(failed.status, 502);
    assert.equal(failed.headers.get('Cache-Control'), 'no-store');
});
