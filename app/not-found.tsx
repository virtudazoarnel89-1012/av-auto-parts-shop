import Link from "next/link";
export default function NotFound() { return <div className="wrap py-16"><h1>We can&apos;t find that page</h1><p className="mt-3 mb-6">The part may have been removed, or the link is incomplete.</p><Link href="/" className="btn">See all parts</Link></div>; }
