// OAuth callbacks of the MCP clients that may connect to the Dasari editor.
const hosted: { name: string; pattern: RegExp }[] = [
  { name: 'ChatGPT', pattern: /^https:\/\/chatgpt\.com\/(connector_platform_oauth_redirect|connector\/oauth\/[A-Za-z0-9_-]+)$/ },
  { name: 'Claude', pattern: /^https:\/\/claude\.(ai|com)\/api\/mcp\/auth_callback$/ },
  // Gemini app. Only its custom MCP callbacks, not every project on this shared Google host.
  { name: 'Gemini', pattern: /^https:\/\/oauth-redirect(-sandbox)?\.googleusercontent\.com\/r\/user_bound_custom-mcp-[A-Za-z0-9_-]+$/ },
  { name: 'Gemini Enterprise', pattern: /^https:\/\/vertexaisearch\.cloud\.google\.com\/oauth-redirect$/ },
  { name: 'VS Code', pattern: /^https:\/\/(insiders\.)?vscode\.dev\/redirect$/ },
  { name: 'Cursor', pattern: /^(cursor:\/\/anysphere\.cursor-mcp\/oauth\/callback|https:\/\/www\.cursor\.com\/agents\/mcp\/oauth\/callback)$/ },
];

function loopback(uri: string) {
  try {
    const url = new URL(uri);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    return url.protocol === 'http:' && local && !url.username && !url.password && !url.hash ? url : null;
  } catch {
    return null;
  }
}

const extra = () => (process.env.MCP_OAUTH_REDIRECT_URIS ?? '').split(',').map((uri) => uri.trim()).filter(Boolean);

export function clientName(uri: string) {
  const known = hosted.find(({ pattern }) => pattern.test(uri));
  if (known) return known.name;
  if (loopback(uri)) return 'an app on this computer';
  return extra().includes(uri) ? new URL(uri).host : null;
}

export const allowedCallback = (uri: string) => clientName(uri) !== null;

// Desktop apps listen on a different local port each time (RFC 8252), so ignore the port there.
export function sameCallback(registered: string, requested: string) {
  if (registered === requested) return true;
  const a = loopback(registered);
  const b = loopback(requested);
  return !!a && !!b && a.hostname === b.hostname && a.pathname === b.pathname && a.search === b.search;
}
