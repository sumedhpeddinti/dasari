import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import sharp from 'sharp';
import { readLimit } from './http.js';
import { digest, HttpError, read, write, WriteConflict } from './storage.js';

export const maxImageSize = 4 * 1024 * 1024;
const maxChatImageSize = 16 * 1024 * 1024;
const mediaPrefix = 'media/';

export async function saveImage(bytes: Buffer) {
  if (bytes.length > maxChatImageSize) throw new HttpError(413, 'Choose an image smaller than 16 MB.');
  let output: Buffer;
  try {
    const image = sharp(bytes, { limitInputPixels: 40_000_000, failOn: 'error' });
    const metadata = await image.metadata();
    if (!metadata.format || !['jpeg', 'png', 'webp', 'heif'].includes(metadata.format)) {
      throw new Error('Unsupported image type');
    }
    output = await image.autoOrient().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88 }).toBuffer();
  } catch {
    throw new HttpError(400, 'Choose a valid JPG, PNG, WebP, or AVIF image.');
  }
  const name = digest(output) + '.webp';
  const path = mediaPrefix + name;
  if (!await read(path, false)) {
    try {
      await write(path, output, null, 'image/webp');
    } catch (error) {
      if (!(error instanceof WriteConflict)) throw error;
    }
  }
  return '/api/site?media=' + name;
}

export async function serveImage(name: string) {
  if (!/^[a-f0-9]{64}\.webp$/.test(name)) return new Response(null, { status: 404 });
  const image = await read(mediaPrefix + name, false);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image.bytes), { headers: {
    'Content-Type': 'image/webp', 'Content-Length': String(image.bytes.length),
    'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff',
  } });
}

export async function fetchChatImage(downloadUrl: string) {
  let url: URL;
  try {
    url = new URL(downloadUrl);
  } catch {
    throw new HttpError(400, 'Attach the replacement photo in this chat.');
  }
  const allowed = (process.env.MCP_FILE_HOSTS ?? 'files.oaiusercontent.com,*.oaiusercontent.com')
    .split(',').map((host) => host.trim().toLowerCase()).filter(Boolean);
  const trusted = (host: string) => allowed.some((entry) => entry.startsWith('*.')
    ? host.endsWith(entry.slice(1)) : host === entry);
  const timeout = AbortSignal.timeout(12_000);
  for (let hop = 0; hop < 3; hop++) {
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !trusted(url.hostname)) {
      throw new HttpError(400, 'The photo must be a file attached through ChatGPT.');
    }
    const response = await fetch(url, { redirect: 'manual', signal: timeout });
    const location = response.headers.get('Location');
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel();
      url = new URL(location, url);
      continue;
    }
    if (!response.ok) throw new HttpError(400, 'ChatGPT’s image link expired or could not be read. Attach the photo again.');
    return readLimit(response.body, maxChatImageSize);
  }
  throw new HttpError(400, 'The image download was redirected too many times. Attach the photo again.');
}

function privateAddress(ip: string): boolean {
  const value = ip.toLowerCase();
  if (value.includes(':')) {
    const mapped = value.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return privateAddress(mapped[1]);
    return value === '::' || value === '::1' || /^(fc|fd|fe[89ab])/.test(value);
  }
  const [a, b] = value.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

// Downloads a photo from a public https link, for apps that cannot attach files to tools.
export async function fetchPublicImage(link: string) {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    throw new HttpError(400, 'Give the full https:// link to the photo.');
  }
  const timeout = AbortSignal.timeout(15_000);
  for (let hop = 0; hop < 4; hop++) {
    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) {
      throw new HttpError(400, 'The photo link must be a public https:// address.');
    }
    const addresses = isIP(host) ? [host] : await lookup(host, { all: true }).then((found) => found.map(({ address }) => address))
      .catch(() => { throw new HttpError(400, 'The website in that photo link could not be found.'); });
    if (!addresses.length || addresses.some(privateAddress)) throw new HttpError(400, 'The photo link must be a public https:// address.');
    const response = await fetch(url, { redirect: 'manual', signal: timeout, headers: { Accept: 'image/*' } })
      .catch(() => { throw new HttpError(400, 'The photo could not be downloaded from that link.'); });
    const location = response.headers.get('Location');
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel();
      url = new URL(location, url);
      continue;
    }
    if (!response.ok) throw new HttpError(400, 'The photo link returned an error (' + response.status + '). Use a direct link to the image.');
    if (response.headers.get('Content-Type')?.startsWith('text/html')) {
      await response.body?.cancel();
      throw new HttpError(400, 'That link opens a web page, not the image file. Use the direct link to the image.');
    }
    return readLimit(response.body, maxChatImageSize);
  }
  throw new HttpError(400, 'The photo link was redirected too many times.');
}

export function decodeImage(base64: string) {
  const bytes = Buffer.from(base64.replace(/^data:[^,]*,/, '').replace(/\s/g, ''), 'base64');
  if (!bytes.length) throw new HttpError(400, 'The image data is empty.');
  return bytes;
}
