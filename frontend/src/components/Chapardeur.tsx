import { useEffect, useState } from 'react';
import GobeCadeaux from './GobeCadeaux';
import SauveCadeaux from './SauveCadeaux';
import { signalerSecret } from '../secrets';

/** Première apparition, puis intervalle entre deux chutes, et durée d'une chute. */
export const PREMIERE_APPARITION_MS = 10_000;
export const INTERVALLE_APPARITION_MS = 30_000;
export const DUREE_PASSAGE_MS = 14_000;

/** De temps en temps, le Gobe-Cadeaux tombe avec la neige ; un clic dessus ouvre le mini-jeu caché. */
export default function Chapardeur() {
  const [visible, setVisible] = useState(false);
  const [passage, setPassage] = useState(0);
  const [jeu, setJeu] = useState(false);

  useEffect(() => {
    if (jeu) return;
    let disparition: ReturnType<typeof setTimeout>;
    const apparaitre = () => {
      setPassage((p) => p + 1);
      setVisible(true);
      disparition = setTimeout(() => setVisible(false), DUREE_PASSAGE_MS);
    };
    const premiere = setTimeout(apparaitre, PREMIERE_APPARITION_MS);
    const suivantes = setInterval(apparaitre, INTERVALLE_APPARITION_MS);
    return () => {
      clearTimeout(premiere);
      clearInterval(suivantes);
      clearTimeout(disparition);
    };
  }, [jeu]);

  return (
    <>
      {visible && !jeu && (
        <button
          key={passage}
          type="button"
          className="chapardeur"
          style={{ left: `${10 + ((passage * 37) % 75)}%` }}
          aria-label="Une drôle de créature verte vole des cadeaux… Attrape-la !"
          onClick={() => {
            setVisible(false);
            setJeu(true);
            signalerSecret('gobe-cadeaux');
          }}
        >
          <GobeCadeaux taille={72} />
        </button>
      )}
      {jeu && <SauveCadeaux onFermer={() => setJeu(false)} />}
    </>
  );
}
