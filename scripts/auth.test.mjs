import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { createHmac } from 'node:crypto';

// Node requires import attributes for JSON; Pages handles the existing JSON import.
// Adapt only module loading, preserving the actual verifier and handlers under test.
const roster = JSON.parse(await readFile(new URL('../data/staff.json', import.meta.url), 'utf8'));
const dataUrl = (/** @type {string} */ source) => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const authSource = await readFile(new URL('../src/server/auth.js', import.meta.url), 'utf8');
const authUrl = dataUrl(authSource.replace('import staff from "../../data/staff.json";', 'const staff = ' + JSON.stringify(roster) + ';'));
const auth = await import(authUrl);
/** @param {string} path @returns {Promise<any>} */
async function handler(path) {
  let source = await readFile(new URL('../' + path, import.meta.url), 'utf8');
  if (path.endsWith('.ts')) source = stripTypeScriptTypes(source);
  return import(dataUrl(source.replace(/"(?:\.\.\/)+src\/server\/auth\.js"/g, JSON.stringify(authUrl))));
}
const session = await handler('functions/api/auth/session.js');
const logout = await handler('functions/api/auth/logout.ts');
const middleware = await handler('functions/staff/_middleware.ts');
const callback = await handler('functions/api/auth/callback.js');
const login = await handler('functions/api/auth/login.js');
const secret = 'unit-test-only-secret';
const staffEntry = Object.entries(roster).find(([, person]) => typeof person.UID === 'string');
assert(staffEntry);
const [staffId, member] = staffEntry;
/** @param {unknown} payload @returns {string} */
function signed(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return encoded + '.' + createHmac('sha256', secret).update(encoded).digest('base64url');
}
/** @param {string} [cookie] @returns {Request} */
function request(cookie) {
  return new Request('https://example.test/staff/dashboard', { headers: cookie ? { Cookie: cookie } : {} });
}
const validToken = signed({ staffUID: member.UID, expiresAt: Date.now() + 3600000 });
const validCookie = '__Host-suricate_session=' + validToken;

test('roster UID mappings remain unique nonempty strings', () => {
  const uids = Object.values(roster).map(person => person.UID).filter(value => value !== undefined);
  assert(uids.every(value => typeof value === 'string' && value.length > 0));
  assert.equal(new Set(uids).size, uids.length);
});

