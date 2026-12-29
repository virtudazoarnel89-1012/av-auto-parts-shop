import type { Metadata } from "next";
import Checkout from "@/components/Checkout";
import { getParts, getProvinces, getSettings } from "@/lib/parts";
export const metadata: Metadata = { title: "Your cart", robots: { index: false } };
export const dynamic = "force-dynamic"; // always today's prices, stock and payment details
export default async function CartPage() {
  const [s, provinces] = await Promise.all([getSettings(), getProvinces()]), parts = s.accepting_orders ? await getParts() : [];
  return <Checkout s={s} provinces={provinces} parts={parts} />;
}
