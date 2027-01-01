// Картинки готовы: фасад отеля, доска с ключами на стойке и три этажа
import { HOTEL } from "./hotel";

const WINE = "#4b1030", ROSE = "#d9607c", PINK = "#f7b8c4", BRASS = "#f2b632", CREAM = "#fff1e4", SKY = "#2b6f8f", SNOW = "#ffffff";
const box = { viewBox: "0 0 640 320", preserveAspectRatio: "xMidYMid slice", "aria-hidden": true } as const;

// окно с полукруглым верхом
const Window = ({ x, y, on }: { x: number; y: number; on: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 30V11a11 11 0 0 1 22 0v19z" fill={on ? "#ffe08a" : "#7a2346"} />
    <path d="M11 0v30M0 14h22" stroke={CREAM} strokeWidth="2" />
    <path d="M-3 31h28" stroke={CREAM} strokeWidth="4" />
  </g>
);

export function Facade() {
  return (
    <svg {...box}>
      <rect width="640" height="320" fill="#f6c08e" />
      <circle cx="520" cy="84" r="34" fill={CREAM} />
      <path d="M0 210 90 96l62 66 84-122 92 110 74-84 96 108 62-58 80 84v110H0z" fill={SKY} />
      <path d="M90 96 62 131l20 4 14-10 14 16 12-11zM236 40l-36 52 26-6 14 14 16-16 24 8zM402 66l-31 35 24-3 14 12 20-10z" fill={SNOW} />
      <path d="M0 262c120-34 200-30 320-16s220 4 320-14v88H0z" fill="#2f7a5b" />
      {/* крылья */}
      <path d="M132 142h376v146H132z" fill={PINK} />
      <path d="M124 142h392l-16-24H140z" fill={WINE} />
      <path d="M132 210h376" stroke={CREAM} strokeWidth="5" />
      {[146, 184, 222, 396, 434, 472].map((x, i) => (
        <g key={x}><Window x={x} y={162} on={i % 2 === 0} />{x !== 222 && x !== 396 && <Window x={x} y={232} on={i % 3 !== 1} />}</g>
      ))}
      {/* башня */}
      <path d="M256 92h128v196H256z" fill={ROSE} />
      <path d="M246 92h148c-10-34-40-50-74-50s-64 16-74 50z" fill={WINE} />
      <path d="M320 42V12" stroke={WINE} strokeWidth="4" />
      <path d="M320 12h34l-9 8 9 8h-34z" fill={BRASS} />
      <path d="M266 104h108v40H266z" fill={WINE} />
      <text x="320" y="122" textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="5" fill={BRASS}>ОТЕЛЬ</text>
      <text x="320" y="139" textAnchor="middle" fontSize="16" fontWeight="800" letterSpacing="4" fill={CREAM}>{HOTEL.toUpperCase()}</text>
      {[270, 309, 348].map((x) => <Window key={x} x={x} y={162} on />)}
      {/* вход */}
      <path d="M256 210h128" stroke={CREAM} strokeWidth="5" />
      <path d="M284 288v-46a36 30 0 0 1 72 0v46z" fill={WINE} />
      <path d="M292 288v-44a28 23 0 0 1 56 0v44z" fill="#ffe08a" />
      <path d="M320 221v67" stroke={WINE} strokeWidth="4" />
      <path d="M312 262v10M328 262v10" stroke={WINE} strokeWidth="3" strokeLinecap="round" />
      <path d="M268 238h104l-10-18h-84z" fill={BRASS} />
      <path d="M285 220v18M303 220v18M337 220v18M355 220v18" stroke={WINE} strokeWidth="5" />
      <path d="M284 288h72l34 32H250z" fill={ROSE} />
      {/* туи у входа */}
      <path d="M252 288c-22-8-14-58 0-66 14 8 22 58 0 66zM388 288c-22-8-14-58 0-66 14 8 22 58 0 66z" fill="#1d5742" />
      <path d="M244 286h16v14h-16zM380 286h16v14h-16z" fill={BRASS} />
    </svg>
  );
}

// доска за стойкой: двенадцать крючков, на некоторых висят ключи
export function KeyRack() {
  return (
    <svg className="rack" viewBox="0 0 640 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="640" height="110" fill="#6b1a40" />
      <path d="M0 106h640" stroke={BRASS} strokeWidth="8" />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 36 + i * 51.6;
        return (
          <g key={i} transform={`translate(${x} 22)`}>
            <path d="M-20-10h40v76h-40z" fill="#571435" />
            <circle r="4" fill={BRASS} />
            {i % 5 !== 2 && i % 7 !== 4 && (
              <g fill="none" stroke={BRASS} strokeWidth="4">
                <circle cy="13" r="8" /><path d="M0 21v24M0 36h9M0 44h9" />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function Pool() {
  return (
    <svg {...box}>
      <rect width="640" height="320" fill="#f9d2b0" />
      <circle cx="428" cy="92" r="40" fill={CREAM} />
      <path d="M0 176 110 62l70 74 96-102 104 106 80-62 180 120v20H0z" fill="#8a5a86" />
      <path d="M276 34l-42 45 26-3 16 15 18-14 26 10zM110 62 78 95l24-2 12 11 20-15z" fill={SNOW} />
      <path d="M0 168h640v152H0z" fill={CREAM} />
      <path d="M70 196h500l70 124H0z" fill="#3fb6c6" />
      <path d="M70 196h500l7 12H63z" fill="#2a8ba0" />
      <path d="M120 236q14-9 28 0t28 0 28 0M330 226q14-9 28 0t28 0M420 262q16-10 32 0t32 0 32 0M206 276q16-10 32 0t32 0" fill="none" stroke="#c9f1f3" strokeWidth="5" strokeLinecap="round" />
      {/* круг-уточка */}
      <g transform="translate(330 236)">
        <ellipse cy="18" rx="50" ry="18" fill={BRASS} />
        <ellipse cy="14" rx="22" ry="7" fill="#2a8ba0" />
        <path d="M32 14c4-22-8-26-4-42 4-14 28-14 30 2 1 12-10 16-8 38z" fill={BRASS} />
        <path d="m56-28 20 6-19 6z" fill="#e5602d" /><circle cx="46" cy="-28" r="3.5" fill={WINE} />
      </g>
      {/* зонт и шезлонг */}
      <path d="M150 206V112" stroke={WINE} strokeWidth="6" />
      <path d="M84 126c8-40 34-56 66-56s58 16 66 56z" fill={ROSE} />
      <path d="M128 126c0-28 8-46 22-56 14 10 22 28 22 56z" fill={CREAM} />
      <path d="M470 186h76l34-34" fill="none" stroke={WINE} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M484 188v20M540 188v20" stroke={WINE} strokeWidth="6" strokeLinecap="round" />
      <path d="M476 178h66l28-28" fill="none" stroke={BRASS} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Cinema() {
  return (
    <svg {...box}>
      <rect width="640" height="320" fill="#33091f" />
      <path d="M150 40h340v150H150z" fill={CREAM} />
      <path d="M0 0h640v26H0z" fill="#8f1f45" />
      <path d="M0 0h118c0 90-14 160-40 220H0zM522 0h118v220h-78c-26-60-40-130-40-220z" fill="#b92d57" />
      <path d="M30 0v220M62 0c0 90-4 160-12 220M94 0c0 90-10 160-26 220M610 0v220M578 0c0 90 4 160 12 220M546 0c0 90 10 160 26 220" stroke="#8f1f45" strokeWidth="6" fill="none" />
      {/* кадр комедии: барс в очках */}
      <path d="M150 190v-34l60-50 48 40 66-70 70 64 42-28 54 44v34z" fill={SKY} />
      <g transform="translate(320 128)">
        <path d="M-46-30-34-58-8-44H8l26-14 12 28v34c0 26-20 44-46 44s-46-18-46-44z" fill="#e9e4e6" />
        <path d="M-40-34l6-14 12 7zM40-34l-6-14-12 7z" fill={ROSE} />
        <path d="M-44-20h36v14c0 10-8 16-18 16s-18-6-18-16zM8-20h36v14c0 10-8 16-18 16S8 4 8-6z" fill={WINE} />
        <path d="M-10-16h20" stroke={WINE} strokeWidth="5" />
        <path d="M-36-14l10 0M16-14h10" stroke={SNOW} strokeWidth="4" strokeLinecap="round" />
        <path d="M-7 12H7L0 20z" fill={WINE} />
        <path d="M0 20v6M-14 24q14 14 28 0" fill="none" stroke={WINE} strokeWidth="4" strokeLinecap="round" />
        <g fill="#8d8490"><circle cx="-12" cy="-36" r="4" /><circle cx="0" cy="-30" r="4" /><circle cx="12" cy="-36" r="4" /><circle cx="-36" cy="22" r="4" /><circle cx="36" cy="22" r="4" /></g>
      </g>
      {/* ряды кресел */}
      {[0, 1].map((row) => (
        <g key={row} fill={row ? "#c93a63" : "#8f1f45"}>
          {Array.from({ length: 9 }, (_, i) => <path key={i} transform={`translate(${row * 36 - 20 + i * 74} ${206 + row * 36})`} d="M0 90V22C0 8 8 0 20 0h24c12 0 20 8 20 22v68z" />)}
        </g>
      ))}
      <g transform="translate(300 222)">
        <path d="M4 20h40l-6 50H10z" fill={CREAM} /><path d="M12 20l3 50M24 20v50M36 20l-3 50" stroke="#d3314f" strokeWidth="6" />
        <g fill="#ffe08a"><circle cx="8" cy="14" r="9" /><circle cx="22" cy="9" r="11" /><circle cx="36" cy="13" r="10" /></g>
      </g>
    </svg>
  );
}

export function Roof() {
  return (
    <svg {...box}>
      <rect width="640" height="320" fill="#1c1746" />
      <path d="M0 150C160 40 300 190 640 20v130C380 250 200 130 0 250z" fill="#3b2f7d" />
      {[[40, 40], [92, 96], [150, 30], [206, 74], [262, 26], [318, 92], [372, 40], [470, 30], [596, 60], [560, 140], [24, 150], [180, 140], [430, 110], [618, 170], [300, 150]].map(([x, y], i) => (
        <circle key={x} cx={x} cy={y} r={i % 3 ? 2 : 3.5} fill={CREAM} />
      ))}
      {/* Сатурн */}
      <g transform="translate(404 92) rotate(-18)">
        <ellipse rx="58" ry="14" fill="none" stroke={BRASS} strokeWidth="6" />
        <circle r="30" fill="#f59a6b" /><path d="M-29-8H29M-29 6H29" stroke="#d9607c" strokeWidth="5" />
        <path d="M-58 0a58 14 0 0 0 116 0" fill="none" stroke={BRASS} strokeWidth="6" />
      </g>
      {/* огни города и крыша */}
      <path d="M0 226h60v-26h44v18h50v-34h40v44h60v-22h52v30h60v-40h46v32h58v-22h60v30h50v-36h60v120H0z" fill="#120d30" />
      <g fill="#ffe08a">{[20, 74, 122, 168, 232, 284, 356, 420, 486, 540, 604].map((x, i) => <path key={x} d={`M${x} ${226 + (i % 3) * 8}h6v8h-6zM${x + 14} ${238 - (i % 2) * 8}h6v8h-6z`} />)}</g>
      <path d="M0 262h640v58H0z" fill={ROSE} /><path d="M0 262h640v9H0z" fill={PINK} />
      {/* телескоп и антенна */}
      <path d="M250 214l-34 62M250 214l34 62M250 214v62" stroke={CREAM} strokeWidth="6" strokeLinecap="round" />
      <g transform="translate(250 206) rotate(-32)">
        <path d="M-58-13H46v26H-58z" fill={BRASS} /><path d="M46-19h28v38H46z" fill={CREAM} /><path d="M-76-8h18V8h-18zM-20-13h10v26h-10z" fill={WINE} />
      </g>
      <path d="M500 268V150M476 164h48M484 182h32" stroke={CREAM} strokeWidth="5" strokeLinecap="round" />
      <circle cx="500" cy="146" r="6" fill="#ff4f5e" />
    </svg>
  );
}
