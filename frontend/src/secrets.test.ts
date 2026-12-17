import { afterEach, describe, expect, it, vi } from 'vitest';
import { EVENEMENT_SECRET, retenirSecret, secretsTrouves, signalerSecret, taper } from './secrets';

describe('secrets', () => {
  afterEach(() => localStorage.clear());

  it('reconnaît les mots secrets tapés au clavier', () => {
    let tampon = '';
    let trouve = null;
    for (const touche of ['x', 'H', 'o', 'Shift', 'h', 'o', 'h', 'o']) {
      const r = taper(tampon, touche);
      tampon = r.tampon;
      trouve = r.secret ?? trouve;
    }
    expect(trouve).toBe('traineau');
    expect(tampon).toBe('');
    expect(taper('neig', 'e').secret).toBe('tempete');
    expect(taper('abcdefghi', 'z').tampon).toBe('defghiz');
  });

  it('retient chaque secret une seule fois', () => {
    expect(secretsTrouves()).toEqual([]);
    expect(retenirSecret('disco')).toBe(true);
    expect(retenirSecret('disco')).toBe(false);
    expect(secretsTrouves()).toEqual(['disco']);
    localStorage.setItem('lutin-code:secrets', '{"pas":"une liste"}');
    expect(secretsTrouves()).toEqual([]);
    localStorage.setItem('lutin-code:secrets', 'illisible');
    expect(secretsTrouves()).toEqual([]);
  });

  it('survit à un stockage indisponible et prévient le reste du site', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('plein');
    });
    expect(retenirSecret('lutin')).toBe(true);
    vi.restoreAllMocks();
    const ecouteur = vi.fn();
    window.addEventListener(EVENEMENT_SECRET, ecouteur);
    signalerSecret('papillote');
    expect((ecouteur.mock.calls[0][0] as CustomEvent).detail).toBe('papillote');
    window.removeEventListener(EVENEMENT_SECRET, ecouteur);
  });
});
