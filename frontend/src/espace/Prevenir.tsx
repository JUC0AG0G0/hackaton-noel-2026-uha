import { useState, type FormEvent } from 'react';
import { api } from '../api';
import Message, { texteErreur, type Retour } from './Message';

/**
 * E-mail facultatif pour être prévenu, avec un lien qui rouvre directement son espace.
 * (Les notifications web sont demandées automatiquement à l'entrée dans l'espace.)
 */
export default function Prevenir({ email, onEnregistre }: Readonly<{ email: string | null; onEnregistre: () => void }>) {
  const [saisie, setSaisie] = useState(email ?? '');
  const [retour, setRetour] = useState<Retour>(null);

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.majContact(saisie.trim() || null);
      setRetour({ type: 'ok', texte: saisie.trim() ? 'C’est noté ! Un e-mail avec ton lien personnel est parti 📬' : 'Plus d’e-mails pour toi.' });
      onEnregistre();
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
  };

  return (
    <details className="carte repli">
      <summary>
        <h2 className="m-0 inline text-xl">📬 Me prévenir par e-mail {email ? '✅' : '(facultatif)'}</h2>
      </summary>
      <form className="mt-3 flex flex-col gap-2" onSubmit={enregistrer}>
        <label className="flex flex-col gap-1 font-bold">
          Mon e-mail
          <input type="email" autoComplete="email" maxLength={254} className="champ font-normal" placeholder="prenom@exemple.fr" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
        </label>
        <p className="m-0 text-sm">Chaque e-mail contient ton lien personnel : un clic et tu retrouves ton espace, sur n’importe quel appareil.</p>
        <button type="submit" className="bouton self-start">Enregistrer</button>
        <Message retour={retour} />
      </form>
    </details>
  );
}
