import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

type Etat = 'chargement' | 'ok' | 'erreur';

/** Interroge l'API pour vérifier que le front et le back se parlent. */
export function useEtatApi(): Etat {
  const [etat, setEtat] = useState<Etat>('chargement');

  useEffect(() => {
    let actif = true;
    fetch('/api/health')
      .then((reponse) => {
        if (actif) setEtat(reponse.ok ? 'ok' : 'erreur');
      })
      .catch(() => {
        if (actif) setEtat('erreur');
      });
    return () => {
      actif = false;
    };
  }, []);

  return etat;
}

const MESSAGES: Record<Etat, string> = {
  chargement: "Vérification de l'API…",
  ok: 'API et base de données en ligne.',
  erreur: "L'API ne répond pas.",
};

/** Page « / » : point de départ du projet, à remplacer par la vraie page d'accueil. */
export default function Accueil() {
  const etat = useEtatApi();

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-900 px-4 text-center text-white">
      <h1 className="m-0 text-4xl font-bold md:text-5xl">Hackathon de Noël 2026</h1>
      <p className="m-0 text-lg text-slate-300">Université de Haute-Alsace (UHA)</p>
      <p role="status" className="m-0 rounded-full bg-slate-800 px-4 py-2 text-sm">
        {MESSAGES[etat]}
      </p>
    </div>
  );
}

/** Toute page inconnue : retour à l'accueil, en gardant l'état transmis. */
export function VersAccueil() {
  const { state } = useLocation();
  return <Navigate to="/" replace state={state} />;
}
