"use client";
// Fit check, delivery quote and contact message. All three go to the parts_messages table.
import { useState } from "react";
import { SAMPLE, db, goodEmail, goodMobile } from "@/lib/parts";
type Kind = "Fit request" | "Message" | "Delivery quote";
export default function RequestForm({ kind, part = "" }: { kind: Kind; part?: string }) {
  const [f, setF] = useState({ name: "", mobile: "", email: "", vehicle: "", chassis_no: "", part_needed: part, message: "" });
  const [state, setState] = useState<"" | "busy" | "sent">(""), [err, setErr] = useState("");
  const inp = (k: keyof typeof f, label: string, p: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label className="lbl" htmlFor={`rq-${k}`}>{label}</label><input id={`rq-${k}`} className="fld" maxLength={120} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...p} /></div>);
  async function send(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (f.name.trim().length < 2) return setErr("Enter your name.");
    if (!goodMobile(f.mobile)) return setErr("Enter an 11-digit mobile number, such as 0917 123 4567.");
    if (f.email && !goodEmail(f.email)) return setErr("Check your email address.");
    if (kind === "Fit request" && (!f.part_needed.trim() || !(f.vehicle.trim() || f.chassis_no.trim()))) return setErr("Enter the part you need, and your car model or chassis number.");
    if (kind !== "Fit request" && f.message.trim().length < 5) return setErr(kind === "Message" ? "Write your message." : "Enter your delivery address.");
    if (SAMPLE) return setErr("We're not open yet, so this was not sent. Please check back soon.");
    setState("busy");
    const { error } = await db().rpc("parts_send_message", { p: { ...f, kind } });
    if (error) { setErr(error.message); return setState(""); }
    fetch("/api/notify", { method: "POST", keepalive: true }).catch(() => {});
    setState("sent");
  }
  if (state === "sent") return <p className="box" role="status"><b>Request sent.</b> We&apos;ll text or call you at {f.mobile}.</p>;
  return (
    <form onSubmit={send} noValidate className="grid gap-3.5">
      {kind === "Fit request" && <>{inp("part_needed", "Part you need")}<div className="grid sm:grid-cols-2 gap-3.5">{inp("vehicle", "Car model and year", { placeholder: "Accent 2015" })}{inp("chassis_no", "Chassis number (VIN)", { placeholder: "If you have it", autoCapitalize: "characters" })}</div></>}
      <div className="grid sm:grid-cols-2 gap-3.5">{inp("name", "Your name", { autoComplete: "name" })}{inp("mobile", "Mobile number", { type: "tel", autoComplete: "tel", maxLength: 16 })}</div>
      {kind !== "Fit request" && <>{inp("email", "Email (optional)", { type: "email", autoComplete: "email" })}
        <div><label className="lbl" htmlFor="rq-msg">{kind === "Message" ? "Message" : "Delivery address"}</label><textarea id="rq-msg" rows={4} maxLength={2000} className="fld" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></div></>}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={state === "busy"}>{state === "busy" ? "Sending…" : kind === "Fit request" ? "Ask us to check" : kind === "Message" ? "Send message" : "Ask for a delivery quote"}</button>
    </form>);
}
