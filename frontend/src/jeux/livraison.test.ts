import { describe, expect, it } from 'vitest';
import { avancer, DUREE_LIVRAISON_S, lacher, nouvelleLivraison, TOLERANCE, verdictLivraison, X_TRAINEAU, type Livraison } from './livraison';

const alea = () => 0.5;

describe('Livraison express', () => {
  it('livre un cadeau lâché au-dessus d’une cheminée, et accélère', () => {
    let partie: Livraison = { ...nouvelleLivraison(), cheminees: [{ id: 0, x: X_TRAINEAU + 15 }] }; // elle arrive sous le traîneau pendant la chute
    partie = lacher(partie);
    expect(partie.cadeaux).toHaveLength(1);
    for (let i = 0; i < 20 && partie.livres === 0; i++) partie = avancer(partie, 0.05, alea);
    expect(partie.livres).toBe(1);
    expect(partie.dernier).toBe('livre');
    expect(partie.cheminees.some((c) => c.id === 0)).toBe(false);
  });

  it('compte un raté loin des cheminées et limite les cadeaux en l’air', () => {
    let partie: Livraison = { ...nouvelleLivraison(), cheminees: [{ id: 0, x: X_TRAINEAU + TOLERANCE + 40 }] };
    partie = lacher(lacher(lacher(partie)));
    expect(partie.cadeaux).toHaveLength(2);
    for (let i = 0; i < 20; i++) partie = avancer(partie, 0.05, alea);
    expect(partie.rates).toBe(2);
    expect(partie.dernier).toBe('rate');
  });

  it('fait défiler de nouvelles cheminées et s’arrête au bout du temps', () => {
    let partie = nouvelleLivraison();
    for (let i = 0; i < 200; i++) partie = avancer(partie, 0.1, alea);
    expect(partie.cheminees.length).toBeGreaterThan(0);
    expect(partie.prochainId).toBeGreaterThan(2);
    for (let i = 0; i < DUREE_LIVRAISON_S * 10; i++) partie = avancer(partie, 0.1, alea);
    expect(partie.reste).toBe(0);
    expect(avancer(partie, 1, alea)).toBe(partie);
    expect(lacher(partie)).toBe(partie);
  });

  it('juge la tournée', () => {
    expect(verdictLivraison(20)).toMatch(/légendaire/);
    expect(verdictLivraison(9)).toMatch(/Belle tournée/);
    expect(verdictLivraison(4)).toMatch(/neige/);
    expect(verdictLivraison(0)).toMatch(/pilote/);
  });
});
