"use client";
import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { MAX_LINES, MAX_QTY, useCart } from "@/components/Cart";
import PartArt from "@/components/PartArt";
import BrakeDrawing from "@/components/BrakeDrawing";
import { FIRST, fitsCar, fitsLine, isHeavy, mayFit, unpack, partUrl, peso, type Facts, type Packed, type Part, type Settings } from "@/lib/parts";

export function PartCard({ p, s }: { p: Part; s: Settings }) {
  const { add, lines } = useCart(), inCart = lines.find((l) => l.id === p.id)?.qty ?? 0;
  const asked = lines.find((l) => l.id === p.sku)?.qty ?? 0, full = !asked && lines.length >= MAX_LINES;   // an order sent without paying is kept by our code
  const direct = p.price > 0 && p.stock > 0 && !isHeavy(s, p.weight_kg) && s.accepting_orders;
  return (
    <article className="flex flex-col">
      <Link href={partUrl(p)} className="pic block aspect-[4/3]" tabIndex={-1} aria-hidden="true">
        {p.photos[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.photos[0]} alt="" loading="lazy" className="w-full h-full object-contain" /> : <PartArt name={p.name} />}</Link>
      <h3 className="mt-3"><Link href={partUrl(p)}>{p.name}</Link></h3>
      <p className="text-[15px] sub mt-1 flex-1 break-words"><span className="line-clamp-3">{fitsLine(p)}</span>Brand new{p.part_type === "Genuine" ? ", genuine" : p.part_type === "Replacement" ? ", replacement" : ""}{p.part_no && <><br /><span className="break-all">No. {p.part_no}</span></>}</p>
      <p className="hd text-[26px] mt-2">{p.price ? peso(p.price) : "Price on request"}</p>
      {p.price > 0 && s.accepting_orders && <p className="text-[15px] font-semibold" style={{ color: p.stock ? "var(--ok)" : "var(--bad)" }}>{p.stock ? (p.stock < 5 ? `Only ${p.stock} left` : "In stock") : "Out of stock"}</p>}
      {s.requests_on ? <button className="btn mt-2.5 !px-2" disabled={full || asked >= MAX_QTY} aria-label={`Add ${p.name}${p.part_no ? ` ${p.part_no}` : ""} to order${asked ? `, ${asked} in your order` : ""}`} onClick={() => add({ id: p.sku, sku: p.sku, name: p.name, fits: fitsLine(p), price: p.price, kg: 0, photo: p.photos[0] ?? null, part_no: p.part_no }, 1, MAX_QTY)}>
          {full ? "Your order is full" : asked ? <><Check size={17} /> Added ({asked})</> : "Add to order"}</button>
        : direct ? <button className="btn mt-2.5 !px-2" disabled={inCart >= Math.min(p.stock, 10)} onClick={() => add({ id: p.id, sku: p.sku, name: p.name, fits: fitsLine(p), price: p.price, kg: p.weight_kg ?? 0, photo: p.photos[0] ?? null }, 1, p.stock)}>
          {inCart ? <><Check size={17} /> In cart ({inCart})</> : "Add to cart"}</button>
        : <Link href={partUrl(p)} className={`btn mt-2.5 !px-2 ${p.stock || !p.price || !s.accepting_orders ? "" : "y"}`}>{!s.accepting_orders ? "View details" : !p.stock && p.preorderLeft ? "Pre-order free" : p.stock && isHeavy(s, p.weight_kg) ? "Ask for delivery" : "View details"}</Link>}
    </article>
  );
}

