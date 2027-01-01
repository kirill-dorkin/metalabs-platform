// Рисунки готовы. На стене картина неподвижна, с alive она оживает: движение описано в index.css
import type { Name } from "./art-list";

function Star({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g className="star" fill="#ffd95a">
      <circle cx={x} cy={y} r={r * 2.4} opacity="0.2" />
      <circle cx={x} cy={y} r={r * 1.6} opacity="0.4" />
      <circle cx={x} cy={y} r={r} />
    </g>
  );
}

function Stars() {
  return (
    <>
      <rect width="200" height="200" fill="#15337a" />
      <g fill="none" strokeWidth="5" strokeLinecap="round">
        <path d="M-6 30C20 8 44 46 76 22S120 4 140 16" stroke="#3f74cf" />
        <path d="M-6 44C22 24 42 62 72 40" stroke="#6ea3ee" />
        <path d="M-6 100C30 78 50 118 92 104S160 84 206 108" stroke="#3f74cf" />
        <path d="M-6 114C34 94 56 130 100 116S164 98 206 122" stroke="#2b58ad" />
        <path d="M150 74C172 62 184 84 206 72" stroke="#6ea3ee" />
      </g>
      <g className="swirl" fill="none" strokeWidth="6" strokeLinecap="round">
        <circle cx="106" cy="66" r="33" stroke="#15337a" fill="#15337a" />
        <path d="M76 66a30 30 0 1 1 30 30" stroke="#6ea3ee" />
        <path d="M86 68a20 20 0 1 1 22 18" stroke="#cfe0ff" />
        <path d="M97 69a10 10 0 1 1 11 7" stroke="#ffd95a" />
      </g>
      <Star x={168} y={36} r={11} />
      <Star x={34} y={70} r={6} />
      <Star x={62} y={12} r={4} />
      <Star x={150} y={100} r={4.5} />
      <Star x={120} y={18} r={4} />
      <path d="M-4 152L30 116 52 134 88 100 122 136 148 114 204 152Z" fill="#0c1a45" />
      <path d="M88 100L75 113 84 112 90 118 97 111 103 116ZM30 116L21 126 29 124 37 127 40 124ZM148 114L139 122 148 121 156 124 160 122Z" fill="#dfeaff" />
      <rect y="150" width="200" height="50" fill="#1e5a9e" />
      <g className="ripple" stroke="#ffd95a" strokeWidth="3" strokeLinecap="round">
        <path d="M152 158h32M158 166h20M150 174h30M162 182h14" />
        <path d="M20 160h18M52 158h12M96 160h20M112 170h16" stroke="#6ea3ee" />
      </g>
      <path d="M-4 172Q50 158 104 178T204 190V204H-4Z" fill="#0b2b33" />
      <path d="M34 178V160Q36 144 60 138 84 144 86 160V178Z" fill="#f3ead6" />
      <path d="M34 160Q60 168 86 160" fill="none" stroke="#c8452f" strokeWidth="4" />
      <path d="M52 139Q60 133 68 139L64 143H56Z" fill="#8d5a2b" />
      <path className="door" d="M53 178V166Q60 161 67 166V178Z" fill="#ffb52e" />
    </>
  );
}

function Mona() {
  return (
    <>
      <rect width="200" height="200" fill="#b9b878" />
      <path d="M0 78L24 50 42 66 66 40 90 74 120 46 150 70 176 44 200 64V200H0Z" fill="#7f9469" />
      <path d="M0 100Q40 84 80 100T200 92V200H0Z" fill="#64713f" />
      <path d="M-4 132Q30 122 20 108T44 90M204 118Q176 116 184 102T166 84" fill="none" stroke="#dccf9a" strokeWidth="6" />
      <path className="tail" d="M150 190Q186 170 176 130" fill="none" stroke="#d9822b" strokeWidth="15" strokeLinecap="round" />
      <path d="M58 108Q50 30 100 30T142 108L150 150H50Z" fill="#2c1a14" />
      <path d="M30 204Q34 136 78 122H122Q166 136 170 204Z" fill="#40301f" />
      <path d="M76 122Q100 152 124 122L120 114H80Z" fill="#f2b263" />
      <path d="M72 124Q100 158 128 124" fill="none" stroke="#c9983f" strokeWidth="4" />
      <path d="M70 66L66 30 94 50ZM130 66L134 30 106 50Z" fill="#e8973a" />
      <path d="M73 52L72 40 84 49ZM127 52L128 40 116 49Z" fill="#f7c9b0" />
      <ellipse cx="100" cy="82" rx="36" ry="33" fill="#e8973a" />
      <path d="M100 50v14M89 52l3 11M111 52l-3 11" stroke="#b9641b" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="100" cy="97" rx="18" ry="13" fill="#fbe3bf" />
      <g className="eyes">
        <ellipse cx="85" cy="79" rx="9" ry="8" fill="#f6f2c8" />
        <ellipse cx="115" cy="79" rx="9" ry="8" fill="#f6f2c8" />
        <g className="look" fill="#22301a">
          <ellipse cx="85" cy="79" rx="3.4" ry="7" />
          <ellipse cx="115" cy="79" rx="3.4" ry="7" />
        </g>
      </g>
      <path d="M95 90h10l-5 6z" fill="#b6493c" />
      <path d="M86 99Q94 107 100 99 106 107 116 97" fill="none" stroke="#6a3413" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M80 94L56 90M80 99L57 102M120 94L144 90M120 99L143 102" stroke="#fff6df" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M52 176Q84 158 112 170" fill="none" stroke="#e8973a" strokeWidth="18" strokeLinecap="round" />
      <path d="M148 178Q120 162 92 174" fill="none" stroke="#f2a94f" strokeWidth="18" strokeLinecap="round" />
      <path d="M88 168v9M96 166v10M104 165v9" stroke="#b9641b" strokeWidth="2.4" strokeLinecap="round" />
    </>
  );
}

