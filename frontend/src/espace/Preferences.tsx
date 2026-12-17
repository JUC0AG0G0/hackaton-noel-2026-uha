import { useState, type FormEvent } from "react";
import { api, type Moi } from "../api";
import Message, { texteErreur, type Retour } from "./Message";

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
      setRetour({ type: "ok", texte: "Préférences enregistrées 🎄" });
      onEnregistre();
    } catch (erreur) {
      setRetour({ type: "erreur", texte: texteErreur(erreur) });
    }
  };

  return (
    <details className="carte repli">
      <summary>
        <h2
          id="titre-preferences"
          className="m-0 inline text-xl text-[var(--houx)]"
        >
          Mes préférences{" "}
          <span className="text-base font-normal">
            (facultatif : envies et refus)
          </span>
        </h2>
      </summary>
      <form
        className="mt-3 flex flex-col gap-4"
        onSubmit={enregistrer}
        aria-labelledby="titre-preferences"
      >
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 font-bold">
            Les cadeaux qui me font plaisir
          </legend>
          <div className="flex flex-wrap gap-2">
            {moi.interetsPossibles.map((interet) => (
              <button
                key={interet}
                type="button"
                aria-pressed={interets.has(interet)}
                onClick={() => setInterets(basculer(interets, interet))}
                className={`rounded-full border-2 border-[var(--sapin)] px-3 py-1 text-sm ${interets.has(interet) ? "bg-[var(--sapin)] text-white" : "bg-white"}`}
              >
                {interet}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 font-bold">
            À qui je préfère ne pas offrir
          </legend>
          {moi.autres.length === 0 && (
            <p className="m-0 text-sm italic">
              Personne d’autre n’a encore rejoint le groupe.
            </p>
          )}
          {moi.autres.length > 0 && (
            <p className="m-0 text-sm">
              Touche un prénom pour le refuser. Tu dois pouvoir offrir à au
              moins une personne, et chaque refus rend le tirage plus difficile
              : refuse seulement si c’est vraiment nécessaire.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {moi.autres.map((autre) => {
              const refuse = refus.has(autre.id);
              // Le dernier prénom autorisé ne peut pas être refusé
              const bloque = !refuse && refus.size >= moi.autres.length - 1;
              return (
                <button
                  key={autre.id}
                  type="button"
                  aria-pressed={refuse}
                  disabled={bloque}
                  title={
                    bloque
                      ? "Tu dois pouvoir offrir à au moins une personne"
                      : undefined
                  }
                  onClick={() => setRefus(basculer(refus, autre.id))}
                  className={`flex items-center gap-1 rounded-full border-[3px] px-3 py-1 font-bold transition-transform ${
                    refuse
                      ? "rotate-[-2deg] border-[var(--houx)] bg-[var(--houx)] text-[var(--neige)] line-through"
                      : "border-[var(--sapin)] bg-white text-[var(--encre)] hover:-translate-y-0.5"
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  <span aria-hidden="true">{refuse ? "🚫" : "🎁"}</span>
                  {autre.prenom}
                </button>
              );
            })}
          </div>
          {moi.autres.length > 1 && (
            <p className="m-0 text-xs" aria-live="polite">
              {refus.size === 0
                ? "Tu acceptes d’offrir à tout le monde 🎄"
                : `${refus.size} refus · tu peux encore offrir à ${moi.autres.length - refus.size} personne${moi.autres.length - refus.size > 1 ? "s" : ""}`}
            </p>
          )}
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="bouton">
            Enregistrer mes préférences
          </button>
          <Message retour={retour} />
        </div>
      </form>
    </details>
  );
}
