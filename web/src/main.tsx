import {createRoot} from 'react-dom/client';
const registerSW = (_o?: any) => () => Promise.resolve();
import App from './App.tsx';
import './index.css';
import {initCapacitorFetchBridge, isCapacitorNative} from './utils/capacitorBridge';
import {installGlobalButtonHaptics} from './utils/haptics';

// Rewrite /api/* and /uploads/* requests to backend server when running inside Capacitor Android APK
initCapacitorFetchBridge();
installGlobalButtonHaptics();

// Register PWA service worker in production web builds (skip inside native Capacitor WebView & Vite dev server)
if (!isCapacitorNative()) {
  if (import.meta.env.PROD) {
    registerSW({immediate: true});
  } else if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister().catch(() => {}));
    }).catch(() => {});
  }
}

createRoot(document.getElementById('root')!).render(<App />);
