/**
 * Hasard « figé » : un nombre entre 0 et 1 qui dépend seulement de (i, graine). Les flocons et les
 * cadeaux sont ainsi éparpillés sans alignement visible, mais identiques d'un affichage à l'autre.
 */
export function hasard(i: number, graine = 0): number {
  let x = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(graine + 7, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
  return ((x ^ (x >>> 15)) >>> 0) / 2 ** 32;
}
