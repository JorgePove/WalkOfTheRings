import { PenLine, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useTrip } from '../app/trip';
import { addNote, deleteNote, editNote, LIMITS, useData, type Note } from '../data/store';
import type { DateKey } from '../domain/dates';
import type { LivedEvent } from '../domain/events';
import { formatInt, formatKm, formatLongDay, relativeDay } from '../domain/format';
import type { Place } from '../domain/route';
import type { StoryEvent } from '../domain/story';
import { EventIcon, StoryIcon } from '../ui/EventIcon';
import { Sheet } from '../ui/Sheet';
import { Still } from '../ui/Still';
import { StorySheet } from '../ui/Story';

type Entry =
  | { type: 'place'; key: string; date: DateKey; km: number; place: Place }
  | { type: 'story'; key: string; date: DateKey; km: number; story: StoryEvent }
  | { type: 'event'; key: string; date: DateKey; km: number; event: LivedEvent }
  | { type: 'note'; key: string; date: DateKey; km: number; note: Note };

const PAGE = 24;

/** Lugares, historia, sucesos y notas propias, de lo más reciente a lo más antiguo. */
export function Diary() {
  const { journey, events, stories, today, cloak, demo } = useTrip();
  const { notes } = useData();
  const [editing, setEditing] = useState<Note | 'new' | null>(null);
  const [reading, setReading] = useState<StoryEvent | null>(null);
  const [shown, setShown] = useState(PAGE);

  const entries = useMemo(() => {
    const all: Entry[] = [
      ...journey.arrivals.map((a): Entry => ({ type: 'place', key: a.place.id, date: a.date, km: a.place.km, place: a.place })),
      ...stories.map(({ story, date }): Entry => ({ type: 'story', key: story.id, date, km: story.km, story })),
      ...events.map((event): Entry => ({ type: 'event', key: event.key, date: event.date, km: event.km, event })),
      ...(demo ? [] : notes.map((note): Entry => ({ type: 'note', key: note.id, date: note.date, km: note.km, note }))),
    ];
    return all.sort((a, b) => b.date.localeCompare(a.date) || b.km - a.km);
  }, [journey, stories, events, notes, demo]);

  const days = useMemo(() => {
    const groups: { date: DateKey; entries: Entry[] }[] = [];
    for (const entry of entries.slice(0, shown)) {
      const last = groups.at(-1);
      if (last?.date === entry.date) last.entries.push(entry);
      else groups.push({ date: entry.date, entries: [entry] });
    }
    return groups;
  }, [entries, shown]);

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Diario</h1>
        {!demo && (
          <button type="button" className="button" onClick={() => setEditing('new')}>
            <PenLine aria-hidden="true" />
            Escribir nota
          </button>
        )}
      </header>

      <ol className="diary">
        {days.map((day) => (
          <li key={day.date}>
            <h2 title={formatLongDay(day.date)}>{relativeDay(day.date, today)}</h2>
            {day.entries.map((entry) => (
              <DiaryEntry key={`${entry.type}-${entry.key}`} entry={entry} cloak={cloak} onEdit={setEditing} onRead={setReading} />
            ))}
          </li>
        ))}
      </ol>

      {entries.length > shown && (
        <button type="button" className="button wide" onClick={() => setShown(shown + PAGE)}>
          Ver páginas anteriores
        </button>
      )}

      <NoteSheet editing={editing} km={journey.km} today={today} onClose={() => setEditing(null)} />
      <StorySheet story={reading} onClose={() => setReading(null)} />
    </div>
  );
}

interface EntryProps {
  entry: Entry;
  cloak: string;
  onEdit: (note: Note) => void;
  onRead: (story: StoryEvent) => void;
}

function DiaryEntry({ entry, cloak, onEdit, onRead }: EntryProps) {
  if (entry.type === 'place') {
    return (
      <article className="entry place">
        <Still place={entry.place} cloak={cloak} />
        <h3>{entry.place.name}</h3>
        <p>{entry.place.text}</p>
        <p className="muted">Km {formatInt(entry.km)}</p>
      </article>
    );
  }
  if (entry.type === 'story') {
    const { story } = entry;
    return (
      <article className="entry event story">
        <StoryIcon story={story} />
        <div>
          <h3 className="title">{story.title}</h3>
          {story.elsewhere && <p className="story-where">Mientras tanto, en {story.elsewhere.name}</p>}
          <p>{story.text}</p>
          <p className="muted">
            Km {formatInt(story.km)}
            <button type="button" className="link-button" onClick={() => onRead(story)} aria-label={`Ver la lámina de «${story.title}»`}>
              Ver lámina
            </button>
          </p>
        </div>
      </article>
    );
  }
  if (entry.type === 'event') {
    return (
      <article className="entry event">
        <EventIcon kind={entry.event.kind} />
        <div>
          <h3>{entry.event.title}</h3>
          <p>{entry.event.text}</p>
        </div>
      </article>
    );
  }
  return (
    <article className="entry note">
      <p>{entry.note.text}</p>
      <p className="muted">
        Tu nota en el km {formatKm(entry.km)}
        <button type="button" className="link-button" onClick={() => onEdit(entry.note)}>
          Editar
        </button>
      </p>
    </article>
  );
}

function NoteSheet({ editing, km, today, onClose }: { editing: Note | 'new' | null; km: number; today: DateKey; onClose: () => void }) {
  return (
    <Sheet open={editing !== null} onClose={onClose} title={editing === 'new' ? 'Nueva nota' : 'Editar nota'}>
      {editing && <NoteForm note={editing === 'new' ? null : editing} km={km} today={today} onDone={onClose} />}
    </Sheet>
  );
}

function NoteForm({ note, km, today, onDone }: { note: Note | null; km: number; today: DateKey; onDone: () => void }) {
  const [text, setText] = useState(note?.text ?? '');
  const [confirming, setConfirming] = useState(false);
  const clean = text.trim();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!clean) return;
    if (note) editNote(note.id, clean);
    else addNote({ date: today, km, text: clean });
    onDone();
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="note-text">¿Qué quieres recordar de este tramo?</label>
        <textarea id="note-text" data-autofocus rows={5} maxLength={LIMITS.note} value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <button type="submit" className="button primary wide" disabled={!clean || clean === note?.text}>
        Guardar nota
      </button>
      {note && (
        <button
          type="button"
          className="button danger wide"
          onClick={() => {
            if (!confirming) return setConfirming(true);
            deleteNote(note.id);
            onDone();
          }}
        >
          <Trash2 aria-hidden="true" />
          {confirming ? 'Sí, borrar para siempre' : 'Borrar nota'}
        </button>
      )}
    </form>
  );
}
