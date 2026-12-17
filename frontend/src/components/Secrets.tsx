import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { EVENEMENT_SECRET, retenirSecret, SECRETS, secretsTrouves, taper, type Secret } from '../secrets';
import LivraisonExpress from '../jeux/LivraisonExpress';
import { hasard } from '../hasard';
import Neige from './Neige';

// three.js ne se charge qu'à l'ouverture du jeu 3D
const TourDeCadeaux = lazy(() => import('../jeux/TourDeCadeaux'));

/** Durée de passage du traîneau et de la danse du lutin. */
export const DUREE_SURPRISE_MS = 9000;
/** Pluie de cadeaux : combien par niveau, et lesquels. */
export const CADEAUX_PAR_NIVEAU = 40;
const CADEAUX_QUI_TOMBENT = ['🎁', '🎁', '🎀', '🧸', '🍬', '🍪', '⭐', '🎄', '🧦'];
/** Clics rapides sur la guirlande pour la faire disjoncter. */
export const CLICS_AMPOULES = 5;
export const TITRE_ABSENT = '🎅 Reviens, les lutins s’ennuient !';
/** Chaque fois qu'on retape « neige », « cadeau » ou « disco », ça empire (jusqu'à ce niveau). */
export const NIVEAU_MAX = 5;

/** Fichier joué par le mot « musique » (à déposer dans frontend/public/musiques/). */
export const FICHIER_MUSIQUE = '/musiques/fete.mp3';

/** Ce qu'on garde de la musique en cours : de quoi l'arrêter. */
type Musique = { arreter: () => void };

type Permanent = 'tempete' | 'cadeaux' | 'disco';
type Passager = 'traineau' | 'lutin' | 'ampoules';
const PERMANENTS: Secret[] = ['tempete', 'cadeaux', 'disco'];

function estUnChamp(cible: EventTarget | null): boolean {
  return cible instanceof HTMLElement && (cible.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(cible.tagName));
}

