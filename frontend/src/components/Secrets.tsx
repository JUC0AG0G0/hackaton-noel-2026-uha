import { useEffect, useRef, useState } from 'react';
import { EVENEMENT_SECRET, retenirSecret, SECRETS, secretsTrouves, taper, type Secret } from '../secrets';
import Neige from './Neige';

/** Durée d'une surprise à l'écran. */
export const DUREE_SURPRISE_MS = 7000;
/** Clics rapides sur la guirlande pour la faire disjoncter. */
export const CLICS_AMPOULES = 5;
export const TITRE_ABSENT = '🎅 Reviens, les lutins s’ennuient !';

function estUnChamp(cible: EventTarget | null): boolean {
  return cible instanceof HTMLElement && (cible.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(cible.tagName));
}

/** Toutes les petites surprises cachées du site, et le compteur de secrets trouvés. */
export default function Secrets() {
  const [actifs, setActifs] = useState<Secret[]>([]);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const clics = useRef<number[]>([]);

  useEffect(() => {
    const minuteurs: ReturnType<typeof setTimeout>[] = [];
    const declencher = (secret: Secret, montrer = true) => {
      if (montrer) {
        setActifs((a) => (a.includes(secret) ? a : [...a, secret]));
        minuteurs.push(setTimeout(() => setActifs((a) => a.filter((s) => s !== secret)), DUREE_SURPRISE_MS));
      }
      retenirSecret(secret);
      const total = Object.keys(SECRETS).length;
      setAnnonce(`🔍 Secret trouvé : ${SECRETS[secret]} (${secretsTrouves().length}/${total})`);
      minuteurs.push(setTimeout(() => setAnnonce(null), 3500));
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
        declencher('onglet', false);
      }
    };

    const ailleurs = (e: Event) => declencher((e as CustomEvent<Secret>).detail, false);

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
    };
  }, []);

  // Le mode disco et la guirlande en panne passent par une classe sur <body>
  useEffect(() => {
    document.body.classList.toggle('mode-disco', actifs.includes('disco'));
    document.body.classList.toggle('mode-panne', actifs.includes('ampoules'));
  }, [actifs]);

  return (
    <>
      {actifs.includes('tempete') && <Neige tempete />}
      {actifs.includes('traineau') && (
        <div className="traineau" aria-hidden="true">
          🦌🦌🦌🛷🎅
        </div>
      )}
      {actifs.includes('cadeaux') && (
        <div aria-hidden="true" data-testid="pluie-cadeaux">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className="flocon flocon-pere-noel" style={{ left: `${(i * 41) % 100}%`, fontSize: '1.8rem', animationDuration: `${3 + (i % 4)}s`, animationDelay: `${-(i % 3) * 0.4}s` }}>
              {['🎁', '🎀', '🧸', '🍬'][i % 4]}
            </span>
          ))}
        </div>
      )}
      {actifs.includes('lutin') && (
        <div className="lutin-danseur" aria-hidden="true">
          🧝
        </div>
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
