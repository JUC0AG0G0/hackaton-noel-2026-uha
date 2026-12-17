import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import type { Alea } from '../tirage/tirage';
import { melanger } from '../tirage/tirage';

/** Les formes d'énigmes proposées aux pères Noël. */
export const TYPES_ENIGME = ['devinette', 'qcm', 'anagramme', 'cadenas', 'cesar', 'morse', 'rebus', 'mot-mystere'] as const;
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
  /** Décalage du code de César (1 à 25). */
  decalage?: number;
};

/** Partie montrée au joueur : jamais la solution. */
export type EnigmePublique = {
  type: TypeEnigme;
  scenario: string;
  question: string;
  choix: string[] | null;
  lettres: string | null;
  /** Texte à décoder, calculé côté serveur : message chiffré, morse ou mot à trous. */
  code: string | null;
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

/** Lettres seules, en majuscules et sans accents (espaces gardés entre les mots). */
function enCapitales(texte: string): string {
  return normaliser(texte).toUpperCase();
}

/** Code de César : chaque lettre avance de `decalage` rangs dans l'alphabet. */
export function chiffrerCesar(texte: string, decalage: number): string {
  return enCapitales(texte).replace(/[A-Z]/g, (l) => String.fromCharCode(((l.charCodeAt(0) - 65 + decalage) % 26 + 26) % 26 + 65));
}

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};

/** Morse : lettres séparées par une espace, mots par « / ». */
export function enMorse(texte: string): string {
  return enCapitales(texte)
    .split(' ')
    .map((mot) => [...mot].map((c) => MORSE[c]).join(' '))
    .join(' / ');
}

/** Mot mystère : seules la première et la dernière lettre sont montrées. */
export function masquer(mot: string): string {
  const lettres = [...enCapitales(mot).replace(/ /g, '')];
  return lettres.map((l, i) => (i === 0 || i === lettres.length - 1 ? l : '_')).join(' ');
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
    case 'mot-mystere':
      return /^[a-z]{4,20}$/.test(solution) ? null : 'Le mot mystère est un seul mot de 4 à 20 lettres';
    case 'cesar': {
      if (!/^[a-z ]{3,60}$/.test(solution)) return 'Le message codé contient 3 à 60 lettres, sans chiffres';
      const d = saisie.decalage;
      return Number.isInteger(d) && d! >= 1 && d! <= 25 ? null : 'Le décalage du code de César va de 1 à 25';
    }
    case 'morse':
      return /^[a-z0-9 ]{1,30}$/.test(solution) ? null : 'Le message en morse fait au plus 30 lettres ou chiffres';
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
    code: codeDe(saisie),
    indice: saisie.indice?.trim() || null,
    sel,
    empreinte: empreinte(solution, sel),
  };
}

function codeDe(saisie: SaisieEnigme): string | null {
  switch (saisie.type) {
    case 'cesar':
      return chiffrerCesar(saisie.solution, saisie.decalage!);
    case 'morse':
      return enMorse(saisie.solution);
    case 'mot-mystere':
      return masquer(saisie.solution);
    default:
      return null;
  }
}

export function versPublique(enigme: EnigmeStockee): EnigmePublique {
  const { type, scenario, question, choix, lettres } = enigme;
  // `code` absent des énigmes enregistrées avant l'ajout des nouvelles formes
  return { type, scenario, question, choix, lettres, code: enigme.code ?? null };
}
