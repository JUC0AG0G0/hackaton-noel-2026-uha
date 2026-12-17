/** Flocons et pères Noël décoratifs, placés de façon régulière (rendu identique à chaque visite). */
export const NOMBRE_FLOCONS = 28;

/** Un élément sur sept est un père Noël, un autre un cadeau, qui tombent en tournoyant. */
export const PERE_NOEL_TOUS_LES = 7;

function motif(i: number): { emoji: string; classe: string } {
  if (i % PERE_NOEL_TOUS_LES === 3) return { emoji: '🎅', classe: 'flocon flocon-pere-noel' };
  if (i % PERE_NOEL_TOUS_LES === 6) return { emoji: '🎁', classe: 'flocon flocon-pere-noel' };
  return { emoji: '❄', classe: 'flocon' };
}

/** tempete : trois fois plus de flocons ; intensite multiplie encore (et accélère) la tempête. */
export default function Neige({ tempete = false, intensite = 1 }: Readonly<{ tempete?: boolean; intensite?: number }>) {
  return (
    <div aria-hidden="true" className={tempete ? 'tempete' : undefined} data-testid="neige">
      {Array.from({ length: NOMBRE_FLOCONS * (tempete ? 3 : 1) * intensite }, (_, i) => {
        const { emoji, classe } = motif(i);
        const pereNoel = emoji !== '❄';
        return (
          <span
            key={i}
            className={classe}
            style={{
              left: `${(i * 37) % 100}%`,
              fontSize: pereNoel ? '1.6rem' : `${0.6 + ((i * 7) % 10) / 10}rem`,
              animationDuration: `${((pereNoel ? 14 : 8) + ((i * 13) % 9)) / intensite}s`,
              animationDelay: `${-((i * 5) % 11)}s`,
            }}
          >
            {emoji}
          </span>
        );
      })}
    </div>
  );
}
