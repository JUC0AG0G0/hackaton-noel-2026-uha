import { useCallback, useEffect, useState } from 'react';
import { signalerSecret } from '../secrets';
import { aleaCrypto } from '../components/sauveCadeauxLogique';
import { avancer, lacher, nouvelleLivraison, verdictLivraison, X_TRAINEAU, type Alea, type Livraison } from './livraison';

export const PAS_MS = 50;

/** Jeu caché du traîneau : lâcher les cadeaux pile dans les cheminées qui défilent. */
export default function LivraisonExpress({ onFermer, alea = aleaCrypto }: Readonly<{ onFermer: () => void; alea?: Alea }>) {
  const [partie, setPartie] = useState<Livraison | null>(null);

  useEffect(() => signalerSecret('livraison'), []);

  useEffect(() => {
    if (!partie || partie.reste <= 0) return;
    const minuteur = setInterval(() => setPartie((p) => (p ? avancer(p, PAS_MS / 1000, alea) : p)), PAS_MS);
    return () => clearInterval(minuteur);
  }, [partie === null, partie?.reste === 0, alea]); // eslint-disable-line react-hooks/exhaustive-deps

  const action = useCallback(() => setPartie((p) => (!p || p.reste <= 0 ? nouvelleLivraison() : lacher(p))), []);

  useEffect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        action();
      } else if (e.key === 'Escape') onFermer();
    };
    window.addEventListener('keydown', auClavier);
    return () => window.removeEventListener('keydown', auClavier);
  }, [action, onFermer]);

  const fini = partie !== null && partie.reste <= 0;
  return (
    <div role="dialog" aria-modal="true" aria-label="Livraison express" className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="carte flex w-full max-w-lg flex-col gap-3">
        <h2 className="m-0 text-center text-2xl">🛷 Livraison express</h2>
        <p className="m-0 text-center text-sm">Clique (ou Espace) pour lâcher un cadeau : il doit tomber pile dans une cheminée !</p>
        {partie && (
          <p className="m-0 flex justify-between font-bold" aria-live="polite">
            <span>⏱ {Math.ceil(partie.reste)} s</span>
            <span>🎁 Livrés : {partie.livres}</span>
            <span>❄️ Ratés : {partie.rates}</span>
          </p>
        )}
        <button type="button" className="jeu-ciel relative h-72 w-full cursor-pointer overflow-hidden rounded-lg border-4 border-dashed border-[var(--sapin)] p-0" onClick={action} aria-label={partie && !fini ? 'Lâcher un cadeau' : 'Lancer la tournée'}>
          <span className="lune-jeu" aria-hidden="true" />
          <span className="visee-jeu" style={{ left: `${X_TRAINEAU}%` }} aria-hidden="true" />
          {partie?.cheminees.map((c) => (
            <span key={c.id} className="maison-jeu" style={{ left: `${c.x}%` }} aria-hidden="true">
              <span className="maison-fumee" />
              <span className="maison-cheminee" />
              <span className="maison-toit" />
              <span className="maison-murs">
                <span className="maison-fenetre" />
                <span className="maison-fenetre" />
              </span>
            </span>
          ))}
          <span className="sol-jeu" aria-hidden="true" />
          {partie?.cadeaux.map((c) => (
            <span key={c.id} className="cadeau-jeu" style={{ left: `${X_TRAINEAU}%`, top: `${14 + c.y * 0.38}%`, rotate: `${c.y * 4}deg` }} aria-hidden="true">🎁</span>
          ))}
          <span className="traineau-jeu" style={{ left: `${X_TRAINEAU}%` }} aria-hidden="true">🦌🦌🛷🎅</span>
          {partie?.dernier && !fini && (
            <span key={partie.livres + partie.rates} className="resultat-jeu" aria-hidden="true">{partie.dernier === 'livre' ? 'Livré ! 🎉' : 'Raté… ❄️'}</span>
          )}
          {(!partie || fini) && (
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 p-4 text-[var(--neige)]">
              {fini && <strong className="text-2xl">{partie.livres} cadeau{partie.livres > 1 ? 'x' : ''} livré{partie.livres > 1 ? 's' : ''}</strong>}
              {fini && <span>{verdictLivraison(partie.livres)}</span>}
              <span className="etiquette">{fini ? 'Clique pour repartir' : 'Clique pour décoller'}</span>
            </span>
          )}
        </button>
        <button type="button" className="bouton bouton-discret self-end" onClick={onFermer}>Fermer</button>
      </div>
    </div>
  );
}
