import { createHash, createHmac, randomUUID } from 'node:crypto';
import { jwtVerify, SignJWT, type JWTPayload } from 'jose';
import { z } from 'zod';
import { assertSameOrigin, equalSecrets, hasSession, secret } from './auth.js';
import { allowedCallback, clientName, sameCallback } from './oauth-clients.js';
import { json, noStore, readLimit, requestOrigin } from './http.js';
import { digest, HttpError, write, WriteConflict } from './storage.js';

export const mcpScope = 'dasari:draft';
const pkceValue = z.string().regex(/^[A-Za-z0-9._~-]{43,128}$/);
const settings = () => ({
  id: process.env.MCP_OAUTH_CLIENT_ID ?? '',
  secret: process.env.MCP_OAUTH_CLIENT_SECRET ?? '',
});

function oauthError(error: string, description: string, status = 400) {
  return json({ error, error_description: description }, status);
}

function redirect(location: string) {
  return new Response(null, { status: 303, headers: { ...noStore, Location: location } });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
}

async function sign(payload: JWTPayload, audience: string, issuer: string, expiry: string) {
  return new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuer(issuer).setAudience(audience)
    .setJti(randomUUID()).setIssuedAt().setExpirationTime(expiry).sign(secret());
}

async function verify(token: string, audience: string, issuer: string) {
  try {
    return (await jwtVerify(token, secret(), { audience, issuer, algorithms: ['HS256'] })).payload;
  } catch {
    return null;
  }
}

export function mcpUrl(request: Request) {
  return requestOrigin(request) + '/api/mcp';
}

export function configuredMcpKey() {
  const key = process.env.MCP_API_KEY;
  return key && /^dasari_mcp_[A-Za-z0-9_-]{43}$/.test(key) ? key : undefined;
}

