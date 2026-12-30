import './features/community/privateLink';
import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { Analytics } from '@vercel/analytics/react';
import { LoadingFallback } from './components/LoadingFallback';
import './config/i18n';
import './globals.css';
import { FavoritesProvider } from '@/hooks/useFavorites';
import { routeTree } from './routeTree.gen';
import { store } from './store/store';

const router = createRouter({ routeTree, scrollRestoration: true });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Root element #root not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <Provider store={store}>
      <Suspense fallback={<LoadingFallback />}>
        <FavoritesProvider>
          <RouterProvider router={router} />
        </FavoritesProvider>
      </Suspense>
    </Provider>
    <Analytics />
  </StrictMode>,
);
