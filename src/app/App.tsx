import { BookOpen, ChartColumn, Flame, Footprints, Map as MapIcon, type LucideIcon } from 'lucide-react';
import { useLayoutEffect } from 'react';
import { setDemo } from '../data/demo';
import { isApp } from '../data/platform';
import { useData, useSaved } from '../data/store';
import { Challenges } from '../screens/Challenges';
import { Diary } from '../screens/Diary';
import { MapScreen } from '../screens/MapScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { Stats } from '../screens/Stats';
import { Trail } from '../screens/Trail';
import { Welcome } from '../screens/Welcome';
import { InviteSheet } from '../ui/Company';
import { href, useRoute, type Route } from './router';
import { TripProvider, useTrip } from './trip';

const TABS: { route: Route; name: string; icon: LucideIcon }[] = [
  { route: 'camino', name: 'Camino', icon: Footprints },
  { route: 'mapa', name: 'Mapa', icon: MapIcon },
  { route: 'diario', name: 'Diario', icon: BookOpen },
  { route: 'retos', name: 'Retos', icon: Flame },
  { route: 'datos', name: 'Datos', icon: ChartColumn },
];

const SCREENS: Record<Route, () => React.JSX.Element> = {
  camino: Trail,
  mapa: MapScreen,
  diario: Diary,
  retos: Challenges,
  datos: Stats,
  ajustes: SettingsScreen,
};

export function App() {
  const { profile } = useData();
  if (!profile) return <Welcome />;
  return (
    <TripProvider profile={profile}>
      <Shell />
    </TripProvider>
  );
}

function Shell() {
  const route = useRoute();
  const saved = useSaved();
  const { demo } = useTrip();
  const Screen = SCREENS[route];

  useLayoutEffect(() => {
    if (route !== 'mapa') window.scrollTo(0, 0);
  }, [route]);

  return (
    <>
      {!saved && (
        <p className="banner" role="alert">
          {isApp ? 'No se pueden guardar los datos en este móvil.' : 'Este navegador no deja guardar datos.'} Lo que hagas ahora se perderá al cerrar.
        </p>
      )}
      {demo && route !== 'camino' && (
        <p className="banner">
          Modo de prueba: datos inventados.
          <button type="button" className="link-button" onClick={() => setDemo(null)}>
            Salir
          </button>
        </p>
      )}
      <main key={route}>
        <Screen />
      </main>
      <InviteSheet />
      <nav className="tabs" aria-label="Secciones">
        {TABS.map(({ route: to, name, icon: Icon }) => (
          <a key={to} href={href(to)} aria-current={route === to ? 'page' : undefined}>
            <span className="tab-icon">
              <Icon aria-hidden="true" />
            </span>
            {name}
          </a>
        ))}
      </nav>
    </>
  );
}
