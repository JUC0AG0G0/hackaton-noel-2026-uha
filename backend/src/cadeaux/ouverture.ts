/**
 * Moment où les cadeaux dématérialisés peuvent être déballés : le 25 décembre à minuit (heure de Paris)
 * par défaut, ou la date choisie par l'organisateur.
 */
export function noelSuivant(maintenant = new Date()): Date {
  const annee = maintenant.getUTCFullYear();
  const noel = new Date(`${annee}-12-25T00:00:00+01:00`);
  // Jusqu'au soir du 25, on vise le Noël de l'année ; ensuite, celui de l'an prochain.
  const finDeNoel = new Date(`${annee}-12-26T00:00:00+01:00`);
  return maintenant < finDeNoel ? noel : new Date(`${annee + 1}-12-25T00:00:00+01:00`);
}

export function dateOuverture(famille: { ouvertureLe: Date | null }, maintenant = new Date()): Date {
  return famille.ouvertureLe ?? noelSuivant(maintenant);
}

export function estOuvert(famille: { ouvertureLe: Date | null }, maintenant = new Date()): boolean {
  return maintenant >= dateOuverture(famille, maintenant);
}
