/** Types de groupes : un Secret Santa ne se fait pas qu'en famille. */
export const CATEGORIES = ['famille', 'amis', 'travail', 'ecole', 'association', 'autre'] as const;
export type Categorie = (typeof CATEGORIES)[number];

/** Sans date de fête, le groupe est supprimé ce nombre de jours après sa création. */
export const JOURS_SANS_DATE = 60;
