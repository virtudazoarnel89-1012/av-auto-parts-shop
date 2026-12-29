"use client";
// The order a shop sends without paying (supabase/parts_shop_13_order_requests.sql in AV-AR). It arrives in AV-AR, Order requests.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MAX_QTY, useCart, type Line } from "@/components/Cart";
import PartArt from "@/components/PartArt";
import { CONTACT, REGIONS, db, fitsLine, getOrderParts, goodMobile, partUrl, peso, type Province } from "@/lib/parts";

const EMPTY = { full_name: "", mobile: "", address: "", city: "", province: "", vehicle: "", chassis_no: "", notes: "" };
type K = keyof typeof EMPTY;
type Sent = { request_no: number; total: number; unpriced: number; name: string; mobile: string };
const newToken = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(""); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };
const cents = (l: { price: number; qty: number }[]) => l.reduce((t, x) => t + Math.round(x.price * 100) * x.qty, 0) / 100;

export default function OrderRequest({ provinces }: { provinces: Province[] }) {
  const cart = useCart(), [f, setF] = useState(EMPTY), [notes, setNotes] = useState<string[]>([]), [errs, setErrs] = useState<Record<string, string>>({}), [fail, setFail] = useState(""), [busy, setBusy] = useState(false), [sent, setSent] = useState<Sent | null>(null);
  const checked = useRef(false), token = useRef(""), body = useRef(""), top = useRef<HTMLHeadingElement>(null), trap = useRef<HTMLInputElement>(null);

  // Bring the order up to date with today's names and prices
  useEffect(() => {
    if (!cart.ready || checked.current) return;
    checked.current = true;
    try { const v = JSON.parse(localStorage.getItem("avp-details") ?? "null"); setF((x) => ({ ...x, vehicle: `${cart.car.model} ${cart.car.year}`.trim(), ...Object.fromEntries(Object.entries(v ?? {}).filter(([k, y]) => k in EMPTY && typeof y === "string")) })); } catch {}
    if (!cart.lines.length) return;
    getOrderParts(cart.lines.map((l) => l.sku)).then((parts) => {
      const msg: string[] = [], next: Line[] = [];
      for (const l of cart.lines) {
        const p = parts.find((x) => x.sku === l.sku);
        if (!p) { msg.push(`${l.name} is no longer listed, so we removed it.`); continue; }
        if (p.price !== l.price) msg.push(p.price ? `The price of ${p.name} is now ${peso(p.price)}.` : `We will text you the price of ${p.name}.`);
        next.push({ ...l, id: p.sku, name: p.name, fits: fitsLine(p), price: p.price, photo: p.photos[0] ?? null, part_no: p.part_no });
      }
      cart.replace(next); setNotes(msg);
    }).catch(() => {});   // a weak signal: the database checks everything again when the order is sent
  }, [cart]);
  useEffect(() => { if (sent) { window.scrollTo(0, 0); top.current?.focus(); } }, [sent]);

  const sub = cents(cart.lines), open = cart.lines.filter((l) => !l.price).length;
  async function send(ev: React.FormEvent) {
    ev.preventDefault(); if (busy) return; setFail("");
    const e: Record<string, string> = {};
    if (f.full_name.trim().length < 2) e.full_name = "Enter your name or shop name.";
    if (!goodMobile(f.mobile)) e.mobile = "Enter 11 digits, such as 0917 123 4567.";
    if (f.vehicle.trim().length < 3) e.vehicle = "Enter the car model and year.";
    if (f.address.trim().length < 5) e.address = "Enter your house or building number, street and barangay.";
    if (f.city.trim().length < 2) e.city = "Enter your city or municipality.";
    if (!f.province) e.province = "Pick your province.";
    setErrs(e);
    if (Object.keys(e).length) { setFail("Please fix the fields marked in red."); setTimeout(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(), 0); return; }
    setBusy(true);
    const items = cart.lines.map((l) => ({ sku: l.sku, qty: l.qty })), now = JSON.stringify([f, items]);
    if (body.current !== now) { body.current = now; token.current = newToken(); }   // the same order sent again after a weak signal is saved only once
    const { data, error } = await db().rpc("parts_request_order", { p: { ...f, token: token.current, website: trap.current?.value ?? "", items } });
    setBusy(false);
    if (error) return setFail(/fetch|network|load failed/i.test(error.message) ? "No internet connection. Your order is not sent yet. Tap Send order again." : error.message);
    try { localStorage.setItem("avp-details", JSON.stringify({ ...f, vehicle: "", chassis_no: "", notes: "" })); } catch {}
    body.current = ""; setSent({ ...data, total: Number(data.total), name: f.full_name.trim(), mobile: f.mobile }); cart.replace([]);
  }
  const type = (k: K, v: string) => { setF({ ...f, [k]: v }); if (errs[k]) { const { [k]: _, ...rest } = errs; setErrs(rest); if (!Object.keys(rest).length) setFail(""); } };
  const inp = (k: K, label: string, a: React.InputHTMLAttributes<HTMLInputElement> = {}, wide = false) => (
    <div className={wide ? "sm:col-span-2" : ""}><label className="lbl" htmlFor={k}>{label}</label><input id={k} className="fld" maxLength={120} value={f[k]} aria-invalid={!!errs[k]} aria-describedby={errs[k] ? `${k}-e` : undefined} onChange={(e) => type(k, e.target.value)} {...a} />{errs[k] && <p id={`${k}-e`} className="err mt-1">{errs[k]}</p>}</div>);

  if (sent) return (
    <div className="wrap py-12 !max-w-[720px]"><h1 ref={top} tabIndex={-1} className="outline-none">Order {sent.request_no} sent</h1>
      <p className="mt-4 text-lg"><b>Don&apos;t pay yet.</b> We&apos;ll check the stock and the fit, then text {sent.mobile} with the total and how to pay.</p>
      <div className="box mt-6 grid gap-3"><p>Text us your order number so we see it right away.</p>
        <a className="btn" href={`sms:${CONTACT.mobile}?&body=${encodeURIComponent(`Hi AV Auto Parts, this is ${sent.name}. I sent order ${sent.request_no} on your website.`)}`}>Text us order {sent.request_no}</a>
        <a className="btn-o" href={`tel:${CONTACT.mobile}`}>Call {CONTACT.mobile}</a></div>
      {sent.total > 0 && <p className="mt-6">Parts: <b>{peso(sent.total)}</b>{sent.unpriced > 0 && `, plus ${sent.unpriced} ${sent.unpriced === 1 ? "part" : "parts"} we still need to price`}. You pay the delivery fee to the courier.</p>}
      <p className="mt-3 sub">Our payment details come only from {CONTACT.mobile}. If you get them from another number, call us before you pay.</p>
      <Link href="/#parts" className="link inline-block mt-6">See more parts</Link></div>);
  if (!cart.ready) return <div className="wrap py-16">Loading your order…</div>;
  return (
    <div className="wrap py-8">
      <h1>Your order</h1>
      {notes.length > 0 && <div className="box mt-4" role="status">{notes.map((n) => <p key={n}>{n}</p>)}</div>}
      {!cart.lines.length ? <div className="mt-5"><p className="mb-5">You haven&apos;t added any parts yet.</p><Link href="/#parts" className="btn">See the parts</Link></div> : (
        <form onSubmit={send} noValidate className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-8 mt-5 items-start">
          <div className="grid gap-9 min-w-0">
            <ul>{cart.lines.map((l) => (
              <li key={l.id} className="flex gap-4 py-4" style={{ borderBottom: "1px solid var(--line)" }}>
                <div className="pic w-20 h-16 shrink-0">{l.photo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={l.photo} alt="" className="w-full h-full object-contain" /> : <PartArt name={l.name} />}</div>
                <div className="flex-1 min-w-0"><Link href={partUrl(l)} className="font-bold break-words">{l.name}</Link><p className="text-[15px] sub break-words">{l.part_no && <>No. {l.part_no}<br /></>}{l.fits}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2"><span className="inline-flex items-center"><button type="button" className="w-11 h-11 text-xl" style={{ background: "var(--tint)" }} aria-label={l.qty > 1 ? `One less ${l.name}` : `Remove ${l.name}`} onClick={() => cart.setQty(l.id, l.qty - 1)}>−</button><span className="w-10 text-center font-bold">{l.qty}</span><button type="button" className="w-11 h-11 text-xl disabled:opacity-40" style={{ background: "var(--tint)" }} aria-label={`One more ${l.name}`} disabled={l.qty >= MAX_QTY} onClick={() => cart.setQty(l.id, l.qty + 1)}>+</button></span><b>{l.price ? peso(cents([l])) : "Price to follow"}</b></div>
                  <button type="button" className="link text-[15px] min-h-[36px]" aria-label={`Remove all ${l.name}`} onClick={() => cart.setQty(l.id, 0)}>Remove</button></div>
              </li>))}</ul>
            <fieldset className="grid sm:grid-cols-2 gap-3.5"><legend className="hd text-[28px] mb-3">Your car</legend>
              {inp("vehicle", "Model and year", { placeholder: "Accent 2015 diesel" })}{inp("chassis_no", "Chassis number (optional)", { maxLength: 40, autoCapitalize: "characters", placeholder: "On the OR/CR" })}</fieldset>
            <fieldset className="grid sm:grid-cols-2 gap-3.5"><legend className="hd text-[28px] mb-3">Contact and delivery</legend>
              {inp("full_name", "Your name or shop name", { autoComplete: "name" })}{inp("mobile", "Mobile number", { type: "tel", autoComplete: "tel", maxLength: 16 })}
              {inp("address", "Number, street, barangay", { autoComplete: "street-address", maxLength: 250 }, true)}{inp("city", "City or municipality", { autoComplete: "address-level2", maxLength: 80 })}
              <div><label className="lbl" htmlFor="province">Province</label><select id="province" className="fld" value={f.province} aria-invalid={!!errs.province} aria-describedby={errs.province ? "province-e" : undefined} onChange={(e) => type("province", e.target.value)}><option value="">Pick your province</option>{REGIONS.map((r) => <optgroup key={r} label={r}>{provinces.filter((p) => p.region === r).map((p) => <option key={p.name}>{p.name}</option>)}</optgroup>)}</select>{errs.province && <p id="province-e" className="err mt-1">{errs.province}</p>}</div>
              {inp("notes", "Note for us (optional)", { maxLength: 500 }, true)}
              <input ref={trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" /></fieldset>
          </div>
          <aside className="box grid gap-3 lg:sticky lg:top-24" aria-label="Order total">
            <div className="flex justify-between text-xl font-bold"><span>Parts</span><span>{sub ? peso(sub) : "Price to follow"}</span></div>
            {open > 0 && sub > 0 && <p className="text-[15px]">Plus {open} {open === 1 ? "part" : "parts"} we still need to price.</p>}
            <p className="text-[15px]"><b>No payment now.</b> We check the stock and the fit, then text you the total. You pay the delivery fee to the courier.</p>
            <button className="btn" disabled={busy}>{busy ? "Sending…" : "Send order"}</button>
            {fail && <p className="err" role="alert">{fail}</p>}
            <p className="text-[15px] sub">We use your details only for this order. <Link href="/policies#privacy" className="link">Privacy</Link></p>
          </aside>
        </form>)}
    </div>);
}
