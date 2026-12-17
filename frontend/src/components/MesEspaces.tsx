import type { EspaceMemorise } from '../session';

/** Libellé d'un espace : « Groupe · Prénom », ou un texte d'attente tant qu'il n'a pas été ouvert. */
export function libelleEspace(espace: EspaceMemorise): string {
  return espace.groupe ? `${espace.groupe} · ${espace.prenom}` : 'Groupe pas encore ouvert';
}

/** Sélecteur des espaces mémorisés sur cet appareil, pour passer d'un groupe à l'autre. */
export default function MesEspaces({
  espaces,
  actif,
  onChoisir,
}: Readonly<{ espaces: EspaceMemorise[]; actif: string | null; onChoisir: (jeton: string) => void }>) {
  if (espaces.length < 2) return null;
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm font-bold">
      <span aria-hidden="true">🧝</span> Mes groupes
      <select className="champ w-auto py-1 font-normal" value={actif ?? ''} onChange={(e) => onChoisir(e.target.value)}>
        {espaces.map((e) => (
          <option key={e.jeton} value={e.jeton}>
            {libelleEspace(e)}
          </option>
        ))}
      </select>
    </label>
  );
}
