/** Retour d'une action : succès (statut) ou erreur (alerte). */
export type Retour = { type: 'ok' | 'erreur'; texte: string } | null;

export default function Message({ retour }: Readonly<{ retour: Retour }>) {
  if (!retour) return null;
  return retour.type === 'ok' ? (
    <p role="status" className="m-0 font-semibold text-green-800">{retour.texte}</p>
  ) : (
    <p role="alert" className="m-0 font-semibold text-[var(--houx)]">{retour.texte}</p>
  );
}

export function texteErreur(erreur: unknown): string {
  return erreur instanceof Error ? erreur.message : 'Une erreur inattendue est survenue';
}
