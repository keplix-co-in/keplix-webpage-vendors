import type { Metadata } from "next";

export const metadata: Metadata = { title: "How the garage uses your details", robots: { index: false, follow: true } };

/** Short privacy note linked from every customer link page (DPDP Act 2023: say what is used and why, in plain words). */
export default function CustomerPrivacy() {
  return (
    <main className="mx-auto flex max-w-[420px] flex-col gap-3 p-5 text-[15px] leading-relaxed text-ink">
      <h1 className="m-0 font-heading text-2xl font-bold">How the garage uses your details</h1>
      <p className="m-0">Your garage uses KEPLIX to run its work. This page opened because the garage sent you a link.</p>
      <h2 className="m-0 mt-2 text-base font-bold">What we show you</h2>
      <p className="m-0">Only what belongs to your visit: your first name, your car number, the estimate or bill, and the garage details. Nothing about other customers.</p>
      <h2 className="m-0 mt-2 text-base font-bold">What we keep when you use a page</h2>
      <ul className="m-0 list-disc pl-5"><li>Estimate: which lines you approved or declined, and when.</li><li>Payment: the UTR you send, so the garage can match it with its bank. The garage confirms the money, not this page.</li><li>Booking: your name, mobile number, car number and note, so the garage can confirm your slot.</li><li>Review: your stars, tags and note.</li></ul>
      <h2 className="m-0 mt-2 text-base font-bold">What the garage may record at your visit</h2>
      <ul className="m-0 list-disc pl-5"><li>Your contact details, your car and the problem you describe.</li><li>Photos of the car and a list of things left in it.</li><li>Your signature when you hand over the car.</li><li>Notes typed by voice. If staff use the microphone, the browser they use may process the speech.</li></ul>
      <h2 className="m-0 mt-2 text-base font-bold">Why</h2>
      <p className="m-0">Only to do the job you asked for: the repair, the bill, the booking. We do not sell it and we do not use it for ads.</p>
      <h2 className="m-0 mt-2 text-base font-bold">Your choices</h2>
      <p className="m-0">Ask the garage to show, correct or delete your details. They can do it from their settings. Bills and jobs are kept for tax. The number plate, job photos and any buyer name or GSTIN printed on a bill stay with them. Links stop working after a while. If a link was sent to the wrong person, tell the garage and they will send a new one.</p>
    </main>
  );
}
