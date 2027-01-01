// Картинки готовы: лагерь в шапке, марки к записям и сердечко
const INK = "#14304a";

export function Camp() {
  return (
    <svg className="camp" viewBox="0 0 640 220" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <rect width="640" height="220" fill={INK} />
      <g fill="#fff6dc">
        {[[14, 98], [132, 92], [276, 84], [330, 96], [424, 82], [466, 40], [446, 12], [574, 84], [604, 30], [626, 66], [560, 12]].map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i % 3 ? 1.8 : 3} />
        ))}
      </g>
      <path d="M520 26 a24 24 0 1 0 22 36 a20 20 0 1 1 -22 -36 Z" fill="#ffd25e" />
      <path d="M0 150 L70 92 L120 128 L200 70 L290 138 L360 96 L430 136 L520 84 L640 150 V220 H0 Z" fill="#2c5f86" />
      <path d="M200 70 L170 92 L190 100 L204 90 L222 102 L232 94 Z M520 84 L492 100 L512 106 L526 98 L546 104 Z M70 92 L48 110 L68 114 L90 106 Z" fill="#fff6dc" />
      <path d="M0 146 H640 V178 H0 Z" fill="#4f9cc4" />
      <path d="M60 156 H150 M220 164 H340 M420 154 H500 M540 166 H600" stroke="#9fd3ea" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 176 Q160 158 320 174 T640 170 V220 H0 Z" fill="#3f8f5a" />
      <Yurt x={392} y={104} size={1.15} />
      <Yurt x={528} y={128} size={0.8} />
      <path d="M352 196 l14 -22 l14 22 Z" fill="#ff8f3c" />
      <path d="M359 196 l7 -12 l7 12 Z" fill="#ffd25e" />
      <path d="M346 198 h40" stroke="#6b3a1e" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function Yurt({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M4 44 Q50 -18 96 44 Z" fill="#fff6dc" />
      <rect x="8" y="42" width="84" height="38" rx="3" fill="#f3e4c0" />
      <path d="M6 42 H94 V51 H6 Z" fill="#c8322b" />
      <path d="M12 46.5 l6 -3 l6 3 l-6 3 Z M32 46.5 l6 -3 l6 3 l-6 3 Z M56 46.5 l6 -3 l6 3 l-6 3 Z M76 46.5 l6 -3 l6 3 l-6 3 Z" fill="#ffd25e" />
      <rect x="39" y="52" width="22" height="28" fill="#c8322b" />
      <path d="M50 54 V78 M42 66 H58" stroke="#ffd25e" strokeWidth="2.5" />
      <ellipse cx="50" cy="13" rx="13" ry="4" fill="#6b3a1e" />
    </g>
  );
}

const stamps = [
  { color: "#2c5f86", draw: <g transform="translate(10 16) scale(0.44)"><Yurt x={0} y={0} size={1} /></g> },
  { color: "#f2b134", draw: (
    <>
      <path d="M14 31 H50 Q48 48 32 48 Q16 48 14 31 Z" fill="#fff6dc" />
      <ellipse cx="32" cy="31" rx="18" ry="4" fill="#c8322b" />
      <path d="M25 22 q-4 -4 0 -8 M33 22 q-4 -4 0 -8 M41 22 q-4 -4 0 -8" fill="none" stroke="#fff6dc" strokeWidth="3" strokeLinecap="round" />
    </>
  ) },
  { color: INK, draw: (
    <>
      <path d="M10 48 L26 28 L34 38 L42 30 L54 48 Z" fill="#4f9cc4" />
      <path d="M36 12 l2.5 6 l6.5 0.5 l-5 4.2 l1.6 6.3 l-5.6 -3.4 l-5.6 3.4 l1.6 -6.3 l-5 -4.2 l6.5 -0.5 Z" fill="#ffd25e" />
      <circle cx="17" cy="18" r="2" fill="#fff6dc" /><circle cx="50" cy="26" r="2" fill="#fff6dc" />
    </>
  ) },
  { color: "#3f8f5a", draw: (
    <>
      <path d="M24 42 V50 M40 42 V50" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <g fill="#fff6dc"><circle cx="22" cy="34" r="9" /><circle cx="33" cy="28" r="10" /><circle cx="42" cy="35" r="9" /><circle cx="32" cy="38" r="8" /></g>
      <ellipse cx="17" cy="27" rx="6" ry="8" fill={INK} />
      <circle cx="15.5" cy="25" r="1.5" fill="#fff6dc" />
    </>
  ) },
];

export function Stamp({ id }: { id: number }) {
  const { color, draw } = stamps[(id + 3) % stamps.length];
  return (
    <svg className="stamp" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" fill="#fff" />
      <rect x="5" y="5" width="54" height="54" fill={color} />
      {draw}
    </svg>
  );
}

export function Heart() {
  return (
    <svg className="heart" viewBox="0 0 24 24" role="img" aria-label="Сердечки">
      <path d="M12 21 C4 15 2 11 2 7.5 C2 4 4.7 2 7.3 2 C9.4 2 11 3.2 12 5 C13 3.2 14.6 2 16.7 2 C19.3 2 22 4 22 7.5 C22 11 20 15 12 21 Z" fill="currentColor" />
    </svg>
  );
}
