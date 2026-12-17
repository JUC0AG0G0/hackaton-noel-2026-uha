/**
 * « Livraison express » : le traîneau survole les toits, il faut lâcher chaque cadeau pile dans une cheminée.
 * Logique pure (positions en % de la largeur et de la hauteur de la scène), testable sans navigateur.
 */
export const DUREE_LIVRAISON_S = 30;
/** Position horizontale du traîneau (fixe) : ce sont les toits qui défilent. */
export const X_TRAINEAU = 22;
export const VITESSE_TOITS = 18; // % par seconde
export const VITESSE_CHUTE = 120; // % par seconde
export const TOLERANCE = 6; // demi-largeur d'une cheminée, en %

export type Livraison = {
  reste: number;
  cheminees: { id: number; x: number }[];
  cadeaux: { id: number; y: number }[];
  livres: number;
  rates: number;
  prochainId: number;
  /** Distance avant la prochaine cheminée. */
  ecart: number;
  /** Dernier résultat, pour l'animation (« Livré ! » / « Raté »). */
  dernier: 'livre' | 'rate' | null;
};

export type Alea = () => number;

export function nouvelleLivraison(): Livraison {
  return { reste: DUREE_LIVRAISON_S, cheminees: [{ id: 0, x: 70 }], cadeaux: [], livres: 0, rates: 0, prochainId: 1, ecart: 30, dernier: null };
}

/** Lâche un cadeau depuis le traîneau (deux au plus en l'air). */
export function lacher(etat: Livraison): Livraison {
  if (etat.reste <= 0 || etat.cadeaux.length >= 2) return etat;
  return { ...etat, cadeaux: [...etat.cadeaux, { id: etat.prochainId, y: 0 }], prochainId: etat.prochainId + 1 };
}

/** Fait avancer la partie de dt secondes. */
export function avancer(etat: Livraison, dt: number, alea: Alea): Livraison {
  if (etat.reste <= 0) return etat;
  const pas = VITESSE_TOITS * dt * (1 + etat.livres * 0.05); // ça accélère à chaque livraison
  let cheminees = etat.cheminees.map((c) => ({ ...c, x: c.x - pas })).filter((c) => c.x > -10);
  let { ecart, prochainId, livres, rates } = etat;
  let dernier = etat.dernier;
  ecart -= pas;
  if (ecart <= 0) {
    cheminees = [...cheminees, { id: prochainId++, x: 110 }];
    ecart = 25 + alea() * 30;
  }
  const cadeaux: Livraison['cadeaux'] = [];
  for (const cadeau of etat.cadeaux) {
    const y = cadeau.y + VITESSE_CHUTE * dt;
    if (y < 100) {
      cadeaux.push({ ...cadeau, y });
      continue;
    }
    const cible = cheminees.find((c) => Math.abs(c.x - X_TRAINEAU) <= TOLERANCE);
    if (cible) {
      livres++;
      dernier = 'livre';
      cheminees = cheminees.filter((c) => c.id !== cible.id);
    } else {
      rates++;
      dernier = 'rate';
    }
  }
  return { ...etat, reste: Math.max(0, etat.reste - dt), cheminees, cadeaux, livres, rates, prochainId, ecart, dernier };
}

export function verdictLivraison(livres: number): string {
  if (livres >= 15) return 'Livreur légendaire : le père Noël veut t’embaucher !';
  if (livres >= 8) return 'Belle tournée, les cheminées te remercient.';
  if (livres >= 3) return 'Quelques cadeaux ont fini dans la neige… mais c’est l’intention qui compte.';
  return 'Les rennes demandent un nouveau pilote.';
}
