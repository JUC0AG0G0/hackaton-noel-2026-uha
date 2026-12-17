import { hasard } from '../hasard';

type Sapin = { x: number; y: number; echelle: number };

/** Sapins des deux collines, placés une fois pour toutes (un peu au hasard, mais toujours pareil). */
const SAPINS: Sapin[] = [
  ...Array.from({ length: 11 }, (_, i) => ({ x: 40 + i * 150 + hasard(i, 21) * 90, y: 140 + hasard(i, 22) * 22, echelle: 0.7 + hasard(i, 23) * 0.4 })),
  ...Array.from({ length: 8 }, (_, i) => ({ x: 90 + i * 200 + hasard(i, 24) * 110, y: 214 + hasard(i, 25) * 16, echelle: 0.9 + hasard(i, 26) * 0.5 })),
];
const CHALETS = [
  { x: 640, y: 138 },
  { x: 1320, y: 132 },
  { x: 380, y: 214 },
];

/**
 * Paysage d'hiver original en bas de l'écran : collines enneigées, sapins et chalets éclairés.
 * Les sapins dansent en mode disco et pendant la musique (classes sur <body>).
 */
export default function Paysage() {
  return (
    <svg className="paysage" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-testid="paysage">
      <path d="M0 170 C200 120 380 150 560 135 C760 118 900 160 1080 140 C1260 120 1420 150 1600 130 L1600 300 L0 300 Z" fill="#c9d8ee" />
      {CHALETS.slice(0, 2).map((c) => (
        <Chalet key={c.x} {...c} />
      ))}
      {SAPINS.slice(0, 11).map((s, i) => (
        <SapinDecor key={i} {...s} rang={i} />
      ))}
      <path d="M0 230 C240 190 420 215 640 205 C860 195 1040 230 1260 212 C1420 200 1520 215 1600 205 L1600 300 L0 300 Z" fill="#ffffff" />
      <Chalet {...CHALETS[2]} />
      {SAPINS.slice(11).map((s, i) => (
        <SapinDecor key={i} {...s} rang={i + 11} />
      ))}
    </svg>
  );
}

function SapinDecor({ x, y, echelle, rang }: Sapin & { rang: number }) {
  return (
    <g transform={`translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${echelle.toFixed(2)})`}>
      <g className="sapin-decor" style={{ animationDelay: `${-(rang % 5) * 0.15}s` }}>
        <path d="M0 -60 L22 -22 L12 -22 L30 6 L-30 6 L-12 -22 L-22 -22 Z" fill="#06331e" />
        <path d="M0 -60 L10 -42 L-10 -42 Z M-20 -24 L-10 -22 L-14 -20 Z" fill="#e8f0ff" opacity=".85" />
        <circle className="sapin-boule" cx="-8" cy="-12" r="3" fill="#c8102e" />
        <circle className="sapin-boule" cx="9" cy="-4" r="3" fill="#f5c518" />
        <rect x="-4" y="6" width="8" height="10" fill="#3b2314" />
      </g>
    </g>
  );
}

function Chalet({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-26" y="-30" width="52" height="34" fill="#7a4a2a" />
      <path d="M-34 -28 L0 -56 L34 -28 Z" fill="#f4f7ff" />
      <rect x="-16" y="-20" width="12" height="12" fill="#ffd76a" />
      <rect x="4" y="-20" width="12" height="12" fill="#ffd76a" />
      <rect x="14" y="-62" width="8" height="18" fill="#8a2a20" />
    </g>
  );
}
