import { Navigate, useParams } from 'react-router-dom';
import { enregistrerJeton } from '../session';

/** Lien d'invitation « /rejoindre/:jeton » : mémorise le jeton puis ouvre l'espace du membre. */
export default function Rejoindre() {
  const { jeton } = useParams();
  if (jeton) enregistrerJeton(jeton);
  return <Navigate to="/espace" replace />;
}
