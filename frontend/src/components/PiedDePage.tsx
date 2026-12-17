import { Link } from 'react-router-dom';

const LIENS = [
  { chemin: '/a-propos', texte: 'À propos' },
  { chemin: '/mentions-legales', texte: 'Mentions légales' },
  { chemin: '/confidentialite', texte: 'Confidentialité' },
  { chemin: '/secrets', texte: '🔍 Mes secrets' },
  { chemin: '/admin', texte: 'Administration' },
] as const;

/** Liens vers les pages d'information, en bas de chaque page. */
export default function PiedDePage() {
  return (
    <footer className="etiquette relative mx-auto mb-4 flex w-fit flex-wrap justify-center px-3 py-1 text-sm">
      <nav aria-label="Informations sur le site">
        <ul className="m-0 flex list-none gap-3 p-0">
          {LIENS.map((lien) => (
            <li key={lien.chemin}>
              <Link to={lien.chemin} className="font-semibold underline">
                {lien.texte}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
