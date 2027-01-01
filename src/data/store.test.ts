import { describe, expect, it } from 'vitest';
import { getData, parseData, replaceData, saveReading, setSteps, stopCounting, strideOf } from './store';

const valid = {
  version: 1,
  profile: { id: 'abc123def456', name: 'Ana', cloak: 'musgo', heightCm: 168, strideCm: null, goal: 9000, startDate: '2026-12-31', seed: 5 },
  days: { '2026-12-31': { steps: 8000, source: 'manual' } },
  phone: { from: '2026-12-31', to: '2027-01-01', days: { '2027-01-01': 4200 } },
  notes: [{ id: 'a', date: '2026-12-31', km: 3, text: 'Hola' }],
  companions: [{ id: 'zzz999yyy888', name: 'Leo', cloak: 'noche', km: 120.5, updatedAt: '2026-12-30' }],
  seenKm: 2,
};

describe('copia de seguridad', () => {
  it('recupera exactamente lo que se exportó', () => {
    expect(parseData(JSON.parse(JSON.stringify(valid)))).toEqual(valid);
  });

  it('acepta copias de antes de que hubiera compañeros ni app', () => {
    const { companions: _, phone: __, ...old } = valid;
    const data = parseData({ ...old, profile: { ...valid.profile, id: undefined } })!;
    expect(data.companions).toEqual([]);
    expect(data.phone).toBeNull();
    expect(data.profile!.id).toMatch(/^[a-z0-9]{12}$/);
  });

  it('descarta compañeros rotos, repetidos o que son la propia persona', () => {
    const [leo] = valid.companions;
    const data = parseData({ ...valid, companions: [leo, { ...leo, km: 130 }, { ...leo, id: valid.profile.id }, { ...leo, id: 'otro99', km: NaN }, null] })!;
    expect(data.companions).toEqual([{ ...leo, km: 130 }]);
  });

  it('rechaza archivos que no son de la app', () => {
    for (const raw of [null, 'texto', [], {}, { version: 2 }, { ...valid, profile: { name: 'Ana' } }]) expect(parseData(raw)).toBeNull();
  });

  it('descarta días y notas imposibles sin perder el resto', () => {
    const data = parseData({
      ...valid,
      days: { ...valid.days, '2026-02-31': { steps: 10 }, '2026-12-30': { steps: -4 }, '2026-12-29': { steps: 9e9 }, '2026-12-28': null },
      phone: { ...valid.phone, days: { ...valid.phone.days, ayer: 5, '2026-12-31': -4, '2026-12-30': 'mil' } },
      notes: [...valid.notes, { id: 3 }, null],
    })!;
    expect(Object.keys(data.days)).toEqual(['2026-12-31']);
    expect(data.phone).toEqual(valid.phone);
    expect(parseData({ ...valid, phone: { from: 'ayer', to: 3 } })!.phone).toBeNull();
    expect(data.notes).toHaveLength(1);
  });

  it('corrige ajustes fuera de rango', () => {
    const data = parseData({ ...valid, profile: { ...valid.profile, cloak: 'arcoíris', strideCm: 900, goal: 3 } })!;
    expect(data.profile).toMatchObject({ cloak: 'arcilla', strideCm: null, goal: 8000 });
    expect(strideOf(data.profile!)).toBe(70);
  });
});

describe('pasos que cuenta el móvil', () => {
  const reading = (steps: number) => ({ from: '2026-12-31', to: '2027-01-02', days: { '2027-01-02': steps } });

  it('recupera una copia de otro móvil sin perder lo que contó', () => {
    replaceData(parseData(valid)!);
    expect(getData().phone).toBeNull();
    expect(getData().days['2027-01-01']).toEqual({ steps: 4200, source: 'manual' });
  });

  it('guarda cada lectura, y solo si trae algo nuevo', () => {
    saveReading(reading(1500.4));
    const first = getData();
    expect(first.phone!.days).toEqual({ '2027-01-02': 1500 });
    saveReading(reading(1500));
    expect(getData()).toBe(first);
    saveReading(reading(9e9));
    expect(getData().phone!.days['2027-01-02']).toBe(150_000);
  });

  it('lo escrito a mano se suma mientras cuenta el móvil, y es el total cuando no', () => {
    setSteps('2027-01-02', 700);
    expect(getData().days['2027-01-02']).toEqual({ steps: 700, source: 'extra' });
    stopCounting();
    expect(getData().days['2027-01-02']).toEqual({ steps: 150_000, source: 'manual' });
    setSteps('2027-01-02', 900);
    expect(getData().days['2027-01-02']).toEqual({ steps: 900, source: 'manual' });
  });
});
