import { Check, Flame } from 'lucide-react';
import { useMemo } from 'react';
import { useTrip } from '../app/trip';
import { buildAchievements, weeklyChallenge, type AchievementGroup } from '../domain/achievements';
import { addDays, weekStart } from '../domain/dates';
import { formatFullDay, formatInt, formatLongDay, plural, weekdayLetter } from '../domain/format';
import { streak, sumSteps } from '../domain/stats';
import { Badge } from '../ui/Badge';
import { Meter } from '../ui/Meter';

const GROUPS: AchievementGroup[] = ['Distancia', 'Constancia', 'Un gran día', 'Lugares'];

export function Challenges() {
  const { log, profile, stride, startDate, today, journey } = useTrip();
  const { goal } = profile;
  const monday = weekStart(today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const total = sumSteps(log, monday, today);
  const done = week.filter((d) => (log[d]?.steps ?? 0) >= goal).length;
  const challenge = weeklyChallenge(log, goal, today);
  const run = streak(log, goal, startDate, today);
  const achievements = useMemo(
    () => buildAchievements(log, stride, goal, startDate, today, journey.km),
    [log, stride, goal, startDate, today, journey.km],
  );
  const unlocked = achievements.filter((a) => a.unlockedOn).length;

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Retos</h1>
      </header>

      <section className="block">
        <h2>Esta semana</h2>
        <ol className="week">
          {week.map((day) => {
            const steps = log[day]?.steps ?? 0;
            const met = steps >= goal;
            return (
              <li key={day} data-today={day === today} data-future={day > today} aria-label={`${formatLongDay(day)}: ${formatInt(steps)} pasos${met ? ', meta cumplida' : ''}`}>
                <span className="week-bar">
                  <span style={{ height: `${Math.min(100, (steps / goal) * 100)}%` }} />
                  {met && <Check aria-hidden="true" />}
                </span>
                <span aria-hidden="true">{weekdayLetter(day)}</span>
              </li>
            );
          })}
        </ol>
        <p>
          {formatInt(total)} pasos. Meta de {formatInt(goal)} cumplida {plural(done, 'día', 'días')}.
        </p>
      </section>

      <section className="block">
        <h2>{challenge.name}</h2>
        <p>{challenge.detail}</p>
        <Meter value={challenge.value / challenge.target} label={challenge.name} text={`${formatInt(challenge.value)} de ${formatInt(challenge.target)} ${challenge.unit}`} />
        <p className="muted">
          {challenge.done ? 'Conseguido. El lunes llega otro.' : `${formatInt(challenge.value)} de ${formatInt(challenge.target)} ${challenge.unit}. Cambia el lunes.`}
        </p>
      </section>

      <section className="block streak">
        <Flame aria-hidden="true" data-lit={run.current > 0} />
        <div>
          <h2>{run.current > 0 ? `${plural(run.current, 'día seguido', 'días seguidos')}` : 'Sin racha todavía'}</h2>
          <p className="muted">{run.longest > 0 ? `Tu racha más larga: ${plural(run.longest, 'día', 'días')}.` : 'Cumple tu meta hoy y empieza a contar.'}</p>
        </div>
      </section>

      <section>
        <h2>
          Logros <span className="count">{unlocked} de {achievements.length}</span>
        </h2>
        {GROUPS.map((group) => (
          <div key={group} className="badge-group">
            <h3>{group}</h3>
            <ul className="badges">
              {achievements
                .filter((a) => a.group === group)
                .map((a) => (
                  <li key={a.id}>
                    <Badge achievement={a} />
                    <strong>{a.name}</strong>
                    <span className="muted">{a.unlockedOn ? formatFullDay(a.unlockedOn) : a.detail}</span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