function Wave() {
  return (
    <>
      <rect width="200" height="200" fill="#f1e0b6" />
      <rect y="0" width="200" height="46" fill="#dcc894" />
      <circle cx="152" cy="52" r="17" fill="#d9573a" />
      <path d="M96 138L128 104 160 138Z" fill="#5d7fa5" />
      <path d="M128 104L115 118 124 116 129 121 135 115 142 119Z" fill="#fff" />
      <path className="sea" d="M-20 138Q10 124 40 138T100 138 160 138 220 138V204H-20Z" fill="#7fb0cf" />
      <g className="duck">
        <path d="M100 140Q96 158 118 160 142 160 146 138 136 146 126 139 128 124 114 121 101 124 104 138Z" fill="#ffc928" />
        <path d="M103 128L90 131 103 136Z" fill="#e5682a" />
        <circle cx="111" cy="129" r="2.6" fill="#1b1b1b" />
        <path d="M118 145Q128 154 138 145" fill="none" stroke="#d99a12" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className="crest">
        <path d="M-20 204V60Q6 12 62 22 98 30 104 64 88 46 66 54 44 66 52 104 62 146 112 168L140 204Z" fill="#1d4c84" />
        <path d="M-20 128Q10 62 50 50M-20 160Q8 100 46 76M0 190Q20 130 50 110M36 196Q44 158 66 142" fill="none" stroke="#5b95c9" strokeWidth="6" strokeLinecap="round" />
        <path d="M-20 62Q6 8 64 16 104 24 110 70 104 62 100 72 96 58 88 66 84 52 76 62 70 52 62 64 58 56 54 68 48 56 62 42 34 34 -20 84Z" fill="#fff" />
        <g fill="#fff"><circle cx="118" cy="58" r="4" /><circle cx="122" cy="78" r="3" /><circle cx="108" cy="86" r="3.4" /><circle cx="94" cy="80" r="3" /><circle cx="78" cy="78" r="2.6" /></g>
      </g>
      <path className="sea back" d="M-20 172Q6 158 30 172T80 172 130 172 180 172 230 172V204H-20Z" fill="#2f6aa6" />
      <path className="sea" d="M-20 186Q4 174 28 186T76 186 124 186 172 186 220 186V204H-20Z" fill="#173f70" />
    </>
  );
}

function Scream() {
  return (
    <>
      <rect width="200" height="200" fill="#e8622c" />
      <g className="sky" fill="none" strokeWidth="12">
        <path d="M-30 14Q20 -6 70 14T170 14 270 14" stroke="#f9a63a" />
        <path d="M-30 38Q20 18 70 38T170 38 270 38" stroke="#c93a24" />
        <path d="M-30 60Q20 40 70 60T170 60 270 60" stroke="#ffc457" />
        <path d="M-30 80Q20 62 70 80T170 80 270 80" stroke="#d94d28" />
      </g>
      <path d="M200 84Q140 88 110 112T60 132L40 204H200Z" fill="#1f3f63" />
      <path d="M200 104Q150 104 128 128T90 150M200 126Q166 128 150 146" fill="none" stroke="#4f86a8" strokeWidth="6" strokeLinecap="round" />
      <path d="M-4 96L120 204H-4Z" fill="#8a4a25" />
      <path d="M-4 96L120 204M-4 124L88 204M-4 152L56 204" stroke="#5a2c14" strokeWidth="5" />
      <g className="shout">
        <path d="M62 204Q60 150 92 142H112Q146 150 142 204Z" fill="#241a2b" />
        <path d="M100 50Q134 50 132 88 130 108 118 120 116 142 101 142 86 142 84 120 70 108 68 88 68 50 100 50Z" fill="#f0dca6" />
        <ellipse cx="86" cy="86" rx="8" ry="9" fill="#fff" />
        <ellipse cx="115" cy="86" rx="8" ry="9" fill="#fff" />
        <circle cx="86" cy="87" r="3.4" fill="#241a2b" />
        <circle cx="115" cy="87" r="3.4" fill="#241a2b" />
        <path d="M76 70Q84 64 92 71M109 71Q117 64 125 70" fill="none" stroke="#8a6a34" strokeWidth="3" strokeLinecap="round" />
        <ellipse className="mouth" cx="101" cy="118" rx="9" ry="14" fill="#5a1b1b" />
        <path d="M64 168Q56 130 72 104M138 168Q146 130 130 104" fill="none" stroke="#241a2b" strokeWidth="15" strokeLinecap="round" />
        <path d="M70 118Q66 104 74 92M132 118Q136 104 128 92" fill="none" stroke="#f0dca6" strokeWidth="11" strokeLinecap="round" />
      </g>
      <g className="phone">
        <rect x="78" y="146" width="46" height="60" rx="7" fill="#0d0d12" stroke="#e9e9f2" strokeWidth="3" />
        <rect x="88" y="156" width="24" height="12" rx="2" fill="none" stroke="#ff5a4d" strokeWidth="2.5" />
        <rect x="113" y="159" width="3" height="6" fill="#ff5a4d" />
        <rect x="90" y="158" width="4" height="8" fill="#ff5a4d" />
        <text x="101" y="190" fill="#ff7a6e" fontSize="19" fontWeight="800" textAnchor="middle">1%</text>
      </g>
    </>
  );
}

