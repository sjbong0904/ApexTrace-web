// Registers the website as an Overwolf sign-in client. Run once; steps are in docs/web-premium.md.
import { writeFile } from 'node:fs/promises';

const SITE = 'https://apextrace.sinizlab.com';
const OUTPUT = 'overwolf-client.local';

const token = process.env.OVERWOLF_REGISTRATION_TOKEN;
if (!token) throw new Error('Set OVERWOLF_REGISTRATION_TOKEN to the token from Overwolf DevRel');

const response = await fetch('https://id.overwolf.com/oidc/reg', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
        client_name: 'ApexTrace',
        redirect_uris: [`${SITE}/premium/callback`],
        logo_uri: `${SITE}/brand/apextrace-mark-512.png`,
        policy_uri: `${SITE}/privacy/`,
        tos_uri: `${SITE}/terms/`,
    }),
});
const body = await response.text();
if (!response.ok) throw new Error(`Registration failed: HTTP ${response.status} ${body}`);
// Holds secrets: git ignores *.local. 'wx' never overwrites an earlier registration.
await writeFile(OUTPUT, body, { flag: 'wx' });
console.log(`Registered. The client id and secrets are in ${OUTPUT}`);
