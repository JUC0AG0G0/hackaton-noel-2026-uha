import { describe, expect, it } from 'vitest';
import { chiffrerCesar, masquer, melangeApercu, normaliser } from './apercu';

describe('aperçu de l’énigme', () => {
  it('reproduit les calculs du serveur', () => {
    expect(normaliser(' Bûche ! ')).toBe('BUCHE');
    expect(chiffrerCesar('xyz', 3)).toBe('ABC');
    expect(masquer('Sapin')).toBe('S _ _ _ N');
  });

  it('mélange les lettres sans rendre le mot lui-même', () => {
    expect(melangeApercu('Etoile')).not.toBe('ETOILE');
    expect([...melangeApercu('Etoile')].sort().join('')).toBe('EEILOT');
    expect(melangeApercu('ab')).toBe('BA');
    expect(melangeApercu('aa')).toBe('AA');
  });
});
