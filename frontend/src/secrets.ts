/**
 * Secrets cachés du site (pas d'« œuf » : le sujet demande des surprises sans le nom d'une autre fête).
 * Chaque secret trouvé est retenu sur l'appareil, pour afficher « 3/12 ».
 */
export const SECRETS = {
  papillote: 'La papillote du père Noël',
  'gobe-cadeaux': 'Le Gobe-Cadeaux démasqué',
  traineau: 'Le traîneau pressé',
  tempete: 'La tempête de neige',
  cadeaux: 'La pluie de cadeaux',
  disco: 'La guirlande disco',
  lutin: 'Le lutin danseur',
  ampoules: 'L’ampoule capricieuse',
  onglet: 'Les lutins qui s’ennuient',
  musique: 'Le mode fête',
  livraison: 'La livraison express',
  tour: 'La tour de cadeaux',
} as const;

export type Secret = keyof typeof SECRETS;

/** Pour la page « Mes secrets » : comment on le déclenche (dévoilé une fois trouvé) et un indice sinon. */
export const DETAILS_SECRETS: Record<Secret, { comment: string; indice: string }> = {
  papillote: { comment: 'Le code ↑ ↑ ↓ ↓ ← → ← → B A au clavier.', indice: 'Un vieux code de jeu vidéo, avec les flèches…' },
  'gobe-cadeaux': { comment: 'Cliquer sur le Gobe-Cadeaux qui tombe avec la neige.', indice: 'Une boule de poils verte passe parfois parmi les flocons.' },
  traineau: { comment: 'Taper « hohoho ».', indice: 'Ce que dit le père Noël quand il rit.' },
  tempete: { comment: 'Taper « neige » (encore et encore, ça empire).', indice: 'Ce qui tombe du ciel en hiver.' },
  cadeaux: { comment: 'Taper « cadeau » (encore et encore, ça empire).', indice: 'Ce qu’on trouve sous le sapin.' },
  disco: { comment: 'Taper « disco » (encore et encore, ça empire).', indice: 'Une boule à facettes, des paillettes…' },
  lutin: { comment: 'Taper « lutin ».', indice: 'Le nom du site en contient un.' },
  ampoules: { comment: 'Cliquer cinq fois vite sur la guirlande.', indice: 'La guirlande n’aime pas qu’on la tripote.' },
  onglet: { comment: 'Partir sur un autre onglet, puis revenir.', indice: 'Les lutins n’aiment pas qu’on les quitte.' },
  musique: { comment: 'Taper « musique ».', indice: 'Ce qui fait danser les sapins.' },
  livraison: { comment: 'Attraper le père Noël du traîneau (après « hohoho »).', indice: 'Le père Noël qui passe en traîneau se laisse attraper.' },
  tour: { comment: 'Attraper le lutin qui danse (après « lutin »).', indice: 'Le lutin danseur cache un jeu en 3D.' },
};

/** Mots à taper n'importe où sur le site (hors champs de saisie). */
export const MOTS_SECRETS: Record<string, Secret> = {
  hohoho: 'traineau',
  neige: 'tempete',
  cadeau: 'cadeaux',
  disco: 'disco',
  lutin: 'lutin',
  musique: 'musique',
};

const LONGUEUR_MAX = Math.max(...Object.keys(MOTS_SECRETS).map((m) => m.length));

/** Ajoute une touche au tampon ; renvoie le secret quand un mot secret vient d'être tapé. */
export function taper(tampon: string, touche: string): { tampon: string; secret: Secret | null } {
  if (touche.length !== 1) return { tampon, secret: null };
  const suite = (tampon + touche.toLowerCase()).slice(-LONGUEUR_MAX);
  const mot = Object.keys(MOTS_SECRETS).find((m) => suite.endsWith(m));
  return mot ? { tampon: '', secret: MOTS_SECRETS[mot] } : { tampon: suite, secret: null };
}

const CLE = 'lutin-code:secrets';
export const EVENEMENT_SECRET = 'lutin:secret';

export function secretsTrouves(): Secret[] {
  try {
    const liste = JSON.parse(localStorage.getItem(CLE) ?? '[]') as unknown;
    return Array.isArray(liste) ? liste.filter((s): s is Secret => typeof s === 'string' && s in SECRETS) : [];
  } catch {
    return [];
  }
}

/** Retient le secret ; renvoie true s'il est nouveau. */
export function retenirSecret(secret: Secret): boolean {
  const trouves = secretsTrouves();
  if (trouves.includes(secret)) return false;
  try {
    localStorage.setItem(CLE, JSON.stringify([...trouves, secret]));
  } catch {
    // stockage indisponible : le secret s'affiche quand même
  }
  return true;
}

/** Signale un secret trouvé ailleurs dans le site (mini-jeu, code secret…). */
export function signalerSecret(secret: Secret): void {
  window.dispatchEvent(new CustomEvent<Secret>(EVENEMENT_SECRET, { detail: secret }));
}
