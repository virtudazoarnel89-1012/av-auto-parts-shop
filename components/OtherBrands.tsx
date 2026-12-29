"use client";
// Kia and Chevrolet parts are not in the list. The customer fills this in and it writes the text message for them. Nothing is saved here.
import { useState } from "react";
import { CONTACT } from "@/lib/parts";

const BRANDS = ["Kia", "Chevrolet"];
export default function OtherBrands() {
  const [f, setF] = useState({ brand: "", car: "", vin: "", part: "" }), [err, setErr] = useState(""), [copied, setCopied] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setErr(""); setCopied(false); };
  const msg = `Hi AV Auto Parts, do you have this part for my ${f.brand} ${f.car.trim()}?\nPart: ${f.part.trim()}${f.vin.trim() ? `\nChassis no.: ${f.vin.trim()}` : ""}`;
  const bad = !f.brand ? "Pick Kia or Chevrolet." : f.car.trim().length < 3 ? "Enter the car model and year." : f.part.trim().length < 3 ? "Enter the part you need." : "";
  async function copy() { if (bad) return setErr(bad); try { await navigator.clipboard.writeText(msg); setCopied(true); } catch { setErr(`Couldn't copy the message. Please call ${CONTACT.mobile}.`); } }
  return (
    <div className="grid sm:grid-cols-2 gap-3.5">
      <div><label className="lbl" htmlFor="ob-brand">Car brand</label><select id="ob-brand" className="fld" value={f.brand} onChange={set("brand")}><option value="">Pick a brand</option>{BRANDS.map((b) => <option key={b}>{b}</option>)}</select></div>
      <div><label className="lbl" htmlFor="ob-car">Model and year</label><input id="ob-car" className="fld" maxLength={80} placeholder={f.brand === "Chevrolet" ? "Trailblazer 2016 diesel" : "Sorento 2015 diesel"} value={f.car} onChange={set("car")} /></div>
      <div className="sm:col-span-2"><label className="lbl" htmlFor="ob-part">Part you need</label><input id="ob-part" className="fld" maxLength={200} placeholder="Name or part number, and how many" value={f.part} onChange={set("part")} /></div>
      <div className="sm:col-span-2"><label className="lbl" htmlFor="ob-vin">Chassis number (optional)</label><input id="ob-vin" className="fld" maxLength={40} autoCapitalize="characters" placeholder="On the OR/CR" value={f.vin} onChange={set("vin")} /></div>
      {err && <p className="err sm:col-span-2" role="alert">{err}</p>}
      <a className="btn" href={`sms:${CONTACT.mobile}?&body=${encodeURIComponent(msg)}`} onClick={(e) => { if (bad) { e.preventDefault(); setErr(bad); } }}>Text us to check stock</a>
      <button type="button" className="btn-o" onClick={copy}>{copied ? "Message copied" : "Copy the message"}</button>
      <p className="sm:col-span-2 text-[15px] sub">On a computer? Copy the message and send it to {CONTACT.mobile}, or <a className="link" href={`tel:${CONTACT.mobile}`}>call us</a>.</p>
    </div>);
}
