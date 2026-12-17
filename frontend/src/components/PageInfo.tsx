import type { ReactNode } from 'react';
import RetourAccueil from './RetourAccueil';

type Props = Readonly<{
  titre: string;
  /** Texte d'introduction, affiché sous le titre. */
  chapo?: ReactNode;
  children: ReactNode;
}>;

/** Mise en page des pages de texte (à propos, pages légales) : titre, blocs, bouton de retour en haut et en bas. */
export default function PageInfo({ titre, chapo, children }: Props) {
  return (
    <div className="min-h-dvh bg-[var(--sapin)] px-4 pt-10 pb-20 text-slate-900">
      <article className="mx-auto flex max-w-3xl flex-col gap-6">
        <header className="flex flex-col gap-3 rounded-2xl bg-white p-6 shadow md:p-8">
          <RetourAccueil className="self-start" />
          <h1 className="m-0 text-3xl font-bold md:text-4xl">{titre}</h1>
          {chapo}
        </header>
        {children}
        <RetourAccueil className="self-center" />
      </article>
    </div>
  );
}

/** Un bloc de texte titré. */
export function Section({ titre, children }: Readonly<{ titre: string; children: ReactNode }>) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-6 shadow">
      <h2 className="m-0 text-2xl font-bold">{titre}</h2>
      {children}
    </section>
  );
}
