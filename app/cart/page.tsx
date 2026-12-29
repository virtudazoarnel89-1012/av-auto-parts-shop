import type { Metadata } from "next";
import Checkout from "@/components/Checkout";
import OrderRequest from "@/components/OrderRequest";
import { getParts, getProvinces, getSettings } from "@/lib/parts";
export const metadata: Metadata = { title: "Your order", robots: { index: false } };
export const dynamic = "force-dynamic"; // always today's prices, stock and payment details
export default async function CartPage() {
  const [s, provinces] = await Promise.all([getSettings(), getProvinces()]);
  if (s.requests_on) return <OrderRequest provinces={provinces} />;
  const parts = s.accepting_orders ? await getParts() : [];
  return <Checkout s={s} provinces={provinces} parts={parts} />;
}
