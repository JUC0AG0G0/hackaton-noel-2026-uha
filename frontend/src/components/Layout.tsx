import { Outlet, ScrollRestoration } from 'react-router-dom';
import Chapardeur from './Chapardeur';
import Guirlande from './Guirlande';
import Neige from './Neige';
import PiedDePage from './PiedDePage';
import SurpriseDuPereNoel from './SurpriseDuPereNoel';

export default function Layout() {
  return (
    <>
      <Guirlande />
      <Neige />
      <main className="relative">
        <Outlet />
      </main>
      <PiedDePage />
      <SurpriseDuPereNoel />
      <Chapardeur />
      {/* Chaque nouvelle page s'ouvre en haut ; « Précédent » retrouve la position quittée. */}
      <ScrollRestoration />
    </>
  );
}
