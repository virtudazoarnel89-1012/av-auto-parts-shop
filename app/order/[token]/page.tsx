import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import NewReceipt from "@/components/Receipt";
import { getOrder, getSettings, peso } from "@/lib/parts";
// The customer's private order page. It never shows their address, mobile number or email.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false }, referrer: "no-referrer" };
const when = (d: string) => new Date(d).toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric" });
export default async function OrderPage({ params }: { params: { token: string } }) {
  const [o, s] = await Promise.all([getOrder(params.token), getSettings()]);
  if (!o) notFound();
  const [title, text] = ({ "Awaiting payment check": ["We're checking your payment", "We'll text or email you once it's confirmed."], "Payment rejected": ["We couldn't confirm your payment", "Your order is on hold until you send a new receipt."],
    Paid: ["Payment confirmed", "We're packing your order."], Shipped: ["Your order is on its way", `Sent with ${o.courier}${o.tracking_no ? `, tracking number ${o.tracking_no}` : ""}.`], Completed: ["Order complete", "Thank you for buying from AV Auto Parts."], Cancelled: ["This order was cancelled", "Message us if you have a question about it."] } as const)[o.status];
  const steps: [string, string | null][] = [["Ordered", o.created_at], ["Payment confirmed", o.paid_at], ["Shipped", o.shipped_at], ["Received", o.completed_at]];
  return (
    <div className="wrap py-10 !max-w-[760px]"><p className="sub">Order {o.order_no}, for {o.vehicle}</p><h1 className="mt-1">{title}</h1><p className="text-lg mt-3">Hi {o.first_name}. {text}</p>
      {o.status === "Payment rejected" ? <section className="box mt-6"><p>{o.reject_reason ? `Reason: ${o.reject_reason}. ` : ""}The reference number you gave was {o.reference_no}. The total is <b>{peso(Number(o.total))}</b>{s.gcash_number && o.payment_method === "GCash" ? ` by GCash to ${s.gcash_number}` : ""}.</p>{o.tries_left > 0 ? <NewReceipt token={params.token} /> : <p className="mt-3 err">You have sent 3 new receipts. Please message us so we can fix this.</p>}</section>
        : o.status !== "Cancelled" && <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">{steps.map(([l, d]) => <li key={l} className={`pt-2 ${d ? "font-semibold" : "sub"}`} style={{ borderTop: `6px solid ${d ? "var(--red)" : "var(--line)"}` }}>{l}{d && <span className="block font-normal sub text-[15px]">{when(d)}</span>}</li>)}</ol>}
      <section className="mt-8">{o.items.map((i) => <div key={i.name + i.fits} className="flex justify-between gap-4 py-3" style={{ borderBottom: "1px solid var(--line)" }}><span>{i.qty} × {i.name}{i.fits && <span className="block text-[15px] sub">Fits {i.fits}</span>}</span><b>{peso(Number(i.line_total))}</b></div>)}
        <div className="flex justify-between pt-3"><span>Delivery</span><span>{o.ship_collect ? "Pay the courier" : Number(o.shipping_fee) ? peso(Number(o.shipping_fee)) : "Free"}</span></div><div className="flex justify-between text-xl font-bold pt-2"><span>Total</span><span>{peso(Number(o.total))}</span></div></section>
      <Link href="/about#contact" className="btn-o mt-8">Message us about this order</Link></div>);
}
