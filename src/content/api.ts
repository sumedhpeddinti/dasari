import type { SiteData } from './model';

export type SavedSite = {
  draft: SiteData;
  published: SiteData;
  revision: string;
  draftAt: string | null;
  publishedAt: string | null;
};

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function request<T>(path: string, config?: RequestInit): Promise<T> {
  const response = await fetch(path, { cache: 'no-store', ...config });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new ApiError(result?.error || 'The site editor could not reach its server. Try again.', response.status);
  }
  return result;
}

export function jsonRequest(method: string, body: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export async function uploadImage(file: File) {
  const maxUpload = 4 * 1024 * 1024;
  let image: Blob = file;
  if (file.size > maxUpload) image = await shrinkImage(file);
  if (image.size > maxUpload) throw new Error('Choose a smaller photo.');
  return request<{ url: string }>('/api/site?action=upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: image,
  });
}

async function shrinkImage(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('Choose a photo under 20 MB.');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This photo could not be opened. Try JPG, PNG, WebP, or AVIF.');
  }
  const canvas = document.createElement('canvas');
  const ratio = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('This browser could not prepare the photo. Choose a smaller image.');
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => result ? resolve(result) : reject(new Error('This browser could not prepare the photo.')), 'image/webp', 0.86);
  });
}
