import { useState } from 'react';
import type { TypeEnigme } from '../api';

/** Décale chaque lettre (pour la roue de décodage ; c'est au joueur de trouver le bon décalage). */
export function decaler(texte: string, decalage: number): string {
  return texte.replace(/[A-Z]/g, (l) => String.fromCharCode(((l.charCodeAt(0) - 65 - decalage) % 26 + 26) % 26 + 65));
}

/** Affiche le texte à décoder d'un message codé ou d'un mot mystère, avec ses outils. */
export default function CodeADecoder({ type, code }: Readonly<{ type: TypeEnigme; code: string }>) {
  const [decalage, setDecalage] = useState(0);

  if (type === 'mot-mystere') {
    return (
      <p className="m-0 flex flex-wrap gap-1" aria-label={`Mot mystère : ${code.replaceAll('_', 'blanc')}`}>
        {code.split(' ').map((lettre, i) => (
          <span key={i} aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-lg border-b-4 border-[var(--sapin)] bg-white text-xl font-bold">
            {lettre === '_' ? '' : lettre}
          </span>
        ))}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 rounded-xl bg-slate-900 p-3 font-mono text-xl tracking-widest text-yellow-200">{code}</p>
      <label className="flex flex-col gap-1 font-bold">
        Roue de décodage : recule les lettres de {decalage} rang{decalage > 1 ? 's' : ''}
        <input type="range" min={0} max={25} value={decalage} onChange={(e) => setDecalage(Number(e.target.value))} />
      </label>
      <p className="m-0 font-mono text-lg" aria-live="polite">
        {decaler(code, decalage)}
      </p>
    </div>
  );
}
