const ink = "#1b2340", white = "#fff6e0", skin = "#d99a6c", red = "#b8322a", wood = "#8f4f25";

const arm = { fill: "none", stroke: skin, strokeWidth: 9, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Face({ y }: { y: number }) {
  return (
    <g fill={ink}>
      <rect x="54" y={y + 8} width="12" height="18" fill={skin} />
      <circle cx="60" cy={y} r="15" fill={skin} />
      <circle cx="54" cy={y} r="1.8" />
      <circle cx="66" cy={y} r="1.8" />
    </g>
  );
}

const smile = (y: number) => <path d={`M54 ${y + 6}q6 5 12 0`} fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" />;

const players: Record<string, JSX.Element> = {
  tilek: (
    <>
      <path d="M42 146h16l-1 76H40ZM62 146h16l2 76H63Z" fill={ink} />
      <path d="M34 226q0-10 12-10h12v10ZM86 226q0-10-12-10H62v10Z" fill={wood} />
      <path d="M44 70h32q8 2 8 12l-3 68H39L36 82q0-10 8-12Z" fill={white} />
      <path d="M44 70h8l2 80H39L36 82q0-10 8-12ZM76 70h-8l-2 80h15l3-68q0-10-8-12Z" fill={red} />
      <Face y={48} />
      {smile(48)}
      <path d="M40 38Q46 4 60 2q14 2 20 36Z" fill={white} />
      <path d="M37 32h46v8H37ZM60 2v30" fill={ink} stroke={ink} strokeWidth="2" />
      <path d="M48 26q6-10 12 0 6-10 12 0" fill="none" stroke={ink} strokeWidth="2" />
      <g transform="translate(52 124) rotate(-32)">
        <path d="M-24 0q0-15 14-15 12 0 24 11v8q-12 11-24 11-14 0-14-15Z" fill={wood} />
        <path d="M12-4h50v8H12ZM60-6h14V6H60Z" fill="#5b3015" />
        <path d="M-14-3h74M-14 0h74M-14 3h74" stroke={white} />
      </g>
      <path d="M41 82 26 110l22 12M79 82l17 22-9-3" {...arm} />
    </>
  ),
  aidai: (
    <>
      <path d="M40 50q-2-30 20-30t20 30l5 50H35Z" fill={ink} />
      <path d="M46 210h10v14H42ZM64 210h10l4 14H64Z" fill={ink} />
      <path d="M46 72h28q5 2 6 10l-4 30 24 100H20l24-100-4-30q1-8 6-10Z" fill={red} />
      <path d="M24 196h72l4 16H20Z" fill={white} />
      <path d="m22 210 8-10 8 10 8-10 8 10 8-10 8 10 8-10 8 10 8-10 6 10" fill="none" stroke={ink} strokeWidth="2.5" />
      <Face y={48} />
      <path d="M44 46q0-20 16-20t16 20q-12-2-16-12-4 10-16 12Z" fill={ink} />
      <ellipse cx="60" cy="56" rx="3.5" ry="4" fill={ink} />
      <path d="M42 80 24 108l-10-26M78 80l16 18-17-22" {...arm} />
      <path d="m70 62 8 16" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      <circle cx="69" cy="60" r="6" fill={ink} />
    </>
  ),
  nurlan: (
    <>
      <path d="M44 86h32q9 2 9 12l-2 60H37l-2-60q0-10 9-12Z" fill="#0f7470" />
      <Face y={64} />
      {smile(64)}
      <path d="M43 62q-4-22 17-22t17 22q-4-8-10-8H53q-6 0-10 8Z" fill={ink} />
      <path d="M12 116v106M108 116v106" stroke={ink} strokeWidth="3" />
      <ellipse cx="12" cy="116" rx="17" ry="4" fill="#ffd66b" stroke={ink} strokeWidth="2" />
      <ellipse cx="108" cy="116" rx="17" ry="4" fill="#ffd66b" stroke={ink} strokeWidth="2" />
      <path d="M26 132h30v22H26ZM64 132h30v22H64Z" fill={red} />
      <path d="M26 132h30M64 132h30" stroke={white} strokeWidth="5" />
      <circle cx="60" cy="186" r="38" fill={white} stroke={ink} strokeWidth="6" />
      <path d="m34 200 16-24 9 11 10-17 19 30Z" fill={ink} />
      <path d="m30 84-12-24M90 84l12-24" stroke={wood} strokeWidth="4" strokeLinecap="round" />
      <path d="M40 98 20 108l10-24M80 98l20 10-10-24" {...arm} />
    </>
  ),
  sezim: (
    <>
      <path d="M40 144h19l-2 80H30ZM61 144h19l10 80H63Z" fill="#2f5fa8" />
      <path d="M30 226v-6h27v6ZM63 226v-6h27v6Z" fill={white} />
      <path d="M44 72h32q8 2 8 12l-4 64H40l-4-64q0-10 8-12Z" fill={ink} />
      <path d="M40 62q-4-38 20-38t20 38q0 6-6 6H46q-6 0-6-6Z" fill={wood} />
      <Face y={49} />
      {smile(49)}
      <path d="M44 46q0-18 16-18t16 18Z" fill={wood} />
      <g transform="translate(50 128) rotate(-26)">
        <path d="M-26 0q-2-16 10-16 6 0 8 5 4-8 14-8 4 4-2 11h10v16H4q6 7 2 11-10 0-14-8-2 5-8 5-12 0-10-16Z" fill="#ffd66b" stroke={ink} strokeWidth="2" />
        <path d="M6-3h58v6H6ZM62-6h16V6H62Z" fill={white} stroke={ink} strokeWidth="2" />
      </g>
      <path d="M41 84 26 114l22 12M79 84l18 22-9 2" {...arm} />
    </>
  ),
};

export default function Player({ id }: { id: string }) {
  return <svg className="player" viewBox="-6 0 132 228" aria-hidden="true">{players[id]}</svg>;
}
