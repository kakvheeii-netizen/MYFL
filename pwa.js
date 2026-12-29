// Deteksi mode Browser vs Standalone (PWA Terinstal) + Prompt Instalasi
let deferredInstallPrompt = null;

export function getAppMode() {
  const isStandaloneDisplay = window.matchMedia('(display-mode: standalone)').matches;
  const isIosStandalone = window.navigator.standalone === true;
  return (isStandaloneDisplay || isIosStandalone) ? 'standalone' : 'browser';
}

export function isInstalledPWA() {
  return getAppMode() === 'standalone';
}

export function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service Worker gagal didaftarkan:', err);
      });
    });
  }
}

export function initInstallPrompt(onCanInstall) {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (typeof onCanInstall === 'function') onCanInstall(true);
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    if (typeof onCanInstall === 'function') onCanInstall(false);
  });
}

export async function promptInstallPWA() {
  if (!deferredInstallPrompt) return { outcome: 'unavailable' };
  deferredInstallPrompt.prompt();
  const result = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  return result;
}
