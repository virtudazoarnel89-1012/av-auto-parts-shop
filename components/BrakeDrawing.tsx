"use client";
// Exploded drawing of a front brake. Tapping a part searches for it.
export default function BrakeDrawing({ onPick }: { onPick: (q: string) => void }) {
  const T = ({ q, x, y, label }: { q: string; x: number; y: number; label: string }) => (
    <g role="button" tabIndex={0} className="cursor-pointer" onClick={() => onPick(q)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(q); } }}>
      <rect x={x - 62} y={y - 42} width="124" height="64" fill="transparent" />
      <text x={x} y={y} textAnchor="middle" fill="#fff" fontSize="26" fontWeight="600" textDecoration="underline">{label}</text>
    </g>);
  return (
    <svg viewBox="0 0 640 430" className="w-full h-auto block" role="group" aria-label="Front brake parts: hub, rotor, pads and caliper">
      <g fill="none" stroke="#fff" strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round">
        <path d="M12 215H628" stroke="#ffc928" strokeWidth={2.5} strokeDasharray="14 8 3 8" />
        <g fill="#8c0d17"><path d="M36 190h42v50H36z" /><ellipse cx="82" cy="215" rx="30" ry="72" /><ellipse cx="94" cy="215" rx="30" ry="72" /><ellipse cx="98" cy="215" rx="12" ry="28" /><path d="M96 160h24M112 192h22M112 238h22M96 270h24" /></g>
        <path d="M232 65h20v300h-20z" fill="#8c0d17" stroke="none" /><ellipse cx="232" cy="215" rx="62" ry="150" fill="#8c0d17" /><path d="M232 65h20M232 365h20" /><ellipse cx="252" cy="215" rx="62" ry="150" fill="#d9d3d3" />
        <g stroke="#8c0d17"><ellipse cx="254" cy="215" rx="33" ry="80" fill="#b9b0b0" /><ellipse cx="260" cy="215" rx="14" ry="33" fill="#8c0d17" /></g>
        <g fill="#8c0d17" stroke="none">{[[252, 92], [282, 120], [299, 180], [299, 250], [282, 311], [252, 338], [222, 311], [205, 250], [205, 180], [222, 120]].map(([x, y]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="4" ry="8" />)}</g>
        <g fill="#ffc928" stroke="#241719" strokeWidth={3}><path d="M368 132q34 20 36 83q-2 63-36 83l-14-12q20-30 20-71t-20-71z" /><path d="M412 132q34 20 36 83q-2 63-36 83l-14-12q20-30 20-71t-20-71z" /></g>
        <g fill="#8c0d17"><path d="M500 118q74-8 98 40v114q-24 48-98 40l-8-36q44 2 44-30v-62q0-32-44-30z" /><ellipse cx="576" cy="190" rx="13" ry="22" /><ellipse cx="576" cy="242" rx="13" ry="22" /><path d="M520 118v-22h26v24M520 312v22h26v-24" /></g>
      </g>
      <T q="hub" x={82} y={330} label="Hub" /><T q="rotor" x={246} y={406} label="Rotor" /><T q="pads" x={402} y={344} label="Pads" /><T q="caliper" x={560} y={380} label="Caliper" />
    </svg>);
}
