"use client";
export default function Error({ reset }: { reset: () => void }) { return <div className="wrap py-16"><h1>The page didn&apos;t load</h1><p className="mt-3 mb-6">Check your connection and try again.</p><button className="btn" onClick={reset}>Try again</button></div>; }
