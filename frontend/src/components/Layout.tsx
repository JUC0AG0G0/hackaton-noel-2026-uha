import { Outlet, ScrollRestoration } from 'react-router-dom';
import Neige from './Neige';
import PiedDePage from './PiedDePage';
import SurpriseDuPereNoel from './SurpriseDuPereNoel';

export default function Layout() {
  return (
    <>
      <Neige />
      <main className="relative">
        <Outlet />
      </main>
      <PiedDePage />
      <SurpriseDuPereNoel />
      {/* Chaque nouvelle page s'ouvre en haut ; « Précédent » retrouve la position quittée. */}
      <ScrollRestoration />
    </>
  );
}
