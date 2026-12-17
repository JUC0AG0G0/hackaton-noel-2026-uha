import { Link } from 'react-router-dom';

/** Bouton commun des pages d'information pour revenir à l'accueil. */
export default function RetourAccueil({ className = '' }: Readonly<{ className?: string }>) {
  return (
    <Link
      to="/"
      className={`rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold no-underline hover:bg-slate-100 ${className}`}
    >
      <span aria-hidden="true">← </span>Retour à l'accueil
    </Link>
  );
}
