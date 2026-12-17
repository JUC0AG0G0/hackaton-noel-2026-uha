import { Outlet, ScrollRestoration } from 'react-router-dom';
import Chapardeur from './Chapardeur';
import Guirlande from './Guirlande';
import Neige from './Neige';
import Paysage from './Paysage';
import PiedDePage from './PiedDePage';
import Secrets from './Secrets';
import SurpriseDuPereNoel from './SurpriseDuPereNoel';

export default function Layout() {
  return (
    <>
      <Paysage />
      <Guirlande />
      <Neige />
      {/* Même plan que la neige : derrière le contenu */}
      <Chapardeur />
      <main className="relative">
        <Outlet />
      </main>
      <PiedDePage />
      <SurpriseDuPereNoel />
      <Secrets />
      {/* Chaque nouvelle page s'ouvre en haut ; « Précédent » retrouve la position quittée. */}
      <ScrollRestoration />
    </>
  );
}
