/** Couleurs des ampoules, dans l'ordre (rendu identique à chaque visite). */
export const COULEURS_AMPOULES = ['#ff2d55', '#ffd60a', '#30d158', '#0a84ff', '#ff9f0a'];
export const NOMBRE_AMPOULES = 24;

/** Guirlande lumineuse décorative sous la frise du haut. */
export default function Guirlande() {
  return (
    <div className="guirlande" aria-hidden="true" data-testid="guirlande">
      {Array.from({ length: NOMBRE_AMPOULES }, (_, i) => {
        const couleur = COULEURS_AMPOULES[i % COULEURS_AMPOULES.length];
        return (
          <span
            key={i}
            className="ampoule"
            style={{ background: couleur, boxShadow: `0 0 10px 3px ${couleur}`, animationDelay: `${(i % 3) * 0.53}s` }}
          />
        );
      })}
    </div>
  );
}
