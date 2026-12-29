import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/components/Cart";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Analytics from "@/components/Analytics";
import { SAMPLE, SITE_URL, getSettings, payText } from "@/lib/parts";
export const revalidate = 60; // changes in AV-AR show within a minute
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "AV Auto Parts: brand-new parts for Hyundai cars in the Philippines", template: "%s | AV Auto Parts" },
  description: "Brand-new spare parts that fit Hyundai cars. Find parts by model and year, pay by GCash, and get them delivered anywhere in the Philippines. Kia and Chevrolet parts on request. Independent seller.",
  openGraph: { type: "website", siteName: "AV Auto Parts", locale: "en_PH" },
  ...(SAMPLE ? { robots: { index: false, follow: false } } : {}),
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#b8141f" };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="en-PH" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('avp-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}" }} />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen flex flex-col"><CartProvider>
        <a href="#main" className="sr-only focus:not-sr-only focus:p-3">Skip to content</a>
        <Header notice={s.requests_on ? "Order online now. Pay only after we confirm. We ship nationwide." : SAMPLE ? "Opening soon. Text or call us to order. Online ordering is off." : `Pay by ${payText(s)}. We ship nationwide.`} />
        <main id="main">{children}</main><Footer s={s} />
      </CartProvider><Analytics /></body>
    </html>);
}
