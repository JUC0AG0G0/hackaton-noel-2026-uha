import { useEffect, useState } from 'react';
import GobeCadeaux from './GobeCadeaux';
import SauveCadeaux from './SauveCadeaux';

/** Première apparition, puis intervalle entre deux passages, et durée d'un passage. */
export const PREMIERE_APPARITION_MS = 15_000;
export const INTERVALLE_APPARITION_MS = 45_000;
export const DUREE_PASSAGE_MS = 9_000;

/** De temps en temps, le Gobe-Cadeaux traverse le bas de l'écran ; un clic dessus ouvre le mini-jeu caché. */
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
          className={`chapardeur ${passage % 2 ? '' : 'chapardeur-retour'}`}
          aria-label="Une drôle de créature verte vole des cadeaux… Attrape-la !"
          onClick={() => {
            setVisible(false);
            setJeu(true);
          }}
        >
          <GobeCadeaux taille={72} />
        </button>
      )}
      {jeu && <SauveCadeaux onFermer={() => setJeu(false)} />}
    </>
  );
}
