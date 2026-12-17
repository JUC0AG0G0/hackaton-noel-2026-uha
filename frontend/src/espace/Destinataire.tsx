import type { Moi } from '../api';

/** À qui il offre : révélé seulement quand son destinataire a résolu son énigme. */
export default function Destinataire({ destinataire }: Readonly<{ destinataire: NonNullable<Moi['destinataire']> }>) {
  return (
    <section className="carte flex flex-col gap-3" aria-labelledby="titre-destinataire">
      <h2 id="titre-destinataire" className="m-0 text-2xl text-[var(--houx)]">🎁 Mon destinataire</h2>
      {destinataire.verrouille ? (
        <p className="m-0">🔒 Il se cache encore : il doit d’abord résoudre ton énigme. Reviens plus tard !</p>
      ) : (
        <>
          <p className="m-0 text-xl">
            Tu es le père Noël de <strong>{destinataire.prenom}</strong> !
          </p>
          {destinataire.interets.length > 0 ? (
            <p className="m-0">Ses envies : {destinataire.interets.join(', ')}.</p>
          ) : (
            <p className="m-0">Pas d’envie particulière : laisse parler ton imagination.</p>
          )}
        </>
      )}
    </section>
  );
}
