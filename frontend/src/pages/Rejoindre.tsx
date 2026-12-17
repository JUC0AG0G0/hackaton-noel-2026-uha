import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { enregistrerJeton } from '../session';

/** Lien d'invitation « /rejoindre/:jeton » : mémorise le jeton puis ouvre l'espace du membre. */
export default function Rejoindre() {
  const { jeton } = useParams();
  const [parametres] = useSearchParams();
  if (jeton) enregistrerJeton(jeton);
  // Les notifications de déballage mènent directement au paquet
  return <Navigate to={parametres.get('vers') === 'deballage' ? '/deballage' : '/espace'} replace />;
}
