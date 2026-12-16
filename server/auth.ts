import { timingSafeEqual } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import { digest, HttpError, isLocal, read, write, WriteConflict } from './storage.js';

const sessionName = 'dasari_editor';
const adminIssuer = 'dasari-admin';

function credential() {
  if (isLocal()) return process.env.ADMIN_PASSWORD || 'dasari-local-editor';
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 16) throw new HttpError(503, 'The owner login needs a Vercel ADMIN_PASSWORD of at least 16 characters.');
  return password;
}

export function secret() {
  const value = process.env.ADMIN_SESSION_SECRET || (isLocal() ? 'dasari-local-only-session-signing-secret' : '');
  if (value.length < 32) throw new HttpError(503, 'The owner login needs a Vercel ADMIN_SESSION_SECRET of at least 32 characters.');
  return new TextEncoder().encode(value);
}

export function equalSecrets(a: string, b: string) {
  return timingSafeEqual(Buffer.from(digest(a), 'hex'), Buffer.from(digest(b), 'hex'));
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get('Origin');
  if (origin !== new URL(request.url).origin || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    throw new HttpError(403, 'Open the editor from the Dasari website to make changes.');
  }
}

function cookieOptions() {
  return 'Path=/; HttpOnly; SameSite=Lax' + (isLocal() ? '' : '; Secure');
}

export async function hasSession(request: Request) {
  const token = request.headers.get('Cookie')?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(sessionName + '='))?.slice(sessionName.length + 1);
  if (!token) return false;
  try {
    await jwtVerify(token, secret(), { issuer: adminIssuer, audience: 'editor', algorithms: ['HS256'] });
    return true;
  } catch {
    return false;
  }
}

export async function requireSession(request: Request) {
  if (!await hasSession(request)) throw new HttpError(401, 'Sign in to open the editor.');
}

function sourceIp(request: Request) {
  if (isLocal()) return 'local-editor';
  return request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
}

export async function signIn(request: Request, password: string) {
  const valid = equalSecrets(password, credential());
  const window = Math.floor(Date.now() / 900_000);
  const key = 'login/' + digest(sourceIp(request)) + '-' + window + '.json';
  for (let attempt = 0; attempt < 4; attempt++) {
    const prior = await read(key);
    const count = prior ? Number(prior.bytes.toString()) : 0;
    if (count >= 8) throw new HttpError(429, 'Too many attempts. Wait up to 15 minutes before trying again.');
    if (valid) break;
    try {
      await write(key, Buffer.from(String(count + 1)), prior?.etag ?? null, 'application/json', 1);
      break;
    } catch (error) {
      if (!(error instanceof WriteConflict) || attempt === 3) throw error;
    }
  }
  if (!valid) throw new HttpError(401, 'That password did not match.');
  const token = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setIssuer(adminIssuer)
    .setAudience('editor').setIssuedAt().setExpirationTime('8h').sign(secret());
  return sessionName + '=' + token + '; Max-Age=28800; ' + cookieOptions();
}

export function signOut() {
  return sessionName + '=; Max-Age=0; ' + cookieOptions();
}
