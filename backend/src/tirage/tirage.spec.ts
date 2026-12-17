import { describe, expect, it } from 'vitest';
import { analyser, melanger, peutOffrir, tirer, type Alea } from './tirage';

/** Hasard déterministe (générateur congruentiel). */
function graine(n: number): Alea {
  let etat = n;
  return (max) => {
    etat = (etat * 1103515245 + 12345) % 2147483648;
    return etat % max;
  };
}

const refus = (paires: [string, string][]) => {
  const m = new Map<string, Set<string>>();
  for (const [p, d] of paires) m.set(p, new Set([...(m.get(p) ?? []), d]));
  return m;
};

function verifier(ids: string[], resultat: Map<string, string> | null, r = refus([])) {
  expect(resultat).not.toBeNull();
  expect([...resultat!.keys()].sort()).toEqual([...ids].sort());
  expect(new Set(resultat!.values()).size).toBe(ids.length);
  for (const [p, d] of resultat!) expect(peutOffrir(p, d, r)).toBe(true);
}

describe('tirage', () => {
  it('interdit de s’offrir à soi-même et respecte les refus', () => {
    const r = refus([['a', 'b']]);
    expect(peutOffrir('a', 'a', r)).toBe(false);
    expect(peutOffrir('a', 'b', r)).toBe(false);
    expect(peutOffrir('b', 'a', r)).toBe(true);
  });

  it('mélange sans perdre d’élément', () => {
    expect(melanger([1, 2, 3, 4], graine(3)).sort()).toEqual([1, 2, 3, 4]);
  });

  it.each([2, 3, 5, 12, 30])('donne un père Noël à chacun pour %i membres', (n) => {
    const ids = Array.from({ length: n }, (_, i) => `m${i}`);
    for (let g = 1; g <= 20; g++) verifier(ids, tirer(ids, refus([]), graine(g)));
  });

  it('respecte les refus, même nombreux', () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    const r = refus([['a', 'b'], ['b', 'a'], ['c', 'd'], ['d', 'c'], ['e', 'a'], ['a', 'c']]);
    for (let g = 1; g <= 20; g++) verifier(ids, tirer(ids, r, graine(g)), r);
  });

  it('renvoie null quand c’est impossible', () => {
    expect(tirer(['a'], refus([]), graine(1))).toBeNull();
    // Personne ne veut offrir à c
    const r = refus([['a', 'c'], ['b', 'c']]);
    expect(tirer(['a', 'b', 'c'], r, graine(1))).toBeNull();
  });

  it('repère le membre que personne ne veut gâter et celui qui refuse tout le monde', () => {
    const r = refus([['a', 'c'], ['b', 'c'], ['d', 'c'], ['d', 'a'], ['d', 'b']]);
    expect(analyser(['a', 'b', 'c', 'd'], r)).toEqual({ sansPereNoel: ['c'], sansDestinataire: ['d'] });
  });
});
