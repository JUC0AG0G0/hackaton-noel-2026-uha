import { useState, type FormEvent } from 'react';
import { api, type Moi } from '../api';
import CodeADecoder from './CodeADecoder';
import Message, { texteErreur, type Retour } from './Message';

type Props = Readonly<{ enigme: NonNullable<Moi['enigmeAResoudre']>; onResolue: () => void }>;

/** À l'ouverture des cadeaux : résoudre l'énigme écrite par son père Noël déverrouille son cadeau. */
export default function ResoudreEnigme({ enigme, onResolue }: Props) {
  const [reponse, setReponse] = useState('');
  const [indice, setIndice] = useState(enigme.indice);
  const [tentatives, setTentatives] = useState(enigme.tentatives);
  const [retour, setRetour] = useState<Retour>(null);

  const envoyer = async (valeur: string) => {
    try {
      const resultat = await api.repondre(valeur);
      setTentatives(resultat.tentatives);
      if (resultat.indice) setIndice(resultat.indice);
      if (resultat.correct) onResolue();
      else setRetour({ type: 'erreur', texte: 'Raté ! Le lutin secoue la tête… essaie encore.' });
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
  };

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    void envoyer(reponse);
  };

  return (
    <section className="carte flex flex-col gap-4" aria-labelledby="titre-resoudre">
      <h2 id="titre-resoudre" className="m-0 text-2xl text-[var(--houx)]">🧩 L’énigme de ton père Noël</h2>
      {enigme.resolue ? (
        <p role="status" className="m-0 text-lg font-bold text-green-800">
          Bravo, énigme résolue ! Ton cadeau est déverrouillé 🔓
        </p>
      ) : (
        <>
          <p className="m-0 font-bold">C’est l’heure ! Résous l’énigme de ton père Noël pour ouvrir ton cadeau.</p>
          <p className="m-0 italic">{enigme.scenario}</p>
          <p className={`m-0 font-bold ${enigme.type === 'rebus' ? 'text-4xl' : 'text-lg'}`}>{enigme.question}</p>

          {enigme.code && <CodeADecoder type={enigme.type} code={enigme.code} />}

          {enigme.lettres && (
            <p className="m-0 flex flex-wrap gap-1" aria-label={`Lettres mélangées : ${enigme.lettres}`}>
              {[...enigme.lettres].map((lettre, i) => (
                <span key={i} aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-100 text-xl font-bold">
                  {lettre}
                </span>
              ))}
            </p>
          )}

          {enigme.choix ? (
            <div className="flex flex-wrap gap-2">
              {enigme.choix.map((choix, rang) => (
                <button key={choix} type="button" className="bouton bouton-discret" onClick={() => void envoyer(String(rang))}>
                  {choix}
                </button>
              ))}
            </div>
          ) : (
            <form className="flex flex-wrap gap-2" onSubmit={soumettre}>
              <label className="sr-only" htmlFor="reponse">Ta réponse</label>
              <input
                id="reponse"
                required
                maxLength={100}
                inputMode={enigme.type === 'cadenas' ? 'numeric' : undefined}
                placeholder={enigme.type === 'cadenas' ? '🔒 Code' : 'Ta réponse'}
                className="champ grow"
                value={reponse}
                onChange={(e) => setReponse(e.target.value)}
              />
              <button type="submit" className="bouton">Proposer</button>
            </form>
          )}

          <Message retour={retour} />
          {tentatives > 0 && <p className="m-0 text-sm">Essais ratés : {tentatives}</p>}
          {indice && <p className="m-0 rounded-xl bg-amber-50 p-3">💡 Indice : {indice}</p>}
        </>
      )}
    </section>
  );
}
