// Три нарисованные фотографии: lake (озеро), yurt (юрта ночью), city (город вечером)
export type PhotoName = "lake" | "yurt" | "city";
type Props = { name: PhotoName };

const titles = { lake: "Рассвет над озером", yurt: "Юрта под звёздами", city: "Вечерний город" };

export default function Photo({ name }: Props) {
  return (
    <svg className="photo" viewBox="0 0 400 250" role="img" aria-label={titles[name]}>
      {name === "lake" && <Lake />}
      {name === "yurt" && <Yurt />}
      {name === "city" && <City />}
    </svg>
  );
}

function Sky({ id, colors }: { id: string; colors: string[] }) {
  return (
    <>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        {colors.map((color, i) => (
          <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
        ))}
      </linearGradient>
      <rect width="400" height="250" fill={`url(#${id})`} />
    </>
  );
}

function Lake() {
  return (
    <>
      <Sky id="dawn" colors={["#4b6fc9", "#f2a7a0", "#ffdf9e", "#ffdf9e"]} />
      <circle cx="262" cy="126" r="60" fill="#fff3c4" opacity="0.45" />
      <circle cx="262" cy="126" r="34" fill="#fff8dd" />
      <path d="M0 122 L44 84 L74 108 L122 54 L168 106 L198 88 L246 138 L0 146Z" fill="#7f86c4" />
      <path d="M122 54 L150 86 L134 82 L124 94 L112 80 L98 81Z M44 84 L60 97 L46 96 L36 101 L30 96Z" fill="#fff" />
      <path d="M210 142 L286 100 L316 118 L356 82 L400 116 L400 146 L210 146Z" fill="#6a72b5" />
      <path d="M356 82 L378 100 L364 99 L354 108 L344 101 L334 102Z" fill="#fff" />
      <rect y="142" width="400" height="108" fill="#1f7f9c" />
      <path d="M0 142 H400 V168 H0Z" fill="#59b3bd" opacity="0.7" />
      <g fill="#ffe9b0">
        <rect x="222" y="148" width="80" height="4" rx="2" />
        <rect x="236" y="160" width="58" height="4" rx="2" />
        <rect x="216" y="174" width="72" height="5" rx="2.5" opacity="0.8" />
        <rect x="244" y="190" width="56" height="5" rx="2.5" opacity="0.65" />
        <rect x="226" y="208" width="48" height="6" rx="3" opacity="0.5" />
      </g>
      <g fill="#a9dfe0" opacity="0.6">
        <rect x="24" y="176" width="60" height="4" rx="2" />
        <rect x="330" y="200" width="50" height="4" rx="2" />
        <rect x="150" y="226" width="70" height="5" rx="2.5" />
      </g>
      <path d="M112 128 L112 184 L72 184Z" fill="#fff" />
      <path d="M118 140 L118 184 L148 184Z" fill="#ffd0c2" />
      <path d="M62 190 H158 Q150 208 134 208 H84 Q68 206 62 190Z" fill="#8f2f3f" />
    </>
  );
}

const stars = [[24, 30], [58, 66], [92, 22], [128, 52], [164, 18], [196, 60], [228, 28], [262, 76], [286, 20], [376, 88], [356, 24], [16, 96], [110, 92], [180, 98], [300, 108], [386, 50], [74, 116], [244, 112]];

