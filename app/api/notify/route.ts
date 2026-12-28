// Emails Shon about new orders, pre-orders and requests. Called after each one, and once a day by Vercel as a backup.
// The database hands over each item once. Off until RESEND_API_KEY and PARTS_NOTIFY_SECRET are added in Vercel.
import { SAMPLE, db } from "@/lib/parts";
export const dynamic = "force-dynamic";
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const mail = (title: string, rows: [string, unknown][]) => `<div style="font:16px Arial,sans-serif;color:#241719;max-width:560px"><div style="background:#b8141f;color:#fff;padding:14px 18px;font-weight:700">AV Auto Parts</div><div style="padding:18px"><h2 style="margin:0 0 12px">${esc(title)}</h2>${rows.filter(([, v]) => v).map(([k, v]) => `<p style="margin:6px 0"><b>${esc(k)}:</b> ${esc(v)}</p>`).join("")}</div></div>`;
async function run() {
  const key = process.env.RESEND_API_KEY, secret = process.env.PARTS_NOTIFY_SECRET;
  if (SAMPLE || !key || !secret) return Response.json({ sent: 0 });
  const { data, error } = await db().rpc("parts_pending_notices", { p_secret: secret });
  if (error) { console.error("notify", error.message); return Response.json({ sent: 0 }, { status: 500 }); }
  if (!data.to?.length) return Response.json({ sent: 0 });
  const mails: [string, [string, unknown][]][] = [
    ...data.orders.map((o: any) => [`New order ${o.order_no}: ₱${Number(o.total).toLocaleString("en-PH")}`, [["Check your " + o.payment_method + " for reference", o.reference_no], ["Items", o.items?.join(", ")], ["Car", o.vehicle], ["Customer", o.full_name], ["Mobile", o.mobile]]]),
    ...data.preorders.map((r: any) => [`New pre-order ${r.preorder_no}: ${r.qty} x ${r.product_name}`, [["Customer", r.full_name], ["Mobile", r.mobile], ["Email", r.email], ["Car", r.vehicle]]]),
    ...data.messages.map((m: any) => [`${m.kind} from ${m.name}`, [["Part", m.part_needed], ["Car", m.vehicle], ["Chassis number", m.chassis_no], ["Message", m.message], ["Mobile", m.mobile], ["Email", m.email]]]),
  ];
  let sent = 0;
  for (const [subject, rows] of mails) {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: process.env.NOTIFY_FROM || "AV Auto Parts <onboarding@resend.dev>", to: data.to, subject, html: mail(subject, rows) }) });
    if (r.ok) sent++; else console.error("resend", r.status);
  }
  return Response.json({ sent });
}
export const POST = run;
export async function GET(req: Request) {
  const c = process.env.CRON_SECRET;
  return !c || req.headers.get("authorization") !== `Bearer ${c}` ? Response.json({ error: "Unauthorized" }, { status: 401 }) : run();
}
