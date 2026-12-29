"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MAX_LINES, MAX_QTY, useCart } from "@/components/Cart";
import ContactUs from "@/components/ContactUs";
import RequestForm from "@/components/RequestForm";
import { CONTACT, SAMPLE, db, fitsCar, fitsLine, goodEmail, goodMobile, isHeavy, isToken, mayFit, peso, type Part, type Settings } from "@/lib/parts";

/** The private link in our "it's back" message (?claim=…) lets a pre-order customer buy the pieces held for them. */
export const claimToken = () => { try { const t = localStorage.getItem("avp-claim") ?? ""; return isToken(t) ? t : null; } catch { return null; } };

function Preorder({ p }: { p: Part }) {
  const { car } = useCart(), most = Math.min(3, p.preorderLeft);
  const [f, setF] = useState({ full_name: "", mobile: "", email: "" }), [qty, setQty] = useState(1), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [no, setNo] = useState(0);
  async function send(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (f.full_name.trim().length < 2) return setErr("Enter your full name.");
    if (!goodMobile(f.mobile)) return setErr("Enter an 11-digit mobile number, such as 0917 123 4567.");
    if (!goodEmail(f.email)) return setErr("Check your email address.");
    if (SAMPLE) return setErr("We're not open yet, so no pre-order was made.");
    setBusy(true);
    const { data, error } = await db().rpc("parts_place_preorder", { p: { ...f, qty, product_id: p.id, vehicle: `${car.model} ${car.year}`.trim() } });
    setBusy(false);
    if (error) return setErr(error.message);
    fetch("/api/notify", { method: "POST", keepalive: true }).catch(() => {});
    setNo(data.preorder_no);
  }
  if (no) return <p className="box" role="status"><b>Pre-order {no} saved.</b> We&apos;ll text and email you when this part is back. You pay only when you order.</p>;
  const inp = (k: keyof typeof f, l: string, a: React.InputHTMLAttributes<HTMLInputElement>) => <div><label className="lbl" htmlFor={`po-${k}`}>{l}</label><input id={`po-${k}`} className="fld" maxLength={120} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...a} /></div>;
  return (
    <form className="box grid gap-3.5" onSubmit={send} noValidate>
      <h2 className="!text-[26px]">Pre-order for free</h2><p>No payment now. We&apos;ll contact you when it&apos;s back and hold it for you.</p>
      {inp("full_name", "Full name", { autoComplete: "name" })}{inp("mobile", "Mobile number", { type: "tel", autoComplete: "tel", maxLength: 16 })}{inp("email", "Email", { type: "email", autoComplete: "email" })}
      <div><label className="lbl" htmlFor="po-qty">How many</label><select id="po-qty" className="fld" value={qty} onChange={(e) => setQty(+e.target.value)}>{Array.from({ length: most }, (_, i) => <option key={i}>{i + 1}</option>)}</select></div>
      {err && <p className="err" role="alert">{err}</p>}<button className="btn y" disabled={busy}>{busy ? "Saving…" : "Pre-order free"}</button>
    </form>);
}

