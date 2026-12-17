import { createHash, randomBytes } from 'crypto';

/** Nouveau jeton de lien personnel (256 bits, utilisable dans une URL). */
export function nouveauJeton(): string {
  return randomBytes(32).toString('base64url');
}

export function hacherJeton(jeton: string): string {
  return createHash('sha256').update(jeton).digest('hex');
}

/** Extrait le jeton d'un en-tête « Authorization: Bearer … ». */
export function jetonDepuisEntete(entete: string | undefined): string | null {
  const correspondance = /^Bearer\s+(\S+)$/i.exec(entete ?? '');
  return correspondance ? correspondance[1] : null;
}
