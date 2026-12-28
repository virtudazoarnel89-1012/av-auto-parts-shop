import type { MetadataRoute } from "next";
import { SAMPLE, SITE_URL } from "@/lib/parts";
export default function robots(): MetadataRoute.Robots { return SAMPLE ? { rules: { userAgent: "*", disallow: "/" } } : { rules: { userAgent: "*", allow: "/", disallow: ["/cart", "/order-received", "/order/", "/api/"] }, sitemap: `${SITE_URL}/sitemap.xml` }; }
