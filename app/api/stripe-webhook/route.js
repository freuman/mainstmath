import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { markPaid, releaseHeld } from "@/lib/fulfill";

export const runtime = "nodejs";

export async function POST(req) {
  const sig = req.headers.get("stripe-signature");
  const raw = await req.text();
  let event;
  try {
    event = stripe().webhooks.constructEvent(raw, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (e) {
    console.error("stripe webhook signature check failed:", e.message);
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  const s = event.data.object;
  if ((event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") && s.payment_status === "paid") {
    const n = await markPaid(s.id);
    console.log(`webhook ${event.type}: marked ${n} enrollment(s) paid`);
  }
  if (event.type === "checkout.session.expired") {
    const n = await releaseHeld(s.id);
    console.log(`webhook expired: released ${n} spot(s)`);
  }
  return NextResponse.json({ ok: true });
}
