import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { cloakColor } from '../data/cloaks';
import { demoLog, useDemo, type Demo } from '../data/demo';
import { useStepSync } from '../data/health';
import { strideOf, useData, type Profile } from '../data/store';
import { daysBetween, fromKey, toKey, type DateKey } from '../domain/dates';
import { livedEvents, type LivedEvent, type Weather } from '../domain/events';
import { buildJourney, type DayLog, type Journey } from '../domain/journey';
import { dayTotals } from '../domain/steps';
import { livedStories, type LivedStory } from '../domain/story';

/** Todo lo que las pantallas necesitan saber del viaje, calculado una sola vez. */
export interface Trip {
  profile: Profile;
  cloak: string;
  stride: number;
  log: DayLog;
  startDate: DateKey;
  now: Date;
  today: DateKey;
  journey: Journey;
  events: LivedEvent[];
  /** Sucesos de la historia por los que ya se ha pasado. */
  stories: LivedStory[];
  /** Día de viaje en una fecha: el de la salida es el 1. */
  dayOf: (date: DateKey) => number;
  weather: Weather;
  demo: Demo | null;
}

const TripContext = createContext<Trip | null>(null);

const WEATHER_LASTS_KM = 5;

/** Hora actual, al minuto. Se pone al día al volver a la app. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return now;
}

export function TripProvider({ profile, children }: { profile: Profile; children: ReactNode }) {
  const { days, phone } = useData();
  const demo = useDemo();
  const realNow = useNow();
  useStepSync(realNow, profile.startDate);
  const today = toKey(realNow);
  const stride = strideOf(profile);
  const demoKm = demo?.km ?? null;

  const { log, startDate } = useMemo(
    () => (demoKm === null ? { log: dayTotals({ days, phone }), startDate: profile.startDate } : demoLog(demoKm, stride, today)),
    [days, phone, demoKm, profile.startDate, stride, today],
  );
  const journey = useMemo(() => buildJourney(log, stride, startDate), [log, stride, startDate]);
  const events = useMemo(() => livedEvents(log, stride, startDate, profile.seed), [log, stride, startDate, profile.seed]);

  const stories = useMemo(() => livedStories(log, stride, startDate), [log, stride, startDate]);
  const dayOf = useCallback((date: DateKey) => daysBetween(startDate, date) + 1, [startDate]);

  const now = useMemo(() => {
    if (demo?.hour == null) return realNow;
    const date = fromKey(today);
    date.setHours(Math.floor(demo.hour), Math.round((demo.hour % 1) * 60));
    return date;
  }, [demo?.hour, realNow, today]);

  const latest = events.findLast((e) => e.weather);
  const weather = demo?.weather ?? (latest?.weather && journey.km - latest.km < WEATHER_LASTS_KM ? latest.weather : 'clear');

  const trip: Trip = { profile, cloak: cloakColor(profile.cloak), stride, log, startDate, now, today, journey, events, stories, dayOf, weather, demo };
  return <TripContext value={trip}>{children}</TripContext>;
}

export function useTrip(): Trip {
  const trip = useContext(TripContext);
  if (!trip) throw new Error('useTrip necesita un TripProvider');
  return trip;
}