function Square({ alive }: { alive: boolean }) {
  return (
    <>
      <rect width="200" height="200" fill="#ece4d2" />
      <path d="M0 40L60 36 40 90 0 80ZM150 180L200 150V200H140Z" fill="#e2d8c2" />
      <g className="sq">
        <path d="M34 36L166 33 168 165 32 167Z" fill="#16151a" />
        <path d="M50 52L80 46M140 60L154 88M46 120L58 150M110 156L146 150" stroke="#33313b" strokeWidth="1.6" />
        {alive && (
          <>
            <g className="eyes">
              <ellipse cx="76" cy="86" rx="17" ry="19" fill="#fff" />
              <ellipse cx="124" cy="86" rx="17" ry="19" fill="#fff" />
              <g className="look" fill="#16151a"><circle cx="76" cy="88" r="8" /><circle cx="124" cy="88" r="8" /></g>
            </g>
            <path d="M68 124Q100 152 132 124Z" fill="#e2483d" />
            <path d="M68 124Q100 130 132 124" fill="none" stroke="#fff" strokeWidth="5" />
          </>
        )}
      </g>
    </>
  );
}

function Ghost({ alive }: { alive: boolean }) {
  if (alive) throw new Error("Призрак вышел из картины");
  return (
    <>
      <rect width="200" height="200" fill="#2c2450" />
      <path d="M0 34H200M0 74H200M0 114H200M30 0V34M96 0V34M160 0V34M8 34V74M66 34V74M0 114M30 74V114M176 74V114M12 114V150M190 114V150" stroke="#40366e" strokeWidth="3" />
      <path d="M128 100V52Q128 24 152 24T176 52V100Z" fill="#0f1738" stroke="#5a4d90" strokeWidth="6" />
      <circle cx="156" cy="54" r="12" fill="#fff0b8" />
      <path d="M152 27V98M130 72H174" stroke="#5a4d90" strokeWidth="4" />
      <path d="M0 158H200V200H0Z" fill="#1a1433" />
      <ellipse cx="86" cy="182" rx="48" ry="8" fill="#0d0920" />
      <path d="M40 172V92Q42 44 86 44T132 92V172Q122 158 112 170 100 182 88 168 76 158 66 170 52 182 40 172Z" fill="#eef0ff" />
      <path d="M112 54Q132 66 132 92V172Q124 162 116 168 122 100 112 54Z" fill="#c9cdf0" />
      <ellipse cx="72" cy="88" rx="8" ry="11" fill="#1a1433" />
      <ellipse cx="102" cy="88" rx="8" ry="11" fill="#1a1433" />
      <circle cx="75" cy="84" r="2.6" fill="#fff" />
      <circle cx="105" cy="84" r="2.6" fill="#fff" />
      <path d="M78 108Q87 118 96 108" fill="none" stroke="#1a1433" strokeWidth="4" strokeLinecap="round" />
      <path d="M87 134L68 124V146ZM87 134L106 124V146Z" fill="#d23b4e" />
      <circle cx="87" cy="134" r="5" fill="#8f2131" />
    </>
  );
}

export default function Art({ name, alive = false }: { name: Name; alive?: boolean }) {
  return (
    <svg className={alive ? "art alive" : "art"} viewBox="0 0 200 200" aria-hidden="true">
      {name === "stars" && <Stars />}
      {name === "mona" && <Mona />}
      {name === "wave" && <Wave />}
      {name === "scream" && <Scream />}
      {name === "square" && <Square alive={alive} />}
      {name === "ghost" && <Ghost alive={alive} />}
    </svg>
  );
}
