import { useCallback, useEffect, useRef, useState } from 'react';
import GobeCadeaux from './GobeCadeaux';
import {
  aleaCrypto,
  DUREE_CADEAU_MS,
  DUREE_PARTIE_S,
  nouveauCadeau,
  verdict,
  type Alea,
  type Cadeau,
} from './sauveCadeauxLogique';

type Phase = 'regles' | 'jeu' | 'fin';

/** Mini-jeu caché : attrape les cadeaux avant que le Gobe-Cadeaux ne les mette dans son sac. Idée de Leila. */
export default function SauveCadeaux({
                                       onFermer,
                                       alea = aleaCrypto,
                                     }: Readonly<{ onFermer: () => void; alea?: Alea }>) {
  const [phase, setPhase] = useState<Phase>('regles');
  const [reste, setReste] = useState(DUREE_PARTIE_S);
  const [cadeau, setCadeau] = useState<Cadeau | null>(null);
  const [sauves, setSauves] = useState(0);
  const [voles, setVoles] = useState(0);
  const prochainId = useRef(0);

  const lancer = () => {
    setSauves(0);
    setVoles(0);
    setReste(DUREE_PARTIE_S);
    setCadeau(nouveauCadeau(prochainId.current++, alea));
    setPhase('jeu');
  };

  // Compte à rebours de la partie
  useEffect(() => {
    if (phase !== 'jeu') return;
    const minuteur = setInterval(() => setReste((r) => r - 1), 1000);
    return () => clearInterval(minuteur);
  }, [phase]);

  useEffect(() => {
    if (phase === 'jeu' && reste <= 0) {
      setCadeau(null);
      setPhase('fin');
    }
  }, [phase, reste]);

  // Un cadeau pas attrapé à temps finit dans le sac
  useEffect(() => {
    if (phase !== 'jeu' || !cadeau) return;
    const minuteur = setTimeout(() => {
      setVoles((v) => v + 1);
      setCadeau(nouveauCadeau(prochainId.current++, alea));
    }, DUREE_CADEAU_MS);
    return () => clearTimeout(minuteur);
  }, [phase, cadeau, alea]);

  const attraper = useCallback(() => {
    setSauves((s) => s + 1);
    setCadeau(nouveauCadeau(prochainId.current++, alea));
  }, [alea]);

  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && onFermer();
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [onFermer]);

  return (
      <div
          role="dialog"
          aria-modal="true"
          aria-label="Sauve les cadeaux !"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      >
        <div className="carte flex w-full max-w-lg flex-col gap-3">
          <h2 className="m-0 text-center text-2xl">Sauve les cadeaux !</h2>

          {phase === 'regles' && (
              <>
                <div className="flex justify-center">
                  <GobeCadeaux />
                </div>
                <p className="m-0 text-center">
                  Tu as débusqué le <strong>Gobe-Cadeaux</strong> ! Il veut tout mettre dans son sac. Clique sur chaque
                  cadeau avant lui : tu as {DUREE_PARTIE_S} secondes.
                </p>
                <button type="button" className="bouton self-center" onClick={lancer}>
                  C’est parti !
                </button>
              </>
          )}

          {phase === 'jeu' && (
              <>
                <p className="m-0 flex justify-between font-bold" aria-live="polite">
                  <span>⏱ {reste} s</span>
                  <span>🎁 Sauvés : {sauves}</span>
                  <span>👜 Volés : {voles}</span>
                </p>
                <div className="relative h-64 overflow-hidden rounded-lg border-4 border-dashed border-[var(--sapin)] bg-white/60">
                  {/* Le Gobe-Cadeaux fonce sur chaque cadeau : s'il arrive avant ton clic, il l'emporte */}
                  <div
                    key={cadeau?.id ?? 'repos'}
                    className={`gobe-chasseur ${cadeau ? 'gobe-fonce' : ''}`}
                    style={
                      cadeau
                        ? { ['--cible-x' as string]: `${cadeau.x}%`, ['--cible-y' as string]: `${cadeau.y}%`, animationDuration: `${DUREE_CADEAU_MS}ms` }
                        : undefined
                    }
                    data-testid="gobe-chasseur"
                  >
                    <GobeCadeaux taille={56} />
                  </div>
                  {cadeau && (
                      <button
                          key={cadeau.id}
                          type="button"
                          aria-label="Attraper le cadeau"
                          onClick={attraper}
                          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer border-0 bg-transparent text-4xl"
                          style={{ left: `${cadeau.x}%`, top: `${cadeau.y}%` }}
                      >
                        {cadeau.emoji}
                      </button>
                  )}
                </div>
              </>
          )}

          {phase === 'fin' && (
              <>
                <div className="flex justify-center">
                  <GobeCadeaux triste={sauves >= voles} />
                </div>
                <p className="m-0 text-center text-lg font-bold">
                  {sauves} cadeau{sauves > 1 ? 'x' : ''} sauvé{sauves > 1 ? 's' : ''}, {voles} volé
                  {voles > 1 ? 's' : ''}
                </p>
                <p className="m-0 text-center">{verdict(sauves, voles)}</p>
                <button type="button" className="bouton self-center" onClick={lancer}>
                  Rejouer
                </button>
              </>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="etiquette text-xs">Idée originale : Leila</span>
            <button type="button" className="bouton bouton-discret" onClick={onFermer}>
              Fermer
            </button>
          </div>
        </div>
      </div>
  );
}
