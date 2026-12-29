// Data for the AV Auto Parts shop. Reads only what the database lets the public read (supabase/parts_shop.sql).
// Your cost is never sent to the website.
import { createClient } from "@supabase/supabase-js";
import { SAMPLE_PARTS } from "@/lib/samples";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY_ = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const CONNECTED = !!URL_ && !!KEY_;
/** Paid checkout, pre-orders and forms are off, and the site is hidden from Google. Shops can still send an order without paying when requests_on is true (AV-AR, Order requests). On when NEXT_PUBLIC_SAMPLE=1 or no database is connected. */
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
  pay_methods?: string | null; // "GCash or BPI", from AV-AR. The account numbers are only texted to customers
  requests_on: boolean; // true = shops send an order without paying, and we text them the total
  ship_collect: boolean; // true = the customer pays the courier on delivery, so checkout adds no fee
  ship_fee_metro: number; ship_fee_luzon: number; ship_fee_visayas: number; ship_fee_mindanao: number;
  ship_days_metro: string; ship_days_luzon: string; ship_days_visayas: string; ship_days_mindanao: string;
  ship_base_kg: number; ship_per_kg: number; ship_max_kg: number; preorder_hold_days: number;
};
/** Same number as AV Fragrance, no email by choice. Once the shop opens it comes from parts_settings. */
export const CONTACT = { mobile: "09474208456" };
const DEFAULTS: Settings = {
  gcash_number: null, gcash_name: null, bank_name: null, bank_account_name: null, bank_account_no: null,
  contact_email: null, contact_mobile: CONTACT.mobile, location: "Taguig City", facebook_url: null, accepting_orders: false, requests_on: false, ship_collect: true,
  ship_fee_metro: 0, ship_fee_luzon: 120, ship_fee_visayas: 150, ship_fee_mindanao: 170,
  ship_days_metro: "3 to 4 days", ship_days_luzon: "5 to 7 days", ship_days_visayas: "7 to 10 days", ship_days_mindanao: "7 to 10 days",
  ship_base_kg: 3, ship_per_kg: 0, ship_max_kg: 20, preorder_hold_days: 7,
};
const NUMS = ["ship_fee_metro", "ship_fee_luzon", "ship_fee_visayas", "ship_fee_mindanao", "ship_base_kg", "ship_per_kg", "ship_max_kg", "preorder_hold_days"] as const;

export async function getSettings(): Promise<Settings> {
  if (!CONNECTED) return DEFAULTS;
  if (SAMPLE) {
    const { data, error } = await db().from("parts_settings").select("requests_on, pay_methods").eq("id", 1).maybeSingle();
    if (error) console.error("getSettings", error.message);
    return { ...DEFAULTS, requests_on: !!data?.requests_on, pay_methods: data?.pay_methods ?? null };
  }
  const { data, error } = await db().from("parts_settings").select("*").eq("id", 1).maybeSingle();
  if (error) console.error("getSettings", error.message);
  const s = { ...DEFAULTS, ...(data ?? {}) } as Settings;
  for (const k of NUMS) s[k] = Number(s[k]);
  if (s.facebook_url && !/^https:\/\//.test(s.facebook_url)) s.facebook_url = null;
  return s;
}

const COLS = "id, sku, part_no, name, category, part_type, brand, side, description, warranty, weight_kg, price, universal, sub_category, applicability, parts_fits(model, year_from, year_to, engine, notes), parts_photos(path, sort)";
/** "FILTER-AIR CLEANER,RH" reads better as "Filter-air cleaner, RH" */
const KEEP = /\b(a\/c|abs|ecu|ecm|egr|pcv|dpf|led|rh|lh|tci|crdi|dohc|sohc|t\/m|m\/t|a\/t|tdc|cvvt|lpg|usb|id|od|w\/)\b/g;
const nice = (n: string) => { if (/[a-z]/.test(n)) return n; const t = n.toLowerCase().replace(/\s*,\s*/g, ", ").replace(/\s+/g, " ").replace(KEEP, (x) => x.toUpperCase()); return t[0].toUpperCase() + t.slice(1); };
const toPart = (r: any, st?: any): Part => ({
  ...r, name: nice(r.name), brand: /^(hpc|htb)$/i.test(r.brand ?? "") ? null : r.brand,   // HPC and HTB are list codes, not brands
  price: Number(r.price ?? 0), weight_kg: r.weight_kg == null ? null : Number(r.weight_kg), fits: r.parts_fits ?? [], parts_fits: undefined, parts_photos: undefined,
  photos: (r.parts_photos ?? []).sort((a: any, b: any) => a.sort - b.sort).map((p: any) => `${URL_}/storage/v1/object/public/parts-photos/${p.path.split("/").map(encodeURIComponent).join("/")}`),
  stock: Number(st?.available ?? 0), preorderLeft: SAMPLE ? 0 : Number(st?.preorder_left ?? 0),
});
/** Today's name and price of the parts in an order, read by the browser */
export async function getOrderParts(skus: string[]): Promise<Part[]> {
  if (!CONNECTED) return SAMPLE_PARTS.filter((p) => skus.includes(p.sku));
  const { data, error } = await db().from("parts_products").select(COLS).eq("status", "Active").in("sku", skus);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => toPart(r));
}
/** Everything in pages of 1,000, the most the database hands over at a time. An error keeps the last good page instead of showing an empty shop. */
async function pages(get: (from: number, to: number) => PromiseLike<{ data: any; error: any }>) {
  const rows: any[] = [], together = 4;
  for (let i = 0; ; i += 1000 * together) {
    const got = await Promise.all(Array.from({ length: together }, (_, k) => get(i + k * 1000, i + k * 1000 + 999)));
    for (const { data, error } of got) { if (error) throw new Error(`Could not load the parts: ${error.message}`); rows.push(...(data ?? [])); }
    if ((got[together - 1].data ?? []).length < 1000) return rows;
  }
}
// Before opening nothing can be ordered, so stock is not asked for
const stockRows = () => (SAMPLE ? Promise.resolve([]) : pages((a, b) => db().rpc("parts_stock_public").order("product_id").range(a, b)));

