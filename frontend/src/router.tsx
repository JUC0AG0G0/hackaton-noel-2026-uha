import { createBrowserRouter } from 'react-router-dom';
import Layout from './components/Layout';
import APropos from './pages/APropos';
import Accueil, { VersAccueil } from './pages/Accueil';
import Confidentialite from './pages/Confidentialite';
import MentionsLegales from './pages/MentionsLegales';

// Une ligne par page : ajoute ta route ici.
export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Accueil /> },
      { path: 'a-propos', element: <APropos /> },
      { path: 'mentions-legales', element: <MentionsLegales /> },
      { path: 'confidentialite', element: <Confidentialite /> },
      // Page inconnue : retour à l'accueil.
      { path: '*', element: <VersAccueil /> },
    ],
  },
]);
