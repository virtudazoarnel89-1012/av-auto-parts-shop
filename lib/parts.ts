// Data for the AV Auto Parts shop. Reads only what the database lets the public read (supabase/parts_shop.sql).
// Your cost is never sent to the website.
import { createClient } from "@supabase/supabase-js";
import { SAMPLE_PARTS } from "@/lib/samples";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY_ = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const CONNECTED = !!URL_ && !!KEY_;
/** Before opening: the parts still come from AV-AR, but nothing can be ordered, sent or saved here. On when NEXT_PUBLIC_SAMPLE=1 or no database is connected. */
export const SAMPLE = process.env.NEXT_PUBLIC_SAMPLE === "1" || !CONNECTED;
export const db = () => createClient(URL_, KEY_, { auth: { persistSession: false } });

export type Fit = { model: string; year_from: number; year_to: number; engine: string | null; notes: string | null };
export type Part = {
  // price 0 = no price yet, shown as "Price on request"
  id: string; sku: string; part_no: string | null; name: string; category: string; part_type: "Genuine" | "Replacement" | "Unconfirmed";
  brand: string | null; side: string | null; description: string | null; warranty: string | null; weight_kg: number | null; price: number;
  sub_category?: string | null; applicability?: string | null; // applicability = the cars as the price list writes them, used when there is no car list
  universal: boolean; fits: Fit[]; photos: string[]; stock: number; preorderLeft: number;
};
export type Settings = {
  gcash_number: string | null; gcash_name: string | null; bank_name: string | null; bank_account_name: string | null; bank_account_no: string | null;
  contact_email: string | null; contact_mobile: string | null; location: string | null; facebook_url: string | null; accepting_orders: boolean;
  ship_collect: boolean; // true = the customer pays the courier on delivery, so checkout adds no fee
  ship_fee_metro: number; ship_fee_luzon: number; ship_fee_visayas: number; ship_fee_mindanao: number;
  ship_days_metro: string; ship_days_luzon: string; ship_days_visayas: string; ship_days_mindanao: string;
  ship_base_kg: number; ship_per_kg: number; ship_max_kg: number; preorder_hold_days: number;
};
/** Same number as AV Fragrance, no email by choice. Once the shop opens it comes from parts_settings. */
export const CONTACT = { mobile: "09474208456" };
const DEFAULTS: Settings = {
  gcash_number: null, gcash_name: null, bank_name: null, bank_account_name: null, bank_account_no: null,
  contact_email: null, contact_mobile: CONTACT.mobile, location: "Taguig City", facebook_url: null, accepting_orders: false, ship_collect: true,
  ship_fee_metro: 0, ship_fee_luzon: 120, ship_fee_visayas: 150, ship_fee_mindanao: 170,
  ship_days_metro: "3 to 4 days", ship_days_luzon: "5 to 7 days", ship_days_visayas: "7 to 10 days", ship_days_mindanao: "7 to 10 days",
  ship_base_kg: 3, ship_per_kg: 0, ship_max_kg: 20, preorder_hold_days: 7,
};
const NUMS = ["ship_fee_metro", "ship_fee_luzon", "ship_fee_visayas", "ship_fee_mindanao", "ship_base_kg", "ship_per_kg", "ship_max_kg", "preorder_hold_days"] as const;

