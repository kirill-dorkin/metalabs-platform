// Кадры из фильмов готовы: рисунки SVG. Имя кадра стоит в файле афиши, в поле scene.
import type { ReactNode } from "react";

const STARS = [[30, 30], [92, 48], [122, 22], [168, 74], [214, 34], [246, 30], [300, 20], [352, 48], [380, 96], [20, 74], [330, 118], [236, 104]];
const stars = (color: string) => STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2.6 : 1.6} fill={color} />);

const SCENES: Record<string, ReactNode> = {
  lake: (
    <>
      <rect width="400" height="300" fill="#12306b" />
      {stars("#ffffff")}
      <circle cx="330" cy="82" r="28" fill="#ffe9a8" />
      <path d="M0 176 L62 92 L104 140 L170 54 L236 150 L282 104 L400 186 V220 H0Z" fill="#4c6fb5" />
      <path d="M170 54 L142 92 L160 86 L172 100 L186 84 L198 94Z M62 92 L46 114 L62 108 L76 112Z M282 104 L262 126 L282 120 L302 122Z" fill="#ffffff" />
      <path d="M0 196 H400 V300 H0Z" fill="#14b3b8" />
      <path d="M0 196 L62 238 L104 214 L170 262 L236 210 L282 234 L400 196Z" fill="#0f8f9c" />
      <path d="M308 212 h44 M298 224 h62 M314 236 h32" stroke="#ffe9a8" strokeWidth="4" strokeLinecap="round" />
      <path d="M0 252 Q120 230 220 260 T400 250 V300 H0Z" fill="#0c1f45" />
      <path d="M62 262 L106 200 L150 262Z" fill="#ff8a3d" />
      <path d="M106 200 L92 262 H120Z" fill="#ffe08a" />
    </>
  ),
  rocket: (
    <>
      <rect width="400" height="300" fill="#ff7b54" />
      <circle cx="200" cy="330" r="220" fill="#ffb26b" />
      <circle cx="200" cy="330" r="150" fill="#ffd56b" />
      <path d="M0 236 H400 V300 H0Z" fill="#3b1c4a" />
      <path d="M40 236 V166 L100 136 L160 166 V236Z M262 236 V172 H360 V236Z" fill="#5b2a6e" />
      <path d="M58 236 V180 H142 V236Z" fill="#2a1236" />
      <path d="M278 190 h22 v20 h-22z M320 190 h22 v20 h-22z" fill="#ffd56b" />
      <g transform="translate(24 32) scale(0.88)">
      <path d="M176 190 Q200 290 224 190Z" fill="#fff3c4" />
      <path d="M184 190 Q200 250 216 190Z" fill="#ff3d3d" />
      <path d="M164 196 L150 222 L176 200Z M236 196 L250 222 L224 200Z" fill="#c81d4e" />
      <path d="M200 30 Q244 82 232 192 H168 Q156 82 200 30Z" fill="#fff8ec" />
      <path d="M200 30 Q222 56 230 90 H170 Q178 56 200 30Z" fill="#c81d4e" />
      <circle cx="200" cy="122" r="18" fill="#3b1c4a" />
      <circle cx="200" cy="122" r="12" fill="#7fd8f0" />
      </g>
      <path d="M120 250 q20 -26 44 -8 q18 -24 40 -4 q22 -20 42 4 q26 -14 38 10 v48 H120z" fill="#fff8ec" />
    </>
  ),
  cat: (
    <>
      <rect width="400" height="300" fill="#1e4d3a" />
      <path d="M0 0 H400 L320 210 H80Z" fill="#2d6b4f" />
      <path d="M200 0 L60 226 H340Z" fill="#f7d774" opacity="0.55" />
      <path d="M160 0 H240 L262 34 H138Z" fill="#11291f" />
      <rect y="222" width="400" height="78" fill="#7a3b1c" />
      <rect y="222" width="400" height="10" fill="#a3552b" />
      <ellipse cx="128" cy="246" rx="62" ry="13" fill="#f2ead8" />
      <ellipse cx="128" cy="243" rx="42" ry="7" fill="#d6c9ae" />
      <path d="M112 242 L128 220 L146 242Z" fill="#e0943a" />
      <path d="M88 244 l8 -5 l6 6z M158 246 l7 -6 l7 5z" fill="#c9772a" />
      <path d="M212 236 Q206 150 240 128 L236 82 L262 104 H290 L316 82 L312 128 Q346 150 340 236Z" fill="#14161c" />
      <path d="M334 226 Q392 222 372 158" stroke="#14161c" strokeWidth="16" fill="none" strokeLinecap="round" />
      <path d="M248 124 q11 -11 22 0 q-11 11 -22 0z M282 124 q11 -11 22 0 q-11 11 -22 0z" fill="#ffe14d" />
      <path d="M259 117 v14 M293 117 v14" stroke="#14161c" strokeWidth="4" />
      <path d="M271 138 h10 l-5 6z" fill="#ff8fa3" />
      <path d="M262 142 l-34 -5 M262 147 l-34 4 M290 142 l34 -5 M290 147 l34 4" stroke="#f2ead8" strokeWidth="2" />
    </>
  ),
  robot: (
    <>
      <rect width="400" height="300" fill="#f4b8c8" />
      <circle cx="110" cy="120" r="84" fill="#fbdde4" />
      <rect y="226" width="400" height="74" fill="#7c3aa8" />
      <rect y="226" width="400" height="10" fill="#9b55c9" />
      <g transform="translate(32 32) scale(0.86)">
      <path d="M206 226 V136 Q206 124 218 124 H322 Q334 124 334 136 V226Z" fill="#2fa4a0" />
      <rect x="222" y="40" width="96" height="70" rx="18" fill="#3cc0bb" />
      <path d="M262 110 h16 v14 h-16z M268 24 h4 v16 h-4z" fill="#1d6f6c" />
      <circle cx="270" cy="20" r="9" fill="#ff5d3b" />
      <circle cx="250" cy="72" r="12" fill="#fffbe8" />
      <circle cx="290" cy="72" r="12" fill="#fffbe8" />
      <circle cx="247" cy="75" r="5" fill="#16302f" />
      <circle cx="287" cy="75" r="5" fill="#16302f" />
      <path d="M252 94 q18 10 36 0" stroke="#16302f" strokeWidth="4" fill="none" strokeLinecap="round" />
      <rect x="236" y="146" width="68" height="40" rx="8" fill="#16302f" />
      <path d="M244 168 h12 l6 -12 l10 22 l8 -14 h16" stroke="#8cf0a8" strokeWidth="4" fill="none" strokeLinejoin="round" />
      <path d="M208 150 Q170 150 168 120" stroke="#1d6f6c" strokeWidth="14" fill="none" strokeLinecap="round" />
      <path d="M112 84 h52 q8 30 -4 46 h-44 q-12 -16 -4 -46z" fill="#ffffff" />
      <path d="M164 92 q20 2 14 24 M112 96 L84 88 L106 122z" stroke="#ffffff" strokeWidth="6" fill="#ffffff" />
      <path d="M112 100 h54 v8 h-54z" fill="#2446b8" />
      <path d="M84 92 Q70 130 76 206" stroke="#c2571a" strokeWidth="6" fill="none" />
      <path d="M44 200 h66 q-4 26 -33 26 t-33 -26z" fill="#ffffff" />
      <path d="M46 208 h62 v7 h-62z" fill="#2446b8" />
      <path d="M52 186 q-8 -14 2 -26 M100 188 q8 -14 -2 -28" stroke="#ffffff" strokeWidth="5" fill="none" strokeLinecap="round" />
      </g>
    </>
  ),
  bus: (
    <>
      <rect width="400" height="300" fill="#2a2140" />
      <path d="M0 210 V120 H46 V84 H98 V136 H134 V66 H186 V120 H228 V92 H276 V140 H318 V74 H362 V112 H400 V210Z" fill="#40335f" />
      <path d="M58 98h10v12h-10z M78 98h10v12h-10z M146 82h10v12h-10z M166 104h10v12h-10z M240 108h10v12h-10z M330 90h10v12h-10z M346 112h8v12h-8z" fill="#ffd05c" />
      <rect y="206" width="400" height="94" fill="#171126" />
      <path d="M10 272 h56 M96 272 h56 M182 272 h56 M268 272 h56 M354 272 h40" stroke="#8a7fb0" strokeWidth="6" />
      <path d="M96 196 L0 168 V262 L96 222Z" fill="#fff1a8" opacity="0.75" />
      <path d="M92 236 V186 L126 124 H330 Q346 124 346 140 V236Z" fill="#f2f2ee" />
      <path d="M92 200 H346 V214 H92Z" fill="#e0352b" />
      <path d="M112 180 L134 138 H168 V180Z M180 138 H222 V180 H180Z M234 138 H276 V180 H234Z M288 138 H330 V180 H288Z" fill="#ffcf5a" />
      <path d="M196 180 v-16 a11 11 0 1 1 14 0 v16z M250 180 v-14 a10 10 0 1 1 13 0 v14z" fill="#2a2140" />
      <circle cx="98" cy="208" r="9" fill="#fff1a8" />
      <circle cx="148" cy="238" r="20" fill="#0b0813" />
      <circle cx="148" cy="238" r="9" fill="#a8a2b8" />
      <circle cx="300" cy="238" r="20" fill="#0b0813" />
      <circle cx="300" cy="238" r="9" fill="#a8a2b8" />
      <path d="M40 0 l-14 44 M110 20 l-12 38 M190 6 l-14 42 M262 30 l-12 36 M330 4 l-14 42 M388 34 l-12 36" stroke="#8a7fb0" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  yurt: (
    <>
      <rect width="400" height="300" fill="#150f33" />
      {stars("#ffffff")}
      <circle cx="306" cy="96" r="44" fill="#2f86e0" />
      <path transform="translate(0 18)" d="M276 58 q20 -22 38 -12 q-4 18 -20 18 q-2 16 -14 12z M312 88 q20 -8 32 4 q-8 22 -24 20 q-10 -10 -8 -24z" fill="#58c46b" />
      <path d="M0 224 Q100 176 210 206 T400 196 V300 H0Z" fill="#d9d4e8" />
      <ellipse cx="330" cy="246" rx="34" ry="10" fill="#b3abcd" />
      <ellipse cx="38" cy="252" rx="26" ry="8" fill="#b3abcd" />
      <ellipse cx="246" cy="282" rx="42" ry="10" fill="#b3abcd" />
      <path d="M78 246 V178 Q150 92 222 178 V246Z" fill="#fff8ea" />
      <path d="M78 178 Q150 92 222 178 Q150 196 78 178Z" fill="#e8dcc2" />
      <path d="M126 136 Q150 112 174 136 Q150 146 126 136Z" fill="#c02a2a" />
      <path d="M78 184 Q150 202 222 184 V198 Q150 216 78 198Z" fill="#c02a2a" />
      <path d="M132 250 V206 H168 V250Z" fill="#c9722c" />
      <path d="M150 206 V250" stroke="#7d3f10" strokeWidth="3" />
      <path d="M252 246 V168" stroke="#fff8ea" strokeWidth="4" />
      <path d="M252 168 H296 V196 H252Z" fill="#e0352b" />
      <circle cx="274" cy="182" r="8" fill="#ffd93b" />
    </>
  ),
};

export default function Scene({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {SCENES[name] || SCENES.lake}
    </svg>
  );
}
