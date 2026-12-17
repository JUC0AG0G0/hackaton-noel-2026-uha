/**
 * « La tour de cadeaux » : un paquet glisse au-dessus de la pile, on le pose au bon moment ;
 * ce qui dépasse tombe. Logique pure (unités de la scène 3D), testable sans WebGL.
 */
export const TAILLE_DEPART = 3;
export const AMPLITUDE = 4.5;
export const VITESSE_DEPART = 2.2; // unités par seconde

export type Paquet = { x: number; z: number; largeur: number; profondeur: number };

export type Tour = {
  pile: Paquet[];
  /** Le paquet qui glisse, et l'axe sur lequel il glisse. */
  mobile: Paquet;
  axe: 'x' | 'z';
  sens: 1 | -1;
  vitesse: number;
  fini: boolean;
  /** Pose parfaite (à un cheveu près) : bonus. */
  parfaits: number;
};

export function nouvelleTour(): Tour {
  const base = { x: 0, z: 0, largeur: TAILLE_DEPART, profondeur: TAILLE_DEPART };
  return { pile: [base], mobile: { ...base, x: -AMPLITUDE }, axe: 'x', sens: 1, vitesse: VITESSE_DEPART, fini: false, parfaits: 0 };
}

export const hauteur = (tour: Tour) => tour.pile.length - 1;

/** Le paquet mobile fait des allers-retours au-dessus de la pile. */
export function glisser(tour: Tour, dt: number): Tour {
  if (tour.fini) return tour;
  let position = tour.mobile[tour.axe] + tour.sens * tour.vitesse * dt;
  let sens = tour.sens;
  if (Math.abs(position) > AMPLITUDE) {
    position = Math.sign(position) * AMPLITUDE;
    sens = (-sens) as 1 | -1;
  }
  return { ...tour, mobile: { ...tour.mobile, [tour.axe]: position }, sens };
}

/** Pose le paquet : on garde la partie qui chevauche le sommet de la pile. */
export function poser(tour: Tour): Tour {
  if (tour.fini) return tour;
  const sommet = tour.pile[tour.pile.length - 1];
  const axe = tour.axe;
  const taille = axe === 'x' ? 'largeur' : 'profondeur';
  let decalage = tour.mobile[axe] - sommet[axe];
  const parfait = Math.abs(decalage) < 0.12;
  if (parfait) decalage = 0;
  const reste = sommet[taille] - Math.abs(decalage);
  if (reste <= 0) return { ...tour, fini: true };
  const pose: Paquet = { ...tour.mobile, [taille]: reste, [axe]: sommet[axe] + decalage / 2 };
  const prochainAxe = axe === 'x' ? 'z' : 'x';
  const mobile: Paquet = { ...pose, [prochainAxe]: -AMPLITUDE };
  return {
    ...tour,
    pile: [...tour.pile, pose],
    mobile,
    axe: prochainAxe,
    sens: 1,
    vitesse: tour.vitesse + 0.15,
    parfaits: tour.parfaits + (parfait ? 1 : 0),
  };
}

export function verdictTour(etages: number): string {
  if (etages >= 20) return 'Une tour digne du sapin de la place du village !';
  if (etages >= 10) return 'Joli gratte-ciel de paquets, les lutins applaudissent.';
  if (etages >= 4) return 'Ça penche un peu, mais ça tient.';
  return 'Les paquets ont roulé sous le sapin… on recommence ?';
}
