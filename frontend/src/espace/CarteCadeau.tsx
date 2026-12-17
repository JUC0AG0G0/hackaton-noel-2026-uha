import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, type VueCadeaux } from '../api';
import Message, { texteErreur, type Retour } from './Message';

type Props = Readonly<{ cadeaux: VueCadeaux; destinataire: string | null; onChangement: () => void }>;

const NOMS = { lien: 'un lien', image: 'une image', video: 'une vidéo' } as const;

/** Cadeau dématérialisé : le père Noël dépose un lien, une image ou une vidéo ; le destinataire le déballe à l'heure dite. */
export default function CarteCadeau({ cadeaux, destinataire, onChangement }: Props) {
  const [mode, setMode] = useState<'lien' | 'fichier'>('lien');
  const [lien, setLien] = useState('');
  const [message, setMessage] = useState('');
  const [fichier, setFichier] = useState<File | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [retour, setRetour] = useState<Retour>(null);

  const deposer = async (e: FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    try {
      await api.deposerCadeau(mode === 'lien' ? { lien, message } : { fichier: fichier ?? undefined, message });
      setRetour({ type: 'ok', texte: 'Cadeau emballé et déposé sous le sapin 🎁' });
      setLien('');
      setFichier(null);
      onChangement();
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
    setEnvoi(false);
  };

  const retirer = async () => {
    try {
      await api.retirerCadeau();
      setRetour({ type: 'ok', texte: 'Cadeau repris.' });
      onChangement();
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
  };

  return (
    <section className="carte flex flex-col gap-4" aria-labelledby="titre-cadeau">
      <h2 id="titre-cadeau" className="m-0 text-2xl">🎀 Cadeau dématérialisé</h2>

      {cadeaux.recu && (
        <div className="rounded-xl bg-white/70 p-3">
          <p className="m-0 font-bold">🎁 Un cadeau t’attend sous le sapin !</p>
          {cadeaux.recu.disponible && !cadeaux.recu.enigmeResolue ? (
            <p className="m-0 text-sm">🔒 Résous l’énigme de ton père Noël pour l’ouvrir.</p>
          ) : cadeaux.recu.disponible ? (
            <Link to="/deballage" className="bouton bouton-or mt-2 no-underline">
              {cadeaux.recu.ouvert ? 'Revoir mon cadeau' : 'Déballer mon cadeau'}
            </Link>
          ) : (
            <p className="m-0 text-sm">Interdit de secouer le paquet : il s’ouvrira à la fin du compte à rebours.</p>
          )}
        </div>
      )}

      {destinataire ? (
        <>
          {cadeaux.envoye ? (
            <div className="flex flex-col gap-2">
              <p className="m-0">
                Tu as offert {NOMS[cadeaux.envoye.type]} à <strong>{destinataire}</strong>
                {cadeaux.envoye.nom && cadeaux.envoye.type !== 'lien' ? ` (${cadeaux.envoye.nom})` : ''}.
                {cadeaux.envoye.ouvert ? ' Il a été déballé ! 🥳' : ''}
              </p>
              {cadeaux.envoye.message && <p className="m-0 italic">« {cadeaux.envoye.message} »</p>}
              {!cadeaux.envoye.ouvert && (
                <button type="button" className="bouton bouton-discret self-start" onClick={() => void retirer()}>
                  Reprendre le cadeau
                </button>
              )}
            </div>
          ) : (
            <p className="m-0">Glisse un petit plus pour {destinataire} : un lien, une photo ou une vidéo, à déballer au moment venu.</p>
          )}

          {!cadeaux.envoye?.ouvert && (
            <form className="flex flex-col gap-3" onSubmit={deposer}>
              <fieldset className="m-0 flex gap-2 border-0 p-0">
                <legend className="mb-2 font-bold">{cadeaux.envoye ? 'Remplacer par' : 'J’offre'}</legend>
                {(['lien', 'fichier'] as const).map((choix) => (
                  <button
                    key={choix}
                    type="button"
                    aria-pressed={mode === choix}
                    onClick={() => setMode(choix)}
                    className={`rounded-lg border-2 border-[var(--encre)] px-3 py-1 font-bold ${mode === choix ? 'bg-[var(--sapin)] text-white' : 'bg-white'}`}
                  >
                    {choix === 'lien' ? '🔗 Un lien' : '📷 Une image ou vidéo'}
                  </button>
                ))}
              </fieldset>
              {mode === 'lien' ? (
                <label className="flex flex-col gap-1 font-bold">
                  Le lien (bon d’achat, playlist, carte…)
                  <input key="lien" required type="url" className="champ font-normal" placeholder="https://…" value={lien} onChange={(e) => setLien(e.target.value)} />
                </label>
              ) : (
                <label className="flex flex-col gap-1 font-bold">
                  Image ou vidéo (50 Mo maximum)
                  <input key="fichier" required type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime" className="champ font-normal" onChange={(e) => setFichier(e.target.files?.[0] ?? null)} />
                </label>
              )}
              <label className="flex flex-col gap-1 font-bold">
                Un petit mot (facultatif, sans signer !)
                <textarea maxLength={500} rows={2} className="champ font-normal" value={message} onChange={(e) => setMessage(e.target.value)} />
              </label>
              <button type="submit" className="bouton self-start" disabled={envoi}>
                {envoi ? 'Emballage en cours…' : 'Emballer et déposer 🎁'}
              </button>
            </form>
          )}
        </>
      ) : (
        !cadeaux.recu && <p className="m-0">Le tirage n’a pas encore attribué de destinataire.</p>
      )}
      <Message retour={retour} />
    </section>
  );
}
