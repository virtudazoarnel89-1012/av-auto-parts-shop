import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Buy from "@/components/Buy";
import PartArt from "@/components/PartArt";
import { SITE_URL, fitText, getPart, getSettings, partUrl } from "@/lib/parts";
type P = { params: { sku: string } };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getPart(decodeURIComponent(params.sku));
  if (!p) return { title: "Part not found" };
  return { title: `${p.name}${p.part_no ? ` ${p.part_no}` : ""}`, description: `Brand-new ${p.name.toLowerCase()}${p.fits.length ? ` for Hyundai ${p.fits.slice(0, 3).map(fitText).join(", ")}` : ""}. Delivered nationwide in the Philippines.`, alternates: { canonical: partUrl(p) }, openGraph: p.photos[0] ? { images: [p.photos[0]] } : undefined };
}
export default async function PartPage({ params }: P) {
  const [p, s] = await Promise.all([getPart(decodeURIComponent(params.sku)), getSettings()]);
  if (!p) notFound();
  const rows = [["Condition", "Brand new"], ["Category", [p.category, p.sub_category].filter(Boolean).join(", ")], ["Type", p.part_type === "Genuine" ? "Genuine" : p.part_type === "Replacement" ? "Replacement brand" : null], ["Part number", p.part_no], ["Our code", p.sku], ["Brand", p.brand], ["Side", p.side], ["Weight", p.weight_kg ? `${p.weight_kg} kg` : null], ["Warranty", p.warranty]].filter(([, v]) => v);
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, ...(p.part_no ? { mpn: p.part_no } : {}), ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}), ...(p.photos.length ? { image: p.photos } : {}),
    ...(p.price ? { offers: { "@type": "Offer", price: p.price.toFixed(2), priceCurrency: "PHP", itemCondition: "https://schema.org/NewCondition", url: SITE_URL + partUrl(p), availability: `https://schema.org/${p.stock ? "InStock" : p.preorderLeft ? "PreOrder" : "OutOfStock"}` } } : {}) };
  return (
    <div className="wrap py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Link href="/#parts" className="link">All parts</Link>
      <div className="grid md:grid-cols-2 gap-8 mt-4 items-start">
        <div className="grid gap-3"><div className="pic aspect-[4/3]">{p.photos[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.photos[0]} alt={p.name} className="w-full h-full object-contain" /> : <PartArt name={p.name} />}</div>
          {!p.photos.length && <p className="text-[15px] sub">Drawing only. Photo of the actual part to follow.</p>}
          {p.photos.length > 1 && <div className="grid grid-cols-4 gap-3">{p.photos.slice(1).map((x, i) => /* eslint-disable-next-line @next/next/no-img-element */ <a key={x} href={x} target="_blank" rel="noopener noreferrer" className="pic aspect-square"><img src={x} alt={`${p.name}, photo ${i + 2}`} loading="lazy" className="w-full h-full object-contain" /></a>)}</div>}</div>
        <div className="grid gap-6"><h1>{p.name}</h1><Buy p={p} s={s} />
          <section><h2 className="!text-[26px]">Cars it fits</h2>{p.universal ? <p className="mt-2">Any car</p> : p.fits.length ? <ul className="mt-2">{p.fits.map((f) => <li key={fitText(f)} className="py-2" style={{ borderBottom: "1px solid var(--line)" }}>{fitText(f)}{f.notes && <span className="sub"> ({f.notes})</span>}</li>)}</ul> : null}
            {!p.universal && p.applicability && <p className="mt-3 break-words">{p.fits.length ? "Also listed for " : "Listed for "}{p.applicability}. Ask us to confirm the year.</p>}
            <p className="mt-3"><Link href="/#fit" className="link">Not sure? Ask us to check</Link></p></section>
          <section><h2 className="!text-[26px]">Details</h2>{p.description && <p className="mt-2 whitespace-pre-line">{p.description}</p>}<dl className="mt-2">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[130px_1fr] py-2" style={{ borderBottom: "1px solid var(--line)" }}><dt className="sub">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl></section>
        </div>
      </div>
    </div>);
}
