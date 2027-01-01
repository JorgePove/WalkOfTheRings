import './styles/fonts.css';
import './styles/base.css';
import './styles/components.css';
import './styles/screens.css';
import './styles/world.css';
import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { startApp } from './app/native';
import { isApp } from './data/platform';

// Los mojones del paisaje y las etiquetas del mapa se miden y se dibujan en un lienzo:
// la letra tiene que estar cargada antes.
const faces = ['500 16px "Alegreya Sans"', '700 16px "Alegreya Sans"', '800 16px "Alegreya Sans"', '700 16px "Alegreya Variable"', '16px Ringbearer'];
await Promise.all(faces.map((face) => document.fonts.load(face))).catch(() => undefined);

// De una vez, para que la pantalla de inicio de la app no se vaya antes de que haya nada.
flushSync(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
if (isApp) startApp();
