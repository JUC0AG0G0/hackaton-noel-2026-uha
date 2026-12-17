// Infos affichées dans les pages légales et sur la page « À propos ».
export const legalInfo = {
  siteName: 'Super Secret Santa',
  /** Événement et formation dans le cadre desquels le site a été créé. */
  contexte: 'hackathon de Noël 2026 de la formation UHA 4.0 (Université de Haute-Alsace, Mulhouse)',

  // Éditeur du site
  publisherName: 'Jules Corneille, pour l’équipe du hackathon',
  publisherEmail: 'jules.corneill3@gmail.com',

  // Hébergeur : serveur utilisé pour la démonstration (à ajuster si le site est déplacé)
  hostName: 'Université de Haute-Alsace, serveur de la formation UHA 4.0',
  hostAddress: '2 rue des Frères Lumière, 68093 Mulhouse Cedex, France',

  // Dépôt GitHub (propriétaire/nom)
  repo: 'JUC0AG0G0/hackaton-noel-2026-uha',
};

/** Adresse du site, lue au moment de l'affichage (dev, démo ou prod). */
export function adresseDuSite(): string {
  return typeof window === 'undefined' ? '' : window.location.origin;
}
