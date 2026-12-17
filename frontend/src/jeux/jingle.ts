/**
 * « Le galop des lutins » : jingle de Noël original (composé pour Lutin Codé), synthétisé
 * dans le navigateur avec Web Audio : grelots, basse qui rebondit et mélodie en carillon.
 */

/** Notes en demi-tons au-dessus de do4 (null = silence), durées en croches. */
const MELODIE: [number | null, number][] = [
  [7, 1], [9, 1], [11, 1], [14, 3], [12, 1], [11, 1], [9, 2], [7, 2],
  [4, 1], [7, 1], [9, 2], [11, 1], [9, 1], [7, 4], [null, 2],
  [12, 1], [11, 1], [12, 1], [16, 3], [14, 1], [12, 1], [11, 2], [9, 2],
  [7, 1], [11, 1], [14, 2], [12, 1], [11, 1], [12, 4], [null, 2],
];
/** Basse : une note par temps (deux croches), en boucle. */
const BASSE = [-12, -5, -10, -5, -7, -3, -5, -1];

export const TEMPO = 150; // noires par minute
export const BOUCLES = 3;
const CROCHE = 60 / TEMPO / 2;

const frequence = (demiTons: number) => 261.63 * 2 ** (demiTons / 12);
export const DUREE_BOUCLE_S = MELODIE.reduce((t, [, d]) => t + d, 0) * CROCHE;
export const DUREE_JINGLE_S = DUREE_BOUCLE_S * BOUCLES;

export type Jingle = { arreter: () => void; analyseur: AnalyserNode };

type ContexteAudio = typeof AudioContext;

/** Joue le jingle à fond ; renvoie null si le navigateur ne sait pas faire de son. */
export function jouerJingle(Contexte: ContexteAudio | undefined = globalThis.AudioContext, onFin?: () => void): Jingle | null {
  if (!Contexte) return null;
  const ctx = new Contexte();
  void ctx.resume();
  const sortie = ctx.createGain();
  sortie.gain.value = 1; // le son à fond
  const analyseur = ctx.createAnalyser();
  analyseur.fftSize = 64;
  sortie.connect(analyseur);
  analyseur.connect(ctx.destination);

  const note = (f: number, debut: number, duree: number, forme: OscillatorType, volume: number) => {
    const osc = ctx.createOscillator();
    const enveloppe = ctx.createGain();
    osc.type = forme;
    osc.frequency.value = f;
    enveloppe.gain.setValueAtTime(volume, debut);
    enveloppe.gain.exponentialRampToValueAtTime(0.001, debut + duree);
    osc.connect(enveloppe);
    enveloppe.connect(sortie);
    osc.start(debut);
    osc.stop(debut + duree + 0.05);
  };

  const depart = ctx.currentTime + 0.05;
  for (let boucle = 0; boucle < BOUCLES; boucle++) {
    const origine = depart + boucle * DUREE_BOUCLE_S;
    let t = origine;
    for (const [hauteur, duree] of MELODIE) {
      if (hauteur !== null) {
        note(frequence(hauteur + 12), t, duree * CROCHE * 1.6, 'triangle', 0.5); // carillon
        note(frequence(hauteur + 24), t, duree * CROCHE * 0.8, 'sine', 0.15); // brillance
      }
      t += duree * CROCHE;
    }
    const temps = Math.round(DUREE_BOUCLE_S / (CROCHE * 2));
    for (let i = 0; i < temps; i++) {
      const debut = origine + i * CROCHE * 2;
      note(frequence(BASSE[i % BASSE.length]), debut, CROCHE * 1.8, 'square', 0.18); // basse qui rebondit
      note(2600 + (i % 2) * 400, debut + CROCHE, 0.08, 'square', 0.06); // grelots à contretemps
    }
  }

  let fini = false;
  const minuteur = setTimeout(() => arreter(), (DUREE_JINGLE_S + 0.5) * 1000);
  function arreter() {
    if (fini) return;
    fini = true;
    clearTimeout(minuteur);
    void ctx.close();
    onFin?.();
  }
  return { arreter, analyseur };
}
