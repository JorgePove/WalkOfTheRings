import { App } from '@capacitor/app';
import { SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core';
import { useEffect } from 'react';
import { Phone } from '../data/phone';
import { isApp } from '../data/platform';
import { go, route } from './router';

/** Lo que cambia dentro de la app de Android: el botón Atrás, los enlaces que la abren y la barra de estado. */

const LINK = /^walkoftherings:\/\/unirse\/([\w-]+)$/;

export function startApp() {
  void App.addListener('backButton', () => {
    const sheet = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1);
    if (sheet) sheet.close();
    else if (route() !== 'camino') go('camino');
    else void App.minimizeApp();
  });

  void App.addListener('appUrlOpen', ({ url }) => {
    const code = LINK.exec(url)?.[1];
    if (code) location.hash = `#/unirse/${code}`;
  });

  // Mientras se ve la pantalla de inicio, la hora y la batería van en claro. Desde aquí siguen el tema del móvil.
  void SystemBars.setStyle({ style: SystemBarsStyle.Default });

  // En el segundo fotograma ya está dibujado el paisaje.
  requestAnimationFrame(() => requestAnimationFrame(() => void Phone.ready()));
}

/** Alto de la barra de estado que queda encima de la web. Con un WebView antiguo es 0: la web empieza debajo de la barra. */
function topInset(): number {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;height:var(--safe-top)';
  document.body.append(probe);
  const { height } = probe.getBoundingClientRect();
  probe.remove();
  return height;
}

/** Aclara u oscurece los iconos de la barra de estado según lo que tienen detrás. Con null siguen el tema del móvil. */
export function useStatusBar(behind: 'light' | 'dark' | null) {
  useEffect(() => {
    if (!isApp || !behind || topInset() === 0) return;
    void SystemBars.setStyle({ bar: SystemBarType.StatusBar, style: behind === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
    return () => void SystemBars.setStyle({ bar: SystemBarType.StatusBar, style: SystemBarsStyle.Default });
  }, [behind]);
}
