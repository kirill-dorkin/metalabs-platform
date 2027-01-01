// Рисунок самсы готов. Кунжут появляется, когда sesame = true
type Props = { sesame: boolean };

const seeds = [[104, 62], [90, 86], [118, 88], [76, 112], [104, 110], [132, 112], [62, 136], [90, 136], [120, 138], [148, 134]];

export default function Samsa({ sesame }: Props) {
  return (
    <svg viewBox="0 0 210 190" role="img" aria-label={sesame ? "Самса с кунжутом" : "Самса"}>
      <defs>
        <linearGradient id="crust" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#ffd98a" />
          <stop offset="0.55" stopColor="#eea23c" />
          <stop offset="1" stopColor="#b9621a" />
        </linearGradient>
      </defs>
      <path d="M105 30 L182 158 L28 158 Z" fill="#a4530f" stroke="#a4530f" strokeWidth="32" strokeLinejoin="round" transform="translate(0 6)" />
      <path d="M105 30 L182 158 L28 158 Z" fill="url(#crust)" stroke="url(#crust)" strokeWidth="28" strokeLinejoin="round" />
      <g fill="none" stroke="#a4530f" strokeWidth="4" strokeLinecap="round">
        <path d="M105 100 L105 32" />
        <path d="M105 100 L176 154" />
        <path d="M105 100 L34 154" />
      </g>
      <g fill="none" stroke="#a4530f" strokeWidth="3" strokeLinecap="round" opacity="0.45">
        <path d="M118 74 Q132 92 142 112" />
        <path d="M92 74 Q78 92 68 112" />
        <path d="M74 146 Q105 136 136 146" />
      </g>
      <path d="M92 32 L34 130" fill="none" stroke="#fff1c9" strokeWidth="7" strokeLinecap="round" opacity="0.75" />
      {sesame && (
        <g fill="#fffaf0" stroke="#8a4a12" strokeWidth="1.5">
          {seeds.map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="6" ry="3.8" transform={`rotate(${i * 47} ${x} ${y})`} />
          ))}
        </g>
      )}
    </svg>
  );
}
