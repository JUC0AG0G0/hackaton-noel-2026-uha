import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import Message, { texteErreur, type Retour } from '../espace/Message';
import { enregistrerJeton, lireJeton } from '../session';

const ETAPES = [
  ['👨‍👩‍👧‍👦', 'Crée ta famille', 'Choisis l’événement et sa date, puis invite chaque membre avec son lien personnel.'],
  ['🧩', 'Chacun écrit une énigme', 'Devinette, QCM, anagramme ou cadenas : chaque père Noël prépare la sienne.'],
  ['🎲', 'Le tirage', 'Les pères Noël sont tirés au sort, en respectant les refus de chacun.'],
  ['🎁', 'Résous pour révéler', 'Ton destinataire résout ton énigme… et tu découvres enfin à qui tu offres !'],
] as const;

/** Date du jour au format AAAA-MM-JJ (fuseau du navigateur), minimum du champ date. */
export function aujourdhuiLocal(maintenant = new Date()): string {
  const decalage = maintenant.getTimezoneOffset() * 60_000;
  return new Date(maintenant.getTime() - decalage).toISOString().slice(0, 10);
}

/** Page « / » : présentation et création d'une famille. */
export default function Accueil() {
  const navigate = useNavigate();
  const [champs, setChamps] = useState({ nom: '', evenement: 'Réveillon de Noël', dateEvenement: '', prenom: '' });
  const [retour, setRetour] = useState<Retour>(null);
  const [envoi, setEnvoi] = useState(false);
  const dejaMembre = lireJeton() !== null;
  const maj = (cle: keyof typeof champs) => (e: { target: { value: string } }) => setChamps((c) => ({ ...c, [cle]: e.target.value }));

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    try {
      const { jeton } = await api.creerFamille(champs);
      enregistrerJeton(jeton);
      navigate('/espace');
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
      setEnvoi(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-8 px-4 pt-10 pb-10 text-white">
      <header className="flex flex-col items-center gap-3 text-center">
        <p className="m-0 text-6xl" aria-hidden="true">🎅🔐</p>
        <h1 className="m-0 text-4xl font-bold text-[var(--or)] md:text-6xl">Super Secret Santa</h1>
        <p className="m-0 max-w-2xl text-lg">
          Le Secret Santa des familles trop nombreuses… et fans d’escape game. Ton père Noël ne saura à qui il offre qu’une
          fois <strong>son énigme résolue par toi</strong>.
        </p>
        {dejaMembre && (
          <Link to="/espace" className="bouton bouton-or no-underline">Retourner dans mon espace</Link>
        )}
      </header>

      <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {ETAPES.map(([icone, titre, texte]) => (
          <li key={titre} className="carte text-slate-800">
            <p className="m-0 text-3xl" aria-hidden="true">{icone}</p>
            <h2 className="mt-2 mb-1 text-lg text-[var(--houx)]">{titre}</h2>
            <p className="m-0 text-sm">{texte}</p>
          </li>
        ))}
      </ol>

      <form className="carte mx-auto flex w-full max-w-xl flex-col gap-3 text-slate-800" onSubmit={creer} aria-labelledby="titre-creer">
        <h2 id="titre-creer" className="m-0 text-2xl text-[var(--houx)]">Créer une famille</h2>
        <label className="flex flex-col gap-1 font-bold">
          Nom de la famille
          <input required maxLength={80} className="champ font-normal" placeholder="Famille Dupont" value={champs.nom} onChange={maj('nom')} />
        </label>
        <label className="flex flex-col gap-1 font-bold">
          Événement
          <input required maxLength={80} className="champ font-normal" value={champs.evenement} onChange={maj('evenement')} />
        </label>
        <label className="flex flex-col gap-1 font-bold">
          Date de l’événement
          <input required type="date" min={aujourdhuiLocal()} className="champ font-normal" value={champs.dateEvenement} onChange={maj('dateEvenement')} />
        </label>
        <label className="flex flex-col gap-1 font-bold">
          Ton prénom (tu seras l’administrateur, et tu participes aussi)
          <input required maxLength={40} className="champ font-normal" value={champs.prenom} onChange={maj('prenom')} />
        </label>
        <button type="submit" className="bouton" disabled={envoi}>Créer la famille 🎄</button>
        <Message retour={retour} />
        <p className="m-0 text-xs">La famille et toutes ses données sont supprimées automatiquement le lendemain de l’événement.</p>
      </form>
    </div>
  );
}

/** Toute page inconnue : retour à l'accueil, en gardant l'état transmis. */
export function VersAccueil() {
  const { state } = useLocation();
  return <Navigate to="/" replace state={state} />;
}
