import Link from "next/link";
import { Logo } from "@/components/Header";
import { payText, type Settings } from "@/lib/parts";
export default function Footer({ s }: { s: Settings }) {
  return (
    <footer className="text-white mt-auto" style={{ background: "var(--deep)" }}>
      <div className="wrap py-10 grid gap-6 md:grid-cols-[2fr_1fr_1fr]">
        <div><Logo /><p className="mt-4 text-[15px] max-w-[60ch]">Independent parts seller. Not affiliated with or endorsed by Hyundai Motor Company. The Hyundai name is used only to say which vehicles the parts fit.</p></div>
        <div><h3>Contact</h3>
          {s.contact_mobile && <p><a href={`tel:${s.contact_mobile.replace(/\s/g, "")}`}>{s.contact_mobile}</a></p>}
          {s.contact_email && <p className="break-words"><a href={`mailto:${s.contact_email}`}>{s.contact_email}</a></p>}
          {s.facebook_url && <p><a href={s.facebook_url} target="_blank" rel="noopener noreferrer">Facebook</a></p>}
          {s.location && <p>{s.location}, Philippines</p>}</div>
        <div><h3>Shop</h3><p><Link href="/#parts">Parts</Link></p><p><Link href="/policies">Delivery and returns</Link></p><p><Link href="/policies#privacy">Privacy</Link></p><p>We accept {payText(s)}</p></div>
      </div>
      <div className="wrap pb-6 text-[15px]">© {new Date().getFullYear()} AV Auto Parts</div>
    </footer>
  );
}
