import { describe, expect, it } from 'vitest';
import { isNewer } from './release';

describe('versión nueva', () => {
  it('compara número a número', () => {
    expect(isNewer('v1.0.1', '1.0.0')).toBe(true);
    expect(isNewer('1.10.0', '1.9.3')).toBe(true);
    expect(isNewer('v2.0.0', '1.9.9')).toBe(true);
    for (const same of ['v1.9.3', '1.9.2', 'v1.8.9', '0.9.9']) expect(isNewer(same, '1.9.3')).toBe(false);
  });

  it('no avisa con una respuesta rara', () => {
    for (const odd of ['', 'nueva', 'v2', '2.0.0-beta']) expect(isNewer(odd, '1.0.0')).toBe(false);
  });
});
