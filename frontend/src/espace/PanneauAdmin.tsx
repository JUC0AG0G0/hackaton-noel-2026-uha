import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, lienFamille, lienInvitation, type EtatFamille } from '../api';
import { INTERVALLE_SUIVI_MS } from '../notifications';
import Message, { texteErreur, type Retour } from './Message';

type Props = Readonly<{ tiree?: boolean; onChangement: () => void }>;

/** Outils de l'administrateur : inviter, suivre les inscriptions, lancer le tirage. */
export default function PanneauAdmin({ tiree = false, onChangement }: Props) {
  const [etat, setEtat] = useState<EtatFamille | null>(null);
  const [prenom, setPrenom] = useState('');
  const [invitation, setInvitation] = useState<{ prenom: string; lien: string } | null>(null);
  const [retour, setRetour] = useState<Retour>(null);

  const recharger = useCallback(() => {
    api.etat().then(setEtat, (erreur) => setRetour({ type: 'erreur', texte: texteErreur(erreur) }));
  }, []);
  useEffect(() => {
    recharger();
    // Suivi en direct des inscriptions et des énigmes résolues
    const minuteur = setInterval(recharger, INTERVALLE_SUIVI_MS);
    return () => clearInterval(minuteur);
  }, [recharger]);

  const agir = async (action: () => Promise<unknown>, succes?: string) => {
    try {
      await action();
      setRetour(succes ? { type: 'ok', texte: succes } : null);
      recharger();
      onChangement();
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
  };

  const inviter = (e: FormEvent) => {
    e.preventDefault();
    void agir(async () => {
      const membre = await api.ajouterMembre(prenom);
      setInvitation({ prenom: membre.prenom, lien: lienInvitation(membre.jeton) });
      setPrenom('');
    });
  };

  const regenerer = (id: string) =>
    void agir(async () => {
      const membre = await api.nouveauLien(id);
      setInvitation({ prenom: membre.prenom, lien: lienInvitation(membre.jeton) });
    }, 'Nouveau lien créé : l’ancien ne fonctionne plus');

  const copier = async (lien: string) => {
    try {
      await navigator.clipboard.writeText(lien);
      setRetour({ type: 'ok', texte: 'Lien copié 📋' });
    } catch {
      setRetour({ type: 'erreur', texte: 'Copie impossible : sélectionne le lien à la main.' });
    }
  };

  return (
    <section className="carte flex flex-col gap-4 border-[var(--or)]" aria-labelledby="titre-admin">
      <h2 id="titre-admin" className="m-0 text-2xl text-[var(--houx)]">🎩 Espace administrateur</h2>

      {tiree && etat && (
        <p className="m-0 font-bold">
          Progression : {etat.membres.filter((m) => m.aDecouvert).length} / {etat.membres.length} pères Noël ont découvert leur destinataire
        </p>
      )}

      {!tiree && etat && (
        <div className="flex flex-col gap-2 rounded-xl bg-green-50 p-3">
          <p className="m-0 font-bold">🔗 Lien commun de la famille : envoie-le à tout le monde, chacun donne son prénom</p>
          <div className="flex flex-wrap gap-2">
            <input readOnly aria-label="Lien commun de la famille" className="champ grow" value={lienFamille(etat.codeInvitation)} onFocus={(e) => e.target.select()} />
            <button type="button" className="bouton bouton-or" onClick={() => void copier(lienFamille(etat.codeInvitation))}>Copier</button>
          </div>
          <button
            type="button"
            className="self-start border-0 bg-transparent p-0 text-sm underline"
            onClick={() => void agir(api.changerLienFamille, 'Nouveau lien commun : l’ancien ne fonctionne plus')}
          >
            Changer le lien commun (s’il a trop circulé)
          </button>
        </div>
      )}

      {!tiree && (
      <form className="flex flex-wrap items-end gap-2" onSubmit={inviter}>
        <label className="flex grow flex-col gap-1 font-bold">
          Ou invite quelqu’un avec un lien personnel : son prénom
          <input required maxLength={40} className="champ font-normal" value={prenom} onChange={(e) => setPrenom(e.target.value)} />
        </label>
        <button type="submit" className="bouton">Inviter</button>
      </form>
      )}

      {invitation && (
        <div className="rounded-xl bg-amber-50 p-3">
          <p className="m-0 font-bold">Envoie ce lien personnel à {invitation.prenom} (il ne sera plus affiché) :</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input readOnly aria-label={`Lien d’invitation de ${invitation.prenom}`} className="champ grow" value={invitation.lien} onFocus={(e) => e.target.select()} />
            <button type="button" className="bouton bouton-or" onClick={() => void copier(invitation.lien)}>Copier</button>
          </div>
        </div>
      )}

      {etat && (
        <>
          <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="Membres de la famille">
            {etat.membres.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 rounded-xl bg-white p-2">
                <span>
                  {tiree ? (m.aDecouvert ? '🎁' : '🔒') : m.pret ? '✅' : '⏳'} <strong>{m.prenom}</strong>
                  {m.estAdmin && ' (admin)'}
                  <span className="sr-only">
                    {tiree
                      ? m.aDecouvert
                        ? ' : a découvert son destinataire'
                        : ' : attend que son énigme soit résolue'
                      : m.pret
                        ? ' : énigme prête'
                        : ' : énigme en attente'}
                  </span>
                </span>
                <span className="flex gap-1">
                <button type="button" className="bouton bouton-discret px-3 py-1 text-sm" onClick={() => regenerer(m.id)}>
                  Nouveau lien <span className="sr-only">pour {m.prenom}</span>
                </button>
                {!m.estAdmin && !tiree && (
                  <button type="button" className="bouton bouton-discret px-3 py-1 text-sm" onClick={() => void agir(() => api.retirerMembre(m.id), `${m.prenom} a quitté la famille`)}>
                    Retirer <span className="sr-only">{m.prenom}</span>
                  </button>
                )}
                </span>
              </li>
            ))}
          </ul>

          {!tiree && etat.sansPereNoel.length > 0 && (
            <p role="alert" className="m-0 rounded-xl bg-red-50 p-3">
              🥶 Personne n’accepte d’offrir à <strong>{etat.sansPereNoel.join(', ')}</strong>. Demande à quelqu’un de retirer son refus, sinon pas de tirage !
            </p>
          )}
          {!tiree && etat.sansDestinataire.length > 0 && (
            <p role="alert" className="m-0 rounded-xl bg-red-50 p-3">
              🙅 <strong>{etat.sansDestinataire.join(', ')}</strong> refuse d’offrir à tout le monde.
            </p>
          )}

          {!tiree && (
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="bouton bouton-or" disabled={!etat.peutTirer} onClick={() => void agir(api.tirage, 'Tirage effectué ! Que les énigmes commencent 🎁')}>
              🎲 Lancer le tirage des pères Noël
            </button>
            {etat.raison && <span className="text-sm">{etat.raison}</span>}
          </div>
          )}
        </>
      )}
      <Message retour={retour} />
    </section>
  );
}