export async function getSettings(): Promise<Settings> {
  if (SAMPLE) return DEFAULTS;
  const { data, error } = await db().from("parts_settings").select("*").eq("id", 1).maybeSingle();
  if (error) console.error("getSettings", error.message);
  const s = { ...DEFAULTS, ...(data ?? {}) } as Settings;
  for (const k of NUMS) s[k] = Number(s[k]);
  if (s.facebook_url && !/^https:\/\//.test(s.facebook_url)) s.facebook_url = null;
  return s;
}

const COLS = "id, sku, part_no, name, category, part_type, brand, side, description, warranty, weight_kg, price, universal, sub_category, applicability, parts_fits(model, year_from, year_to, engine, notes), parts_photos(path, sort)";
export async function getParts(): Promise<Part[]> {
  if (!CONNECTED) return SAMPLE_PARTS;
  const c = db(), rows: any[] = [];
  const stockP = c.rpc("parts_stock_public").range(0, 9999);
  for (let i = 0; ; i += 1000) { // the database hands over at most 1,000 parts at a time
    const { data, error } = await c.from("parts_products").select(COLS).eq("status", "Active").order("name").order("id").range(i, i + 999);
    if (error) throw new Error(`Could not load the parts: ${error.message}`); // keeps the last good page instead of showing an empty shop
    rows.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  const { data: st } = await stockP;
  const stock = new Map((st as any[] ?? []).map((r) => [r.product_id, r]));
  return rows.map((r) => ({
    ...r, price: Number(r.price ?? 0), weight_kg: r.weight_kg === null ? null : Number(r.weight_kg), fits: r.parts_fits ?? [],
    photos: (r.parts_photos ?? []).sort((a: any, b: any) => a.sort - b.sort).map((p: any) => `${URL_}/storage/v1/object/public/parts-photos/${p.path.split("/").map(encodeURIComponent).join("/")}`),
    stock: Number(stock.get(r.id)?.available ?? 0), preorderLeft: SAMPLE ? 0 : Number(stock.get(r.id)?.preorder_left ?? 0),
  }));
}
export const getPart = async (sku: string) => (await getParts()).find((p) => p.sku.toLowerCase() === sku.toLowerCase()) ?? null;

// ---- Delivery ----
export const REGIONS = ["Metro Manila", "Luzon", "Visayas", "Mindanao"] as const;
export type Region = (typeof REGIONS)[number];
export type Province = { name: string; region: Region };
export async function getProvinces(): Promise<Province[]> {
  if (SAMPLE) return [{ name: "Metro Manila", region: "Metro Manila" }, { name: "Laguna", region: "Luzon" }, { name: "Cebu", region: "Visayas" }, { name: "Davao del Sur", region: "Mindanao" }];
  const { data } = await db().from("shop_ship_provinces").select("name, region").order("name");
  return (data ?? []).filter((p: any) => REGIONS.includes(p.region)) as Province[];
}
const RK = { "Metro Manila": "metro", Luzon: "luzon", Visayas: "visayas", Mindanao: "mindanao" } as const;
export const regionFee = (s: Settings, r: Region) => s[`ship_fee_${RK[r]}`];
export const regionDays = (s: Settings, r: Region) => s[`ship_days_${RK[r]}`];
/** Same sum as parts_place_order in the database */
export const deliveryFee = (s: Settings, r: Region, kg: number) => s.ship_collect ? 0 : regionFee(s, r) + Math.ceil(Math.max(Math.round((kg - s.ship_base_kg) * 100) / 100, 0)) * s.ship_per_kg;
export const isHeavy = (s: Settings, kg: number | null) => (kg ?? 0) > s.ship_max_kg;

// ---- Text helpers ----
export const peso = (n: number) => "₱" + n.toLocaleString("en-PH", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const partUrl = (p: { sku: string }) => `/p/${encodeURIComponent(p.sku.toLowerCase())}`;
export const fitText = (f: Fit) => `${f.model} ${f.year_from === f.year_to ? f.year_from : `${f.year_from} to ${f.year_to}`}${f.engine ? `, ${f.engine}` : ""}`;
export const fitsLine = (p: Part) => p.universal ? "Fits any car" : p.fits.length ? `Fits ${fitText(p.fits[0])}${p.fits.length > 1 ? ` and ${p.fits.length - 1} more` : ""}` : p.applicability ? `For ${p.applicability}` : "Ask us which cars it fits";
export type Car = { model: string; year: string };
export const fitsCar = (p: Part, c: Car) => p.universal || p.fits.some((f) => f.model === c.model && (!c.year || (+c.year >= f.year_from && +c.year <= f.year_to)));
/** For browsing only: the price list names this model, but the years still have to be checked */
export const mayFit = (p: Part, c: Car) => !p.fits.length && !!p.applicability && ` ${p.applicability.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `.includes(` ${c.model.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `);
export const payText = (s: Settings) => [s.gcash_number || !s.bank_account_no ? "GCash" : "", s.bank_account_no ? "bank transfer" : ""].filter(Boolean).join(" or ");
export const isToken = (t?: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(t ?? "");
export const goodMobile = (m: string) => /^(09\d{9}|\+639\d{9})$/.test(m.replace(/[\s\-()]/g, ""));
export const goodEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e.trim());

export type OrderInfo = {
  order_no: number; created_at: string; status: "Awaiting payment check" | "Paid" | "Shipped" | "Completed" | "Cancelled" | "Payment rejected";
  first_name: string; vehicle: string; payment_method: string; reference_no: string; subtotal: number; shipping_fee: number; ship_collect: boolean; total: number;
  reject_reason: string | null; courier: string | null; tracking_no: string | null; paid_at: string | null; shipped_at: string | null; completed_at: string | null;
  tries_left: number; items: { name: string; fits: string | null; qty: number; line_total: number }[];
};
export async function getOrder(token: string): Promise<OrderInfo | null> {
  if (SAMPLE || !isToken(token)) return null;
  const { data } = await db().rpc("parts_order_status", { p_token: token });
  return (data as OrderInfo) ?? null;
}