export async function getParts(): Promise<Part[]> {
  if (!CONNECTED) return SAMPLE_PARTS;
  const [rows, st] = await Promise.all([pages((a, b) => db().from("parts_products").select(COLS).eq("status", "Active").order("name").order("id").range(a, b)), stockRows()]);
  const stock = new Map(st.map((r) => [r.product_id, r]));
  return rows.map((r) => toPart(r, stock.get(r.id)));
}
export async function getPart(sku: string): Promise<Part | null> {
  const code = sku.toUpperCase();
  if (!CONNECTED) return SAMPLE_PARTS.find((p) => p.sku === code) ?? null;
  const { data, error } = await db().from("parts_products").select(COLS).eq("status", "Active").eq("sku", code).maybeSingle();
  if (error) throw new Error(`Could not load the part: ${error.message}`);
  if (!data) return null;
  const { data: st } = SAMPLE ? { data: null } : await db().rpc("parts_stock_public").eq("product_id", (data as any).id).maybeSingle();
  return toPart(data, st);
}

// ---- The list the browser searches. Only what a card needs, written short, so thousands of parts stay quick on a phone. ----
type Short = [id: string | 0, sku: string, no: string | null | 0, name: string, cat: number, type: number, price: number, kg: number | null, stock: number, pre: number, sub: string | null, text: string | null, brand: string | null, photo: string | null, universal: 0 | 1, fits: [number, number, number, string?][]];
export type Packed = { cats: string[]; models: string[]; rows: Short[] };
const TYPES = ["Unconfirmed", "Genuine", "Replacement"] as const;
// 0 = the browser can work it out: a part that can't go in the cart needs no id, and most codes are AVP- plus the part number
const ORDER = ["Filters", "Brakes", "Maintenance", "Suspension", "Steering", "Cooling", "Electrical", "Engine", "Transmission", "Fuel system"];   // what repair shops ask for most
export function pack(parts: Part[]): Packed {
  const cats: string[] = [], models: string[] = [], at = (l: string[], v: string) => { const i = l.indexOf(v); return i < 0 ? l.push(v) - 1 : i; }, rank = (p: Part) => { const i = ORDER.indexOf(p.category); return (p.photos.length ? 0 : 100) + (i < 0 ? 50 : i); };
  const rows = [...parts].sort((a, b) => rank(a) - rank(b)).map((p): Short => [p.stock > 0 ? p.id : 0, p.sku, p.part_no && p.sku === `AVP-${p.part_no}` ? 0 : p.part_no, p.name, at(cats, p.category), TYPES.indexOf(p.part_type), p.price, p.weight_kg, p.stock, p.preorderLeft, p.sub_category ?? null, p.applicability ?? null, p.brand, p.photos[0] ?? null, p.universal ? 1 : 0,
    p.fits.map((f) => (f.engine ? [at(models, f.model), f.year_from, f.year_to, f.engine] : [at(models, f.model), f.year_from, f.year_to]))]);
  return { cats, models, rows };
}
export const unpack = (x: Packed): Part[] => x.rows.map(([id, sku, part_no, name, cat, type, price, weight_kg, stock, preorderLeft, sub_category, applicability, brand, photo, universal, fits]) => ({
  id: id || sku, sku, part_no: part_no === 0 ? sku.slice(4) : part_no, name, category: x.cats[cat], part_type: TYPES[type], price, weight_kg, stock, preorderLeft, sub_category, applicability, brand, photos: photo ? [photo] : [], universal: !!universal, side: null, description: null, warranty: null,
  fits: fits.map(([m, year_from, year_to, engine]) => ({ model: x.models[m], year_from, year_to, engine: engine ?? null, notes: null })) }));

