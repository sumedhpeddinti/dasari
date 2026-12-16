import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { BlobNotFoundError, BlobPreconditionFailedError, get, put } from '@vercel/blob';
import { z } from 'zod';
import { defaultSite, siteDataSchema, upgradeMenuContent, type SiteData } from '../src/content/model.js';

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export class WriteConflict extends HttpError {
  constructor() {
    super(409, 'The draft changed in another tab or through ChatGPT. Reload the latest draft and try again.');
  }
}

export const isLocal = () => process.env.DASARI_LOCAL_EDITOR === '1' && !process.env.VERCEL;
export const hasStore = () => isLocal() || !!process.env.BLOB_READ_WRITE_TOKEN || !!process.env.BLOB_STORE_ID;

export function digest(value: string | Buffer) {
  return createHash('sha256').update(value).digest('hex');
}

function pathFor(key: string) {
  const namespace = process.env.VERCEL_ENV === 'production'
    ? 'production'
    : process.env.VERCEL ? 'preview-' + digest(process.env.VERCEL_GIT_COMMIT_REF ?? 'preview').slice(0, 12) : 'local';
  return 'dasari/' + namespace + '/' + key;
}

function localPath(key: string) {
  return resolve(process.env.DASARI_DATA_DIR ?? join(process.cwd(), '.dasari'), key);
}

type Stored = { bytes: Buffer; etag: string };
export async function read(key: string, fresh = true): Promise<Stored | null> {
  if (isLocal()) {
    try {
      const bytes = await readFile(localPath(key));
      return { bytes, etag: digest(bytes) };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  }
  if (!hasStore()) return null;
  try {
    const result = await get(pathFor(key), { access: 'private', useCache: !fresh });
    if (!result || result.statusCode !== 200) return null;
    return { bytes: Buffer.from(await new Response(result.stream).arrayBuffer()), etag: result.blob.etag };
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  }
}

const locks = new Map<string, Promise<unknown>>();

export async function write(key: string, value: Buffer, etag: string | null, contentType = 'application/json', ttlDays?: number) {
  if (!hasStore()) throw new HttpError(503, 'Connect a private Vercel Blob store to enable editing.');
  if (isLocal()) {
    const prior = locks.get(key);
    const work = (async () => {
      await prior?.catch(() => undefined);
      const existing = await read(key);
      if ((existing?.etag ?? null) !== etag) throw new WriteConflict();
      const target = localPath(key);
      const temporary = join(dirname(target), '.' + basename(target) + '.' + randomUUID());
      await mkdir(dirname(target), { recursive: true });
      await writeFile(temporary, value, { flag: 'wx' });
      await rename(temporary, target);
    })();
    locks.set(key, work);
    try {
      await work;
    } finally {
      if (locks.get(key) === work) locks.delete(key);
    }
    return;
  }
  try {
    // Blob delivery prefixes its HTTP tag with W/. Conditional writes use the
    // same version without that prefix, as returned by Blob's metadata API.
    const version = etag?.replace(/^W\//, '');
    if (etag != null && !version) throw new HttpError(503, 'Could not verify this draft version. Reload the editor and try again.');
    await put(pathFor(key), value, {
      access: 'private', contentType, addRandomSuffix: false, allowOverwrite: etag != null,
      ifMatch: version, ttlDays,
    });
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError || (etag == null && error instanceof Error && /already exists/i.test(error.message))) {
      throw new WriteConflict();
    }
    throw error;
  }
}

const stateSchema = z.object({
  draft: siteDataSchema,
  published: siteDataSchema,
  revision: z.string(),
  draftAt: z.string().nullable(),
  publishedAt: z.string().nullable(),
});

export type SavedSite = z.infer<typeof stateSchema>;
const statePath = 'site.json';

export async function readSite() {
  const stored = await read(statePath);
  if (stored) {
    const state = stateSchema.parse(JSON.parse(stored.bytes.toString('utf8')));
    return {
      state: { ...state, draft: upgradeMenuContent(state.draft), published: upgradeMenuContent(state.published) },
      etag: stored.etag,
    };
  }
  const initial = defaultSite();
  return {
    state: { draft: initial, published: structuredClone(initial), revision: 'original', draftAt: null, publishedAt: null } satisfies SavedSite,
    etag: null,
  };
}

export async function saveSite(draft: SiteData, revision: string, publish: boolean) {
  const { state, etag } = await readSite();
  if (revision !== state.revision) throw new WriteConflict();
  const time = new Date().toISOString();
  const next: SavedSite = {
    draft, published: publish ? draft : state.published,
    revision: randomUUID(), draftAt: time, publishedAt: publish ? time : state.publishedAt,
  };
  await write(statePath, Buffer.from(JSON.stringify(next)), etag);
  return next;
}
