import type { Metadata } from "next";
import Link from "next/link";
import { isToken } from "@/lib/parts";
export const metadata: Metadata = { title: "Order received", robots: { index: false }, referrer: "no-referrer" };
export default function OrderReceived({ searchParams: q }: { searchParams: { no?: string; t?: string } }) {
  const no = /^\d{1,9}$/.test(q.no ?? "") ? q.no : null;
  return <div className="wrap py-14 !max-w-[720px]"><h1>{no ? `Order ${no} received` : "Order received"}</h1><p className="mt-4 text-lg">We&apos;re checking your payment now. We&apos;ll confirm by text or email before we ship. Your order isn&apos;t paid until we confirm it.</p>
    <div className="flex flex-wrap gap-3 mt-7">{isToken(q.t) && <Link href={`/order/${q.t}`} className="btn">See your order</Link>}<Link href="/" className="btn-o">Back to the shop</Link></div>
    {isToken(q.t) && <p className="mt-4 sub">Save your order page. Its link is private to you.</p>}</div>;
}
