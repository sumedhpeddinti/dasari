import { Check, Copy, Eye, EyeOff, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ApiError, request } from '../content/api';

type McpConnection = { url: string; keyConfigured: boolean };

export function McpDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [connection, setConnection] = useState<McpConnection>();
  const [revealedKey, setRevealedKey] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<'url' | 'key'>();
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current?.showModal();
    const controller = new AbortController();
    void request<McpConnection>('/api/site?action=mcp', { signal: controller.signal })
      .then(setConnection)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not load the connection.');
      });
    return () => controller.abort();
  }, []);

  async function readKey() {
    return (await request<{ key: string }>('/api/site?action=mcp-key', { method: 'POST' })).key;
  }

  async function toggleKey() {
    setCopied(undefined);
    setError('');
    if (revealedKey) {
      setRevealedKey(undefined);
      return;
    }
    setBusy(true);
    try {
      setRevealedKey(await readKey());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the key.');
    } finally {
      setBusy(false);
    }
  }

  async function copy(field: 'url' | 'key') {
    if (!connection) return;
    setCopied(undefined);
    setError('');
    setBusy(true);
    try {
      if (field === 'url') {
        await navigator.clipboard.writeText(connection.url);
      } else if (revealedKey) {
        await navigator.clipboard.writeText(revealedKey);
      } else if (typeof ClipboardItem === 'function' && navigator.clipboard?.write) {
        // Start the clipboard operation during the click, before requesting the key.
        const data = readKey().then((key) => new Blob([key], { type: 'text/plain' }));
        await Promise.all([data, navigator.clipboard.write([new ClipboardItem({ 'text/plain': data })])]);
      } else {
        await navigator.clipboard.writeText(await readKey());
      }
      if (field === 'key') setRevealedKey(undefined);
      setCopied(field);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : field === 'key'
        ? 'Clipboard access was blocked. Show the key to select and copy it manually.'
        : 'Clipboard access was blocked. Select the server URL to copy it manually.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="admin-dialog admin-mcp-dialog" aria-labelledby="admin-mcp-title" onClose={onClose}>
      <div className="admin-mcp-heading">
        <h2 id="admin-mcp-title">MCP connection</h2>
        <form method="dialog">
          <button type="submit" className="admin-icon" aria-label="Close MCP connection" autoFocus><X size={17} aria-hidden="true" /></button>
        </form>
      </div>
      {connection ? <>
        <div className="admin-mcp-field">
          <label htmlFor="admin-mcp-url">Server URL</label>
          <input id="admin-mcp-url" type="text" value={connection.url} readOnly />
          <button type="button" className="admin-control" disabled={busy} onClick={() => void copy('url')}>
            {copied === 'url' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />} Copy URL
          </button>
          <p>In ChatGPT, use this URL with OAuth.</p>
        </div>
        {connection.keyConfigured ? <div className="admin-mcp-field">
          <label htmlFor="admin-mcp-key">API key</label>
          <input id="admin-mcp-key" type={revealedKey ? 'text' : 'password'} value={revealedKey ?? '••••••••••••••••'} readOnly autoComplete="off" />
          <div className="admin-mcp-key-actions">
            <button type="button" className="admin-control" disabled={busy} onClick={() => void toggleKey()}>
              {revealedKey ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              {revealedKey ? 'Hide key' : 'Show key'}
            </button>
            <button type="button" className="admin-primary" disabled={busy} onClick={() => void copy('key')}>
              {copied === 'key' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />} Copy key
            </button>
          </div>
          <p>For MCP clients that accept bearer tokens. Edits are saved to your draft.</p>
        </div> : <p className="admin-mcp-feedback">The API key is unavailable in this deployment.</p>}
      </> : !error && <p role="status">Loading connection…</p>}
      {error && <p className="admin-inline-error" role="alert">{error}</p>}
      {copied && <p className="admin-mcp-feedback" role="status">{copied === 'key' ? 'Key copied.' : 'Server URL copied.'}</p>}
    </dialog>
  );
}
