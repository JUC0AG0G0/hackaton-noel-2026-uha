import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ErreurApi, joursAvant, type Moi, type VueCadeaux } from '../api';
import CompteARebours from '../components/CompteARebours';
import CarteCadeau from '../espace/CarteCadeau';
import Toasts, { type Toast } from '../components/Toasts';
import Destinataire from '../espace/Destinataire';
import FormulaireEnigme from '../espace/FormulaireEnigme';
import PanneauAdmin from '../espace/PanneauAdmin';
import Prevenir from '../espace/Prevenir';
import Preferences from '../espace/Preferences';
import ResoudreEnigme from '../espace/ResoudreEnigme';
import { changements, INTERVALLE_SUIVI_MS, notifierNavigateur } from '../notifications';
import MesEspaces from '../components/MesEspaces';
import { activerPushAuto } from '../push';
import { choisirEspace, listerEspaces, lireJeton, nommerEspace, oublierJeton } from '../session';

type Chargement = { etat: 'chargement' } | { etat: 'absent'; message: string } | { etat: 'erreur'; message: string } | { etat: 'ok'; moi: Moi };

function texteCompteARebours(jours: number): string {
  if (jours <= 0) return "C'est aujourd'hui ! 🎉";
  return jours === 1 ? 'Plus que 1 jour !' : `Plus que ${jours} jours !`;
}

