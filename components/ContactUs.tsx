// Text or call, used before the shop opens while the forms are off.
import { CONTACT } from "@/lib/parts";
export default function ContactUs({ part = "" }: { part?: string }) {
  const body = encodeURIComponent(part ? `Hi AV Auto Parts, how much is ${part}? My car is ` : "Hi AV Auto Parts, I need a part for my car. Model and year: ");
  return (
    <div className="box grid gap-3">
      <p><b>Text or call us for the price.</b> Tell us your car&apos;s model, year and engine.</p>
      <a className="btn" href={`sms:${CONTACT.mobile}?&body=${body}`}>Text {CONTACT.mobile}</a>
      <a className="btn-o" href={`tel:${CONTACT.mobile}`}>Call {CONTACT.mobile}</a>
    </div>);
}
