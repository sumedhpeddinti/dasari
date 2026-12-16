import { z } from 'zod';
import { siteDataSchema } from '../src/content/model.js';
import { assertSameOrigin, requireSession, signIn, signOut } from '../server/auth.js';
import { json, nodeHandler, readJson, readLimit } from '../server/http.js';
import { maxImageSize, saveImage, serveImage } from '../server/images.js';
import { configuredMcpKey, mcpUrl } from '../server/oauth.js';
import { hasStore, HttpError, readSite, saveSite } from '../server/storage.js';

const editRequest = z.object({ data: siteDataSchema, revision: z.string(), publish: z.boolean() });
const loginRequest = z.object({ password: z.string().min(1).max(300) });

export const handleSite = async (request: Request) => {
  const query = new URL(request.url).searchParams;
  const media = query.get('media');
  const action = query.get('action') ?? '';
  if (media && ['GET', 'HEAD'].includes(request.method)) return serveImage(media);
  if (request.method === 'GET' && !action) return json({ data: (await readSite()).state.published });
  if (!hasStore()) throw new HttpError(503, 'Connect a private Vercel Blob store to enable the editor.');
  if (request.method !== 'GET') assertSameOrigin(request);
  if (action === 'login' && request.method === 'POST') {
    const result = loginRequest.safeParse(await readJson(request, 4096));
    if (!result.success) throw new HttpError(400, 'Enter your editor password.');
    const cookie = await signIn(request, result.data.password);
    return json({ ok: true }, 200, { 'Set-Cookie': cookie });
  }
  if (action === 'logout' && request.method === 'POST') return json({ ok: true }, 200, { 'Set-Cookie': signOut() });
  await requireSession(request);
  if (action === 'mcp' && request.method === 'GET') {
    return json({ url: mcpUrl(request), keyConfigured: !!configuredMcpKey() });
  }
  if (action === 'mcp-key' && request.method === 'POST') {
    const key = configuredMcpKey();
    if (!key) throw new HttpError(503, 'The MCP key is unavailable in this deployment.');
    return json({ key });
  }
  if (action === 'editor' && request.method === 'GET') return json((await readSite()).state);
  if (action === 'editor' && request.method === 'PUT') {
    const result = editRequest.safeParse(await readJson(request));
    if (!result.success) throw new HttpError(400, result.error.issues[0]?.message ?? 'Check your edits and try again.');
    return json(await saveSite(result.data.data, result.data.revision, result.data.publish));
  }
  if (action === 'upload' && request.method === 'POST') {
    return json({ url: await saveImage(await readLimit(request.body, maxImageSize)) }, 201);
  }
  return json({ error: 'This editor action is unavailable.' }, 405);
};

export default nodeHandler(handleSite);
