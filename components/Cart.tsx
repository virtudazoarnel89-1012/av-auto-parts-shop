"use client";
// The cart and the shopper's car, kept in this browser. Prices here are for display:
// the database works out every price again when the order is placed.
import { createContext, useContext, useEffect, useState } from "react";
import type { Car } from "@/lib/parts";
export type Line = { id: string; sku: string; name: string; fits: string; price: number; kg: number; photo: string | null; part_no?: string | null; qty: number };
type Ctx = { lines: Line[]; count: number; ready: boolean; car: Car; setCar: (c: Car) => void; add: (l: Omit<Line, "qty">, qty: number, max: number) => void; setQty: (id: string, q: number) => void; replace: (l: Line[]) => void };
const C = createContext<Ctx | null>(null);
export const MAX_QTY = 99, MAX_LINES = 30;
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? "null") ?? d; } catch { return d; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<Line[]>([]), [car, setCar] = useState<Car>({ model: "", year: "" }), [ready, setReady] = useState(false);
  useEffect(() => {
    const l = read<Line[]>("avp-cart", []); if (Array.isArray(l)) setLines(l.filter((x) => x?.id && x.qty > 0).slice(0, MAX_LINES));
    const c = read<Car>("avp-car", { model: "", year: "" }); if (typeof c.model === "string") setCar({ model: c.model, year: String(c.year ?? "") });
    setReady(true);
  }, []);
  useEffect(() => { if (ready) save("avp-cart", lines); }, [lines, ready]);
  useEffect(() => { if (ready) save("avp-car", car); }, [car, ready]);
  const add: Ctx["add"] = (l, qty, max) => setLines((cur) => {
    const old = cur.find((x) => x.id === l.id), q = Math.min(MAX_QTY, max, (old?.qty ?? 0) + qty);
    return old ? cur.map((x) => (x.id === l.id ? { ...l, qty: q } : x)) : [...cur, { ...l, qty: q }].slice(0, MAX_LINES);
  });
  const setQty: Ctx["setQty"] = (id, q) => setLines((cur) => (q < 1 ? cur.filter((x) => x.id !== id) : cur.map((x) => (x.id === id ? { ...x, qty: Math.min(q, MAX_QTY) } : x))));
  return <C.Provider value={{ lines, ready, car, setCar, add, setQty, replace: setLines, count: lines.reduce((s, l) => s + l.qty, 0) }}>{children}</C.Provider>;
}
export const useCart = () => { const c = useContext(C); if (!c) throw new Error("useCart must be inside CartProvider"); return c; };
