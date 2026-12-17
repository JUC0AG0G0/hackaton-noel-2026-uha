import { lireJeton } from './session';

export type TypeEnigme = 'devinette' | 'qcm' | 'anagramme' | 'cadenas' | 'cesar' | 'morse' | 'rebus' | 'mot-mystere';

export type EnigmePublique = {
  type: TypeEnigme;
  scenario: string;
  question: string;
  choix: string[] | null;
  lettres: string | null;
  /** Texte à décoder calculé par le serveur (César, morse, mot mystère). */
  code: string | null;
  indice: string | null;
};

export type Moi = {
  membre: {
    id: string;
    prenom: string;
    estAdmin: boolean;
    interets: string[];
    refus: string[];
    enigme: EnigmePublique | null;
    email: string | null;
  };
  famille: {
    id: string;
    nom: string;
    evenement: string;
    dateEvenement: string | null;
    statut: 'inscriptions' | 'tiree';
  };
  autres: { id: string; prenom: string }[];
  interetsPossibles: string[];
  enigmeAResoudre: (EnigmePublique & { tentatives: number; resolue: boolean }) | null;
  destinataire: null | { verrouille: true } | { verrouille: false; prenom: string; interets: string[] };
};

export type EtatFamille = {
  codeInvitation: string;
  slackConnecte: boolean;
  membres: { id: string; prenom: string; estAdmin: boolean; pret: boolean; aDecouvert: boolean; joignable: boolean }[];
  sansPereNoel: string[];
  sansDestinataire: string[];
  peutTirer: boolean;
  raison: string | null;
};

export type SaisieEnigme = {
  type: TypeEnigme;
  scenario: string;
  question: string;
  solution: string;
  choix?: string[];
  indice?: string;
  decalage?: number;
};

export type ResultatReponse = { correct: boolean; tentatives: number; indice: string | null };

export class ErreurApi extends Error {
  constructor(
    message: string,
    readonly statut: number,
  ) {
    super(message);
  }
}

async function appeler<T>(methode: string, chemin: string, corps?: unknown, jeton = lireJeton()): Promise<T> {
  const reponse = await fetch(`/api${chemin}`, {
    method: methode,
    headers: {
      ...(corps === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}),
    },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  });
  if (!reponse.ok) {
    const erreur = (await reponse.json().catch(() => null)) as { message?: string; details?: string[] } | null;
    const message = erreur?.details?.length ? erreur.details.join(' · ') : erreur?.message;
    throw new ErreurApi(message ?? 'Le serveur ne répond pas', reponse.status);
  }
  return (reponse.status === 204 ? undefined : await reponse.json()) as T;
}

export const api = {
  creerFamille: (corps: { nom: string; evenement: string; dateEvenement?: string; prenom: string }) =>
    appeler<{ jeton: string; familleId: string }>('POST', '/familles', corps),
  infosInvitation: (code: string) =>
    appeler<Pick<Moi['famille'], 'nom' | 'evenement' | 'dateEvenement'> & { ouverte: boolean }>('GET', `/invitations/${encodeURIComponent(code)}`, undefined, null),
  rejoindre: (code: string, prenom: string) =>
    appeler<{ jeton: string }>('POST', `/invitations/${encodeURIComponent(code)}`, { prenom }, null),
  changerLienFamille: () => appeler<{ codeInvitation: string }>('POST', '/famille/invitation'),
  moi: () => appeler<Moi>('GET', '/moi'),
  majContact: (email: string | null) => appeler<void>('PUT', '/moi/contact', { email }),
  clePush: () => appeler<{ cle: string | null }>('GET', '/push/cle', undefined, null),
  abonnerPush: (abonnement: PushSubscriptionJSON) => appeler<void>('POST', '/moi/push', abonnement),
  desabonnerPush: (endpoint: string) => appeler<void>('DELETE', '/moi/push', { endpoint }),
  majSlack: (webhook: string | null) => appeler<void>('PUT', '/famille/slack', { webhook }),
  relancer: () => appeler<{ relances: number }>('POST', '/famille/relance'),
  majPreferences: (corps: { refus: string[]; interets: string[] }) => appeler<void>('PUT', '/moi/preferences', corps),
  majEnigme: (corps: SaisieEnigme) => appeler<void>('PUT', '/moi/enigme', corps),
  repondre: (reponse: string) => appeler<ResultatReponse>('POST', '/moi/reponse', { reponse }),
  ajouterMembre: (prenom: string) => appeler<{ id: string; prenom: string; jeton: string }>('POST', '/famille/membres', { prenom }),
  retirerMembre: (id: string) => appeler<void>('DELETE', `/famille/membres/${encodeURIComponent(id)}`),
  nouveauLien: (id: string) => appeler<{ prenom: string; jeton: string }>('POST', `/famille/membres/${encodeURIComponent(id)}/lien`),
  etat: () => appeler<EtatFamille>('GET', '/famille/etat'),
  tirage: () => appeler<void>('POST', '/famille/tirage'),
};

export type FamilleAdmin = {
  id: string;
  nom: string;
  evenement: string;
  dateEvenement: string | null;
  statut: 'inscriptions' | 'tiree';
  creeLe: string;
  membres: { id: string; prenom: string; estAdmin: boolean; pret: boolean; aDecouvert: boolean }[];
};

/** Espace d'administration global : authentifié par le jeton ADMIN_TOKEN du serveur. */
export const apiAdmin = {
  familles: (jeton: string) => appeler<FamilleAdmin[]>('GET', '/admin/familles', undefined, jeton),
  supprimer: (jeton: string, id: string) => appeler<void>('DELETE', `/admin/familles/${encodeURIComponent(id)}`, undefined, jeton),
  reconduire: (jeton: string, id: string, dateEvenement?: string) =>
    appeler<{ familleId: string; liens: { prenom: string; estAdmin: boolean; jeton: string }[] }>(
      'POST',
      `/admin/familles/${encodeURIComponent(id)}/reconduire`,
      { dateEvenement },
      jeton,
    ),
};

/** Lien d'invitation à envoyer à un membre. */
export function lienInvitation(jeton: string, origine = window.location.origin): string {
  return `${origine}/rejoindre/${jeton}`;
}

/** Lien commun à partager à tout le groupe. */
export function lienFamille(code: string, origine = window.location.origin): string {
  return `${origine}/invitation/${code}`;
}

/** Nombre de jours avant l'événement (0 le jour J). */
export function joursAvant(date: string, maintenant = new Date()): number {
  const jour = Date.UTC(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
  return Math.round((Date.parse(`${date}T00:00:00Z`) - jour) / 86_400_000);
}
