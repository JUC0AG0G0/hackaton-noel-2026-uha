// Jeton du lien personnel, gardé dans le navigateur (il identifie le membre auprès de l'API).
const CLE = 'super-secret-santa:jeton';

export function lireJeton(): string | null {
  try {
    return localStorage.getItem(CLE);
  } catch {
    return null;
  }
}

export function enregistrerJeton(jeton: string): void {
  try {
    localStorage.setItem(CLE, jeton);
  } catch {
    // stockage indisponible (navigation privée stricte) : le lien reste utilisable
  }
}

export function oublierJeton(): void {
  try {
    localStorage.removeItem(CLE);
  } catch {
    // ignoré
  }
}
