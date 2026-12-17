import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ErreurApi, joursAvant, type Moi } from '../api';
import Destinataire from '../espace/Destinataire';
import FormulaireEnigme from '../espace/FormulaireEnigme';
import PanneauAdmin from '../espace/PanneauAdmin';
import Preferences from '../espace/Preferences';
import ResoudreEnigme from '../espace/ResoudreEnigme';
import { lireJeton, oublierJeton } from '../session';

type Chargement = { etat: 'chargement' } | { etat: 'absent'; message: string } | { etat: 'erreur'; message: string } | { etat: 'ok'; moi: Moi };

function texteCompteARebours(jours: number): string {
  if (jours <= 0) return "C'est aujourd'hui ! 🎉";
  return jours === 1 ? 'Plus que 1 jour !' : `Plus que ${jours} jours !`;
}

/** Espace personnel d'un membre : préparation avant le tirage, énigme et révélation après. */
export default function Espace() {
  const [chargement, setChargement] = useState<Chargement>(() =>
    lireJeton() ? { etat: 'chargement' } : { etat: 'absent', message: 'Ouvre le lien personnel reçu de ton administrateur, ou crée une famille.' },
  );

  const recharger = useCallback(() => {
    if (!lireJeton()) return;
    api.moi().then(
      (moi) => setChargement({ etat: 'ok', moi }),
      (erreur) => {
        if (erreur instanceof ErreurApi && erreur.statut === 401) {
          oublierJeton();
          setChargement({ etat: 'absent', message: 'Ce lien n’est plus valide : la famille a peut-être été supprimée après l’événement.' });
        } else {
          setChargement({ etat: 'erreur', message: erreur instanceof Error ? erreur.message : 'Erreur inconnue' });
        }
      },
    );
  }, []);
  useEffect(recharger, [recharger]);

  const quitter = () => {
    oublierJeton();
    setChargement({ etat: 'absent', message: 'Tu as quitté ton espace. Ton lien personnel permet d’y revenir.' });
  };

  if (chargement.etat !== 'ok') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center text-white">
        <h1 className="m-0 text-3xl text-[var(--or)]">Mon espace</h1>
        {chargement.etat === 'chargement' ? (
          <p role="status">Les lutins cherchent ta famille…</p>
        ) : (
          <p role="alert">{chargement.message}</p>
        )}
        <Link to="/" className="bouton bouton-or no-underline">Retour à l’accueil</Link>
      </div>
    );
  }

  const { moi } = chargement;
  const tiree = moi.famille.statut === 'tiree';
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 pt-8 pb-10">
      <header className="flex flex-col gap-2 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/" className="font-bold text-[var(--or)]">🎅 Super Secret Santa</Link>
          <button type="button" className="bouton bouton-discret border-white text-white" onClick={quitter}>Quitter mon espace</button>
        </div>
        <h1 className="m-0 text-3xl md:text-4xl">Bonjour {moi.membre.prenom} !</h1>
        <p className="m-0">
          <strong>{moi.famille.nom}</strong> · {moi.famille.evenement} le{' '}
          {new Date(`${moi.famille.dateEvenement}T12:00:00`).toLocaleDateString('fr-FR', { dateStyle: 'long' })} ·{' '}
          {texteCompteARebours(joursAvant(moi.famille.dateEvenement))}
        </p>
        <p className="m-0 text-sm opacity-90">
          {tiree ? 'Le tirage a eu lieu : à toi de jouer !' : 'Inscriptions en cours : prépare ton énigme avant le tirage.'}
        </p>
      </header>

      {tiree ? (
        <>
          {moi.enigmeAResoudre && <ResoudreEnigme enigme={moi.enigmeAResoudre} onResolue={recharger} />}
          {moi.destinataire && <Destinataire destinataire={moi.destinataire} />}
        </>
      ) : (
        <>
          {moi.membre.estAdmin && <PanneauAdmin onChangement={recharger} />}
          <FormulaireEnigme enigme={moi.membre.enigme} onEnregistre={recharger} />
          <Preferences moi={moi} onEnregistre={recharger} />
        </>
      )}
    </div>
  );
}