const PAGE = FIRST;
export default function Shop({ first, facts, s }: { first: Packed; facts: Facts; s: Settings }) {
  const { car, setCar } = useCart(), top = useRef<HTMLElement>(null);
  // The first cards come with the page. The full list follows, so the page opens fast even with 20,000 parts.
  const [all, setAll] = useState<Part[] | null>(null), [failed, setFailed] = useState(false);
  const load = useCallback(() => { setFailed(false); fetch("/parts.json").then((r) => (r.ok ? r.json() : Promise.reject())).then((x: Packed) => setAll(unpack(x))).catch(() => setFailed(true)); }, []);
  const few = facts.total <= first.rows.length;
  useEffect(() => { if (!few) load(); }, [few, load]);
  const start = useMemo(() => unpack(first), [first]), parts = all ?? start, waiting = !all && !few;
  const [q, setQ] = useState(""), [cat, setCat] = useState(""), [type, setType] = useState(""), [n, setN] = useState(PAGE);
  const models = useMemo(() => new Map(facts.models.map(([m, a, b]) => [m, [a, b]] as [string, [number, number]])), [facts]), cats = facts.cats;
  const range = models.get(car.model), years = range ? Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[1] - i) : [];
  const active = range ? car : { model: "", year: "" }; // a saved car that no part fits any more is ignored
  const hay = useMemo(() => parts.map((p) => `${p.name} ${p.sku} ${p.part_no ?? ""} ${p.brand ?? ""} ${p.sub_category ?? ""} ${p.applicability ?? ""} ${p.fits.map((f) => f.model).join(" ")}`.toLowerCase()), [parts]), dq = useDeferredValue(q);
  const shown = useMemo(() => { const words = dq.toLowerCase().replace(/[-,]/g, " ").split(/\s+/).filter(Boolean), joined = dq.toLowerCase().replace(/[\s-]/g, "");
    return parts.filter((p, i) => (!active.model || fitsCar(p, active) || mayFit(p, active)) && (!cat || p.category === cat) && (!type || p.part_type === type) && (words.every((w) => hay[i].includes(w)) || (!!joined && hay[i].replace(/-/g, "").includes(joined)))); }, [parts, hay, active.model, active.year, cat, type, dq]); // eslint-disable-line react-hooks/exhaustive-deps
  const filtered = !!(q.trim() || cat || type || active.model), searching = waiting && filtered, count = waiting ? facts.total : shown.length;
  const go = () => top.current?.scrollIntoView();
  const clear = () => { setQ(""); setCat(""); setType(""); setCar({ model: "", year: "" }); setN(PAGE); };
  return (
    <>
      <section className="text-white" style={{ background: "var(--red)" }}>
        <div className="wrap grid md:grid-cols-[5fr_6fr] gap-4 md:gap-8 items-center pt-6 pb-8">
          <div>
            <h1>The right part for your Hyundai</h1>
            <p className="text-lg mt-3">Brand-new parts, delivered nationwide. Pick your car to see only the parts that fit it.</p>
            <form className="grid grid-cols-2 gap-2.5 p-4 mt-5 rounded-[3px]" style={{ background: "var(--bg)", color: "var(--ink)" }} onSubmit={(e) => { e.preventDefault(); go(); }}>
              <div><label className="lbl" htmlFor="car-model">Model</label><select id="car-model" className="fld" value={active.model} onChange={(e) => { setCar({ model: e.target.value, year: "" }); setN(PAGE); }}><option value="">All models</option>{[...models.keys()].map((m) => <option key={m}>{m}</option>)}</select></div>
              <div><label className="lbl" htmlFor="car-year">Year</label><select id="car-year" className="fld disabled:opacity-60" disabled={!years.length} value={active.year} onChange={(e) => setCar({ ...car, year: e.target.value })}><option value="">Any year</option>{years.map((y) => <option key={y}>{y}</option>)}</select></div>
              <button className="btn col-span-2">Show parts that fit</button>
            </form>
          </div>
          <BrakeDrawing onPick={(x) => { clear(); setQ(x); go(); }} />
        </div>
      </section>
      <section id="parts" ref={top} className="wrap py-11">
        <h2>{active.model ? `Parts for ${active.model}${active.year ? ` ${active.year}` : ""}` : "Parts"}</h2>
        {s.requests_on ? <p className="box mt-4"><b>No payment now.</b> Add the parts you need and send your order. We check the stock, then text you the total.</p> : !s.accepting_orders && <p className="box mt-4">We&apos;re opening soon and online ordering is off. Open a part, then text or call us.</p>}
        <div className="grid grid-cols-2 md:grid-cols-[2fr_1fr_1fr] gap-2.5 mt-4">
          <input className="fld col-span-2 md:col-span-1" type="search" placeholder="Part name or number" aria-label="Search parts" value={q} onChange={(e) => { setQ(e.target.value); setN(PAGE); }} />
          <select className="fld" aria-label="Category" value={cat} onChange={(e) => { setCat(e.target.value); setN(PAGE); }}><option value="">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
          {facts.types && <select className="fld" aria-label="Type" value={type} onChange={(e) => { setType(e.target.value); setN(PAGE); }}><option value="">All types</option><option>Genuine</option><option>Replacement</option></select>}
        </div>
        <div className="flex justify-between items-center min-h-[48px]"><span aria-live="polite">{searching ? (failed ? "" : "Loading all parts…") : `${count.toLocaleString("en-PH")} ${count === 1 ? "part" : "parts"}`}</span>{filtered && <button className="link min-h-[44px]" onClick={clear}>Clear filters</button>}</div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 mt-1">{!searching && shown.slice(0, n).map((p) => <PartCard key={p.id} p={p} s={s} />)}</div>
        {waiting && failed && <p className="box mt-4">The full parts list didn&apos;t load. <button className="link" onClick={load}>Try again</button></p>}
        {!searching && !shown.length && <p className="box">{parts.length ? <>No part matches. Clear the filters, or <a href="#fit" className="link">ask us to find it</a>. For Kia or Chevrolet, <a href="#kia-chevrolet" className="link">ask us to check the stock</a>.</> : "Our parts are coming soon."}</p>}
        {!searching && count > n && !(waiting && failed) && <div className="text-center mt-8"><button className="btn-o" disabled={waiting} onClick={() => setN(n + PAGE)}>{waiting ? "Loading all parts…" : "Show more parts"}</button></div>}
      </section>
    </>
  );
}
