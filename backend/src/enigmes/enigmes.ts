import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import type { Alea } from '../tirage/tirage';
import { melanger } from '../tirage/tirage';

/** Les formes d'énigmes proposées aux pères Noël. */
export const TYPES_ENIGME = ['devinette', 'qcm', 'anagramme', 'cadenas'] as const;
export type TypeEnigme = (typeof TYPES_ENIGME)[number];

/** Nombre de mauvaises réponses avant d'afficher l'indice. */
export const SEUIL_INDICE = 3;

/** Ce que le père Noël saisit. */
export type SaisieEnigme = {
  type: TypeEnigme;
  scenario: string;
  question: string;
  solution: string;
  choix?: string[];
  indice?: string;
};

/** Partie montrée au joueur : jamais la solution. */
export type EnigmePublique = {
  type: TypeEnigme;
  scenario: string;
  question: string;
  choix: string[] | null;
  lettres: string | null;
};

/** Ce qui est stocké en base : la solution n'y est qu'en empreinte salée. */
export type EnigmeStockee = EnigmePublique & {
  indice: string | null;
  sel: string;
  empreinte: string;
};

/** Minuscules, sans accents, sans ponctuation, espaces réduits. */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function empreinte(solution: string, sel: string): string {
  return createHash('sha256').update(`${sel}:${normaliser(solution)}`).digest('hex');
}

export function verifierReponse(reponse: string, enigme: Pick<EnigmeStockee, 'sel' | 'empreinte'>): boolean {
  const a = Buffer.from(empreinte(reponse, enigme.sel), 'hex');
  const b = Buffer.from(enigme.empreinte, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Mélange les lettres d'un mot en évitant de rendre le mot lui-même. */
export function brouiller(mot: string, alea: Alea): string {
  const lettres = [...normaliser(mot).replace(/ /g, '').toUpperCase()];
  for (let essai = 0; essai < 10; essai++) {
    const resultat = melanger(lettres, alea).join('');
    if (resultat !== lettres.join('')) return resultat;
  }
  return [...lettres].reverse().join('');
}

/** Message d'erreur si la saisie est incohérente pour son type, sinon null. */
export function erreurSaisie(saisie: SaisieEnigme): string | null {
  const solution = normaliser(saisie.solution);
  if (!solution) return 'La solution est vide';
  switch (saisie.type) {
    case 'qcm': {
      const choix = saisie.choix ?? [];
      if (choix.length < 2 || choix.length > 6) return 'Un QCM a entre 2 et 6 choix';
      if (choix.some((c) => !c.trim())) return 'Un choix du QCM est vide';
      const index = Number(saisie.solution);
      return Number.isInteger(index) && index >= 0 && index < choix.length ? null : 'La bonne réponse doit être un des choix';
    }
    case 'cadenas':
      return /^\d{3,6}$/.test(saisie.solution.trim()) ? null : 'Le code du cadenas fait 3 à 6 chiffres';
    case 'anagramme':
      return /^[a-z]{3,20}$/.test(solution) ? null : 'L’anagramme porte sur un seul mot de 3 à 20 lettres';
    default:
      return null;
  }
}

/** Transforme la saisie en énigme stockable (solution remplacée par son empreinte). */
export function preparerEnigme(saisie: SaisieEnigme, alea: Alea, sel = randomBytes(16).toString('hex')): EnigmeStockee {
  const solution = saisie.type === 'qcm' ? String(Number(saisie.solution)) : saisie.solution;
  return {
    type: saisie.type,
    scenario: saisie.scenario.trim(),
    question: saisie.question.trim(),
    choix: saisie.type === 'qcm' ? (saisie.choix ?? []).map((c) => c.trim()) : null,
    lettres: saisie.type === 'anagramme' ? brouiller(saisie.solution, alea) : null,
    indice: saisie.indice?.trim() || null,
    sel,
    empreinte: empreinte(solution, sel),
  };
}

export function versPublique(enigme: EnigmeStockee): EnigmePublique {
  const { type, scenario, question, choix, lettres } = enigme;
  return { type, scenario, question, choix, lettres };
}
