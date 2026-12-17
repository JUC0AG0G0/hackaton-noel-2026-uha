import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, lienFamille, lienInvitation, type EtatFamille } from '../api';
import { INTERVALLE_SUIVI_MS } from '../notifications';
import Message, { texteErreur, type Retour } from './Message';

type Props = Readonly<{ tiree?: boolean; ouvertureLe?: string | null; moiId?: string; onChangement: () => void }>;

/** Outils de l'administrateur : inviter, suivre les inscriptions, lancer le tirage. */
/** Valeur d'un champ datetime-local (heure locale) pour une date ISO. */
export function versChampDate(iso: string): string {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function PanneauAdmin({ tiree = false, ouvertureLe = null, moiId, onChangement }: Props) {
  const [etat, setEtat] = useState<EtatFamille | null>(null);
  const [prenom, setPrenom] = useState('');
  const [invitation, setInvitation] = useState<{ prenom: string; lien: string } | null>(null);
  const [retour, setRetour] = useState<Retour>(null);
  const [webhook, setWebhook] = useState('');
  const [ouverture, setOuverture] = useState(() => (ouvertureLe ? versChampDate(ouvertureLe) : ''));
  // La date arrive avec les cadeaux, parfois après le premier affichage
  useEffect(() => {
    if (ouvertureLe) setOuverture(versChampDate(ouvertureLe));
  }, [ouvertureLe]);

  const recharger = useCallback(() => {
    api.etat().then(setEtat, (erreur) => setRetour({ type: 'erreur', texte: texteErreur(erreur) }));
  }, []);
  useEffect(() => {
    recharger();
    // Suivi en direct des inscriptions et des énigmes résolues
    const minuteur = setInterval(recharger, INTERVALLE_SUIVI_MS);
    return () => clearInterval(minuteur);
  }, [recharger]);

  /** Lance une action ; le message de succès peut venir de l'action elle-même. */
  const agir = async (action: () => Promise<unknown>, succes?: string) => {
    try {
      const resultat = await action();
      const texte = typeof resultat === 'string' ? resultat : succes;
      setRetour(texte ? { type: 'ok', texte } : null);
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
    }, 'Lien remplacé : l’ancien ne fonctionne plus, envoie le nouveau');

  const brancherSlack = (e: FormEvent) => {
    e.preventDefault();
    void agir(async () => {
      await api.majSlack(webhook.trim());
      setWebhook('');
    }, 'Canal Slack branché : un message de test vient d’y être posté 🎄');
  };

  const relancer = () =>
    void agir(async () => {
      const { relances } = await api.relancer();
      return `${relances} relance${relances > 1 ? 's' : ''} envoyée${relances > 1 ? 's' : ''} 📣`;
    });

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
          <p className="m-0 font-bold">🔗 Lien commun du groupe : envoie-le à tout le monde, chacun donne son prénom</p>
          <div className="flex flex-wrap gap-2">
            <input readOnly aria-label="Lien commun du groupe" className="champ grow" value={lienFamille(etat.codeInvitation)} onFocus={(e) => e.target.select()} />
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
          <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="Membres du groupe">
            {etat.membres.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 rounded-xl bg-white p-2">
                <span>
                  {tiree ? (m.aDecouvert ? '🎁' : '🔒') : m.pret ? '✅' : '⏳'} <strong>{m.prenom}</strong>
                  {m.id === moiId ? (
                    <span className="ml-1 rounded-full bg-[var(--or)] px-2 py-0.5 text-xs font-bold text-[var(--encre)]">c’est toi</span>
                  ) : (
                    m.estAdmin && ' (admin)'
                  )}
                  {m.joignable && <span title="Prévenu par e-mail"> 📬</span>}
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
                {m.id !== moiId && (
                  <button
                    type="button"
                    className="bouton bouton-discret px-3 py-1 text-sm"
                    title="S’il a perdu son lien : un nouveau est créé, l’ancien ne marchera plus"
                    onClick={() => regenerer(m.id)}
                  >
                    🔑 Remplacer son lien <span className="sr-only">pour {m.prenom}</span>
                  </button>
                )}
                {!m.estAdmin && !tiree && (
                  <button type="button" className="bouton bouton-discret px-3 py-1 text-sm" onClick={() => void agir(() => api.retirerMembre(m.id), `${m.prenom} a quitté le groupe`)}>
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
      {(
        <form
          className="flex flex-wrap items-end gap-2 rounded-xl bg-white/70 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void agir(() => api.majOuverture(new Date(ouverture).toISOString()), 'Nouvelle heure d’ouverture des cadeaux enregistrée ⏰');
          }}
        >
          <label className="flex grow flex-col gap-1 text-sm font-bold">
            Ouverture des cadeaux du groupe (par défaut : le 25 décembre à minuit)
            <input required type="datetime-local" className="champ font-normal" value={ouverture} onChange={(e) => setOuverture(e.target.value)} />
          </label>
          <button type="submit" className="bouton">Changer l’heure</button>
          <button
            type="button"
            className="border-0 bg-transparent p-0 text-sm underline"
            onClick={() => void agir(() => api.majOuverture(null), 'Ouverture remise au 25 décembre à minuit 🎄')}
          >
            Revenir à Noël
          </button>
        </form>
      )}

      {etat && (
        <div className="flex flex-col gap-2 rounded-xl bg-white/70 p-3">
          <p className="m-0 font-bold">📣 Prévenir le groupe</p>
          <button type="button" className="bouton bouton-or self-start" onClick={relancer}>
            {tiree ? 'Relancer ceux qui n’ont pas résolu leur énigme' : 'Relancer ceux qui n’ont pas écrit leur énigme'}
          </button>
          <p className="m-0 text-sm">Par e-mail (📬) et notification, avec leur lien personnel.</p>
          {etat.slackConnecte ? (
            <p className="m-0 flex flex-wrap items-center gap-2">
              ✅ Canal Slack branché : arrivées, tirage et avancement y sont annoncés.
              <button type="button" className="border-0 bg-transparent p-0 text-sm underline" onClick={() => void agir(() => api.majSlack(null), 'Canal Slack débranché')}>
                Débrancher
              </button>
            </p>
          ) : (
            <form className="flex flex-wrap items-end gap-2" onSubmit={brancherSlack}>
              <label className="flex grow flex-col gap-1 text-sm font-bold">
                Webhook Slack du canal (facultatif)
                <input required type="url" className="champ font-normal" placeholder="https://hooks.slack.com/services/…" value={webhook} onChange={(e) => setWebhook(e.target.value)} />
              </label>
              <button type="submit" className="bouton">Brancher Slack</button>
            </form>
          )}
        </div>
      )}
      <Message retour={retour} />
    </section>
  );
}
