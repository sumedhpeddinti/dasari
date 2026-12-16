import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './content/site-blocks.css';

const admin = /^\/admin\/?$/.test(location.pathname);
const App = admin ? lazy(() => import('./admin/Admin')) : lazy(() => import('./Website'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}><App /></Suspense>
  </StrictMode>
);
