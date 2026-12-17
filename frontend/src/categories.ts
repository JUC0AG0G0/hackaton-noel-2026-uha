import type { Moi } from './api';

export type Categorie = Moi['famille']['categorie'];

/** Types de groupes proposés à la création (un Secret Santa ne se fait pas qu'en famille). */
export const CATEGORIES: { valeur: Categorie; libelle: string; emoji: string }[] = [
  { valeur: 'famille', libelle: 'Famille', emoji: '👨‍👩‍👧‍👦' },
  { valeur: 'amis', libelle: 'Amis', emoji: '🥂' },
  { valeur: 'travail', libelle: 'Travail', emoji: '💼' },
  { valeur: 'ecole', libelle: 'École', emoji: '🎓' },
  { valeur: 'association', libelle: 'Association', emoji: '🤝' },
  { valeur: 'autre', libelle: 'Autre', emoji: '✨' },
];

export function emojiDe(categorie: Categorie | undefined): string {
  return CATEGORIES.find((c) => c.valeur === categorie)?.emoji ?? '🎄';
}

/** « le 24 décembre 2026 » si une date est fixée, sinon rien. */
export function texteDate(date: string | null): string {
  return date ? ` le ${new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { dateStyle: 'long' })}` : '';
}
