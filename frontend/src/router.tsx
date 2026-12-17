import { createBrowserRouter } from 'react-router-dom';
import Layout from './components/Layout';
import Admin from './pages/Admin';
import APropos from './pages/APropos';
import Accueil, { VersAccueil } from './pages/Accueil';
import Confidentialite from './pages/Confidentialite';
import MesSecrets from './pages/Secrets';
import Deballage from './pages/Deballage';
import Espace from './pages/Espace';
import Invitation from './pages/Invitation';
import MentionsLegales from './pages/MentionsLegales';
import Rejoindre from './pages/Rejoindre';

// Une ligne par page : ajoute ta route ici.
export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Accueil /> },
      { path: 'espace', element: <Espace /> },
      { path: 'deballage', element: <Deballage /> },
      { path: 'rejoindre/:jeton', element: <Rejoindre /> },
      { path: 'invitation/:code', element: <Invitation /> },
      { path: 'admin', element: <Admin /> },
      { path: 'a-propos', element: <APropos /> },
      { path: 'mentions-legales', element: <MentionsLegales /> },
      { path: 'confidentialite', element: <Confidentialite /> },
      { path: 'secrets', element: <MesSecrets /> },
      // Page inconnue : retour à l'accueil.
      { path: '*', element: <VersAccueil /> },
    ],
  },
]);
