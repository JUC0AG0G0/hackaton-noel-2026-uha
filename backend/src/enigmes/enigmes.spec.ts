import { describe, expect, it } from 'vitest';
import {
  brouiller,
  empreinte,
  erreurSaisie,
  normaliser,
  preparerEnigme,
  verifierReponse,
  versPublique,
  type SaisieEnigme,
} from './enigmes';

const alea = (max: number) => (max > 1 ? 1 : 0);
const base: SaisieEnigme = { type: 'devinette', scenario: ' Le traîneau ', question: 'Qui ?', solution: 'Rudolph' };

describe('énigmes', () => {
  it('normalise accents, casse, ponctuation et espaces', () => {
    expect(normaliser('  Père-Noël  !! ')).toBe('pere noel');
  });

  it('compare une réponse à l’empreinte sans connaître la solution', () => {
    const enigme = preparerEnigme(base, alea, 'sel');
    expect(enigme.empreinte).toBe(empreinte('rudolph', 'sel'));
    expect(JSON.stringify(enigme)).not.toContain('Rudolph');
    expect(verifierReponse('RUDOLPH ', enigme)).toBe(true);
    expect(verifierReponse('Comète', enigme)).toBe(false);
    expect(verifierReponse('x', { sel: 'sel', empreinte: 'ab' })).toBe(false);
  });

  it('prépare un QCM, une anagramme et garde l’indice', () => {
    const qcm = preparerEnigme({ ...base, type: 'qcm', choix: [' a ', 'b'], solution: '1', indice: ' b ' }, alea, 's');
    expect(qcm.choix).toEqual(['a', 'b']);
    expect(qcm.indice).toBe('b');
    expect(verifierReponse('1', qcm)).toBe(true);
    const ana = preparerEnigme({ ...base, type: 'anagramme', solution: 'Sapin' }, alea, 's');
    expect(ana.lettres).toHaveLength(5);
    expect(ana.lettres).not.toBe('SAPIN');
    expect(versPublique(ana)).toEqual({ type: 'anagramme', scenario: 'Le traîneau', question: 'Qui ?', choix: null, lettres: ana.lettres });
    expect(preparerEnigme(base, alea).sel).toHaveLength(32);
  });

  it('brouille même un mot aux lettres identiques sans boucler', () => {
    expect(brouiller('aaa', alea)).toBe('AAA');
    expect(brouiller('ab', () => 0)).toBe('BA');
  });

  it.each<[Partial<SaisieEnigme>, string | null]>([
    [{}, null],
    [{ solution: ' !! ' }, 'La solution est vide'],
    [{ type: 'qcm', choix: ['a'], solution: '0' }, 'Un QCM a entre 2 et 6 choix'],
    [{ type: 'qcm', solution: '0' }, 'Un QCM a entre 2 et 6 choix'],
    [{ type: 'qcm', choix: ['a', ' '], solution: '0' }, 'Un choix du QCM est vide'],
    [{ type: 'qcm', choix: ['a', 'b'], solution: '2' }, 'La bonne réponse doit être un des choix'],
    [{ type: 'qcm', choix: ['a', 'b'], solution: '1' }, null],
    [{ type: 'cadenas', solution: '12' }, 'Le code du cadenas fait 3 à 6 chiffres'],
    [{ type: 'cadenas', solution: '2512' }, null],
    [{ type: 'anagramme', solution: 'deux mots' }, 'L’anagramme porte sur un seul mot de 3 à 20 lettres'],
    [{ type: 'anagramme', solution: 'Étoile' }, null],
  ])('valide la saisie %o', (modif, attendu) => {
    expect(erreurSaisie({ ...base, ...modif })).toBe(attendu);
  });
});