/** What the page shows before the full list has arrived: the first cards, and every model and category to pick from */
export type Facts = { total: number; cats: string[]; models: [name: string, from: number, to: number][]; types: boolean };
export function facts(parts: Part[]): Facts {
  const m = new Map<string, [number, number]>(), named = new Set<string>();
  for (const p of parts) {
    for (const f of p.fits) { const r = m.get(f.model); m.set(f.model, r ? [Math.min(r[0], f.year_from), Math.max(r[1], f.year_to)] : [f.year_from, f.year_to]); }
    if (p.applicability) otherModels(p).forEach((x) => named.add(x));
  }
  MORE_MODELS.forEach((x) => { if (named.has(x) && !m.has(x)) m.set(x, [1, 0]); });   // no years yet
  return { total: parts.length, cats: [...new Set(parts.map((p) => p.category))].sort(), models: [...m].map(([k, v]): [string, number, number] => [k, ...v]).sort((a, b) => a[0].localeCompare(b[0])), types: parts.some((p) => p.part_type !== "Unconfirmed") };
}
export const FIRST = 24;

// ---- Delivery ----
export const REGIONS = ["Metro Manila", "Luzon", "Visayas", "Mindanao"] as const;
export type Region = (typeof REGIONS)[number];
export type Province = { name: string; region: Region };
export async function getProvinces(): Promise<Province[]> {
  if (!CONNECTED) return [{ name: "Metro Manila", region: "Metro Manila" }, { name: "Laguna", region: "Luzon" }, { name: "Cebu", region: "Visayas" }, { name: "Davao del Sur", region: "Mindanao" }];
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
/** Models the price list names without years. They still have to be checked. */
export const otherModels = (p: Part) => (p.applicability ?? "").split(",").map((x) => x.trim()).filter(Boolean);
export const fitsLine = (p: Part) => { const more = p.fits.length - 1 + (p.fits.length ? otherModels(p).length : 0); return p.universal ? "Fits any car" : p.fits.length ? `Fits ${fitText(p.fits[0])}${more ? ` and ${more} more` : ""}` : p.applicability ? `For ${p.applicability}` : "Ask us which cars it fits"; };
export type Car = { model: string; year: string };
export const fitsCar = (p: Part, c: Car) => p.universal || p.fits.some((f) => f.model === c.model && (!c.year || (+c.year >= f.year_from && +c.year <= f.year_to)));
/** For browsing only: the price list names this model, but the years still have to be checked */
const plain = (t: string) => ` ${t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
export const mayFit = (p: Part, c: Car) => !!p.applicability && !p.fits.some((f) => f.model === c.model) && otherModels(p).some((m) => plain(m) === plain(c.model) || (!p.fits.length && !MORE_MODELS.includes(m) && plain(m).startsWith(plain(c.model))));
/** Models that can be picked even when no part lists their years yet */
export const MORE_MODELS = ["Azera", "Coupe", "Creta", "Equus", "Genesis", "Grand i10", "H-100", "i20", "i30", "Ioniq", "Kona", "Palisade", "Porter", "Reina", "Starex", "Venue"];
export const payText = (s: Settings) => s.pay_methods || [s.gcash_number || !s.bank_account_no ? "GCash" : "", s.bank_account_no ? "bank transfer" : ""].filter(Boolean).join(" or ");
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
