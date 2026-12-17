// Liens personnels gardés dans le navigateur : un par groupe rejoint sur cet appareil.
// Le jeton « actif » identifie le membre auprès de l'API ; la liste permet de passer d'un groupe à l'autre.
const CLE = 'super-secret-santa:jeton';
const CLE_LISTE = 'super-secret-santa:espaces';

export type EspaceMemorise = { jeton: string; groupe?: string; prenom?: string };

function lireListe(): EspaceMemorise[] {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE_LISTE) ?? '[]') as unknown;
    return Array.isArray(brut) ? brut.filter((e): e is EspaceMemorise => typeof e?.jeton === 'string') : [];
  } catch {
    return [];
  }
}

function ecrireListe(liste: EspaceMemorise[]): void {
  try {
    localStorage.setItem(CLE_LISTE, JSON.stringify(liste));
  } catch {
    // stockage indisponible (navigation privée stricte) : le lien reste utilisable
  }
}

export function lireJeton(): string | null {
  try {
    return localStorage.getItem(CLE);
  } catch {
    return null;
  }
}

/** Tous les espaces connus sur cet appareil (y compris l'actif, même enregistré avant la liste). */
export function listerEspaces(): EspaceMemorise[] {
  const liste = lireListe();
  const actif = lireJeton();
  return actif && !liste.some((e) => e.jeton === actif) ? [...liste, { jeton: actif }] : liste;
}

/** Ajoute l'espace (s'il est nouveau) et en fait l'espace actif. */
export function enregistrerJeton(jeton: string): void {
  const liste = listerEspaces();
  if (!liste.some((e) => e.jeton === jeton)) liste.push({ jeton });
  ecrireListe(liste);
  try {
    localStorage.setItem(CLE, jeton);
  } catch {
    // ignoré
  }
}

/** Retient le nom du groupe et le prénom pour les afficher dans la liste des espaces. */
export function nommerEspace(jeton: string, groupe: string, prenom: string): void {
  const liste = listerEspaces();
  const espace = liste.find((e) => e.jeton === jeton);
  if (!espace || (espace.groupe === groupe && espace.prenom === prenom)) return;
  espace.groupe = groupe;
  espace.prenom = prenom;
  ecrireListe(liste);
}

/** Rend actif un espace déjà mémorisé. */
export function choisirEspace(jeton: string): void {
  enregistrerJeton(jeton);
}

/** Oublie l'espace actif ; un autre espace de la liste devient actif s'il y en a. */
export function oublierJeton(): void {
  const actif = lireJeton();
  const reste = listerEspaces().filter((e) => e.jeton !== actif);
  ecrireListe(reste);
  try {
    if (reste.length) localStorage.setItem(CLE, reste[0].jeton);
    else localStorage.removeItem(CLE);
  } catch {
    // ignoré
  }
}
