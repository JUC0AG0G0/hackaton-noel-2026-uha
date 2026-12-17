import { useEffect, useRef, useState } from 'react';
import { signalerSecret } from '../secrets';
import { glisser, hauteur, nouvelleTour, poser, verdictTour, type Tour } from './tour';
import type { SceneTour } from './tourScene';

/** Jeu caché du lutin danseur : empiler des paquets en 3D le plus haut possible. */
export default function TourDeCadeaux({ onFermer }: Readonly<{ onFermer: () => void }>) {
  const canevas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SceneTour | null>(null);
  const tour = useRef<Tour>(nouvelleTour());
  const [etat, setEtat] = useState<Tour>(tour.current);
  const [indisponible, setIndisponible] = useState(false);

  useEffect(() => {
    signalerSecret('tour');
    let actif = true;
    let image = 0;
    let avant = performance.now();
    // three.js n'est chargé qu'à l'ouverture du jeu
    import('./tourScene')
      .then(({ creerScene }) => {
        if (!actif || !canevas.current) return;
        scene.current = creerScene(canevas.current);
        const boucle = (maintenant: number) => {
          tour.current = glisser(tour.current, Math.min(0.05, (maintenant - avant) / 1000));
          avant = maintenant;
          scene.current?.dessiner(tour.current);
          image = requestAnimationFrame(boucle);
        };
        image = requestAnimationFrame(boucle);
      })
      .catch(() => setIndisponible(true));
    return () => {
      actif = false;
      cancelAnimationFrame(image);
      scene.current?.liberer();
    };
  }, []);

  const jouer = () => {
    tour.current = tour.current.fini ? nouvelleTour() : poser(tour.current);
    setEtat(tour.current);
  };

  useEffect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        jouer();
      } else if (e.key === 'Escape') onFermer();
    };
    window.addEventListener('keydown', auClavier);
    return () => window.removeEventListener('keydown', auClavier);
  }, [onFermer]);

  return (
    <div role="dialog" aria-modal="true" aria-label="La tour de cadeaux" className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="carte flex w-full max-w-lg flex-col gap-3">
        <h2 className="m-0 text-center text-2xl">🧝 La tour de cadeaux</h2>
        <p className="m-0 text-center text-sm">
          Clique (ou appuie sur Espace) pour poser le paquet pile sur la pile. Ce qui dépasse tombe sous le sapin !
        </p>
        <p className="m-0 flex justify-between font-bold" aria-live="polite">
          <span>🎁 Étages : {hauteur(etat)}</span>
          <span>✨ Parfaits : {etat.parfaits}</span>
        </p>
        <button type="button" className="jeu-scene relative h-80 w-full cursor-pointer overflow-hidden rounded-lg border-4 border-dashed border-[var(--sapin)] p-0" onClick={jouer} aria-label={etat.fini ? 'Rejouer' : 'Poser le paquet'}>
          <canvas ref={canevas} className="h-full w-full" />
          {indisponible && <span className="absolute inset-0 flex items-center justify-center p-4">La 3D n’est pas disponible sur cet appareil.</span>}
          {etat.fini && (
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 p-4 text-[var(--neige)]">
              <strong className="text-2xl">{hauteur(etat)} étage{hauteur(etat) > 1 ? 's' : ''} !</strong>
              <span>{verdictTour(hauteur(etat))}</span>
              <span className="etiquette">Clique pour rejouer</span>
            </span>
          )}
        </button>
        <button type="button" className="bouton bouton-discret self-end" onClick={onFermer}>Fermer</button>
      </div>
    </div>
  );
}
