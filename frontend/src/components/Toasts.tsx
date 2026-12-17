import { useEffect } from 'react';

/** Durée d'affichage d'une notification dans la page. */
export const DUREE_TOAST_MS = 7000;

export type Toast = { id: number; texte: string };

/** Notifications dans la page, en bas à droite (lues par les lecteurs d'écran). */
export default function Toasts({ toasts, onFermer }: Readonly<{ toasts: Toast[]; onFermer: (id: number) => void }>) {
  useEffect(() => {
    if (toasts.length === 0) return;
    const minuteur = setTimeout(() => onFermer(toasts[0].id), DUREE_TOAST_MS);
    return () => clearTimeout(minuteur);
  }, [toasts, onFermer]);

  return (
    <div role="status" aria-live="polite" className="fixed right-3 bottom-3 z-40 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="carte flex items-start justify-between gap-2 border-[var(--or)] p-3 shadow-lg">
          <p className="m-0 font-semibold">{t.texte}</p>
          <button type="button" aria-label="Fermer la notification" className="border-0 bg-transparent text-lg leading-none" onClick={() => onFermer(t.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
