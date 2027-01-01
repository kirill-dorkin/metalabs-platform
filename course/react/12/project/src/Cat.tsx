// Рисунок кота готов. Настроение он берёт из стора: 0 лайков скучает, есть лайки улыбается, от пяти влюблён
import type { CatInfo } from "./cats";
import { useAppSelector } from "./hooks";

const HEART = "M0 9 C-14 -1 -9 -12 0 -5 C9 -12 14 -1 0 9 Z";

export default function Cat({ cat, crown = false }: { cat: CatInfo; crown?: boolean }) {
  const likes = useAppSelector((s) => s.vote.likes[cat.id]);

  return (
    <svg className="cat" viewBox="0 0 200 180" role="img" aria-label={cat.name}>
      <path d="M52 180 Q54 132 100 132 Q146 132 148 180 Z" fill={cat.fur} />
      <path d="M38 96 L42 30 Q43 20 52 26 L82 50 Q100 46 118 50 L148 26 Q157 20 158 30 L162 96 Q164 152 100 152 Q36 152 38 96 Z" fill={cat.fur} />
      <path d="M51 58 L53 38 L71 52 Z M149 58 L147 38 L129 52 Z" fill="#ff9db0" />
      {cat.look === "stripes" && (
        <g stroke={cat.dark} strokeWidth="7" strokeLinecap="round">
          <path d="M100 52 V70 M84 54 V65 M116 54 V65 M43 104 H56 M44 118 H55 M157 104 H144 M156 118 H145" />
        </g>
      )}
      {cat.look === "patch" && <path d="M108 48 L118 50 L148 26 Q157 20 158 30 L161 88 Q150 110 126 106 Q102 100 108 48 Z" fill={cat.dark} />}
      {cat.look === "mask" && <path d="M100 74 Q150 66 150 106 Q148 146 100 146 Q52 146 50 106 Q50 66 100 74 Z" fill={cat.dark} />}
      <g fill={cat.eyes} stroke={cat.eyes} strokeWidth="6" strokeLinecap="round">
        {likes === 0 && <path d="M66 96 H84 M116 96 H134" />}
        {likes > 0 && likes < 5 && <path d="M64 100 Q75 84 86 100 M114 100 Q125 84 136 100" fill="none" />}
        {likes >= 5 && (
          <g fill="#e3174f" stroke="#fff" strokeWidth="1.5">
            <path d={HEART} transform="translate(75 96) scale(1.5)" />
            <path d={HEART} transform="translate(125 96) scale(1.5)" />
          </g>
        )}
      </g>
      <path d="M92 110 H108 L100 119 Z" fill="#ff7d97" />
      <g fill="none" stroke={cat.eyes} strokeWidth="4" strokeLinecap="round">
        {likes === 0 ? <path d="M92 130 H108" /> : <path d="M84 122 Q92 134 100 122 Q108 134 116 122" />}
        <path d="M34 110 L16 106 M34 122 L17 126 M166 110 L184 106 M166 122 L183 126" stroke="#1b1440" strokeWidth="3" />
      </g>
      {crown && <path className="crown" d="M66 40 L60 4 L82 20 L100 -4 L118 20 L140 4 L134 40 Z" fill="#ffd23f" stroke="#1b1440" strokeWidth="4" strokeLinejoin="round" />}
    </svg>
  );
}
