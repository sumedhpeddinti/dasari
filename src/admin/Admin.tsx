import { Puck } from '@puckeditor/core';
import { ArrowRight, ArrowUpRight, Check, Eye, EyeOff, KeyRound, LogOut } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError, jsonRequest, request, type SavedSite } from '../content/api';
import { siteDataSchema, type SiteData } from '../content/model';
import { puckConfig } from '../content/puck-config';
import { SiteProvider } from '../content/SiteProvider';
import { Inspector } from './Inspector';
import { McpDialog } from './McpDialog';
import '@puckeditor/core/puck.css';
import './admin.css';

// Puck remounts an override whenever its function changes, which would drop the cursor and
// reset the panel on every keystroke. Keep the overrides stable and pass changing state through context.
const HeaderActionsContext = createContext<ReactNode>(null);
function HeaderActions() {
  return <>{useContext(HeaderActionsContext)}</>;
}
const overrides = {
  headerActions: HeaderActions,
  fields: ({ children, fields, isLoading, itemSelector }: {
    children: ReactNode; fields: Partial<Record<string, ReactNode>>; isLoading: boolean;
    itemSelector?: { zone?: string; index: number } | null;
  }) => (
    <Inspector
      fields={fields} isLoading={isLoading}
      selection={itemSelector ? itemSelector.zone + ':' + itemSelector.index : 'site'}
    >{children}</Inspector>
  ),
};

function messageFor(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}

export default function Admin() {
  const [saved, setSaved] = useState<SavedSite | null>(null);
  const [authorized, setAuthorized] = useState<boolean>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [connection, setConnection] = useState(0);

  const load = useCallback(async () => {
    try {
      setSaved(await request<SavedSite>('/api/site?action=editor'));
      setAuthorized(true);
      setError('');
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthorized(false);
      else setError(messageFor(cause));
    }
  }, []);

  useEffect(() => {
    document.title = 'Dasari | Website editor';
    void load();
  }, [load]);

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const password = new FormData(event.currentTarget).get('password');
      await request('/api/site?action=login', jsonRequest('POST', { password }));
      const next = new URLSearchParams(location.search).get('continue') ?? '';
      if (next.startsWith('/api/oauth?') && !next.includes('\\') && !/\s/.test(next)) {
        location.assign(next);
        return;
      }
      await load();
    } catch (cause) {
      setError(messageFor(cause));
    } finally {
      setBusy(false);
    }
  }

  if (!saved || !authorized) {
    return <main className="admin-signin">
      <div className="admin-signin-shell">
        <div className="admin-signin-art">
          <img src="/assets/images/admin-signin-table.webp" alt="" />
          <div className="admin-signin-wordmark">
            Dasari <span>Fusion Grill</span>
          </div>
        </div>
        <div className="admin-signin-card">
          <img className="admin-brand" src="/assets/images/admin-signin-logo.webp" width="60" height="59" alt="" />
          <h1>Website editor</h1>
          <p className="admin-signin-intro">Sign in to update your menu, photos, and pages.</p>
          {authorized === false ? <form onSubmit={(event) => { void enter(event); }}>
            <label htmlFor="admin-password">Password</label>
            <div className="admin-password-field">
              <input type={showPassword ? 'text' : 'password'} id="admin-password" name="password" autoComplete="current-password" autoCapitalize="none" spellCheck={false} required />
              <button type="button" className="admin-password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}>
                {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
              </button>
            </div>
            {error && <p className="admin-inline-error" role="alert">{error}</p>}
            <button type="submit" className="admin-primary admin-signin-submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form> : <div className="admin-signin-status">
            {error ? <>
              <p className="admin-inline-error" role="alert">{error}</p>
              <button type="button" className="admin-control" onClick={() => void load()}>Try again</button>
            </> : <p role="status">Loading editor…</p>}
          </div>}
          <a href="/">Back to Dasari <ArrowUpRight size={15} aria-hidden="true" /></a>
        </div>
      </div>
    </main>;
  }

  return <Editor key={connection} initial={saved} onReload={async () => {
    await load();
    setConnection((value) => value + 1);
  }} onSignOut={async () => {
    await request('/api/site?action=logout', jsonRequest('POST', {}));
    setSaved(null);
    setAuthorized(false);
  }} />;
}

