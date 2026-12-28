import type { MetadataRoute } from "next";
import { SAMPLE, SITE_URL, getParts, partUrl } from "@/lib/parts";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> { return SAMPLE ? [] : ["/", "/about", "/policies", ...(await getParts()).map(partUrl)].map((u) => ({ url: SITE_URL + u })); }
