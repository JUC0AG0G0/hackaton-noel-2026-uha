import { describe, expect, it } from 'vitest';
import {
  brouiller,
  chiffrerCesar,
  enMorse,
  masquer,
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
    expect(versPublique(ana)).toEqual({ type: 'anagramme', scenario: 'Le traîneau', question: 'Qui ?', choix: null, lettres: ana.lettres, code: null });
    const { code: _code, ...ancienne } = ana;
    expect(versPublique(ancienne as typeof ana).code).toBeNull();
    expect(preparerEnigme(base, alea).sel).toHaveLength(32);
  });

  it('calcule côté serveur le texte à décoder des nouvelles formes', () => {
    expect(chiffrerCesar('Père Noël', 3)).toBe('SHUH QRHO');
    expect(chiffrerCesar('xyz', 3)).toBe('ABC');
    expect(enMorse('Sos 24')).toBe('... --- ... / ..--- ....-');
    expect(masquer('Traîneau')).toBe('T _ _ _ _ _ _ U');
    const cesar = preparerEnigme({ ...base, type: 'cesar', solution: 'Joyeux Noël', decalage: 1 }, alea, 's');
    expect(cesar.code).toBe('KPZFVY OPFM');
    expect(verifierReponse('joyeux noel', cesar)).toBe(true);
    expect(preparerEnigme({ ...base, type: 'morse', solution: 'Neige' }, alea, 's').code).toBe('-. . .. --. .');
    expect(preparerEnigme({ ...base, type: 'mot-mystere', solution: 'Sapin' }, alea, 's').code).toBe('S _ _ _ N');
    expect(preparerEnigme({ ...base, type: 'rebus', question: '🎅🛷' }, alea, 's').code).toBeNull();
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
    [{ type: 'mot-mystere', solution: 'sac' }, 'Le mot mystère est un seul mot de 4 à 20 lettres'],
    [{ type: 'mot-mystere', solution: 'Guirlande' }, null],
    [{ type: 'cesar', solution: 'code 42', decalage: 3 }, 'Le message codé contient 3 à 60 lettres, sans chiffres'],
    [{ type: 'cesar', solution: 'joyeux noel' }, 'Le décalage du code de César va de 1 à 25'],
    [{ type: 'cesar', solution: 'joyeux noel', decalage: 26 }, 'Le décalage du code de César va de 1 à 25'],
    [{ type: 'cesar', solution: 'joyeux noel', decalage: 3 }, null],
    [{ type: 'morse', solution: 'un message bien trop long pour du morse' }, 'Le message en morse fait au plus 30 lettres ou chiffres'],
    [{ type: 'morse', solution: 'SOS 2026' }, null],
    [{ type: 'rebus', question: '🌲⭐', solution: 'sapin étoilé' }, null],
  ])('valide la saisie %o', (modif, attendu) => {
    expect(erreurSaisie({ ...base, ...modif })).toBe(attendu);
  });
});
