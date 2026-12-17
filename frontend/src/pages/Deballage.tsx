import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type ContenuCadeau, type Moi, type VueCadeaux } from '../api';
import CompteARebours from '../components/CompteARebours';
import Message, { texteErreur, type Retour } from '../espace/Message';
import ResoudreEnigme from '../espace/ResoudreEnigme';

const CONFETTIS = ['#ff2d55', '#ffd60a', '#30d158', '#0a84ff', '#ff9f0a', '#fff6e5'];

/** Page de déballage : un gros paquet à ouvrir, puis le lien, l'image ou la vidéo offerts. */
export default function Deballage() {
  const [vue, setVue] = useState<VueCadeaux | null>(null);
  const [contenu, setContenu] = useState<ContenuCadeau | null>(null);
  const [media, setMedia] = useState<string | null>(null);
  const [ouverture, setOuverture] = useState(false);
  const [retour, setRetour] = useState<Retour>(null);
  const [enigme, setEnigme] = useState<Moi['enigmeAResoudre']>(null);

  const charger = () => {
    api.cadeaux().then(
      (v) => {
        setVue(v);
        // Le cadeau reste fermé tant que l'énigme du père Noël n'est pas résolue
        if (v.recu?.disponible && !v.recu.enigmeResolue) api.moi().then((m) => setEnigme(m.enigmeAResoudre), () => setEnigme(null));
      },
      (erreur) => setRetour({ type: 'erreur', texte: texteErreur(erreur) }),
    );
  };
  useEffect(charger, []);

  useEffect(() => () => {
    if (media) URL.revokeObjectURL(media);
  }, [media]);

  const deballer = async () => {
    setOuverture(true);
    try {
      const recu = await api.ouvrirCadeau();
      if (recu.type !== 'lien') setMedia(URL.createObjectURL(await api.fichierCadeau()));
      setContenu(recu);
    } catch (erreur) {
      setOuverture(false);
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center gap-6 px-4 pt-8 pb-10 text-center">
      <h1 className="titre-pull m-0 text-4xl md:text-5xl">Ton cadeau</h1>

      {vue && !vue.recu && <p className="carte m-0">Pas encore de cadeau sous le sapin… Reviens un peu plus tard !</p>}
      {vue?.recu && !vue.recu.disponible && <CompteARebours cible={vue.ouvertureLe} titre="Ton cadeau s’ouvre dans" />}

      {vue?.recu?.disponible && !vue.recu.enigmeResolue && enigme && (
        <div className="w-full text-left">
          <ResoudreEnigme enigme={enigme} onResolue={charger} />
        </div>
      )}

      {vue?.recu?.disponible && vue.recu.enigmeResolue && !contenu && (
        <button type="button" className={`paquet ${ouverture ? 'paquet-ouvre' : ''}`} onClick={() => void deballer()} disabled={ouverture} aria-label="Tirer sur le ruban pour déballer le cadeau">
          <span className="paquet-noeud" aria-hidden="true">🎀</span>
          <span className="paquet-boite" aria-hidden="true">🎁</span>
          <span className="etiquette">{ouverture ? 'Ça se déballe…' : 'Tire sur le ruban !'}</span>
        </button>
      )}

      {contenu && (
        <section className="carte flex w-full flex-col items-center gap-4" aria-live="polite">
          <div className="confettis" aria-hidden="true">
            {Array.from({ length: 30 }, (_, i) => (
              <span key={i} style={{ left: `${(i * 37) % 100}%`, background: CONFETTIS[i % CONFETTIS.length], animationDelay: `${(i % 6) * 0.12}s` }} />
            ))}
          </div>
          <h2 className="m-0 text-2xl">🎉 Surprise !</h2>
          {contenu.type === 'image' && media && <img src={media} alt="Le cadeau offert par ton père Noël secret" className="max-h-[60vh] max-w-full rounded-lg border-4 border-[var(--encre)]" />}
          {contenu.type === 'video' && media && (
            <video src={media} controls playsInline className="max-h-[60vh] max-w-full rounded-lg border-4 border-[var(--encre)]">
              <track kind="captions" />
            </video>
          )}
          {contenu.type === 'lien' && contenu.lien && (
            <a href={contenu.lien} target="_blank" rel="noopener noreferrer nofollow" className="bouton bouton-or no-underline">
              🔗 Ouvrir mon cadeau
            </a>
          )}
          {contenu.message && <p className="m-0 text-lg italic">« {contenu.message} »</p>}
          <p className="m-0 text-sm">De la part de ton père Noël secret 🤫</p>
        </section>
      )}

      <Message retour={retour} />
      <Link to="/espace" className="bouton bouton-discret no-underline">Retour à mon espace</Link>
    </div>
  );
}
