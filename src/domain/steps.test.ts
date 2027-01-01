import { describe, expect, it } from 'vitest';
import { addReading, dayTotals, extraSteps, needsPast, readFrom, settle, type PhoneSteps, type StepBook } from './steps';

const TODAY = '2027-01-10';
const totals = (book: StepBook) => Object.fromEntries(Object.entries(dayTotals(book)).map(([date, { steps }]) => [date, steps]));
const reading = (days: Record<string, number>, from = '2027-01-08', to = TODAY): PhoneSteps => ({ from, to, days });
const empty: StepBook = { days: {}, phone: null };

describe('pasos del móvil', () => {
  it('suma lo andado sin el móvil a lo que cuenta él', () => {
    const book: StepBook = { days: { [TODAY]: { steps: 2000, source: 'extra' } }, phone: reading({ [TODAY]: 5000 }) };
    expect(totals(book)).toEqual({ [TODAY]: 7000 });
    expect(extraSteps(book, TODAY)).toBe(2000);
  });

  it('no cuenta dos veces un total escrito a mano', () => {
    const book: StepBook = {
      days: { '2027-01-08': { steps: 9000, source: 'manual' }, '2027-01-09': { steps: 3000, source: 'manual' } },
      phone: reading({ '2027-01-08': 8500, '2027-01-09': 6000 }),
    };
    expect(totals(book)).toEqual({ '2027-01-08': 9000, '2027-01-09': 6000 });
    expect(extraSteps(book, '2027-01-08')).toBe(500);
    expect(extraSteps(book, '2027-01-09')).toBe(0);
  });

  it('al dar el permiso a mitad del día, sigue desde lo que ya se había escrito', () => {
    const written: StepBook = { days: { [TODAY]: { steps: 3000, source: 'manual' } }, phone: null };
    const started = addReading(written, reading({}));
    expect(totals(started)).toEqual({ [TODAY]: 3000 });
    expect(totals(addReading(started, reading({ [TODAY]: 4000 })))).toEqual({ [TODAY]: 7000 });
  });

  it('si el móvil ya contaba, lo escrito hoy no se suma otra vez', () => {
    const written: StepBook = { days: { [TODAY]: { steps: 3000, source: 'manual' } }, phone: null };
    expect(totals(addReading(written, reading({ [TODAY]: 3100 })))).toEqual({ [TODAY]: 3100 });
    const some = addReading(written, reading({ [TODAY]: 1000 }));
    expect(totals(some)).toEqual({ [TODAY]: 3000 });
    expect(totals(addReading(some, reading({ [TODAY]: 1500 })))).toEqual({ [TODAY]: 3500 });
  });

  it('una lectura vacía no borra lo que ya se sabía', () => {
    const book = addReading(empty, reading({ '2027-01-09': 6000, [TODAY]: 1200 }));
    expect(totals(addReading(book, reading({ '2027-01-09': 0 })))).toEqual({ '2027-01-09': 6000, [TODAY]: 1200 });
  });

  it('sin el permiso, cada día conserva su total', () => {
    const book: StepBook = { days: { [TODAY]: { steps: 2000, source: 'extra' } }, phone: reading({ '2027-01-09': 6000, [TODAY]: 5000 }) };
    const settled = settle(book);
    expect(settled.phone).toBeNull();
    expect(totals(settled)).toEqual(totals(book));
  });

  it('en un móvil nuevo, el día del cambio suma lo de los dos', () => {
    const old = settle(addReading(empty, reading({ '2027-01-09': 6000, [TODAY]: 3000 })));
    const moved = addReading(addReading(old, reading({})), reading({ [TODAY]: 4000 }));
    expect(totals(moved)).toEqual({ '2027-01-09': 6000, [TODAY]: 7000 });
  });
});

describe('qué días se leen', () => {
  const known = reading({}, '2026-12-20');

  it('la primera vez, desde la salida o lo que deje ver el permiso', () => {
    expect(readFrom('2027-01-03', TODAY, false, null)).toBe('2027-01-03');
    expect(readFrom('2026-10-01', TODAY, false, null)).toBe('2026-12-11');
    expect(readFrom('2026-10-01', TODAY, true, null)).toBe('2026-10-01');
  });

  it('después, solo lo que puede haber cambiado', () => {
    expect(readFrom('2026-12-20', TODAY, false, known)).toBe('2026-12-20');
    expect(readFrom('2026-12-20', TODAY, false, known, true)).toBe('2027-01-09');
    expect(readFrom(TODAY, TODAY, false, reading({}, TODAY), true)).toBe(TODAY);
    expect(readFrom('2026-10-01', '2027-06-01', true, reading({}, '2026-10-01', '2027-05-31'))).toBe('2027-05-02');
  });

  it('tras mucho tiempo sin abrir la app, sigue por donde se quedó', () => {
    expect(readFrom('2026-12-20', '2027-03-15', false, known)).toBe(TODAY);
    expect(readFrom('2026-12-20', '2027-03-15', false, known, true)).toBe(TODAY);
  });

  it('si se adelanta la salida, vuelve a leer desde ella', () => {
    expect(readFrom('2026-12-15', TODAY, false, known)).toBe('2026-12-15');
    expect(readFrom('2026-10-01', TODAY, true, known, true)).toBe('2026-10-01');
  });

  it('pide el permiso especial solo si hace falta', () => {
    expect(needsPast('2026-12-11', TODAY)).toBe(false);
    expect(needsPast('2026-12-10', TODAY)).toBe(true);
  });
});