/** « 25 décembre à 00:00 » dans le fuseau du visiteur. */
function texteOuverture(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

/** Espace personnel d'un membre : énigme à écrire avant le tirage, destinataire et cadeau après, énigme à résoudre à l'ouverture. */
export default function Espace() {
  const [chargement, setChargement] = useState<Chargement>(() =>
    lireJeton() ? { etat: 'chargement' } : { etat: 'absent', message: 'Ouvre le lien personnel reçu de ton administrateur, ou crée un groupe.' },
  );

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [cadeaux, setCadeaux] = useState<VueCadeaux | null>(null);
  const [espaces, setEspaces] = useState(listerEspaces);
  const precedent = useRef<Moi | null>(null);
  const prochainId = useRef(0);

  const fermerToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const recharger = useCallback(() => {
    if (!lireJeton()) return;
    api.moi().then(
      (moi) => {
        // Compare avec la version précédente : notifie et met la page à jour toute seule
        const messages = precedent.current ? changements(precedent.current, moi) : [];
        precedent.current = moi;
        const jeton = lireJeton();
        if (jeton) {
          nommerEspace(jeton, moi.famille.nom, moi.membre.prenom);
          setEspaces(listerEspaces());
        }
        if (messages.length) {
          setToasts((t) => [...t, ...messages.map((texte) => ({ id: prochainId.current++, texte }))]);
          notifierNavigateur(messages);
        }
        setChargement({ etat: 'ok', moi });
        if (moi.famille.statut === 'tiree') api.cadeaux().then(setCadeaux, () => setCadeaux(null));
      },
      (erreur) => {
        if (erreur instanceof ErreurApi && erreur.statut === 401) {
          oublierJeton();
          setChargement({ etat: 'absent', message: 'Ce lien n’est plus valide : le groupe a peut-être été supprimé après la fête.' });
          setEspaces(listerEspaces());
        } else {
          setChargement({ etat: 'erreur', message: erreur instanceof Error ? erreur.message : 'Erreur inconnue' });
        }
      },
    );
  }, []);
  useEffect(recharger, [recharger]);

  // Notifications web : la fenêtre d'autorisation du navigateur s'ouvre dès l'entrée dans l'espace
  const membreId = chargement.etat === 'ok' ? chargement.moi.membre.id : null;
  useEffect(() => {
    if (membreId) activerPushAuto().catch(() => undefined);
  }, [membreId]);

  // Mise à jour automatique : nouveaux membres, tirage, énigme résolue…
  useEffect(() => {
    const minuteur = setInterval(recharger, INTERVALLE_SUIVI_MS);
    return () => clearInterval(minuteur);
  }, [recharger]);

  /** Passe à un autre groupe mémorisé sur cet appareil. */
  const changerEspace = (jeton: string) => {
    choisirEspace(jeton);
    precedent.current = null;
    setCadeaux(null);
    setChargement({ etat: 'chargement' });
    recharger();
  };

  const quitter = () => {
    oublierJeton();
    precedent.current = null;
    setEspaces(listerEspaces());
    const suivant = lireJeton();
    if (suivant) changerEspace(suivant);
    else setChargement({ etat: 'absent', message: 'Tu as quitté ton espace. Ton lien personnel permet d’y revenir.' });
  };

  if (chargement.etat !== 'ok') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center text-white">
        <h1 className="m-0 text-3xl text-[var(--or)]">Mon espace</h1>
        {chargement.etat === 'chargement' ? (
          <p role="status">Les lutins cherchent ton groupe…</p>
        ) : (
          <p role="alert">{chargement.message}</p>
        )}
        <Link to="/" className="bouton bouton-or no-underline">Retour à l’accueil</Link>
      </div>
    );
  }

  const { moi } = chargement;
  const tiree = moi.famille.statut === 'tiree';
  const enigme = moi.enigmeAResoudre;
  const jours = joursAvant(moi.famille.ouvertureLe.slice(0, 10));
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 pt-8 pb-10">
      <header className="flex flex-col gap-3 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/" className="font-bold text-[var(--or)]">🧝 Lutin Codé</Link>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <MesEspaces espaces={espaces} actif={lireJeton()} onChoisir={changerEspace} />
            <Link to="/" className="text-white underline">+ Autre groupe</Link>
            <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-white underline" onClick={quitter}>
              Quitter mon espace
            </button>
          </div>
        </div>
        <h1 className="titre-pull m-0 text-3xl md:text-5xl">Bonjour {moi.membre.prenom} !</h1>
        <p className="m-0">
          <strong>{moi.famille.nom}</strong> · cadeaux ouverts le {texteOuverture(moi.famille.ouvertureLe)} · {texteCompteARebours(jours)}
        </p>
        <p className="etape m-0">{prochaineEtape(moi)}</p>
      </header>

      {tiree && !enigme && <CompteARebours cible={moi.famille.ouvertureLe} />}
      {tiree ? (
        <>
          {enigme && <ResoudreEnigme key={String(enigme.resolue)} enigme={enigme} onResolue={recharger} />}
          {cadeaux && <CarteCadeau cadeaux={cadeaux} destinataire={moi.destinataire?.prenom ?? null} onChangement={recharger} />}
          {moi.destinataire && <Destinataire destinataire={moi.destinataire} />}
        </>
      ) : (
        <>
          <FormulaireEnigme enigme={moi.membre.enigme} onEnregistre={recharger} />
          <Preferences moi={moi} onEnregistre={recharger} />
        </>
      )}
      {moi.membre.estAdmin && <PanneauAdmin tiree={tiree} ouvertureLe={moi.famille.ouvertureLe} moiId={moi.membre.id} onChangement={recharger} />}
      <Prevenir key={moi.membre.id} email={moi.membre.email} onEnregistre={recharger} />
      <Toasts toasts={toasts} onFermer={fermerToast} />
    </div>
  );
}

/** Une seule phrase qui dit quoi faire maintenant. */
export function prochaineEtape(moi: Moi): string {
  if (moi.famille.statut !== 'tiree') {
    return moi.membre.enigme
      ? '✅ Ton énigme est prête. Il ne reste plus qu’à attendre le tirage !'
      : '👉 Écris ton énigme ci-dessous : ton destinataire devra la résoudre pour ouvrir son cadeau.';
  }
  if (moi.enigmeAResoudre && !moi.enigmeAResoudre.resolue) return '🧩 C’est l’heure ! Résous l’énigme de ton père Noël pour ouvrir ton cadeau.';
  if (moi.enigmeAResoudre) return '🎉 Énigme résolue : va déballer ton cadeau !';
  return moi.destinataire
    ? `🎁 Tu offres à ${moi.destinataire.prenom} : dépose ton cadeau avant l’ouverture.`
    : '⏳ Le tirage a eu lieu, patience jusqu’à l’ouverture.';
}