function Editor({ initial, onReload, onSignOut }: { initial: SavedSite; onReload: () => Promise<void>; onSignOut: () => Promise<void> }) {
  const [working, setWorking] = useState(initial.draft);
  const [version, setVersion] = useState(initial);
  const [busy, setBusy] = useState<'draft' | 'publish' | 'logout' | null>(null);
  const [message, setMessage] = useState(initial.draftAt && initial.draftAt !== initial.publishedAt ? 'Draft ready for review' : '');
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const [mcpOpen, setMcpOpen] = useState(false);
  const savePending = useRef(false);
  const confirmPublish = useRef<HTMLDialogElement>(null);
  const publishData = useRef<unknown>(null);
  const savedDraft = useMemo(() => JSON.stringify(siteDataSchema.parse(version.draft)), [version.draft]);
  const validatedWorking = siteDataSchema.safeParse(working);
  const draftChanged = !validatedWorking.success || JSON.stringify(validatedWorking.data) !== savedDraft;

  useEffect(() => {
    function onExit(event: BeforeUnloadEvent) {
      if (draftChanged) event.preventDefault();
    }
    window.addEventListener('beforeunload', onExit);
    return () => window.removeEventListener('beforeunload', onExit);
  }, [draftChanged]);

  async function save(data: unknown, publish: boolean) {
    if (savePending.current) return;
    const checked = siteDataSchema.safeParse(data);
    if (!checked.success) {
      const first = checked.error.issues[0];
      setError(first?.code === 'custom' ? first.message : 'Check the text, links and image settings in your draft before saving.');
      return;
    }
    savePending.current = true;
    setBusy(publish ? 'publish' : 'draft');
    setMessage('');
    setError('');
    setConflict(false);
    try {
      const next = await request<SavedSite>('/api/site?action=editor', jsonRequest('PUT', {
        data: checked.data, revision: version.revision, publish,
      }));
      setVersion(next);
      setMessage(publish ? 'Published to the website' : 'Draft saved');
    } catch (cause) {
      setError(messageFor(cause));
      setConflict(cause instanceof ApiError && cause.status === 409);
    } finally {
      savePending.current = false;
      setBusy(null);
    }
  }

  async function signOut() {
    if (draftChanged && !window.confirm('Sign out and discard your unsaved edits?')) return;
    setBusy('logout');
    try {
      await onSignOut();
    } catch (cause) {
      setBusy(null);
      setError(messageFor(cause));
    }
  }

  function previewPublish(data: unknown) {
    if (busy) return;
    publishData.current = data;
    confirmPublish.current?.showModal();
  }

  const actions = () => (
    <div className="admin-toolbar">
      {(error || message) && <span title={error || message} className={error ? 'admin-toolbar-error' : 'admin-toolbar-status'} role={error ? 'alert' : 'status'}>{!error && <Check size={15} />}{error || message}</span>}
      {!error && !message && draftChanged && <span className="admin-toolbar-status">Unsaved edits</span>}
      {conflict && <button type="button" className="admin-control" onClick={() => {
        if (!draftChanged || window.confirm('Reload the latest draft and discard your unsaved edits?')) void onReload();
      }}>Reload draft</button>}
      <a className="admin-control admin-live-link" href="/" target="_blank" rel="noreferrer">Live site <ArrowUpRight size={15} /></a>
      <button type="button" className="admin-control" aria-haspopup="dialog" onClick={() => setMcpOpen(true)}>
        <KeyRound size={15} aria-hidden="true" /> MCP
      </button>
      <button type="button" className="admin-control" disabled={!!busy} onClick={() => void save(working, false)}>{busy === 'draft' ? 'Saving…' : 'Save draft'}</button>
      <button type="button" className="admin-primary" disabled={!!busy} onClick={() => previewPublish(working)}>{busy === 'publish' ? 'Publishing…' : 'Publish'}</button>
      <button type="button" className="admin-icon admin-logout" disabled={!!busy} onClick={() => void signOut()} aria-label="Sign out" title="Sign out"><LogOut size={18} /></button>
    </div>
  );

  return <div className="dasari-admin">
    <SiteProvider data={working} preview>
      <HeaderActionsContext.Provider value={actions()}>
      <Puck
        config={puckConfig}
        data={initial.draft}
        headerTitle="Dasari website"
        headerPath=""
        dictionary={{ 'header-publish': 'Publish' }}
        overrides={overrides}
        iframe={{ enabled: true, syncHostStyles: true }}
        onChange={(data) => { setWorking(data as SiteData); setMessage(''); }}
        onPublish={previewPublish}
        viewports={[{ width: 390, height: 'auto', label: 'Phone' }, { width: 768, height: 'auto', label: 'Tablet' }, { width: 1440, height: 'auto', label: 'Desktop' }, { width: '100%', height: 'auto', label: 'Fit editor' }]}
      />
      </HeaderActionsContext.Provider>
    </SiteProvider>
    {mcpOpen && <McpDialog onClose={() => setMcpOpen(false)} />}
    <dialog ref={confirmPublish} className="admin-dialog">
      <h2>Publish your changes?</h2>
      <p>Visitors will see the updated landing page and menu.</p>
      <form method="dialog" className="admin-dialog-actions">
        <button type="submit" className="admin-control" autoFocus>Keep editing</button>
        <button type="submit" className="admin-primary" onClick={() => void save(publishData.current, true)}>Publish live</button>
      </form>
    </dialog>
  </div>;
}