/** Toutes les surprises cachées du site, les deux jeux secrets et le compteur de secrets trouvés. */
export default function Secrets() {
  const [niveaux, setNiveaux] = useState<Record<Permanent, number>>({ tempete: 0, cadeaux: 0, disco: 0 });
  const [passagers, setPassagers] = useState<Passager[]>([]);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [jeu, setJeu] = useState<'livraison' | 'tour' | null>(null);
  const [musique, setMusique] = useState<Musique | null>(null);
  const clics = useRef<number[]>([]);
  const musiqueRef = useRef<Musique | null>(null);

  useEffect(() => {
    const minuteurs: ReturnType<typeof setTimeout>[] = [];
    const annoncer = (secret: Secret) => {
      retenirSecret(secret);
      setAnnonce(`🔍 Secret trouvé : ${SECRETS[secret]} (${secretsTrouves().length}/${Object.keys(SECRETS).length})`);
      minuteurs.push(setTimeout(() => setAnnonce(null), 3500));
    };
    const declencher = (secret: Secret) => {
      if (PERMANENTS.includes(secret)) {
        // Infini, et ça empire à chaque fois
        const cle = secret as Permanent;
        setNiveaux((n) => ({ ...n, [cle]: Math.min(NIVEAU_MAX, n[cle] + 1) }));
      } else if (secret === 'musique') {
        if (!musiqueRef.current) {
          const audio = new Audio(FICHIER_MUSIQUE);
          audio.volume = 1;
          const arreter = () => {
            audio.pause();
            audio.currentTime = 0;
            musiqueRef.current = null;
            setMusique(null);
          };
          audio.addEventListener('ended', arreter, { once: true });
          musiqueRef.current = { arreter };
          setMusique(musiqueRef.current);
          // Fichier absent ou lecture refusée : on sort du mode fête
          audio.play().catch(arreter);
        }
      } else {
        const passager = secret as Passager;
        setPassagers((a) => (a.includes(passager) ? a : [...a, passager]));
        minuteurs.push(setTimeout(() => setPassagers((a) => a.filter((s) => s !== passager)), DUREE_SURPRISE_MS));
      }
      annoncer(secret);
    };

    let tampon = '';
    const auClavier = (e: KeyboardEvent) => {
      if (estUnChamp(e.target)) return;
      const r = taper(tampon, e.key);
      tampon = r.tampon;
      if (r.secret) declencher(r.secret);
    };

    // Cinq clics rapides sur la guirlande : elle disjoncte
    const auClic = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest('.guirlande')) return;
      const maintenant = Date.now();
      clics.current = [...clics.current.filter((t) => maintenant - t < 2000), maintenant];
      if (clics.current.length >= CLICS_AMPOULES) {
        clics.current = [];
        declencher('ampoules');
      }
    };

    // Changer d'onglet : le titre réclame le visiteur
    let titre = document.title;
    const auChangementOnglet = () => {
      if (document.hidden) {
        titre = document.title;
        document.title = TITRE_ABSENT;
      } else if (document.title === TITRE_ABSENT) {
        document.title = titre;
        annoncer('onglet');
      }
    };

    const ailleurs = (e: Event) => annoncer((e as CustomEvent<Secret>).detail);

    window.addEventListener('keydown', auClavier);
    window.addEventListener('click', auClic);
    document.addEventListener('visibilitychange', auChangementOnglet);
    window.addEventListener(EVENEMENT_SECRET, ailleurs);
    return () => {
      window.removeEventListener('keydown', auClavier);
      window.removeEventListener('click', auClic);
      document.removeEventListener('visibilitychange', auChangementOnglet);
      window.removeEventListener(EVENEMENT_SECRET, ailleurs);
      minuteurs.forEach(clearTimeout);
      musiqueRef.current?.arreter();
    };
  }, []);

  // Effets sur toute la page, par des classes sur <body>
  useEffect(() => {
    const corps = document.body;
    corps.classList.toggle('mode-disco', niveaux.disco > 0);
    corps.classList.toggle('mode-disco-fou', niveaux.disco >= 3);
    corps.style.setProperty('--disco-duree', `${1.2 / Math.max(1, niveaux.disco)}s`);
    corps.classList.toggle('mode-panne', passagers.includes('ampoules'));
    corps.classList.toggle('mode-fete', musique !== null);
  }, [niveaux, passagers, musique]);

  return (
    <>
      {niveaux.tempete > 0 && <Neige tempete intensite={niveaux.tempete} />}
      {niveaux.cadeaux > 0 && (
        <div aria-hidden="true" data-testid="pluie-cadeaux">
          {Array.from({ length: CADEAUX_PAR_NIVEAU * niveaux.cadeaux }, (_, i) => {
            const duree = (3 + hasard(i, 41) * 5) / Math.sqrt(niveaux.cadeaux);
            return (
              <span
                key={i}
                className="flocon flocon-pere-noel"
                style={{
                  left: `${hasard(i, 42) * 100}%`,
                  fontSize: `${1.1 + hasard(i, 43) * 1.3}rem`,
                  animationDuration: `${duree}s`,
                  animationDelay: `${-hasard(i, 44) * duree}s`,
                  ['--derive' as string]: `${(hasard(i, 45) - 0.5) * 40}vw`,
                }}
              >
                {CADEAUX_QUI_TOMBENT[Math.floor(hasard(i, 46) * CADEAUX_QUI_TOMBENT.length)]}
              </span>
            );
          })}
        </div>
      )}
      {passagers.includes('traineau') && (
        <div className="traineau">
          <span aria-hidden="true">🦌🦌🦌🛷</span>
          <button type="button" className="secret-cliquable" aria-label="Attraper le père Noël" onClick={() => setJeu('livraison')}>
            🎅
          </button>
        </div>
      )}
      {passagers.includes('lutin') && (
        <button type="button" className="lutin-danseur secret-cliquable" aria-label="Attraper le lutin" onClick={() => setJeu('tour')}>
          🧝
        </button>
      )}
      {musique && (
        <div className="fete" aria-hidden="true" data-testid="fete">
          <span className="projecteur projecteur-gauche" />
          <span className="projecteur projecteur-droit" />
        </div>
      )}
      {musique && (
        <button type="button" className="bouton bouton-or couper-musique" onClick={() => musique.arreter()}>
          🔇 Couper la musique
        </button>
      )}
      {jeu === 'livraison' && <LivraisonExpress onFermer={() => setJeu(null)} />}
      {jeu === 'tour' && (
        <Suspense fallback={null}>
          <TourDeCadeaux onFermer={() => setJeu(null)} />
        </Suspense>
      )}
      {annonce && (
        <p role="status" className="annonce-secret">
          {annonce}
        </p>
      )}
    </>
  );
}

/** Petit mot pour les curieux qui ouvrent la console. */
export function messageConsole(): void {
  console.info(
    '%c🧝 Psst ! Un lutin t’observe.%c\nIl paraît que taper certains mots de Noël sur le site réveille des surprises… Indice : commence par « ho ».',
    'font-size:16px;font-weight:bold;color:#c8102e',
    'color:#0b5a34',
  );
}
