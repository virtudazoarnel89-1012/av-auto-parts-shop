import type { Metadata } from "next";
import Link from "next/link";
import { REGIONS, getSettings, payText, peso, regionDays, regionFee } from "@/lib/parts";
export const metadata: Metadata = { title: "Delivery, returns and warranty", alternates: { canonical: "/policies" } };
// DRAFT wording: Shon to approve before the shop opens.
export default async function Policies() {
  const s = await getSettings();
  const S = ({ id, t, children }: { id: string; t: string; children: React.ReactNode }) => <section id={id} className="mt-9"><h2>{t}</h2><div className="grid gap-2.5 mt-3">{children}</div></section>;
  return (
    <div className="wrap py-10 !max-w-[800px]"><h1>Delivery, returns and warranty</h1>
      <S id="payment" t="Payment"><p>We accept {payText(s)}. Pay the full amount at checkout, then enter the reference number and upload your receipt. We check it before we ship.</p><p>We will never ask for your GCash MPIN or OTP.</p></S>
      <S id="delivery" t="Delivery">{s.ship_collect && <p><b>You pay the delivery fee to the courier when your parts arrive.</b> It isn't included in the total at checkout. The courier sets the fee based on your address and the weight of the parcel. To know the amount before you order, <Link href="/about#contact" className="link">ask us for an estimate</Link>.</p>}<table className="w-full text-left"><thead><tr><th className="py-2">Area</th>{!s.ship_collect && <th>Fee</th>}<th>Arrives in</th></tr></thead><tbody>{REGIONS.map((r) => <tr key={r} style={{ borderTop: "1px solid var(--line)" }}><td className="py-2">{r}</td>{!s.ship_collect && <td>{regionFee(s, r) ? peso(regionFee(s, r)) : "Free"}</td>}<td>{regionDays(s, r)}</td></tr>)}</tbody></table>
        {!s.ship_collect && s.ship_per_kg > 0 && <p>These fees cover up to {s.ship_base_kg} kg. Each extra kilo adds {peso(s.ship_per_kg)}.</p>}<p>Orders over {s.ship_max_kg} kg, such as engines, go by freight. Ask us for the cost before you pay.</p></S>
      <S id="preorders" t="Pre-orders"><p>Pre-ordering an out-of-stock part is free. When it&apos;s back, we text and email you and hold it for {s.preorder_hold_days} days.</p></S>
      <S id="cancel" t="Cancellations"><p>You can cancel any time before we ship and get a full refund.</p>{s.ship_collect && <p>If you refuse a correct, undamaged parcel, we take the courier&apos;s charges out of your refund.</p>}</S>
      <S id="returns" t="Returns"><p><b>Wrong, damaged or defective part:</b> message us within 7 days of delivery with your order number and photos. We&apos;ll replace it or refund you in full, and we pay the shipping, including the delivery fee you paid to the courier.</p><p><b>Doesn&apos;t fit your car:</b> you can return it within 7 days if it was never installed and is in its original packaging. You pay the return shipping, unless we told you it would fit.</p><p><b>Electrical parts</b> such as sensors, motors and modules can&apos;t be returned once installed, unless they&apos;re defective.</p><p>These rules don&apos;t take away your rights under the Consumer Act of the Philippines.</p></S>
      <S id="warranty" t="Warranty"><p>If a part has a warranty, its page says how long it lasts. Keep your receipt and the part&apos;s label. Have parts installed by a qualified mechanic, especially brake, steering and engine parts.</p></S>
      <S id="privacy" t="Privacy"><p>We use your name, contact details, address, car details and receipt to handle your order or request. We keep them in a private customer record, so we can help you with past orders and warranty. Only our staff can see that record and your receipt. We share your name, address and mobile number with the courier so they can deliver.</p><p>To see, correct or delete your information, <Link href="/about#contact" className="link">message us</Link>.</p></S>
    </div>);
}
