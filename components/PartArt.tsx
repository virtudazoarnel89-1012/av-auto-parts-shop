// Simple drawings shown until a part has its own photo. Chosen by the words in the part's name.
const D: [RegExp, string][] = [
  [/turbo/i, '<path d="M66 26h64v20H100"/><circle cx="66" cy="64" r="38" fill="#cfc6c6"/><circle cx="66" cy="64" r="22" fill="#fff"/><path d="M66 42v44M44 64h44M50 48l32 32M82 48L50 80"/><circle cx="66" cy="64" r="6" fill="#b8141f"/><path d="M104 52h28v32h-28z" fill="#b8141f"/>'],
  [/engine|short block/i, '<path d="M42 30h76v14h12v36h-12v16H42V80H28V48h14z" fill="#cfc6c6"/><g fill="#fff"><circle cx="56" cy="50" r="8"/><circle cx="74" cy="50" r="8"/><circle cx="92" cy="50" r="8"/><circle cx="110" cy="50" r="7"/></g><path d="M50 70h60M50 80h60"/><circle cx="28" cy="64" r="13" fill="#b8141f"/>'],
  [/motor|alternator|starter/i, '<path d="M46 32h60v56H46z" fill="#cfc6c6"/><path d="M58 32v56M94 32v56M106 54h26v12h-26M70 88v12h12V88"/><path d="M34 44h12v32H34z" fill="#b8141f"/>'],
  [/pad/i, '<path d="M30 30q50-22 100 0l-8 34q-42-14-84 0z" fill="#ffc928"/><path d="M42 72q40-16 80 0l-6 28q-34-10-68 0z" fill="#ffc928"/><path d="M80 24v28M82 68v24"/>'],
  [/rotor|disc/i, '<circle cx="80" cy="60" r="46" fill="#cfc6c6"/><circle cx="80" cy="60" r="22" fill="#fff"/><circle cx="80" cy="60" r="8"/><path d="M80 44v1M95 55v1M89 73v1M71 73v1M65 55v1" stroke-width="6"/>'],
  [/oil filter/i, '<path d="M50 32h60v66H50z" fill="#b8141f"/><path d="M56 20h48v12H56zM62 34v62M74 34v62M86 34v62M98 34v62"/>'],
  [/filter/i, '<path d="M26 34h108v52H26z" fill="#ffc928"/><path d="M38 34v52M50 34v52M62 34v52M74 34v52M86 34v52M98 34v52M110 34v52M122 34v52"/>'],
  [/plug/i, '<path d="M20 52h34v16H20zM54 44h20v32H54z" fill="#fff"/><path d="M74 48h28v24H74z" fill="#cfc6c6"/><path d="M82 48v24M90 48v24M102 60h20M122 50v10M122 50h-14"/>'],
  [/shock|strut/i, '<path d="M72 10h16v14H72z" fill="#cfc6c6"/><path d="M58 24h44v8H58zM68 72h24v36H68z" fill="#b8141f"/><path d="M58 38l44 8-44 8 44 8-44 8 44 8" stroke-width="6"/>'],
  [/radiator|condenser/i, '<path d="M34 26h92v66H34z" fill="#cfc6c6"/><path d="M34 26h12v66H34zM114 26h12v66h-12z" fill="#fff"/><path d="M46 38h68M46 48h68M46 58h68M46 68h68M46 78h68M34 36H22M126 82h12"/>'],
  [/lamp|light/i, '<path d="M22 74q8-46 78-46l38 12q0 44-34 48H40q-16 0-18-14z" fill="#fff"/><circle cx="66" cy="62" r="16" fill="#ffc928"/><circle cx="104" cy="58" r="13" fill="#cfc6c6"/>'],
  [/mirror/i, '<path d="M34 28h72q18 0 18 22t-20 34H46q-20-6-20-30 0-26 8-26z" fill="#b8141f"/><path d="M42 38h60q10 0 8 14t-14 22H52q-14-4-14-20 0-16 4-16z" fill="#cfc6c6"/><path d="M104 84l18 16h16"/>'],
];
const BOX = '<path d="M80 22l44 20v42l-44 20-44-20V42z" fill="#ffc928"/><path d="M36 42l44 20 44-20M80 62v42M58 32l44 20"/>';
export default function PartArt({ name }: { name: string }) {
  const d = D.find(([r]) => r.test(name))?.[1] ?? BOX; // fixed drawings above, never text from the database
  return <svg viewBox="0 0 160 120" fill="none" stroke="#241719" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" className="w-full h-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />;
}
