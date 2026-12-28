"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, type Line } from "@/components/Cart";
import { claimToken } from "@/components/Buy";
import PartArt from "@/components/PartArt";
import { ReceiptInput, receiptProblem, uploadReceipt } from "@/components/Receipt";
import { REGIONS, SAMPLE, db, deliveryFee, fitsLine, goodEmail, goodMobile, partUrl, peso, regionDays, type Part, type Province, type Settings } from "@/lib/parts";

const EMPTY = { full_name: "", mobile: "", email: "", address: "", city: "", province: "", postal_code: "", vehicle: "", notes: "", reference_no: "" };
type K = keyof typeof EMPTY;
export default function Checkout({ s, provinces, parts }: { s: Settings; provinces: Province[]; parts: Part[] }) {
  const cart = useCart(), router = useRouter();
  const [f, setF] = useState(EMPTY), [fit, setFit] = useState(false), [file, setFile] = useState<File | null>(null), [notes, setNotes] = useState<string[]>([]);
  const [pay, setPay] = useState(s.gcash_number || !s.bank_account_no ? "GCash" : "Bank transfer"), [errs, setErrs] = useState<Record<string, string>>({}), [fail, setFail] = useState(""), [busy, setBusy] = useState(false);
  const checked = useRef(false), done = useRef<{ f: File; path: string } | null>(null);

  // bring the cart up to date with today's prices and stock
  useEffect(() => {
    if (!cart.ready || checked.current) return;
    checked.current = true;
    try { const v = JSON.parse(localStorage.getItem("avp-details") ?? "null"); setF((x) => ({ ...x, vehicle: `${cart.car.model} ${cart.car.year}`.trim(), ...(v ?? {}) })); } catch {}
    (async () => {
      const t = claimToken(), held = t && !SAMPLE ? (await db().rpc("parts_claim_info", { p_token: t })).data : null;
      const msg: string[] = [], next: Line[] = [];
      for (const l of cart.lines) {
        const p = parts.find((x) => x.id === l.id), stock = (p?.stock ?? 0) + (held?.product_id === l.id ? Number(held.qty) : 0);
        if (!p || stock < 1) { msg.push(`${l.name} is out of stock and was removed.`); continue; }
        if (p.price !== l.price) msg.push(`The price of ${p.name} is now ${peso(p.price)}.`);
        if (l.qty > stock) msg.push(`Only ${stock} left of ${p.name}. We lowered the quantity.`);
        next.push({ ...l, name: p.name, fits: fitsLine(p), price: p.price, kg: p.weight_kg ?? 0, photo: p.photos[0] ?? null, qty: Math.min(l.qty, stock) });
      }
      cart.replace(next); setNotes(msg);
    })();
  }, [cart, parts]);

  const sub = cart.lines.reduce((t, l) => t + Math.round(l.price * 100) * l.qty, 0) / 100, kg = Math.round(cart.lines.reduce((t, l) => t + l.kg * l.qty, 0) * 100) / 100;
  const region = provinces.find((p) => p.name === f.province)?.region, ship = region ? deliveryFee(s, region, kg) : 0, total = sub + ship, heavy = kg > s.ship_max_kg;
  const open = SAMPLE || s.accepting_orders;

  async function place(ev: React.FormEvent) {
    ev.preventDefault(); setFail("");
    const e: Record<string, string> = {};
    if (f.full_name.trim().length < 2) e.full_name = "Enter your full name.";
    if (!goodMobile(f.mobile)) e.mobile = "Enter 11 digits, such as 0917 123 4567.";
    if (!goodEmail(f.email)) e.email = "Check your email address.";
    if (f.address.trim().length < 5) e.address = "Enter your house number, street and barangay.";
    if (f.city.trim().length < 2) e.city = "Enter your city or municipality.";
    if (!region) e.province = "Pick your province.";
    if (!/^\d{4}$/.test(f.postal_code.trim())) e.postal_code = "Enter 4 digits, such as 1630.";
    if (f.vehicle.trim().length < 4) e.vehicle = "Enter your car model and year.";
    if (!fit) e.fit = "Tick this after you check the fit.";
    if (f.reference_no.trim().length < 4) e.reference_no = "Enter the reference number from your receipt.";
    const rp = receiptProblem(file); if (rp) e.receipt = rp;
    setErrs(e);
    if (Object.keys(e).length) { setFail("Please fix the fields marked in red."); setTimeout(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(), 0); return; }
    if (SAMPLE) return setFail("This is a sample shop, so no order was placed.");
    setBusy(true);
    try {
      if (done.current?.f !== file) done.current = { f: file!, path: await uploadReceipt(file!) };
      const { data, error } = await db().rpc("parts_place_order", { p: { ...f, fit_ok: fit, payment_method: pay, receipt_path: done.current!.path, expected_total: total, claim: claimToken(), items: cart.lines.map((l) => ({ product_id: l.id, qty: l.qty })) } });
      if (error) throw new Error(error.message);
      try { localStorage.setItem("avp-details", JSON.stringify({ ...f, notes: "", reference_no: "" })); localStorage.removeItem("avp-claim"); } catch {}
      fetch("/api/notify", { method: "POST", keepalive: true }).catch(() => {});
      cart.replace([]); router.push(`/order-received?no=${data.order_no}&t=${data.status_token}`);
    } catch (x: any) { setFail(x.message ?? "Your order didn't go through. Try again."); setBusy(false); }
  }
  const inp = (k: K, label: string, a: React.InputHTMLAttributes<HTMLInputElement> = {}, wide = false) => (
    <div className={wide ? "sm:col-span-2" : ""}><label className="lbl" htmlFor={k}>{label}</label><input id={k} className="fld" maxLength={120} value={f[k]} aria-invalid={!!errs[k]} aria-describedby={errs[k] ? `${k}-e` : undefined} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...a} />{errs[k] && <p id={`${k}-e`} className="err mt-1">{errs[k]}</p>}</div>);

  if (!cart.ready) return <div className="wrap py-16">Loading your cart…</div>;
  return (
    <div className="wrap py-8">
      <h1>Your cart</h1>
      {notes.length > 0 && <div className="box mt-4" role="status">{notes.map((n) => <p key={n}>{n}</p>)}</div>}
      {!cart.lines.length ? <div className="mt-5"><p className="mb-5">Your cart is empty.</p><Link href="/#parts" className="btn">See the parts</Link></div> : (
        <form onSubmit={place} noValidate className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-8 mt-5 items-start">
          <div className="grid gap-9">
            <ul>{cart.lines.map((l) => (
              <li key={l.id} className="flex gap-4 py-4" style={{ borderBottom: "1px solid var(--line)" }}>
                <div className="pic w-20 h-16 shrink-0">{l.photo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={l.photo} alt="" className="w-full h-full object-contain" /> : <PartArt name={l.name} />}</div>
                <div className="flex-1"><Link href={partUrl(l)} className="font-bold">{l.name}</Link><p className="text-[15px] sub">{l.fits}</p>
                  <div className="flex items-center justify-between mt-2"><span className="inline-flex items-center"><button type="button" className="w-11 h-11 text-xl" style={{ background: "var(--tint)" }} aria-label={l.qty > 1 ? `One less ${l.name}` : `Remove ${l.name}`} onClick={() => cart.setQty(l.id, l.qty - 1)}>−</button><span className="w-10 text-center font-bold">{l.qty}</span><button type="button" className="w-11 h-11 text-xl disabled:opacity-40" style={{ background: "var(--tint)" }} aria-label={`One more ${l.name}`} disabled={l.qty >= (parts.find((p) => p.id === l.id)?.stock ?? 0)} onClick={() => cart.setQty(l.id, l.qty + 1)}>+</button></span><b>{peso(l.price * l.qty)}</b></div></div>
              </li>))}</ul>
            {heavy ? <p className="box">These parts weigh {kg} kg together, which is too heavy for regular couriers. <Link href="/about#contact" className="link">Ask us for a delivery quote</Link> before you pay.</p>
            : !open ? <p className="box">We&apos;re opening soon. Your cart is saved on this device.</p> : <>
              <fieldset className="grid sm:grid-cols-2 gap-3.5"><legend className="hd text-[28px] mb-3">Your car</legend>
                {inp("vehicle", "Model and year", { placeholder: "Accent 2015" }, true)}
                <div className="sm:col-span-2"><label className="flex gap-3 items-start cursor-pointer"><input type="checkbox" className="w-6 h-6 mt-0.5 shrink-0 accent-[#b8141f]" checked={fit} aria-invalid={!!errs.fit} onChange={(e) => setFit(e.target.checked)} /><span>I checked the car model and year on each part, and they fit my car.</span></label>{errs.fit && <p className="err mt-1">{errs.fit}</p>}</div></fieldset>
              <fieldset className="grid sm:grid-cols-2 gap-3.5"><legend className="hd text-[28px] mb-3">Delivery</legend>
                {inp("full_name", "Full name", { autoComplete: "name" }, true)}{inp("mobile", "Mobile number", { type: "tel", autoComplete: "tel", maxLength: 16 })}{inp("email", "Email", { type: "email", autoComplete: "email" })}{inp("address", "House number, street, barangay", { autoComplete: "street-address", maxLength: 250 }, true)}{inp("city", "City or municipality", { autoComplete: "address-level2", maxLength: 80 }, true)}
                <div><label className="lbl" htmlFor="province">Province</label><select id="province" className="fld" value={f.province} aria-invalid={!!errs.province} onChange={(e) => setF({ ...f, province: e.target.value })}><option value="">Pick your province</option>{REGIONS.map((r) => <optgroup key={r} label={r}>{provinces.filter((p) => p.region === r).map((p) => <option key={p.name}>{p.name}</option>)}</optgroup>)}</select>{errs.province && <p className="err mt-1">{errs.province}</p>}</div>
                {inp("postal_code", "Postal code", { inputMode: "numeric", maxLength: 4, autoComplete: "postal-code" })}{inp("notes", "Note for us (optional)", { maxLength: 500 }, true)}</fieldset>
              <fieldset className="grid gap-3.5"><legend className="hd text-[28px] mb-3">Payment</legend>
                {s.gcash_number && s.bank_account_no && <div className="flex gap-6">{["GCash", "Bank transfer"].map((m) => <label key={m} className="flex gap-2 items-center min-h-[44px]"><input type="radio" name="pay" className="w-5 h-5 accent-[#b8141f]" checked={pay === m} onChange={() => setPay(m)} />{m}</label>)}</div>}
                <div className="box">{!region && !s.ship_collect ? "Pick your province first, so we can show the exact amount to send." : <><b>Send exactly {peso(total)} by {pay}</b>{s.ship_collect && " for the parts. Have cash ready for the courier's delivery fee."}<br />{SAMPLE ? "Your GCash number will show here." : pay === "GCash" ? `${s.gcash_number}${s.gcash_name ? `, ${s.gcash_name}` : ""}` : `${s.bank_name ?? ""} ${s.bank_account_no}${s.bank_account_name ? `, ${s.bank_account_name}` : ""}`}</>}</div>
                {inp("reference_no", "Reference number", { maxLength: 40 })}<ReceiptInput file={file} onFile={(x) => { setFile(x); setErrs({ ...errs, receipt: x ? receiptProblem(x) : "" }); }} error={errs.receipt} /></fieldset></>}
          </div>
          <aside className="box grid gap-3 lg:sticky lg:top-24" aria-label="Order total">
            <div className="flex justify-between"><span>Parts</span><span>{peso(sub)}</span></div>
            <div className="flex justify-between gap-4"><span>Delivery</span><span className="text-right">{s.ship_collect ? "Pay the courier" : !region ? "Pick your province" : ship ? peso(ship) : "Free"}</span></div>
            {region && <p className="text-[15px] sub">Arrives {regionDays(s, region)} after we confirm your payment.</p>}
            {s.ship_collect && <p className="text-[15px]">This total doesn&apos;t include delivery. You pay the delivery fee to the courier when your parts arrive.</p>}
            <div className="flex justify-between text-xl font-bold pt-3" style={{ borderTop: "1px solid var(--line)" }}><span>{s.ship_collect ? "Pay now" : "Total"}</span><span>{peso(total)}</span></div>
            {open && !heavy && <button className="btn" disabled={busy}>{busy ? "Placing your order…" : "Place order"}</button>}
            {fail && <p className="err" role="alert">{fail}</p>}
            <p className="text-[15px] sub">We check your payment before we ship. We will never ask for your GCash MPIN or OTP.</p>
          </aside>
        </form>)}
    </div>);
}
