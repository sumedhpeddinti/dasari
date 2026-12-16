import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { handleSite } from './api/site';
import { handleMcp } from './api/mcp';
import { nodeHandler } from './server/http';
import { handleOAuth } from './server/oauth';

function localEditor(mode: string): Plugin {
  const middleware = (server: Pick<ViteDevServer, 'middlewares'>) => {
    Object.assign(process.env, loadEnv(mode, process.cwd(), ['ADMIN_', 'MCP_', 'DASARI_']));
    process.env.DASARI_LOCAL_EDITOR = '1';
    const site = nodeHandler(handleSite);
    const mcp = nodeHandler(handleMcp);
    const oauth = nodeHandler(handleOAuth);
    server.middlewares.use((req, res, next) => {
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (url.pathname === '/api/site') return void site(req, res);
      if (url.pathname === '/api/mcp') return void mcp(req, res);
      if (url.pathname === '/api/oauth') return void oauth(req, res);
      if (url.pathname === '/.well-known/oauth-authorization-server') {
        req.url = '/api/oauth?action=metadata';
        return void oauth(req, res);
      }
      if (url.pathname.startsWith('/.well-known/oauth-protected-resource')) {
        req.url = '/api/oauth?action=protected';
        return void oauth(req, res);
      }
      next();
    });
  };
  return { name: 'dasari-local-editor', configureServer: middleware, configurePreviewServer: middleware };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localEditor(mode)],
  server: { host: 'localhost' },
  preview: { host: 'localhost' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    include: ['lucide-react'],
  },
}));
