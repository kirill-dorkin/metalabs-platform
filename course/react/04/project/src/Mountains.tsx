// Рисунок гор готов
export default function Mountains() {
  return (
    <svg viewBox="0 8 640 264" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc9ee" />
          <stop offset="0.6" stopColor="#ffdcb0" />
          <stop offset="1" stopColor="#ffb98a" />
        </linearGradient>
        <linearGradient id="rock" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0.3" stopColor="#5a7fb0" />
          <stop offset="1" stopColor="#22396b" />
        </linearGradient>
      </defs>
      <rect width="640" height="300" fill="url(#sky)" />
      <circle cx="592" cy="70" r="30" fill="#fff3c4" />
      <path d="M0 236 L70 176 L120 214 L206 140 L300 226 L420 150 L520 214 L600 150 L640 180 V300 H0 Z" fill="#a9bfdc" />
      <path d="M60 300 L470 100 L700 300 Z" fill="url(#rock)" />
      <path d="M470 100 L700 300 H520 L492 236 L508 192 L474 152 Z" fill="#1b2e59" opacity="0.55" />
      <path d="M470 100 L372 148 L404 156 L422 146 L446 172 L470 148 L494 174 L512 154 L533 155 Z" fill="#fff" />
      <path d="M0 268 Q150 232 330 264 T640 250 V300 H0 Z" fill="#2f7d5b" />
      <g fill="#1d5a41">
        <path d="M28 276 L44 226 L60 276 Z" />
        <path d="M62 280 L74 244 L86 280 Z" />
        <path d="M556 272 L574 214 L592 272 Z" />
        <path d="M594 276 L608 234 L622 276 Z" />
      </g>
    </svg>
  );
}
