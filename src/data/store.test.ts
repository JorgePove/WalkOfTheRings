import { describe, expect, it } from 'vitest';
import { parseData, strideOf } from './store';

const valid = {
  version: 1,
  profile: { id: 'abc123def456', name: 'Ana', cloak: 'musgo', heightCm: 168, strideCm: null, goal: 9000, startDate: '2026-12-31', seed: 5 },
  days: { '2026-12-31': { steps: 8000, source: 'manual' } },
  notes: [{ id: 'a', date: '2026-12-31', km: 3, text: 'Hola' }],
  companions: [{ id: 'zzz999yyy888', name: 'Leo', cloak: 'noche', km: 120.5, updatedAt: '2026-12-30' }],
  seenKm: 2,
};

describe('copia de seguridad', () => {
  it('recupera exactamente lo que se exportó', () => {
    expect(parseData(JSON.parse(JSON.stringify(valid)))).toEqual(valid);
  });

  it('acepta copias de antes de que hubiera compañeros', () => {
    const { companions: _, ...old } = valid;
    const data = parseData({ ...old, profile: { ...valid.profile, id: undefined } })!;
    expect(data.companions).toEqual([]);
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
      notes: [...valid.notes, { id: 3 }, null],
    })!;
    expect(Object.keys(data.days)).toEqual(['2026-12-31']);
    expect(data.notes).toHaveLength(1);
  });

  it('corrige ajustes fuera de rango', () => {
    const data = parseData({ ...valid, profile: { ...valid.profile, cloak: 'arcoíris', strideCm: 900, goal: 3 } })!;
    expect(data.profile).toMatchObject({ cloak: 'arcilla', strideCm: null, goal: 8000 });
    expect(strideOf(data.profile!)).toBe(70);
  });
});
