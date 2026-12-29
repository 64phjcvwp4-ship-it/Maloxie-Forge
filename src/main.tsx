import './index.css';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LicenseGate } from './components/LicenseGate.tsx';
import { LanguageProvider } from './contexts/LanguageContext.tsx';

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (registration && typeof navigator !== 'undefined' && navigator.onLine) {
      void registration.update().catch(() => {
        // Offline or network error — keep cached service worker active.
      });
    }
  },
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <LanguageProvider>
      <LicenseGate>
        <App />
      </LicenseGate>
    </LanguageProvider>
  </ErrorBoundary>,
);
