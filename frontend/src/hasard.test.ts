import { describe, expect, it } from 'vitest';
import { hasard } from './hasard';

describe('hasard figé', () => {
  it('donne des valeurs entre 0 et 1, stables et bien réparties', () => {
    const valeurs = Array.from({ length: 1000 }, (_, i) => hasard(i, 3));
    expect(valeurs.every((v) => v >= 0 && v < 1)).toBe(true);
    expect(hasard(5, 3)).toBe(valeurs[5]);
    expect(hasard(5, 4)).not.toBe(valeurs[5]);
    // Chaque dixième de l'intervalle reçoit sa part : pas de « lignes » ni de trous
    const tranches = Array.from({ length: 10 }, (_, t) => valeurs.filter((v) => Math.floor(v * 10) === t).length);
    expect(Math.min(...tranches)).toBeGreaterThan(60);
  });
});
