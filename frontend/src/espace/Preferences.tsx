import { useState, type FormEvent } from 'react';
import { api, type Moi } from '../api';
import Message, { texteErreur, type Retour } from './Message';

type Props = Readonly<{ moi: Moi; onEnregistre: () => void }>;

/** Refus de faire un cadeau à certaines personnes et domaines de cadeaux préférés. */
export default function Preferences({ moi, onEnregistre }: Props) {
  const [refus, setRefus] = useState(new Set(moi.membre.refus));
  const [interets, setInterets] = useState(new Set(moi.membre.interets));
  const [retour, setRetour] = useState<Retour>(null);

  const basculer = (ensemble: Set<string>, valeur: string) => {
    const copie = new Set(ensemble);
    if (copie.has(valeur)) copie.delete(valeur);
    else copie.add(valeur);
    return copie;
  };

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.majPreferences({ refus: [...refus], interets: [...interets] });
      setRetour({ type: 'ok', texte: 'Préférences enregistrées 🎄' });
      onEnregistre();
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
  };

  return (
    <form className="carte flex flex-col gap-4" onSubmit={enregistrer} aria-labelledby="titre-preferences">
      <h2 id="titre-preferences" className="m-0 text-2xl text-[var(--houx)]">Mes préférences</h2>

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 font-bold">À qui je ne veux pas offrir de cadeau</legend>
        {moi.autres.length === 0 && <p className="m-0 text-sm italic">Personne d’autre n’a encore rejoint la famille.</p>}
        <div className="flex flex-wrap gap-3">
          {moi.autres.map((autre) => (
            <label key={autre.id} className="flex items-center gap-2">
              <input type="checkbox" checked={refus.has(autre.id)} onChange={() => setRefus(basculer(refus, autre.id))} />
              {autre.prenom}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 font-bold">Les cadeaux qui me font plaisir</legend>
        <div className="flex flex-wrap gap-2">
          {moi.interetsPossibles.map((interet) => (
            <button
              key={interet}
              type="button"
              aria-pressed={interets.has(interet)}
              onClick={() => setInterets(basculer(interets, interet))}
              className={`rounded-full border-2 border-[var(--sapin)] px-3 py-1 text-sm ${interets.has(interet) ? 'bg-[var(--sapin)] text-white' : 'bg-white'}`}
            >
              {interet}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="bouton">Enregistrer mes préférences</button>
        <Message retour={retour} />
      </div>
    </form>
  );
}
