import { useEffect, useState } from 'react';

export type Reste = { jours: number; heures: number; minutes: number; secondes: number; fini: boolean };

/** Temps restant jusqu'à une date, découpé pour l'affichage. */
export function resteJusqua(cible: Date, maintenant = new Date()): Reste {
  const ms = Math.max(0, cible.getTime() - maintenant.getTime());
  const s = Math.floor(ms / 1000);
  return { jours: Math.floor(s / 86_400), heures: Math.floor((s % 86_400) / 3600), minutes: Math.floor((s % 3600) / 60), secondes: s % 60, fini: ms === 0 };
}

const deux = (n: number) => String(n).padStart(2, '0');

/** Compte à rebours jusqu'à l'ouverture des cadeaux, rafraîchi chaque seconde. */
export default function CompteARebours({ cible, titre = 'Ouverture des cadeaux dans' }: Readonly<{ cible: string; titre?: string }>) {
  const date = new Date(cible);
  const [reste, setReste] = useState(() => resteJusqua(date));

  useEffect(() => {
    const minuteur = setInterval(() => setReste(resteJusqua(new Date(cible))), 1000);
    return () => clearInterval(minuteur);
  }, [cible]);

  if (reste.fini) {
    return (
      <p className="etiquette m-0 self-start text-lg" role="status">
        🎄 C’est l’heure de déballer les cadeaux !
      </p>
    );
  }
  const cases: [number, string][] = [
    [reste.jours, 'jours'],
    [reste.heures, 'h'],
    [reste.minutes, 'min'],
    [reste.secondes, 's'],
  ];
  return (
    <section className="carte flex flex-col items-center gap-2 text-center" aria-label={`${titre} ${reste.jours} jours ${reste.heures} heures ${reste.minutes} minutes`}>
      <h2 className="m-0 text-xl">⏳ {titre}</h2>
      <div className="flex gap-2" aria-hidden="true">
        {cases.map(([valeur, unite]) => (
          <span key={unite} className="flex min-w-16 flex-col rounded-lg border-4 border-[var(--encre)] bg-[var(--houx)] px-2 py-1 text-[var(--neige)] shadow-[4px_4px_0_var(--encre)]">
            <strong className="font-[Bungee] text-3xl">{unite === 'jours' ? valeur : deux(valeur)}</strong>
            <span className="text-xs">{unite}</span>
          </span>
        ))}
      </div>
      <p className="m-0 text-sm">le {date.toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })}</p>
    </section>
  );
}
