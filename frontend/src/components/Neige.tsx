/** Flocons décoratifs, placés de façon régulière (pas de hasard : rendu identique à chaque visite). */
export const NOMBRE_FLOCONS = 28;

export default function Neige({ tempete = false }: Readonly<{ tempete?: boolean }>) {
  return (
    <div aria-hidden="true" className={tempete ? 'tempete' : undefined} data-testid="neige">
      {Array.from({ length: NOMBRE_FLOCONS * (tempete ? 3 : 1) }, (_, i) => (
        <span
          key={i}
          className="flocon"
          style={{
            left: `${(i * 37) % 100}%`,
            fontSize: `${0.6 + ((i * 7) % 10) / 10}rem`,
            animationDuration: `${8 + ((i * 13) % 9)}s`,
            animationDelay: `${-((i * 5) % 11)}s`,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}
