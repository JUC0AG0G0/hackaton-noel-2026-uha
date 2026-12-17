import { hasard } from '../hasard';

/** Flocons, pères Noël et cadeaux décoratifs, éparpillés au hasard (rendu identique à chaque visite). */
export const NOMBRE_FLOCONS = 60;

/** Environ un élément sur six est un père Noël ou un cadeau, qui tombent en tournoyant. */
const SURPRISES = ['🎅', '🎁', '🎁', '🎀'];

function motif(i: number): { emoji: string; classe: string } {
  if (hasard(i, 11) < 0.17) return { emoji: SURPRISES[Math.floor(hasard(i, 12) * SURPRISES.length)], classe: 'flocon flocon-pere-noel' };
  return { emoji: hasard(i, 13) < 0.5 ? '❄' : '❅', classe: 'flocon' };
}

/** tempete : trois fois plus de flocons ; intensite multiplie encore (et accélère) la tempête. */
export default function Neige({ tempete = false, intensite = 1 }: Readonly<{ tempete?: boolean; intensite?: number }>) {
  const graine = tempete ? 100 + intensite : 0;
  return (
    <div aria-hidden="true" className={tempete ? 'tempete' : undefined} data-testid="neige">
      {Array.from({ length: NOMBRE_FLOCONS * (tempete ? 3 : 1) * intensite }, (_, i) => {
        const { emoji, classe } = motif(i + graine * 1000);
        const surprise = emoji !== '❄' && emoji !== '❅';
        const duree = (surprise ? 12 : 7) + hasard(i, graine + 1) * 9;
        return (
          <span
            key={i}
            className={classe}
            style={{
              left: `${hasard(i, graine + 2) * 100}%`,
              fontSize: surprise ? `${1.2 + hasard(i, graine + 3) * 0.8}rem` : `${0.5 + hasard(i, graine + 3) * 1.1}rem`,
              opacity: surprise ? 1 : 0.5 + hasard(i, graine + 4) * 0.5,
              animationDuration: `${duree / intensite}s`,
              animationDelay: `${-hasard(i, graine + 5) * duree}s`,
              ['--derive' as string]: `${(hasard(i, graine + 6) - 0.5) * 30}vw`,
            }}
          >
            {emoji}
          </span>
        );
      })}
    </div>
  );
}
