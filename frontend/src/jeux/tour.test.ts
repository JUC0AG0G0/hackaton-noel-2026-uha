import { describe, expect, it } from 'vitest';
import { AMPLITUDE, glisser, hauteur, nouvelleTour, poser, TAILLE_DEPART, verdictTour, type Tour } from './tour';

describe('La tour de cadeaux', () => {
  it('fait glisser le paquet et rebondit aux bords', () => {
    let tour = nouvelleTour();
    tour = glisser(tour, 1);
    expect(tour.mobile.x).toBeCloseTo(-AMPLITUDE + tour.vitesse);
    tour = glisser(tour, 100);
    expect(tour.mobile.x).toBe(AMPLITUDE);
    expect(tour.sens).toBe(-1);
  });

  it('pose parfaitement, puis rogne ce qui dépasse, sur l’autre axe', () => {
    const centre: Tour = { ...nouvelleTour(), mobile: { x: 0.05, z: 0, largeur: TAILLE_DEPART, profondeur: TAILLE_DEPART } };
    let tour = poser(centre);
    expect(hauteur(tour)).toBe(1);
    expect(tour.parfaits).toBe(1);
    expect(tour.pile[1].largeur).toBe(TAILLE_DEPART);
    expect(tour.axe).toBe('z');
    tour = poser({ ...tour, mobile: { ...tour.mobile, z: 1 } });
    expect(tour.pile[2].profondeur).toBeCloseTo(TAILLE_DEPART - 1);
    expect(tour.pile[2].z).toBeCloseTo(0.5);
    expect(tour.axe).toBe('x');
  });

  it('s’arrête quand le paquet tombe à côté', () => {
    const rate = poser({ ...nouvelleTour(), mobile: { x: AMPLITUDE, z: 0, largeur: TAILLE_DEPART, profondeur: TAILLE_DEPART } });
    expect(rate.fini).toBe(true);
    expect(poser(rate)).toBe(rate);
    expect(glisser(rate, 1)).toBe(rate);
  });

  it('juge la hauteur', () => {
    expect(verdictTour(25)).toMatch(/sapin/);
    expect(verdictTour(12)).toMatch(/gratte-ciel/);
    expect(verdictTour(5)).toMatch(/penche/);
    expect(verdictTour(1)).toMatch(/recommence/);
  });
});
