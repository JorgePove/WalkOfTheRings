import { Capacitor } from '@capacitor/core';

/**
 * Dónde se está usando Walk Of The Rings: en la app de Android o en un navegador.
 * En desarrollo, `?app` enseña la app en el navegador, con un móvil inventado.
 */
export const isApp = Capacitor.isNativePlatform() || (import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('app'));

/** En un navegador de Android se puede ofrecer la app. */
export const isAndroidWeb = !isApp && /android/i.test(navigator.userAgent);

export const WEB_URL = 'https://jorgepove.github.io/WalkOfTheRings/';
const REPO = 'JorgePove/WalkOfTheRings';
const APP_ID = 'io.github.jorgepove.walkoftherings';

/** Siempre lleva a la última versión publicada. */
export const DOWNLOAD_URL = `https://github.com/${REPO}/releases/latest/download/walk-of-the-rings.apk`;
export const LATEST_RELEASE_URL = `https://api.github.com/repos/${REPO}/releases/latest`;

/** Abre un enlace compartido en la app. Si no está instalada, el navegador va a la descarga. */
export const openInAppUrl = (code: string) =>
  `intent://unirse/${code}#Intent;scheme=walkoftherings;package=${APP_ID};S.browser_fallback_url=${encodeURIComponent(DOWNLOAD_URL)};end`;
