import { Outlet, ScrollRestoration } from 'react-router-dom';
import PiedDePage from './PiedDePage';

export default function Layout() {
  return (
    <>
      <main>
        <Outlet />
      </main>
      <PiedDePage />
      {/* Chaque nouvelle page s'ouvre en haut ; « Précédent » retrouve la position quittée. */}
      <ScrollRestoration />
    </>
  );
}
