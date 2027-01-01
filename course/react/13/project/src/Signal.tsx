// Антенна готова: стоит на месте ленты, пока новостей нет
import { useAppSelector } from "./hooks";

export default function Signal() {
  const status = useAppSelector((s) => s.news.status);

  return (
    <div className="signal">
      <svg viewBox="0 0 320 200" aria-hidden="true">
        <circle cx="262" cy="44" r="26" fill="#ffb27d" />
        <path d="M240 34 Q256 42 284 32 M238 52 Q262 58 286 50" fill="none" stroke="#c4472b" strokeWidth="5" strokeLinecap="round" />
        <g className="waves" fill="none" stroke="#ffd9bd" strokeWidth="5" strokeLinecap="round">
          <path d="M160 82 Q176 90 182 106" />
          <path d="M174 64 Q194 76 202 98" />
          <path d="M188 46 Q212 60 222 88" />
        </g>
        <ellipse cx="118" cy="178" rx="84" ry="12" fill="#6e2013" />
        <path d="M96 176 L118 128 L140 176 Z" fill="#2b1020" />
        <path d="M74 76 Q66 130 112 146 Q140 154 162 142 Z" fill="#fff7ef" />
        <path d="M74 76 L162 142" stroke="#2b1020" strokeWidth="6" strokeLinecap="round" />
        <path d="M118 109 L144 86" stroke="#2b1020" strokeWidth="5" />
        <circle cx="146" cy="84" r="7" fill="#ffc933" />
      </svg>
      <p>{status === "error" ? "Марс не отвечает. Обновите страницу" : "Ловим сигнал с Марса…"}</p>
    </div>
  );
}
