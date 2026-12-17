/** Flocons et pères Noël décoratifs, placés de façon régulière (rendu identique à chaque visite). */
export const NOMBRE_FLOCONS = 28;

/** Un élément sur sept est un père Noël qui tombe en tournoyant. */
export const PERE_NOEL_TOUS_LES = 7;

export default function Neige({ tempete = false }: Readonly<{ tempete?: boolean }>) {
  return (
    <div aria-hidden="true" className={tempete ? 'tempete' : undefined} data-testid="neige">
      {Array.from({ length: NOMBRE_FLOCONS * (tempete ? 3 : 1) }, (_, i) => {
        const pereNoel = i % PERE_NOEL_TOUS_LES === 3;
        return (
          <span
            key={i}
            className={pereNoel ? 'flocon flocon-pere-noel' : 'flocon'}
            style={{
              left: `${(i * 37) % 100}%`,
              fontSize: pereNoel ? '1.6rem' : `${0.6 + ((i * 7) % 10) / 10}rem`,
              animationDuration: `${(pereNoel ? 14 : 8) + ((i * 13) % 9)}s`,
              animationDelay: `${-((i * 5) % 11)}s`,
            }}
          >
            {pereNoel ? '🎅' : '❄'}
          </span>
        );
      })}
    </div>
  );
}
