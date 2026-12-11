import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { TripProvider } from './context/TripProvider.jsx';
import './index.css';

async function start() {
  try {
    // MSW is a large library, so it gets its own chunk.
    const { worker } = await import('./mocks/browser.js');
    await worker.start({
      serviceWorker: { url: '/sw.js' },
      onUnhandledRequest: 'bypass',
      quiet: true,
    });
    // Cache what loaded before the worker took control, for offline reloads.
    const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
    const own = loaded.filter((url) => url.startsWith(window.location.origin));
    const cache = await caches.open('trip-planner-v1');
    await cache.addAll(['/', ...own]);
  } catch (error) {
    console.warn('Mock server or offline cache unavailable:', error);
  }

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <ErrorBoundary>
        <TripProvider>
          <App />
        </TripProvider>
      </ErrorBoundary>
    </StrictMode>,
  );
}

start();
