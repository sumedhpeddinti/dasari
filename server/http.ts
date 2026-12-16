import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { HttpError } from './storage.js';

export const noStore = { 'Cache-Control': 'no-store' };
export const json = (data: unknown, status = 200, headers?: HeadersInit) => {
  const responseHeaders = new Headers(headers);
  if (!responseHeaders.has('Cache-Control')) responseHeaders.set('Cache-Control', 'no-store');
  return Response.json(data, { status, headers: responseHeaders });
};

export async function readLimit(body: ReadableStream<Uint8Array> | null, maxLength: number) {
  if (!body) return Buffer.alloc(0);
  const reader = body.getReader();
  const parts: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(parts, length);
      length += value.byteLength;
      if (length > maxLength) {
        await reader.cancel().catch(() => undefined);
        throw new HttpError(413, 'The file or request is too large.');
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}

export async function readJson(request: Request, size = 1024 * 1024) {
  try {
    return JSON.parse((await readLimit(request.body, size)).toString('utf8')) as unknown;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'The submitted data could not be read.');
  }
}

export function requestOrigin(request: Request) {
  const configured = process.env.SITE_ORIGIN;
  if (configured && process.env.VERCEL_ENV === 'production') {
    // Other addresses of this site keep their own origin, so the MCP URL a client typed still matches.
    const aliases = (process.env.SITE_ORIGIN_ALIASES ?? '').split(',').map((value) => value.trim()).filter(Boolean);
    const current = new URL(request.url).origin;
    const alias = aliases.some((value) => new URL(value).origin === current);
    return alias ? current : new URL(configured).origin;
  }
  if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  }
  if (process.env.VERCEL_URL) return 'https://' + process.env.VERCEL_URL;
  return new URL(request.url).origin;
}

type NodeRequest = IncomingMessage & { body?: unknown };
type WebHandler = (request: Request) => Promise<Response>;

export function nodeHandler(handler: WebHandler) {
  return async (incoming: NodeRequest, outgoing: ServerResponse) => {
    try {
      const protocol = process.env.VERCEL ? 'https' : 'http';
      const url = new URL(incoming.url ?? '/', protocol + '://' + (incoming.headers.host ?? 'localhost'));
      const headers = new Headers();
      for (const [key, values] of Object.entries(incoming.headers)) {
        for (const value of Array.isArray(values) ? values : [values]) if (value !== undefined) headers.append(key, value);
      }
      const method = incoming.method ?? 'GET';
      const init: RequestInit & { duplex?: 'half' } = { method, headers };
      if (method !== 'GET' && method !== 'HEAD') {
        if (incoming.body === undefined) {
          init.body = Readable.toWeb(incoming) as ReadableStream<Uint8Array>;
          init.duplex = 'half';
        } else if (typeof incoming.body === 'string' || Buffer.isBuffer(incoming.body)) {
          init.body = new Uint8Array(Buffer.from(incoming.body));
        } else if (headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) {
          init.body = new URLSearchParams(incoming.body as Record<string, string>);
        } else {
          init.body = JSON.stringify(incoming.body);
        }
      }
      const result = await handler(new Request(url, init));
      outgoing.statusCode = result.status;
      for (const [name, value] of result.headers) {
        if (name !== 'set-cookie') outgoing.setHeader(name, value);
      }
      const cookies = result.headers.getSetCookie();
      if (cookies.length) outgoing.setHeader('Set-Cookie', cookies);
      if (result.body && method !== 'HEAD') await pipeline(Readable.fromWeb(result.body as import('node:stream/web').ReadableStream<Uint8Array>), outgoing);
      else outgoing.end();
    } catch (error) {
      if (outgoing.headersSent) {
        outgoing.destroy();
        return;
      }
      outgoing.statusCode = error instanceof HttpError ? error.status : 500;
      outgoing.setHeader('Content-Type', 'application/json; charset=utf-8');
      outgoing.setHeader('Cache-Control', 'no-store');
      if (!(error instanceof HttpError)) console.error('Dasari API request failed:', error instanceof Error ? error.name : 'Unknown error');
      outgoing.end(JSON.stringify({ error: error instanceof HttpError ? error.message : 'The site editor could not reach its storage. Try again.' }));
    }
  };
}
