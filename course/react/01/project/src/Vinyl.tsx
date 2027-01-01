// Пластинка готова. Она крутится, пока в artist.ts стоит playing: true
import { artist } from "./artist";

const grooves = [94, 88, 82, 76, 70, 64, 58, 52, 46];

export default function Vinyl() {
  return (
    <div className="vinyl" role="img" aria-label={artist.playing ? "Пластинка крутится" : "Пластинка стоит"}>
      <svg className={artist.playing ? "disc spin" : "disc"} viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="100" fill="#17122b" />
        {grooves.map((r) => (
          <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#3a3260" strokeWidth="1" />
        ))}
        <path d="M100 100 L58 9 A100 100 0 0 1 92 0 Z" fill="#fff" opacity="0.28" />
        <path d="M100 100 L142 191 A100 100 0 0 1 108 200 Z" fill="#fff" opacity="0.28" />
        <circle cx="100" cy="100" r="36" fill="#e8432e" />
        <path d="M64 100 A36 36 0 0 0 136 100 Z" fill="#fff3d6" />
        <circle cx="100" cy="100" r="6" fill="#17122b" />
      </svg>
      <svg className="sleeve" viewBox="0 0 200 200">
        <rect width="200" height="200" fill="#1f3fa8" />
        <circle cx="128" cy="66" r="40" fill="#ff7a3c" />
        <path d="M0 138 L38 78 L62 108 L96 52 L134 110 L158 84 L200 138 Z" fill="#14246b" />
        <path d="M38 78 L25 99 L36 94 L42 101 L52 95 Z M96 52 L79 80 L91 75 L99 84 L108 74 L115 81 Z M158 84 L146 97 L157 95 L170 99 Z" fill="#fff3d6" />
        <rect y="138" width="200" height="62" fill="#2f63d8" />
        <g stroke="#ff7a3c" strokeWidth="5" strokeLinecap="round">
          <path d="M98 150 H158" />
          <path d="M108 163 H148" />
          <path d="M116 176 H140" />
        </g>
        <g stroke="#8fb2ff" strokeWidth="3" strokeLinecap="round">
          <path d="M16 156 H52" />
          <path d="M34 172 H76" />
          <path d="M150 184 H184" />
        </g>
      </svg>
    </div>
  );
}
