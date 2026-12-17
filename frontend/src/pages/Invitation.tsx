import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { emojiDe, texteDate } from '../categories';
import Message, { texteErreur, type Retour } from '../espace/Message';
import { enregistrerJeton } from '../session';

type Infos = Awaited<ReturnType<typeof api.infosInvitation>>;

/** Lien commun « /invitation/:code » : chacun rejoint le groupe en donnant son prénom. */
export default function Invitation() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const [infos, setInfos] = useState<Infos | null>(null);
  const [prenom, setPrenom] = useState('');
  const [retour, setRetour] = useState<Retour>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    api.infosInvitation(code).then(setInfos, (erreur) => setRetour({ type: 'erreur', texte: texteErreur(erreur) }));
  }, [code]);

  const rejoindre = async (e: FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    try {
      const { jeton } = await api.rejoindre(code, prenom);
      enregistrerJeton(jeton);
      navigate('/espace');
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
      setEnvoi(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="carte flex w-full max-w-md flex-col gap-3">
        <p className="m-0 text-center text-5xl" aria-hidden="true">💌</p>
        <h1 className="m-0 text-center text-3xl text-[var(--houx)]">Tu es invité !</h1>
        {infos && (
          <p className="m-0 text-center">
            {emojiDe(infos.categorie)} <strong>{infos.nom}</strong> organise son Super Secret Santa pour « {infos.evenement} »
            {texteDate(infos.dateEvenement)}.
          </p>
        )}
        {infos?.ouverte && (
          <form className="flex flex-col gap-3" onSubmit={rejoindre}>
            <label className="flex flex-col gap-1 font-bold">
              Ton prénom
              <input required maxLength={40} autoComplete="given-name" className="champ font-normal" value={prenom} onChange={(e) => setPrenom(e.target.value)} />
            </label>
            <button type="submit" className="bouton" disabled={envoi}>Rejoindre le groupe 🎄</button>
            <p className="m-0 text-xs">Ton espace est ensuite mémorisé sur cet appareil. Garde l’adresse de ton espace pour y revenir depuis un autre appareil.</p>
          </form>
        )}
        {infos && !infos.ouverte && <p role="alert" className="m-0 text-center">Le tirage a déjà eu lieu : les inscriptions sont fermées.</p>}
        <Message retour={retour} />
        <Link to="/" className="text-center text-sm underline">Découvrir Super Secret Santa</Link>
      </div>
    </div>
  );
}