test('session verification rejects missing, duplicate, malformed, tampered, expired and unauthorized tokens', async () => {
  assert.equal(await auth.verifySession(request(validCookie), secret), staffId);
  const rejected = [undefined, '', '__Host-suricate_session=bad', validCookie + '; ' + validCookie,
    '__Host-suricate_session=' + validToken + '.extra', '__Host-suricate_session=***.invalid',
    '__Host-suricate_session=' + validToken.slice(0, -4) + 'xxxx',
    '__Host-suricate_session=' + signed({ staffUID: member.UID, expiresAt: Date.now() - 1 }),
    '__Host-suricate_session=' + signed({ staffUID: member.UID, expiresAt: 'tomorrow' })];
  for (const cookie of rejected) assert.equal(await auth.verifySession(request(cookie), secret), 401);
  assert.equal(await auth.verifySession(request('__Host-suricate_session=' + signed({ staffUID: 'unknown', expiresAt: Date.now() + 10000 })), secret), 403);
  const cookie = await auth.generateSessionCookie(member.UID, secret);
  assert.match(cookie, /HttpOnly; Secure; SameSite=Lax; Max-Age=3600; Path=\//);
  assert.equal(await auth.verifySession(request(cookie.split(';')[0]), secret), staffId);
});

test('session endpoint exposes only authorized identity and never caches responses', async () => {
  const response = await session.onRequestGet({ env: { SESSION_SECRET: secret }, request: request(validCookie) });
  assert.deepEqual(await response.json(), { authenticated: true, staffId, name: member.name, roles: member.roles });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  /** @type {Array<[string|undefined, number]>} */
  const cases = [[undefined, 401], ['__Host-suricate_session=' + signed({ staffUID: 'unknown', expiresAt: Date.now() + 10000 }), 403]];
  for (const [cookie, status] of cases) {
    const denied = await session.onRequestGet({ env: { SESSION_SECRET: secret }, request: request(cookie) });
    assert.equal(denied.status, status);
    assert.equal(denied.headers.get('Cache-Control'), 'no-store');
    assert(!(await denied.text()).includes(member.name));
  }
  assert.equal((await session.onRequestGet({ env: {}, request: request() })).status, 500);
});

test('staff middleware gates context.next and marks successful responses private', async () => {
  let called = 0;
  const next = async () => { called++; return new Response('private dashboard'); };
  /** @type {Array<[string|undefined, Record<string, string>, number]>} */
  const cases = [[undefined, { SESSION_SECRET: secret }, 401], [validCookie, {}, 500],
    ['__Host-suricate_session=' + signed({ staffUID: 'unknown', expiresAt: Date.now() + 10000 }), { SESSION_SECRET: secret }, 403]];
  for (const [cookie, env, status] of cases) {
    const response = await middleware.onRequest({ request: request(cookie), env, next });
    assert.equal(response.status, status);
    assert.match(response.headers.get('Cache-Control'), /no-store/);
  }
  assert.equal(called, 0);
  const response = await middleware.onRequest({ request: request(validCookie), env: { SESSION_SECRET: secret }, next });
  assert.equal(called, 1);
  assert.equal(await response.text(), 'private dashboard');
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
});

test('logout accepts same-origin POST on production, preview and local origins and rejects mismatches', () => {
  for (const origin of ['https://projectsuricate.studio', 'https://preview.pages.dev', 'https://localhost:8788']) {
    const response = logout.onRequestPost({ request: new Request(origin + '/api/auth/logout', { method: 'POST', headers: { Origin: origin } }) });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('Location'), '/');
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.equal(response.headers.get('Set-Cookie'), '__Host-suricate_session=; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Path=/');
  }
  for (const origin of [undefined, 'null', 'https://evil.example']) {
    const response = logout.onRequestPost({ request: new Request('https://projectsuricate.studio/api/auth/logout', { method: 'POST', headers: origin ? { Origin: origin } : {} }) });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('Set-Cookie'), null);
  }
});

test('login state, callback rejection, and successful OAuth session redirect', async t => {
  const env = { DISCORD_CLIENT_ID: 'test', DISCORD_CLIENT_SECRET: 'test', DISCORD_REDIRECT_URL: 'https://example.test/api/auth/callback', SESSION_SECRET: secret };
  const start = await login.onRequestGet({ env });
  const location = new URL(start.headers.get('Location') || '');
  const state = location.searchParams.get('state');
  assert(state);
  assert.match(state, /^[a-f0-9]{64}$/);
  assert.equal(location.searchParams.get('scope'), 'identify');
  assert.match(start.headers.get('Set-Cookie'), /HttpOnly; Secure; SameSite=Lax; Max-Age=600; Path=\/api\/auth/);
  let fetches = 0;
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => { fetches++; return Response.json(fetches === 1 ? { access_token: 'test' } : { id: member.UID }); };
  for (const cookie of [undefined, 'oauth_state=wrong', 'oauth_state=state; oauth_state=state']) {
    const response = await callback.onRequestGet({ env, request: new Request('https://example.test/api/auth/callback?code=test&state=state', { headers: cookie ? { Cookie: cookie } : {} }) });
    assert.equal(response.status, 400);
  }
  assert.equal(fetches, 0);
  const response = await callback.onRequestGet({ env, request: new Request('https://example.test/api/auth/callback?code=test&state=state', { headers: { Cookie: 'oauth_state=state' } }) });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('Location'), '/staff/dashboard');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.getSetCookie().length, 2);
  assert(response.headers.getSetCookie().some((/** @type {string} */ cookie) => cookie.startsWith('oauth_state=;') && cookie.includes('Max-Age=0')));
});