/** Adds the part to an order that is sent without paying */
function AddToOrder({ p }: { p: Part }) {
  const { add, lines } = useCart(), [qty, setQty] = useState(1), has = lines.find((l) => l.id === p.sku)?.qty ?? 0, full = !has && lines.length >= MAX_LINES;
  return (
    <div className="box grid gap-3">
      <p><b>No payment now.</b> {p.price ? "We check the stock and the fit, then text you the total." : "We check the stock, then text you the price."}</p>
      <div className="flex gap-3">
        <select aria-label="Quantity" className="fld !w-[84px]" value={qty} onChange={(e) => setQty(+e.target.value)}>{Array.from({ length: 20 }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
        <button className="btn flex-1" disabled={full || has >= MAX_QTY} onClick={() => { add({ id: p.sku, sku: p.sku, name: p.name, fits: fitsLine(p), price: p.price, kg: 0, photo: p.photos[0] ?? null, part_no: p.part_no }, qty, MAX_QTY); setQty(1); }}>{full ? "Your order is full" : "Add to order"}</button></div>
      <span className="sr-only" role="status">{has ? `${has} in your order` : ""}</span>
      {has > 0 && <Link href="/cart" className="btn-o">See your order ({has} of this part)</Link>}
      <p className="text-[15px]">Questions? <a className="link" href={`sms:${CONTACT.mobile}?&body=${encodeURIComponent(`Hi AV Auto Parts, I have a question about ${p.name}${p.part_no ? ` (${p.part_no})` : ""}. `)}`}>Text</a> or <a className="link" href={`tel:${CONTACT.mobile}`}>call {CONTACT.mobile}</a></p>
    </div>);
}

export default function Buy({ p, s }: { p: Part; s: Settings }) {
  const { add, lines, car, ready } = useCart(), [qty, setQty] = useState(1), [held, setHeld] = useState<{ qty: number; until: string } | null>(null);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("claim") ?? "";
    if (isToken(t)) try { localStorage.setItem("avp-claim", t); } catch {}
    const c = isToken(t) ? t : claimToken();
    if (c && !SAMPLE) db().rpc("parts_claim_info", { p_token: c }).then(({ data }) => { if (data?.product_id === p.id) setHeld({ qty: Number(data.qty), until: data.hold_until }); });
  }, [p.id]);
  const stock = p.stock + (held?.qty ?? 0), inCart = lines.find((l) => l.id === p.id)?.qty ?? 0, max = Math.min(10, stock) - inCart;
  const knows = ready && car.model, ok = knows && fitsCar(p, car), name = `${car.model} ${car.year}`.trim();
  return (
    <div className="grid gap-4">
      <p className="hd text-[42px]">{p.price ? peso(p.price) : "Price on request"}</p>
      {p.price > 0 && s.accepting_orders && <p className="font-semibold" style={{ color: stock ? "var(--ok)" : "var(--bad)" }}>{held ? `${held.qty} held for you until ${new Date(held.until).toLocaleDateString("en-PH", { month: "long", day: "numeric", timeZone: "Asia/Manila" })}` : stock ? (stock < 5 ? `Only ${stock} left` : "In stock") : "Out of stock"}</p>}
      {knows && <p className="box font-semibold" style={{ borderLeft: `6px solid var(--${ok ? "ok" : "bad"})` }}>{ok ? (car.year || p.universal ? `Listed as a fit for your ${name}.` : `Fits some ${name} years. Check the list below.`) : mayFit(p, car) ? `This part's list names the ${car.model}. Ask us to confirm it fits yours.` : `Not listed for your ${name}. Ask us before you order.`}</p>}
      {s.requests_on ? <AddToOrder p={p} /> : !p.price || !s.accepting_orders ? <ContactUs priced={p.price > 0} part={`${p.name}${p.part_no ? ` (${p.part_no})` : ""}`} />
        : !stock ? (p.preorderLeft ? <Preorder p={p} /> : <p className="box">Pre-orders are full or closed for this part. Please check again soon.</p>)
        : isHeavy(s, p.weight_kg) ? <div className="box"><h2 className="!text-[26px]">Heavy item, {p.weight_kg} kg</h2><p className="mt-1 mb-4">Regular couriers can&apos;t take this. Send your address and we&apos;ll reply with the freight cost before you pay.</p><RequestForm kind="Delivery quote" part={`${p.name} (${p.part_no ?? p.sku})`} /></div>
        : <div className="flex gap-3">
            <select aria-label="Quantity" className="fld !w-[84px]" value={Math.min(qty, Math.max(max, 1))} onChange={(e) => setQty(+e.target.value)} disabled={max < 1}>{Array.from({ length: Math.max(max, 1) }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
            <button className="btn flex-1" disabled={max < 1} onClick={() => { add({ id: p.id, sku: p.sku, name: p.name, fits: fitsLine(p), price: p.price, kg: p.weight_kg ?? 0, photo: p.photos[0] ?? null }, Math.min(qty, max), stock); setQty(1); }}>{max < 1 ? "All in your cart" : "Add to cart"}</button>
          </div>}
      {!s.requests_on && inCart > 0 && <Link href="/cart" className="btn-o">View cart ({inCart})</Link>}
    </div>);
}
