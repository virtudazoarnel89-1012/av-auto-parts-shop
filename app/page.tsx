import Link from "next/link";
import Shop from "@/components/Shop";
import OtherBrands from "@/components/OtherBrands";
import RequestForm from "@/components/RequestForm";
import { FIRST, facts, getParts, getSettings, pack, payText } from "@/lib/parts";
export default async function Home() {
  const [parts, s] = await Promise.all([getParts(), getSettings()]);
  const list = pack(parts);
  return (<>
    <Shop first={{ ...list, rows: list.rows.slice(0, FIRST) }} facts={facts(parts)} s={s} />
    <section id="fit" style={{ background: "var(--tint)" }}><div className="wrap py-11 grid md:grid-cols-2 gap-8 items-start"><div><h2>Not sure it fits?</h2><p className="mt-3 text-lg">Send us your car and the part you need. Your chassis number gives the surest answer, and it&apos;s printed on your OR/CR.</p></div><RequestForm kind="Fit request" /></div></section>
    <section id="kia-chevrolet" className="wrap py-11 grid md:grid-cols-2 gap-8 items-start"><div><h2>Need a part for a Kia or Chevrolet?</h2><p className="mt-3 text-lg">We can look for brand-new Kia and Chevrolet parts too. They aren&apos;t in the list above, and stock isn&apos;t guaranteed.</p><p className="mt-3">Tell us the part. We check if it&apos;s available, then text you the price. You pay only after we confirm.</p></div><OtherBrands /></section>
    <section className="wrap py-11"><h2>{s.requests_on || s.accepting_orders ? "How to order" : "How ordering will work"}</h2><ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-5 list-decimal list-inside font-bold">
      {(s.requests_on ? [["Choose your parts", "Pick your car, or search the part name or number."], ["Send your order", "Tap Add to order, then open your order and send it. No payment and no account needed."], ["Get our text", `We check the stock and the fit, then text you the total and how to pay by ${payText(s)}.`], ["Get your parts", "After you pay, we ship. You pay the delivery fee to the courier."]] : [["Choose your car", "Pick your model and year to see the parts that fit."], ["Add to cart", "Check out as a guest. You don't need an account."], [`Pay by ${payText(s)}`, `Send the exact total and upload your receipt.${s.ship_collect ? " Delivery is paid to the courier." : ""}`], ["Get your parts", "We check your payment, ship, and send you the tracking number."]]).map(([t, d]) => <li key={t}>{t}<p className="font-normal sub">{d}</p></li>)}
    </ol><p className="mt-6"><Link href="/policies" className="link">Delivery fees and returns</Link></p></section>
  </>);
}
