// Путник готов: чем ближе вес к 10 кг, тем выше он на горе. Больше 10 кг: сидит внизу
type Props = { kg: number };

export default function Hiker({ kg }: Props) {
  const heavy = kg > 10;
  const x = 150 + (heavy ? 0 : kg) * 32;
  const y = 300 - (x - 60) * 0.488;
  const pack = 18 + Math.min(kg, 20);

  return (
    <svg className="hiker" viewBox="0 8 640 264" role="img" aria-label={heavy ? "Путнику тяжело" : kg === 10 ? "Путник на вершине" : "Путник идёт в гору"}>
      {kg === 10 && (
        <g>
          <path d="M504 128 V30" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          <path d="M506 31 L560 47 L506 64 Z" fill="#e5322d" />
        </g>
      )}
      <g className="walk" style={{ transform: `translate(${x}px, ${y + (heavy ? 14 : 0)}px)` }}>
        <rect x={-10 - pack} y={-38 - pack / 2} width={pack} height={pack + 10} rx="8" fill={heavy ? "#c81e1e" : "#f2762e"} stroke="#fff" strokeWidth="3" />
        <g fill="none" stroke="#14213d" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
          <path d={heavy ? "M-2 -20 L16 -20 L18 -2" : "M-2 -26 L-10 -2 M-2 -26 L10 -18 L12 -4"} />
          <path d="M-2 -26 L2 -48" stroke="#ffd23f" strokeWidth="17" />
          <path d="M4 -46 L20 -34" stroke="#ffd23f" strokeWidth="7" />
        </g>
        <path d="M22 -42 L26 -2" stroke="#7a4a1e" strokeWidth="4" strokeLinecap="round" />
        <circle cx="6" cy="-66" r="11" fill="#f3c9a2" />
        <path d="M-6 -68 A12 12 0 0 1 18 -68 L22 -66 L-6 -66 Z" fill="#e5322d" />
        {heavy && (
          <g>
            <path d="M30 -96 h104 a12 12 0 0 1 12 12 v20 a12 12 0 0 1 -12 12 h-92 l-16 10 l4 -14 v-28 a12 12 0 0 1 0 -12 Z" fill="#fff" />
            <text x="88" y="-66" textAnchor="middle" fontSize="22" fontWeight="700" fill="#c81e1e">Тяжело!</text>
          </g>
        )}
      </g>
    </svg>
  );
}
