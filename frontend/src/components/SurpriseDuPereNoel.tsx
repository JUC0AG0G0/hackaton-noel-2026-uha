import { useEffect, useState } from 'react';
import { signalerSecret } from '../secrets';
import Neige from './Neige';

/** Le code secret : ↑ ↑ ↓ ↓ ← → ← → B A. */
export const CODE_SECRET = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

/** Surprise cachée (une « papillote surprise », pas un œuf) : tempête de neige et message du père Noël. */
export default function SurpriseDuPereNoel() {
  const [ouverte, setOuverte] = useState(false);

  useEffect(() => {
    let rang = 0;
    const ecouter = (evenement: KeyboardEvent) => {
      const attendue = CODE_SECRET[rang];
      rang = evenement.key.toLowerCase() === attendue.toLowerCase() ? rang + 1 : Number(evenement.key === CODE_SECRET[0]);
      if (rang === CODE_SECRET.length) {
        rang = 0;
        setOuverte(true);
        signalerSecret('papillote');
      }
    };
    window.addEventListener('keydown', ecouter);
    return () => window.removeEventListener('keydown', ecouter);
  }, []);

  if (!ouverte) return null;
  return (
    <div role="dialog" aria-label="Papillote surprise" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <Neige tempete />
      <div className="carte max-w-md text-center">
        <p className="m-0 text-5xl" aria-hidden="true">🦌🛷🎅</p>
        <h2 className="text-2xl text-[var(--houx)]">Ho ho ho, petit malin !</h2>
        <p>Tu as trouvé la papillote cachée. Les lutins te nomment officiellement « Chef des énigmes » pour ce Noël.</p>
        <button type="button" className="bouton" onClick={() => setOuverte(false)}>
          Refermer la papillote
        </button>
      </div>
    </div>
  );
}