function Yurt() {
  return (
    <>
      <Sky id="night" colors={["#12143f", "#2c2f7d", "#7d5aa6"]} />
      {stars.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.2 + (i % 3) * 0.7} fill="#fff" />
      ))}
      <path d="M330 34 a26 26 0 1 0 22 40 a21 21 0 0 1 -22 -40Z" fill="#ffeeb5" />
      <path d="M0 168 L66 118 L118 150 L190 104 L262 152 L322 122 L400 164 V250 H0Z" fill="#33307a" />
      <path d="M0 196 Q100 160 210 184 T400 176 V250 H0Z" fill="#1d4a4f" />
      <path d="M0 222 Q140 196 400 214 V250 H0Z" fill="#153a3f" />
      <ellipse cx="170" cy="218" rx="104" ry="12" fill="#0d2a30" />
      <path d="M92 162 Q104 120 152 110 H188 Q236 120 248 162Z" fill="#efe6d6" />
      <rect x="92" y="160" width="156" height="56" rx="4" fill="#fffaf0" />
      <rect x="92" y="158" width="156" height="12" fill="#c4323f" />
      <path d="M96 164 l7 -4 7 4 -7 4Z M118 164 l7 -4 7 4 -7 4Z M140 164 l7 -4 7 4 -7 4Z M186 164 l7 -4 7 4 -7 4Z M208 164 l7 -4 7 4 -7 4Z M230 164 l7 -4 7 4 -7 4Z" fill="#ffd877" />
      <path d="M148 112 Q170 96 192 112Z" fill="#c4323f" />
      <rect x="152" y="172" width="36" height="44" rx="3" fill="#ffbf52" />
      <path d="M170 172 V216" stroke="#c4323f" strokeWidth="3" />
      <rect x="152" y="172" width="36" height="44" rx="3" fill="none" stroke="#c4323f" strokeWidth="4" />
      <circle cx="306" cy="206" r="34" fill="#ffad42" opacity="0.22" />
      <path d="M306 172 Q326 194 318 212 H294 Q286 198 298 190 Q304 184 306 172Z" fill="#ff8a2b" />
      <path d="M307 190 Q316 202 312 212 H300 Q298 204 307 190Z" fill="#ffe08a" />
      <path d="M284 216 L328 208 M284 208 L328 216" stroke="#6b3a22" strokeWidth="6" strokeLinecap="round" />
    </>
  );
}

const houses = [[0, 150, 52], [56, 118, 46], [106, 164, 50], [160, 102, 54], [218, 146, 44]];

function City() {
  return (
    <>
      <Sky id="dusk" colors={["#3a2a7c", "#b04a92", "#ff9d6c", "#ffc98a"]} />
      <path d="M0 136 L52 92 L90 118 L150 66 L206 114 L250 90 L310 128 L352 104 L400 132 V250 H0Z" fill="#7b4391" />
      <path d="M150 66 L176 88 L160 86 L150 96 L138 86 L126 87Z M52 92 L68 104 L54 102 L44 106 L38 104Z" fill="#ffe3d3" />
      <g stroke="#2a1b5c" strokeWidth="5" fill="none">
        <circle cx="330" cy="116" r="50" />
        <path d="M280 116 H380 M330 66 V166 M295 81 L365 151 M365 81 L295 151" strokeWidth="2.5" />
        <path d="M330 116 L302 200 M330 116 L358 200" />
      </g>
      {[[330, 66], [365, 81], [380, 116], [365, 151], [330, 166], [295, 151], [280, 116], [295, 81]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="8" fill={i % 2 ? "#ffd24d" : "#ff5d8f"} />
      ))}
      {houses.map(([x, y, w], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={250 - y} fill={i % 2 ? "#332169" : "#271856"} />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((k) => y + 30 + Math.floor(k / 3) * 20 < 220).map((k) => (
            <rect key={k} x={x + 9 + (k % 3) * ((w - 10) / 3)} y={y + 12 + Math.floor(k / 3) * 20} width="8" height="11" rx="1" fill={(k * 5 + i * 3) % 4 === 0 ? "#4d3a8c" : "#ffd97a"} />
          ))}
        </g>
      ))}
      <path d="M262 220 V204 Q276 186 290 200 Q304 190 314 204 Q330 196 344 204 Q356 188 372 200 Q388 186 400 196 V220Z" fill="#1f3a5c" />
      <rect y="220" width="400" height="30" fill="#1b1040" />
      {[24, 88, 152, 216, 280, 344].map((x) => (
        <rect key={x} x={x} y="234" width="32" height="4" rx="2" fill="#ffd97a" opacity="0.8" />
      ))}
    </>
  );
}
