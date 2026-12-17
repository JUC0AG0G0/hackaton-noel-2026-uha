import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import Message, { texteErreur, type Retour } from '../espace/Message';
import { libelleEspace } from '../components/MesEspaces';
import { choisirEspace, enregistrerJeton, listerEspaces } from '../session';

const ETAPES = [
  ['🎄', 'Crée ton groupe', 'Famille, amis, collègues ou classe : partage un seul lien, chacun s’inscrit avec son prénom.'],
  ['🧩', 'Chacun écrit une énigme', 'Devinette, message codé, rébus emoji, cadenas… sept formes et plus de vingt modèles : chaque père Noël prépare la sienne.'],
  ['🎲', 'Le tirage', 'Les pères Noël sont tirés au sort, en respectant les refus de chacun.'],
  ['🎁', 'Résous pour déballer', 'Au tirage, tu découvres à qui tu offres. À l’ouverture, chacun résout l’énigme de son père Noël pour déballer son cadeau !'],
] as const;

/** Date du jour au format AAAA-MM-JJ (fuseau du navigateur), minimum du champ date. */
export function aujourdhuiLocal(maintenant = new Date()): string {
  const decalage = maintenant.getTimezoneOffset() * 60_000;
  return new Date(maintenant.getTime() - decalage).toISOString().slice(0, 10);
}

/** Page « / » : présentation et création d'un groupe. */
export default function Accueil() {
  const navigate = useNavigate();
  const [champs, setChamps] = useState({ nom: '', evenement: 'Réveillon de Noël', prenom: '' });
  const [retour, setRetour] = useState<Retour>(null);
  const [envoi, setEnvoi] = useState(false);
  const espaces = listerEspaces();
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
        <p className="m-0 text-6xl" aria-hidden="true">🦌🎁🔐</p>
        <h1 className="titre-pull m-0 text-5xl leading-tight md:text-7xl">Lutin Codé</h1>
        <p className="m-0 flex flex-wrap justify-center gap-3" aria-hidden="true">
          <span className="etiquette">100 % laine synthétique</span>
          <span className="etiquette">Garanti moche</span>
          <span className="etiquette">Lavable à 30°</span>
        </p>
        <p className="m-0 max-w-2xl rounded-lg bg-black/30 p-3 text-lg">
          Le Secret Santa des familles, amis et collègues… fans d’escape game. Ton père Noël ne saura à qui il offre qu’une
          fois <strong>son énigme résolue par toi</strong>.
        </p>
        {espaces.length > 0 && (
          <nav aria-label="Mes groupes" className="flex flex-col items-center gap-2">
            <p className="m-0 font-bold">{espaces.length > 1 ? 'Retourner dans un de mes groupes :' : 'Retourner dans mon groupe :'}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {espaces.map((e) => (
                <button
                  key={e.jeton}
                  type="button"
                  className="bouton bouton-or"
                  onClick={() => {
                    choisirEspace(e.jeton);
                    navigate('/espace');
                  }}
                >
                  🧝 {libelleEspace(e)}
                </button>
              ))}
            </div>
          </nav>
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
        <h2 id="titre-creer" className="m-0 text-2xl text-[var(--houx)]">Créer un groupe</h2>
        <label className="flex flex-col gap-1 font-bold">
          Nom du groupe
          <input required maxLength={80} className="champ font-normal" placeholder="Famille Dupont, Les collègues du 3e…" value={champs.nom} onChange={maj('nom')} />
        </label>
        <label className="flex flex-col gap-1 font-bold">
          Événement
          <input required maxLength={80} className="champ font-normal" value={champs.evenement} onChange={maj('evenement')} />
        </label>
        <label className="flex flex-col gap-1 font-bold">
          Ton prénom (tu organises, et tu participes aussi)
          <input required maxLength={40} className="champ font-normal" value={champs.prenom} onChange={maj('prenom')} />
        </label>
        <button type="submit" className="bouton" disabled={envoi}>Créer le groupe 🎄</button>
        <Message retour={retour} />
        <p className="m-0 text-xs">Les cadeaux s’ouvrent le 25 décembre (l’organisateur peut changer l’heure), et tout est effacé une semaine plus tard.</p>
      </form>
    </div>
  );
}

/** Toute page inconnue : retour à l'accueil, en gardant l'état transmis. */
export function VersAccueil() {
  const { state } = useLocation();
  return <Navigate to="/" replace state={state} />;
}
