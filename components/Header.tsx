"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, Moon, ShoppingCart, Sun, X } from "lucide-react";
import { useCart } from "@/components/Cart";
export const Logo = () => <span className="hd inline-flex items-center gap-2.5 text-[27px] whitespace-nowrap"><span className="bg-white pl-2 pr-3 pt-1 pb-1.5 text-[#b8141f]" style={{ clipPath: "polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%)" }}>AV</span>Auto Parts</span>;
const NAV = [["/#parts", "Parts"], ["/#kia-chevrolet", "Kia and Chevrolet"], ["/#fit", "Check the fit"], ["/policies", "Delivery and returns"], ["/about", "About"]];
export default function Header({ notice }: { notice: string }) {
  const { count, ready } = useCart(), path = usePathname();
  const [open, setOpen] = useState(false), [dark, setDark] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const flip = () => { const d = !dark; document.documentElement.classList.toggle("dark", d); try { localStorage.setItem("avp-theme", d ? "dark" : "light"); } catch {} setDark(d); };
  const ib = "inline-flex items-center justify-center w-11 h-11 bg-[#8c0d17] rounded-[3px] relative";
  return (
    <>
      <div className="text-center text-[15px] font-semibold px-4 py-1.5" style={{ background: "var(--yel)", color: "#241719" }}>{notice}</div>
      <header className="sticky top-0 z-40 text-white" style={{ background: "var(--red)" }}>
        <div className="wrap flex items-center gap-2 py-2.5">
          <Link href="/" aria-label="AV Auto Parts home" className="mr-auto"><Logo /></Link>
          <nav aria-label="Main" className="hidden lg:flex gap-6 mr-4">{NAV.map(([h, l]) => <Link key={h} href={h} className="font-semibold hover:underline underline-offset-4 py-2">{l}</Link>)}</nav>
          <button className={`${ib} max-[380px]:hidden`} onClick={flip} aria-label={dark ? "Use light colors" : "Use dark colors"}>{dark ? <Sun size={20} /> : <Moon size={20} />}</button>
          <Link href="/cart" className={ib} aria-label={`Your order, ${ready ? count : 0} items`}><ShoppingCart size={20} />
            {ready && count > 0 && <span className="absolute -top-1 -right-1 min-w-[21px] h-[21px] px-1 rounded-full text-[13px] font-bold flex items-center justify-center" style={{ background: "var(--yel)", color: "#241719" }}>{count}</span>}</Link>
          <button className={`${ib} lg:hidden`} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
        {open && <nav aria-label="Mobile" className="lg:hidden wrap pb-3">{NAV.map(([h, l]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="block py-3 font-semibold border-t border-white/25">{l}</Link>)}</nav>}
      </header>
    </>
  );
}
