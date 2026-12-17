import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiAdmin, ErreurApi, joursAvant, lienInvitation, type FamilleAdmin } from '../api';
import Message, { texteErreur, type Retour } from '../espace/Message';
import { emojiDe, texteDate } from '../categories';
import { aujourdhuiLocal } from './Accueil';

const CLE = 'super-secret-santa:admin';

function lireJetonAdmin(): string {
  try {
    return sessionStorage.getItem(CLE) ?? '';
  } catch {
    return '';
  }
}

function memoriserJetonAdmin(jeton: string | null): void {
  try {
    if (jeton) sessionStorage.setItem(CLE, jeton);
    else sessionStorage.removeItem(CLE);
  } catch {
    // stockage indisponible : il faudra ressaisir le jeton
  }
}

/** Date un an plus tard (AAAA-MM-JJ), proposée pour la reconduction ; vide si le groupe n'avait pas de date. */
export function anSuivant(date: string | null): string {
  if (!date) return '';
  const [a, m, j] = date.split('-');
  return `${Number(a) + 1}-${m}-${j}`;
}

type Reconduction = { famille: string; liens: { prenom: string; estAdmin: boolean; jeton: string }[] };

function CarteFamille({
  famille,
  onSupprimer,
  onReconduire,
}: Readonly<{ famille: FamilleAdmin; onSupprimer: () => void; onReconduire: (date?: string) => void }>) {
  const [date, setDate] = useState(anSuivant(famille.dateEvenement));
  const prets = famille.membres.filter((m) => m.pret).length;
  const decouverts = famille.membres.filter((m) => m.aDecouvert).length;
  const jours = famille.dateEvenement ? joursAvant(famille.dateEvenement) : null;

  return (
    <li className="carte flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="m-0 text-xl text-[var(--houx)]">
            <span aria-hidden="true">{emojiDe(famille.categorie)} </span>
            {famille.nom}
          </h2>
          <p className="m-0 text-sm">
            {famille.evenement}
            {texteDate(famille.dateEvenement)}
            {jours === null ? ' · sans date' : jours >= 0 ? ` · J-${jours}` : ' · passé'}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${famille.statut === 'tiree' ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900'}`}>
          {famille.statut === 'tiree' ? 'Tirage effectué' : 'Inscriptions'}
        </span>
      </div>

      <p className="m-0 text-sm">
        {famille.membres.length} membre{famille.membres.length > 1 ? 's' : ''} · {prets} énigme{prets > 1 ? 's' : ''} prête{prets > 1 ? 's' : ''}
        {famille.statut === 'tiree' && ` · ${decouverts} destinataire${decouverts > 1 ? 's' : ''} découvert${decouverts > 1 ? 's' : ''}`}
      </p>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label={`Membres de ${famille.nom}`}>
        {famille.membres.map((m) => (
          <li key={m.id} className="rounded-full bg-white px-3 py-1 text-sm">
            {famille.statut === 'tiree' ? (m.aDecouvert ? '🎁' : '🔒') : m.pret ? '✅' : '⏳'} {m.prenom}
            {m.estAdmin && ' 🎩'}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm font-bold">
          Nouvelle date (facultative)
          <input type="date" min={aujourdhuiLocal()} className="champ font-normal" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <button type="button" className="bouton bouton-or" onClick={() => onReconduire(date || undefined)}>
          🔁 Reconduire l’an prochain
        </button>
        <button
          type="button"
          className="bouton bouton-discret"
          onClick={() => {
            if (window.confirm(`Supprimer définitivement « ${famille.nom} » et toutes ses données ?`)) onSupprimer();
          }}
        >
          Supprimer
        </button>
      </div>
    </li>
  );
}

/** Espace d'administration global : toutes les familles, suppression et reconduction d'une année sur l'autre. */
export default function Admin() {
  const [jeton, setJeton] = useState(lireJetonAdmin);
  const [saisie, setSaisie] = useState('');
  const [familles, setFamilles] = useState<FamilleAdmin[] | null>(null);
  const [retour, setRetour] = useState<Retour>(null);
  const [reconduction, setReconduction] = useState<Reconduction | null>(null);

  const charger = useCallback(() => {
    if (!jeton) return;
    apiAdmin.familles(jeton).then(setFamilles, (erreur) => {
      if (erreur instanceof ErreurApi && erreur.statut === 401) {
        memoriserJetonAdmin(null);
        setJeton('');
      }
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    });
  }, [jeton]);
  useEffect(charger, [charger]);

  const connecter = (e: FormEvent) => {
    e.preventDefault();
    memoriserJetonAdmin(saisie);
    setRetour(null);
    setJeton(saisie);
  };

  const agir = async (action: () => Promise<unknown>, succes: string) => {
    try {
      await action();
      setRetour({ type: 'ok', texte: succes });
      charger();
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
  };

  if (!jeton) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <form className="carte flex w-full max-w-md flex-col gap-3" onSubmit={connecter}>
          <h1 className="m-0 text-3xl text-[var(--houx)]">Administration</h1>
          <p className="m-0">Réservé à l’équipe d’Escape Santa corp : saisis le jeton d’administration du serveur.</p>
          <label className="flex flex-col gap-1 font-bold">
            Jeton d’administration
            <input required type="password" autoComplete="off" className="champ font-normal" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
          </label>
          <button type="submit" className="bouton">Entrer</button>
          <Message retour={retour} />
          <Link to="/" className="text-sm underline">Retour à l’accueil</Link>
        </form>
      </div>
    );
  }

  const tirees = familles?.filter((f) => f.statut === 'tiree').length ?? 0;
  const membres = familles?.reduce((total, f) => total + f.membres.length, 0) ?? 0;

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-6 px-4 pt-8 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-3 text-white">
        <div>
          <Link to="/" className="font-bold text-[var(--or)]">🎅 Super Secret Santa</Link>
          <h1 className="m-0 text-3xl md:text-4xl">Administration</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" className="bouton bouton-or" onClick={charger}>Actualiser</button>
          <button
            type="button"
            className="bouton bouton-discret border-white text-white"
            onClick={() => {
              memoriserJetonAdmin(null);
              setJeton('');
              setFamilles(null);
            }}
          >
            Se déconnecter
          </button>
        </div>
      </header>

      {familles && (
        <dl className="m-0 grid grid-cols-3 gap-3 text-center">
          {[
            ['Groupes', familles.length],
            ['Tirages effectués', tirees],
            ['Membres', membres],
          ].map(([libelle, valeur]) => (
            <div key={libelle} className="carte p-3">
              <dt className="text-sm">{libelle}</dt>
              <dd className="m-0 text-3xl font-bold text-[var(--houx)]">{valeur}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="rounded-xl bg-white/90 p-3 empty:hidden">
        <Message retour={retour} />
      </div>

      {reconduction && (
        <section className="carte flex flex-col gap-2 border-[var(--or)]" aria-labelledby="titre-reconduction">
          <h2 id="titre-reconduction" className="m-0 text-xl text-[var(--houx)]">Nouveaux liens pour « {reconduction.famille} »</h2>
          <p className="m-0 text-sm">Ils ne seront plus affichés : envoie-les maintenant à chaque membre.</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {reconduction.liens.map((l) => (
              <li key={l.jeton} className="flex flex-col gap-1 sm:flex-row sm:items-center">
                <strong className="sm:w-32">{l.prenom}{l.estAdmin && ' 🎩'}</strong>
                <input readOnly aria-label={`Nouveau lien de ${l.prenom}`} className="champ" value={lienInvitation(l.jeton)} onFocus={(e) => e.target.select()} />
              </li>
            ))}
          </ul>
          <button type="button" className="bouton bouton-discret self-start" onClick={() => setReconduction(null)}>J’ai envoyé les liens</button>
        </section>
      )}

      {familles?.length === 0 && <p className="m-0 text-white">Aucun groupe pour le moment.</p>}
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {familles?.map((f) => (
          <CarteFamille
            key={f.id}
            famille={f}
            onSupprimer={() => void agir(() => apiAdmin.supprimer(jeton, f.id), `« ${f.nom} » a été supprimée`)}
            onReconduire={(date) =>
              void agir(async () => {
                const resultat = await apiAdmin.reconduire(jeton, f.id, date);
                setReconduction({ famille: f.nom, liens: resultat.liens });
              }, `« ${f.nom} » est reconduite : les énigmes repartent de zéro`)
            }
          />
        ))}
      </ul>
    </div>
  );
}
