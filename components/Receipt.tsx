"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/parts";
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
export const receiptProblem = (f: File | null) => !f ? "Upload the screenshot of your payment." : !EXT[f.type] ? "Upload a JPG, PNG, WEBP or PDF file." : f.size > 5 * 1024 * 1024 ? "The file is over 5 MB. Upload a smaller screenshot." : "";
/** Uploads to the private receipts folder. Only AV-AR admins can open it. */
export async function uploadReceipt(f: File) {
  const path = `receipts/${crypto.randomUUID()}.${EXT[f.type]}`;
  const { error } = await db().storage.from("parts-receipts").upload(path, f, { contentType: f.type });
  if (error) throw new Error("Your receipt didn't upload. Check your connection and try again.");
  return path;
}
export function ReceiptInput({ file, onFile, error }: { file: File | null; onFile: (f: File | null) => void; error?: string }) {
  return <div><label className="lbl" htmlFor="receipt">Payment screenshot</label><input id="receipt" type="file" accept={Object.keys(EXT).join(",")} aria-invalid={!!error} className="fld !py-2.5" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />{error && <p className="err mt-1">{error}</p>}{file && !error && <p className="text-[15px] sub mt-1 break-all">{file.name}</p>}</div>;
}
export default function NewReceipt({ token }: { token: string }) {
  const router = useRouter(), [ref, setRef] = useState(""), [file, setFile] = useState<File | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false), done = useRef<{ f: File; path: string } | null>(null);
  async function send(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (ref.trim().length < 4) return setErr("Enter the reference number from your receipt.");
    const p = receiptProblem(file); if (p) return setErr(p);
    setBusy(true);
    try {
      if (done.current?.f !== file) done.current = { f: file!, path: await uploadReceipt(file!) };
      const { error } = await db().rpc("parts_resubmit_payment", { p: { token, reference_no: ref, receipt_path: done.current!.path } });
      if (error) throw new Error(error.message);
      router.refresh();
    } catch (x: any) { setErr(x.message); setBusy(false); }
  }
  return <form onSubmit={send} noValidate className="grid gap-3.5 mt-4"><div><label className="lbl" htmlFor="nref">Reference number</label><input id="nref" className="fld" maxLength={40} value={ref} onChange={(e) => setRef(e.target.value)} /></div><ReceiptInput file={file} onFile={setFile} />{err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={busy}>{busy ? "Sending…" : "Send new receipt"}</button></form>;
}
