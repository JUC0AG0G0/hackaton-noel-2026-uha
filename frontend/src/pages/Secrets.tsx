import { useState } from 'react';
import PageInfo, { Section } from '../components/PageInfo';
import { DETAILS_SECRETS, SECRETS, secretsTrouves, type Secret } from '../secrets';

const TOUS = Object.keys(SECRETS) as Secret[];

/** Page « Mes secrets » : les surprises déjà découvertes sur cet appareil, et des indices pour les autres. */
export default function MesSecrets() {
  const [trouves, setTrouves] = useState(secretsTrouves);
  const oublier = () => {
    try {
      localStorage.removeItem('lutin-code:secrets');
    } catch {
      // stockage indisponible : rien à oublier
    }
    setTrouves([]);
  };

  return (
    <PageInfo
      titre="🔍 Mes secrets"
      chapo={
        <p className="m-0 text-lg">
          Tu as trouvé <strong>{trouves.length} secret{trouves.length > 1 ? 's' : ''} sur {TOUS.length}</strong> sur cet appareil.
          {trouves.length === TOUS.length ? ' Bravo, rien n’échappe à tes yeux de lutin ! 🏆' : ' Les autres se cachent encore…'}
        </p>
      }
    >
      <Section titre="Les surprises du site">
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
          {TOUS.map((secret) => {
            const trouve = trouves.includes(secret);
            return (
              <li key={secret} className={`rounded-xl border-2 p-3 ${trouve ? 'border-[var(--sapin)] bg-white' : 'border-dashed border-[var(--houx)] bg-white/50'}`}>
                <p className="m-0 font-bold">{trouve ? `✅ ${SECRETS[secret]}` : '🔒 Secret pas encore trouvé'}</p>
                <p className="m-0 text-sm">{trouve ? DETAILS_SECRETS[secret].comment : `Indice : ${DETAILS_SECRETS[secret].indice}`}</p>
              </li>
            );
          })}
        </ul>
      </Section>
      {trouves.length > 0 && (
        <button type="button" className="bouton bouton-discret self-center" onClick={oublier}>
          Tout oublier et recommencer la chasse
        </button>
      )}
    </PageInfo>
  );
}
