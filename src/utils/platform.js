// src/utils/platform.js
//
// Detecta se o app está rodando dentro do wrapper nativo (Capacitor/Android)
// ou no navegador/PWA. Sem dependência do pacote @capacitor/core de propósito:
// o Capacitor injeta `window.Capacitor` no WebView nativo, então o bundle web
// (Vercel) continua exatamente igual e não carrega nada do Capacitor.
//
// Usado pelo módulo Draft Play Replay (só existe no app nativo) e para desligar
// o que não faz sentido dentro do app (Service Worker do PWA, anúncios AdSense).

export function isNativePlatform() {
  if (typeof window === 'undefined') return false;
  const cap = window.Capacitor;
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function') return cap.isNativePlatform() === true;
  return false;
}

/** 'android' | 'ios' | 'web' */
export function getPlatform() {
  if (typeof window === 'undefined') return 'web';
  const cap = window.Capacitor;
  if (cap && typeof cap.getPlatform === 'function') return cap.getPlatform();
  return 'web';
}
