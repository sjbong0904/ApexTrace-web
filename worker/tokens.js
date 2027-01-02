// Signed, expiring cookie values (HMAC-SHA256), and the random values for sign-in.
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const toBase64Url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));

const importKey = (secret) => crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

export const randomToken = () => toBase64Url(crypto.getRandomValues(new Uint8Array(32)));

export async function createPkce() {
    const verifier = randomToken();
    const challenge = toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(verifier))));
    return { verifier, challenge };
}

/** `kind` keeps one cookie from being accepted in place of another. */
export async function sealToken(secret, kind, data, seconds) {
    const body = toBase64Url(encoder.encode(JSON.stringify({ ...data, kind, expiresAt: Date.now() + seconds * 1000 })));
    const signature = await crypto.subtle.sign('HMAC', await importKey(secret), encoder.encode(body));
    return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

/** Null when the token is missing, changed, expired or of another kind. */
export async function openToken(secret, kind, token) {
    const [body, signature] = token.split('.');
    if (!body || !signature) return null;
    try {
        if (!await crypto.subtle.verify('HMAC', await importKey(secret), fromBase64Url(signature), encoder.encode(body))) return null;
        const data = JSON.parse(decoder.decode(fromBase64Url(body)));
        return data.kind === kind && data.expiresAt > Date.now() ? data : null;
    } catch {
        // Not base64.
        return null;
    }
}
