/**
 * Calculs de l'aperçu de l'énigme, côté auteur (c'est son énigme : il connaît déjà la solution).
 * Le serveur refait ces calculs à l'enregistrement ; le destinataire ne reçoit jamais la solution.
 */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Mélange stable pour l'aperçu : lettres de rang pair, puis impair, à l'envers. */
export function melangeApercu(mot: string): string {
  const lettres = [...normaliser(mot).replace(/ /g, '')];
  const melange = [...lettres.filter((_, i) => i % 2 === 1), ...lettres.filter((_, i) => i % 2 === 0)].reverse();
  return melange.join('') === lettres.join('') ? [...lettres].reverse().join('') : melange.join('');
}

export function chiffrerCesar(texte: string, decalage: number): string {
  return normaliser(texte).replace(/[A-Z]/g, (l) => String.fromCharCode((((l.charCodeAt(0) - 65 + decalage) % 26) + 26) % 26 + 65));
}

export function masquer(mot: string): string {
  const lettres = [...normaliser(mot).replace(/ /g, '')];
  return lettres.map((l, i) => (i === 0 || i === lettres.length - 1 ? l : '_')).join(' ');
}
