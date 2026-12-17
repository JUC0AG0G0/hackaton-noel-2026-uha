/** Le Gobe-Cadeaux : boule de poils verte en bonnet rayé, qui chaparde les cadeaux (personnage original). */
export default function GobeCadeaux({ taille = 96, triste = false }: Readonly<{ taille?: number; triste?: boolean }>) {
  // Touffes de poils autour du corps
  const touffes = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2;
    const r1 = 30;
    const r2 = 38;
    const x = (r: number, d = 0) => (50 + Math.cos(angle + d) * r).toFixed(1);
    const y = (r: number, d = 0) => (62 + Math.sin(angle + d) * r).toFixed(1);
    return `${x(r1, -0.17)},${y(r1, -0.17)} ${x(r2)},${y(r2)} ${x(r1, 0.17)},${y(r1, 0.17)}`;
  });
  return (
    <svg viewBox="0 0 100 110" width={taille} height={taille * 1.1} aria-hidden="true">
      {/* Sac à cadeaux volés */}
      <path d="M78 70 q14 -4 16 12 q2 16 -14 18 q-12 0 -10 -14 z" fill="#8b5a2b" stroke="#2a1208" strokeWidth="2" />
      <rect x="82" y="64" width="8" height="8" fill="#c8102e" stroke="#2a1208" strokeWidth="1.5" />
      {/* Corps poilu */}
      {touffes.map((points) => (
        <polygon key={points} points={points} fill="#4c9a2a" />
      ))}
      <circle cx="50" cy="62" r="31" fill="#5fb336" stroke="#2f6b1a" strokeWidth="2" />
      {/* Yeux malicieux */}
      <ellipse cx="40" cy="56" rx="7" ry="8" fill="#fff6e5" />
      <ellipse cx="60" cy="56" rx="7" ry="8" fill="#fff6e5" />
      <circle cx={triste ? 40 : 42} cy={triste ? 59 : 57} r="3.5" fill="#2a1208" />
      <circle cx={triste ? 60 : 62} cy={triste ? 59 : 57} r="3.5" fill="#2a1208" />
      <path d={triste ? 'M32 47 l14 4 M68 47 l-14 4' : 'M32 50 l14 -4 M68 50 l-14 -4'} stroke="#2a1208" strokeWidth="3" strokeLinecap="round" />
      {/* Sourire en coin (ou moue de perdant) */}
      <path
        d={triste ? 'M38 80 q12 -8 24 0' : 'M36 72 q16 14 30 -2'}
        fill="none"
        stroke="#2a1208"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {!triste && <path d="M58 76 l3 4 l3 -5" fill="#fff6e5" stroke="#2a1208" strokeWidth="1" />}
      {/* Bonnet rayé et pompon */}
      <path d="M22 40 q28 -26 56 0 z" fill="#c8102e" stroke="#2a1208" strokeWidth="2" />
      <path d="M33 31 l6 8 M45 26 l5 10 M58 27 l3 10 M68 32 l1 8" stroke="#fff6e5" strokeWidth="3" />
      <path d="M50 18 q-2 -10 12 -14" fill="none" stroke="#c8102e" strokeWidth="6" strokeLinecap="round" />
      <circle cx="64" cy="4" r="5" fill="#fff6e5" stroke="#2a1208" strokeWidth="1.5" />
    </svg>
  );
}
