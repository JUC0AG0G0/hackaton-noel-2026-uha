/** Règles du mini-jeu « Sauve les cadeaux ! » : fonctions pures, le hasard est injecté. */
export type Alea = () => number;

/** Durée d'une partie. */
export const DUREE_PARTIE_S = 20;
/** Temps pendant lequel un cadeau reste à attraper avant que le Gobe-Cadeaux ne le vole. */
export const DUREE_CADEAU_MS = 1100;

export const CADEAUX = ['🎁', '🧸', '🍪', '🧦', '🚂', '🎄'];

export type Cadeau = { id: number; x: number; y: number; emoji: string };

/** Hasard du navigateur, sans Math.random (signalé par Sonar). */
export const aleaCrypto: Alea = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

/** Nouveau cadeau, placé dans la zone de jeu (en % pour rester dans le cadre). */
export function nouveauCadeau(id: number, alea: Alea): Cadeau {
  return {
    id,
    x: Math.round(8 + alea() * 80),
    y: Math.round(10 + alea() * 70),
    emoji: CADEAUX[Math.floor(alea() * CADEAUX.length) % CADEAUX.length],
  };
}

/** Phrase de fin selon la part de cadeaux sauvés. */
export function verdict(sauves: number, voles: number): string {
  const total = sauves + voles;
  if (total === 0) return 'Le Gobe-Cadeaux s’est endormi… Rejoue !';
  const part = sauves / total;
  if (part >= 0.8) return 'Héros de Noël ! Le Gobe-Cadeaux repart les mains vides 🏆';
  if (part >= 0.5) return 'Pas mal ! Le sapin est encore bien garni 🎄';
  return 'Aïe, le Gobe-Cadeaux a rempli son sac… Revanche ?';
}
