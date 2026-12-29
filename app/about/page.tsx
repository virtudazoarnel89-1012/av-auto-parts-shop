import type { Metadata } from "next";
import RequestForm from "@/components/RequestForm";
export const metadata: Metadata = { title: "About and contact", alternates: { canonical: "/about" } };
export default function About() {
  return <div className="wrap py-10 grid md:grid-cols-2 gap-10 items-start"><div><h1>About AV Auto Parts</h1><p className="mt-4 text-lg">We sell brand-new spare parts that fit Hyundai cars, and we ship anywhere in the Philippines. We can also look for Kia and Chevrolet parts when you ask, depending on stock.</p><p className="mt-3">Each part lists the car models and years it fits. If you&apos;re not sure, send us your chassis number before you order and we&apos;ll check it for you.</p><p className="mt-3">We&apos;re an independent seller. We&apos;re not affiliated with or endorsed by Hyundai, Kia or Chevrolet.</p></div><section id="contact"><h2 className="mb-4">Message us</h2><RequestForm kind="Message" /></section></div>;
}
