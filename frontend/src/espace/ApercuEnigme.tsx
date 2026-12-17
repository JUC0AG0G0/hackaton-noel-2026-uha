import type { SaisieEnigme } from '../api';
import { chiffrerCesar, masquer, melangeApercu } from './apercu';
import CodeADecoder from './CodeADecoder';

/** Ce que verra le destinataire, mis à jour pendant la saisie (sans la solution, bien sûr). */
export default function ApercuEnigme({ saisie }: Readonly<{ saisie: SaisieEnigme }>) {
  const code =
    saisie.type === 'cesar' && saisie.solution
      ? chiffrerCesar(saisie.solution, saisie.decalage ?? 3)
      : saisie.type === 'mot-mystere' && saisie.solution
        ? masquer(saisie.solution)
        : null;
  const lettres = saisie.type === 'anagramme' && saisie.solution ? melangeApercu(saisie.solution) : null;
  const choix = saisie.type === 'qcm' ? (saisie.choix ?? []).filter((c) => c.trim()) : [];

  return (
    <aside className="flex flex-col gap-3 rounded-xl border-4 border-dashed border-[var(--sapin)] bg-white/80 p-4" aria-label="Aperçu de l’énigme">
      <p className="etiquette m-0 self-start text-sm">👀 Ce que verra ton destinataire</p>
      {!saisie.scenario && !saisie.question ? (
        <p className="m-0 italic opacity-70">Écris un scénario et une question pour voir l’aperçu.</p>
      ) : (
        <>
          {saisie.scenario && <p className="m-0 italic">{saisie.scenario}</p>}
          {saisie.question && <p className={`m-0 font-bold ${saisie.type === 'rebus' ? 'text-4xl' : 'text-lg'}`}>{saisie.question}</p>}
        </>
      )}
      {lettres && (
        <p className="m-0 flex flex-wrap gap-1" aria-label={`Lettres mélangées : ${lettres}`}>
          {[...lettres].map((lettre, i) => (
            <span key={i} aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-100 text-lg font-bold">
              {lettre}
            </span>
          ))}
        </p>
      )}
      {code && <CodeADecoder type={saisie.type} code={code} />}
      {choix.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {choix.map((c, i) => (
            <span key={i} className="rounded-lg border-[3px] border-[var(--houx)] bg-[var(--neige)] px-3 py-1 font-bold text-[var(--houx)]">
              {c}
            </span>
          ))}
        </div>
      )}
      {saisie.type === 'cadenas' && <p className="m-0 font-mono text-lg">🔒 _ _ _ _</p>}
      {saisie.type === 'anagramme' && lettres && <p className="m-0 text-xs opacity-70">Le mélange définitif est tiré au hasard à l’enregistrement.</p>}
      {saisie.indice && <p className="m-0 text-sm">💡 Indice affiché après 3 essais ratés : {saisie.indice}</p>}
    </aside>
  );
}
