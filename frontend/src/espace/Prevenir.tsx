import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api';
import { activerPush, desactiverPush, etatPush, type EtatPush } from '../push';
import Message, { texteErreur, type Retour } from './Message';

const TEXTES_PUSH: Record<EtatPush, string> = {
  indisponible: 'Ce navigateur ne reçoit pas les notifications web. Sur iPhone, ajoute d’abord le site à l’écran d’accueil (Partager → Sur l’écran d’accueil).',
  desactive: 'Reçois une notification sur cet appareil au moment du tirage et quand ton énigme est résolue, même site fermé.',
  active: '✅ Cet appareil reçoit les notifications.',
  refuse: 'Les notifications sont bloquées pour ce site : autorise-les dans les réglages du navigateur.',
};

/** E-mail facultatif et notifications web : être prévenu de l'avancement, avec un lien qui ouvre directement son espace. */
export default function Prevenir({ email, onEnregistre }: Readonly<{ email: string | null; onEnregistre: () => void }>) {
  const [saisie, setSaisie] = useState(email ?? '');
  const [push, setPush] = useState<EtatPush | null>(null);
  const [retour, setRetour] = useState<Retour>(null);

  useEffect(() => {
    etatPush().then(setPush, () => setPush('indisponible'));
  }, []);

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.majContact(saisie.trim() || null);
      setRetour({ type: 'ok', texte: saisie.trim() ? 'C’est noté ! Un e-mail avec ton lien personnel est parti 📬' : 'Plus d’e-mails pour toi.' });
      onEnregistre();
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
  };

  const basculerPush = async () => {
    try {
      setPush(await (push === 'active' ? desactiverPush() : activerPush()));
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
  };

  return (
    <section className="carte flex flex-col gap-4" aria-labelledby="titre-prevenir">
      <h2 id="titre-prevenir" className="m-0 text-2xl">🔔 Me prévenir</h2>

      <form className="flex flex-col gap-2" onSubmit={enregistrer}>
        <label className="flex flex-col gap-1 font-bold">
          Mon e-mail (facultatif)
          <input type="email" autoComplete="email" maxLength={254} className="champ font-normal" placeholder="prenom@exemple.fr" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
        </label>
        <p className="m-0 text-sm">Chaque e-mail contient ton lien personnel : un clic et tu retrouves ton espace, sur n’importe quel appareil.</p>
        <button type="submit" className="bouton self-start">Enregistrer mon e-mail</button>
      </form>

      {push && (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-sm">{TEXTES_PUSH[push]}</p>
          {(push === 'desactive' || push === 'active') && (
            <button type="button" className="bouton bouton-or self-start" onClick={() => void basculerPush()}>
              {push === 'active' ? 'Couper les notifications ici' : '📲 Activer les notifications sur cet appareil'}
            </button>
          )}
        </div>
      )}
      <Message retour={retour} />
    </section>
  );
}