export async function authorizedMcp(request: Request) {
  const token = request.headers.get('Authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return false;
  if (token.startsWith('dasari_mcp_')) {
    const key = configuredMcpKey();
    return !!key && equalSecrets(token, key);
  }
  const metadata = await verify(token, mcpUrl(request), requestOrigin(request));
  return metadata?.scope === mcpScope && metadata?.kind === 'access';
}

export function mcpChallenge(request: Request) {
  return 'Bearer resource_metadata="' + requestOrigin(request) + '/.well-known/oauth-protected-resource/api/mcp", scope="' + mcpScope + '"';
}

async function form(request: Request) {
  return new URLSearchParams((await readLimit(request.body, 16_384)).toString('utf8'));
}

function authMetadata(origin: string) {
  return json({
    issuer: origin,
    authorization_endpoint: origin + '/api/oauth?action=authorize',
    token_endpoint: origin + '/api/oauth?action=token',
    registration_endpoint: origin + '/api/oauth?action=register',
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['client_secret_basic', 'client_secret_post', 'none'],
    scopes_supported: [mcpScope],
    authorization_response_iss_parameter_supported: true,
  });
}

const authorization = z.object({
  client_id: z.string().min(1).max(6000),
  redirect_uri: z.string().url(),
  code_challenge: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  code_challenge_method: z.literal('S256'),
  response_type: z.literal('code'),
  state: z.string().min(1).max(4000),
  scope: z.string().max(400).optional(),
  resource: z.string().url().optional(),
});

function clientSecret(clientId: string) {
  return createHmac('sha256', secret()).update('oauth-client:' + clientId).digest('base64url');
}

const registration = z.object({
  redirect_uris: z.array(z.string().url()).min(1).max(10),
  token_endpoint_auth_method: z.enum(['client_secret_post', 'client_secret_basic', 'none']).default('client_secret_post'),
});

async function register(request: Request, origin: string) {
  if (request.method !== 'POST') return oauthError('invalid_request', 'Use POST.', 405);
  let body: unknown;
  try {
    body = JSON.parse((await readLimit(request.body, 16_384)).toString('utf8'));
  } catch {
    return oauthError('invalid_client_metadata', 'Use a valid client registration document.');
  }
  const input = registration.safeParse(body);
  if (!input.success) return oauthError('invalid_client_metadata', 'The OAuth client metadata is invalid.');
  if (!input.data.redirect_uris.every(allowedCallback)) {
    return oauthError('invalid_redirect_uri', 'This app’s callback address is not on the Dasari allow list.');
  }
  const method = input.data.token_endpoint_auth_method;
  const id = await new SignJWT({ redirects: input.data.redirect_uris, method })
    .setProtectedHeader({ alg: 'HS256' }).setIssuer(origin).setAudience('dasari-oauth-client').setJti(randomUUID()).setIssuedAt().sign(secret());
  return json({
    client_id: id, ...(method !== 'none' ? { client_secret: clientSecret(id), client_secret_expires_at: 0 } : {}),
    ...input.data, grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'],
  }, 201);
}

async function registeredClient(id: string, origin: string) {
  const configured = settings();
  if (id === configured.id && configured.secret.length >= 32) return { allows: allowedCallback, secret: configured.secret };
  if (!id || id.length > 6000) return null;
  const payload = await verify(id, 'dasari-oauth-client', origin);
  const callbacks = z.array(z.string()).safeParse(payload?.redirects);
  if (!callbacks.success) return null;
  return {
    allows: (uri: string) => allowedCallback(uri) && callbacks.data.some((registered) => sameCallback(registered, uri)),
    secret: payload?.method === 'none' ? '' : clientSecret(id),
  };
}

async function authorize(request: Request, url: URL, origin: string) {
  if (request.method === 'GET') {
    const result = authorization.safeParse(Object.fromEntries(url.searchParams));
    const client = result.success ? await registeredClient(result.data.client_id, origin) : null;
    if (!result.success || !client?.allows(result.data.redirect_uri)) {
      return oauthError('invalid_request', 'The client, callback address or PKCE settings did not match.');
    }
    if (result.data.resource && result.data.resource !== mcpUrl(request)) return oauthError('invalid_target', 'Use this Dasari MCP server as the resource.');
    if (result.data.scope?.split(' ').some((scope) => scope && scope !== mcpScope && scope !== 'offline_access')) return oauthError('invalid_scope', 'This connection can edit drafts only.');
    if (!await hasSession(request)) return redirect('/admin?continue=' + encodeURIComponent(url.pathname + url.search));
    const ticket = await sign(result.data, 'dasari-oauth-consent', origin, '10m');
    const name = escapeHtml(clientName(result.data.redirect_uri) ?? 'this app');
    const destination = escapeHtml(new URL(result.data.redirect_uri).host);
    return new Response(
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>Connect ' + name + ' to Dasari</title><style>body{margin:2rem auto;padding:0 1rem;max-width:32rem;background:#f3f5ef;color:#17271e;font:16px/1.5 system-ui}main{background:white;padding:1.5rem;border:1px solid #d6dfd7;border-radius:.75rem}h1{font-size:1.5rem}button{background:#264f37;color:white;padding:.7rem 1rem;border:0;border-radius:.35rem;font:inherit;cursor:pointer}button+button{margin-left:.5rem;background:white;color:#264f37;border:1px solid #264f37}</style>' +
      '<main><h1>Connect ' + name + ' to Dasari</h1><p>Allow ' + name + ' to read the website draft and prepare photo or dish edits for your review in the editor.</p>' +
      '<p>Returns to <strong>' + destination + '</strong>. Allow only if you just started this connection yourself.</p>' +
      '<form method="post" action="/api/oauth?action=authorize"><input type="hidden" name="ticket" value="' + escapeHtml(ticket) + '">' +
      '<button name="decision" value="allow">Allow draft edits</button><button name="decision" value="deny">Cancel</button></form></main></html>',
      { headers: { ...noStore, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'", 'Referrer-Policy': 'same-origin' } },
    );
  }
  if (request.method !== 'POST') return oauthError('invalid_request', 'Use GET or POST.', 405);
  assertSameOrigin(request);
  if (!await hasSession(request)) throw new HttpError(401, 'Sign in to Dasari and try the connection again.');
  const payload = await form(request);
  const consent = await verify(payload.get('ticket') ?? '', 'dasari-oauth-consent', origin);
  const input = authorization.safeParse(consent);
  const client = input.success ? await registeredClient(input.data.client_id, origin) : null;
  if (!input.success || !client?.allows(input.data.redirect_uri)) {
    return oauthError('invalid_request', 'The request expired. Start the connection again.');
  }
  const callback = new URL(input.data.redirect_uri);
  callback.searchParams.set('state', input.data.state);
  callback.searchParams.set('iss', origin);
  if (payload.get('decision') !== 'allow') {
    callback.searchParams.set('error', 'access_denied');
  } else {
    callback.searchParams.set('code', await sign({
      client_id: input.data.client_id, redirect_uri: input.data.redirect_uri, challenge: input.data.code_challenge,
      resource: mcpUrl(request), kind: 'code',
    }, 'dasari-oauth-code', origin, '3m'));
  }
  return redirect(callback.href);
}

function identifyClient(request: Request, body: URLSearchParams) {
  const basic = request.headers.get('Authorization')?.match(/^Basic ([a-z0-9+/=]+)$/i);
  if (!basic) return [body.get('client_id') ?? '', body.get('client_secret') ?? ''];
  const credentials = Buffer.from(basic[1], 'base64').toString();
  const split = credentials.indexOf(':');
  if (split === -1) return ['', ''];
  const decode = (value: string) => new URLSearchParams('v=' + value).get('v') ?? '';
  return [decode(credentials.slice(0, split)), decode(credentials.slice(split + 1))];
}

async function exchange(request: Request, origin: string) {
  if (request.method !== 'POST') return oauthError('invalid_request', 'Use POST.', 405);
  const body = await form(request);
  const [id, password] = identifyClient(request, body);
  const client = await registeredClient(id, origin);
  if (!client || !equalSecrets(password, client.secret)) return oauthError('invalid_client', 'Client authentication failed.', 401);
  const resource = mcpUrl(request);
  if (body.has('resource') && body.get('resource') !== resource) return oauthError('invalid_target', 'The resource did not match.');
  const grant = body.get('grant_type');
  const refresh = grant === 'refresh_token';
  if (!refresh && grant !== 'authorization_code') return oauthError('unsupported_grant_type', 'Unsupported grant type.');
  const payload = await verify(body.get(refresh ? 'refresh_token' : 'code') ?? '', refresh ? 'dasari-oauth-refresh' : 'dasari-oauth-code', origin);
  if (!payload?.jti || payload.client_id !== id || payload.resource !== resource || payload.kind !== (refresh ? 'refresh' : 'code')) return oauthError('invalid_grant', 'Reconnect this app to Dasari.');
  if (!refresh) {
    const verifier = pkceValue.safeParse(body.get('code_verifier'));
    const hashed = verifier.success && createHash('sha256').update(verifier.data).digest('base64url');
    if (hashed !== payload.challenge || body.get('redirect_uri') !== payload.redirect_uri) return oauthError('invalid_grant', 'The PKCE verification or callback did not match.');
  }
  try {
    await write('oauth-used/' + digest(payload.jti) + '.json', Buffer.from('{}'), null, 'application/json', refresh ? 15 : 1);
  } catch (error) {
    if (error instanceof WriteConflict) return oauthError('invalid_grant', 'This token was already exchanged.');
    throw error;
  }
  return json({
    access_token: await sign({ scope: mcpScope, kind: 'access', client_id: id }, resource, origin, '30m'),
    refresh_token: await sign({ resource, kind: 'refresh', client_id: id }, 'dasari-oauth-refresh', origin, '14d'),
    token_type: 'Bearer', expires_in: 1800, scope: mcpScope,
  });
}

export async function handleOAuth(request: Request) {
  const origin = requestOrigin(request);
  const url = new URL(request.url);
  const action = url.searchParams.get('action');
  if (action === 'protected') return json({ resource: mcpUrl(request), authorization_servers: [origin], scopes_supported: [mcpScope], bearer_methods_supported: ['header'] });
  if (action === 'metadata') return authMetadata(origin);
  if (action === 'register') return register(request, origin);
  if (action === 'authorize') return authorize(request, url, origin);
  if (action === 'token') return exchange(request, origin);
  return oauthError('invalid_request', 'Unknown OAuth endpoint.', 404);
}
