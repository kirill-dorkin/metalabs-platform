// Картинки к новостям готовы. Какую показать, решает поле art в файле новости
import type { ReactNode } from "react";

const INK = "#2b1020";

const scenes: Record<string, { sky: string; draw: ReactNode }> = {
  sock: {
    sky: "#ffc08a",
    draw: (
      <>
        <circle cx="262" cy="58" r="15" fill="#fff7ef" />
        <path d="M0 128 L50 96 L96 124 L150 88 L214 126 L262 102 L320 130 V200 H0 Z" fill="#e0764a" />
        <path d="M0 146 Q90 128 170 142 T320 138 V200 H0 Z" fill="#b8452a" />
        <ellipse cx="226" cy="168" rx="66" ry="15" fill="#7c2a1a" />
        <path d="M208 106 H240 V142 Q240 152 250 155 L264 159 Q272 163 269 171 Q266 177 256 176 L220 171 Q208 168 208 156 Z" fill="#3d7fd9" />
        <path d="M208 106 H240 V117 H208 Z M258 157 Q272 160 269 171 Q266 177 254 176 Z" fill="#fff7ef" />
        <path d="M208 126 H240 M208 137 H240" stroke="#ffc933" strokeWidth="5" />
        <path d="M76 118 V80 M118 122 L152 104 L178 122" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M176 116 L190 126 L178 134" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="46" y="116" width="82" height="28" rx="5" fill="#fff7ef" />
        <path d="M40 112 H118" stroke="#3d7fd9" strokeWidth="9" />
        <rect x="58" y="62" width="38" height="24" rx="5" fill="#fff7ef" />
        <circle cx="86" cy="74" r="7" fill={INK} />
        <g fill={INK}><circle cx="54" cy="156" r="14" /><circle cx="88" cy="158" r="14" /><circle cx="122" cy="156" r="14" /></g>
        <g fill="#f0a877"><circle cx="54" cy="156" r="5" /><circle cx="88" cy="158" r="5" /><circle cx="122" cy="156" r="5" /></g>
      </>
    ),
  },
  potato: {
    sky: "#8ed0d6",
    draw: (
      <>
        <path d="M0 200 V160 H320 V200 Z" fill="#7c2a1a" />
        <path d="M40 160 A120 120 0 0 1 280 160" fill="#dff5f0" stroke="#fff7ef" strokeWidth="7" />
        <path d="M160 42 V160 M76 76 L112 160 M244 76 L208 160" stroke="#fff" strokeWidth="4" opacity="0.8" />
        <g fill="none" stroke="#2c7a3f" strokeWidth="6" strokeLinecap="round"><path d="M96 158 V122 M160 158 V106 M224 158 V122" /></g>
        <g fill="#3fa653">
          <path d="M96 138 Q72 138 70 116 Q92 114 96 138 Z M96 130 Q118 130 120 108 Q98 108 96 130 Z" />
          <path d="M160 126 Q132 126 130 98 Q156 98 160 126 Z M160 116 Q188 116 190 88 Q162 88 160 116 Z" />
          <path d="M224 138 Q200 138 198 116 Q220 114 224 138 Z M224 130 Q246 130 248 108 Q226 108 224 130 Z" />
        </g>
        <g fill="#f0c274" stroke={INK} strokeWidth="3">
          <ellipse cx="96" cy="178" rx="20" ry="14" /><ellipse cx="160" cy="180" rx="24" ry="15" /><ellipse cx="224" cy="178" rx="20" ry="14" />
        </g>
        <g fill={INK}><circle cx="90" cy="176" r="2.5" /><circle cx="102" cy="176" r="2.5" /><circle cx="153" cy="177" r="2.5" /><circle cx="167" cy="177" r="2.5" /><circle cx="218" cy="176" r="2.5" /><circle cx="230" cy="176" r="2.5" /></g>
        <path d="M92 182 Q96 186 100 182 M155 184 Q160 189 165 184 M220 182 Q224 186 228 182" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  },
  cat: {
    sky: "#5b4b9a",
    draw: (
      <>
        <g fill="#fff7ef"><circle cx="40" cy="36" r="3" /><circle cx="92" cy="64" r="2" /><circle cx="236" cy="28" r="2.5" /><circle cx="290" cy="76" r="2" /><circle cx="130" cy="22" r="2" /></g>
        <circle cx="264" cy="48" r="10" fill="#8ed0ff" />
        <path d="M0 200 V168 Q80 154 160 166 T320 160 V200 Z" fill="#b8452a" />
        <path d="M56 176 A104 84 0 0 1 264 176 Z" fill="#fff7ef" />
        <path d="M56 176 A104 84 0 0 1 264 176 M160 92 V176 M104 105 Q92 140 90 176 M216 105 Q228 140 230 176" fill="none" stroke="#b9b3d6" strokeWidth="4" />
        <path d="M138 176 V152 Q138 140 160 140 Q182 140 182 152 V176 Z" fill="#ffc933" />
        <path d="M196 84 Q226 86 222 58 Q220 46 230 42" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M130 94 Q128 66 156 62 H178 Q204 64 200 94 Z" fill={INK} />
        <path d="M116 60 L120 24 L138 38 H150 L166 24 L170 60 Q168 78 143 78 Q118 78 116 60 Z" fill={INK} />
        <g fill="#ffc933"><circle cx="132" cy="54" r="6" /><circle cx="155" cy="54" r="6" /></g>
        <g fill={INK}><ellipse cx="132" cy="54" rx="2" ry="5" /><ellipse cx="155" cy="54" rx="2" ry="5" /></g>
        <path d="M140 64 H147 L143.5 68 Z" fill="#ff9db0" />
      </>
    ),
  },
  ball: {
    sky: "#f4b942",
    draw: (
      <>
        <circle cx="52" cy="40" r="17" fill="#fff7ef" />
        <path d="M0 200 V150 Q90 134 180 146 T320 142 V200 Z" fill="#c4472b" />
        <path d="M34 156 V96 H104 V154" fill="none" stroke="#fff7ef" strokeWidth="7" strokeLinejoin="round" />
        <path d="M48 100 V154 M62 100 V153 M76 100 V153 M90 100 V153 M38 112 H100 M38 127 H100 M38 142 H100" stroke="#fff7ef" strokeWidth="2" opacity="0.8" />
        <path d="M170 134 Q204 84 238 64" fill="none" stroke="#fff7ef" strokeWidth="6" strokeDasharray="4 14" strokeLinecap="round" />
        <circle cx="262" cy="48" r="24" fill="#fff7ef" stroke={INK} strokeWidth="4" />
        <path d="M262 36 L273 44 L269 57 H255 L251 44 Z" fill={INK} />
        <path d="M262 36 V25 M273 44 L285 40 M269 57 L276 68 M255 57 L248 68 M251 44 L239 40" stroke={INK} strokeWidth="4" />
        <path d="M150 152 L140 182 M156 150 L178 160 L192 146" fill="none" stroke="#fff7ef" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M140 118 L116 106 M164 120 L186 130" stroke="#fff7ef" strokeWidth="11" strokeLinecap="round" />
        <rect x="134" y="106" width="36" height="48" rx="14" fill="#3d7fd9" />
        <circle cx="152" cy="86" r="22" fill="#fff7ef" stroke={INK} strokeWidth="3" />
        <path d="M140 84 Q140 74 154 74 Q170 76 168 88 Q166 97 154 97 Q141 97 140 84 Z" fill={INK} />
        <path d="M157 80 Q163 82 163 88" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  storm: {
    sky: "#d98a52",
    draw: (
      <>
        <path d="M0 200 V158 Q90 146 180 156 T320 150 V200 Z" fill="#9c3820" />
        <rect x="40" y="96" width="112" height="70" rx="6" fill="#fff7ef" />
        <path d="M30 98 L96 62 L162 98 Z" fill="#3d7fd9" />
        <rect x="84" y="126" width="24" height="40" fill={INK} />
        <g fill="#ffc933"><rect x="52" y="112" width="20" height="18" /><rect x="120" y="112" width="20" height="18" /></g>
        <path d="M96 62 V34" stroke={INK} strokeWidth="5" />
        <path d="M96 34 Q112 26 128 36 V52 Q112 42 96 50 Z" fill="#c4472b" />
        <g fill="none" stroke="#7c2a1a" strokeLinecap="round">
          <path d="M196 42 Q246 26 300 44" strokeWidth="15" />
          <path d="M206 70 Q252 56 296 72" strokeWidth="14" />
          <path d="M218 98 Q254 86 286 98" strokeWidth="13" />
          <path d="M230 124 Q254 116 274 124" strokeWidth="12" />
          <path d="M242 148 Q254 144 262 148" strokeWidth="11" />
        </g>
        <g fill="none" stroke="#ffd9a8" strokeWidth="5" strokeLinecap="round"><path d="M180 84 H150 M192 112 H166 M14 62 H48 M8 130 H28" /></g>
        <rect x="196" y="112" width="22" height="16" rx="2" fill="#fff7ef" stroke={INK} strokeWidth="3" transform="rotate(-24 207 120)" />
      </>
    ),
  },
  mountain: {
    sky: "#7fb6e6",
    draw: (
      <>
        <circle cx="52" cy="46" r="18" fill="#fff7ef" />
        <path d="M0 200 L132 48 Q150 36 168 42 L188 52 L320 184 V200 Z" fill="#b8452a" />
        <path d="M168 42 L188 52 L320 184 V200 H214 Z" fill="#8a2f1c" />
        <path d="M132 48 Q150 36 168 42 L188 52 L178 66 L164 58 L150 70 L138 58 L118 66 Z" fill="#fff7ef" />
        <path d="M18 168 L150 34" stroke={INK} strokeWidth="4" />
        <path d="M150 34 V52" stroke={INK} strokeWidth="6" />
        <path d="M84 101 V114" stroke={INK} strokeWidth="5" />
        <rect x="52" y="112" width="64" height="42" rx="9" fill="#ffc933" stroke={INK} strokeWidth="4" />
        <rect x="60" y="120" width="48" height="18" rx="3" fill="#dff5f0" />
        <g fill={INK}><circle cx="73" cy="131" r="6" /><circle cx="95" cy="131" r="6" /><path d="M64 138 Q73 132 82 138 Z M86 138 Q95 132 104 138 Z" /></g>
        <g fill="#fff7ef" opacity="0.9"><path d="M232 92 Q236 78 250 82 Q262 70 272 84 Q288 84 286 98 H234 Q226 98 232 92 Z" /></g>
      </>
    ),
  },
};

export default function Art({ name }: { name: string }) {
  const scene = scenes[name] ?? scenes.storm;
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMax slice" style={{ background: scene.sky }} aria-hidden="true">
      {scene.draw}
    </svg>
  );
}
