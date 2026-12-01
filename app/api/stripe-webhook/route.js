import { NextResponse } from "next/server";
import { DB, notion, queryAll, T, numberOf } from "@/lib/notion";
import { stripe } from "@/lib/stripe";
import { todayNY } from "@/lib/cycles";

export const runtime = "nodejs";

async function enrollmentsFor(sessionId) {
  return queryAll(DB.enrollments, { filter: { property: "Stripe Session", rich_text: { equals: sessionId } } });
}

export async function POST(req) {
  const sig = req.headers.get("stripe-signature");
  const raw = await req.text();
  let event;
  try {
    event = stripe().webhooks.constructEvent(raw, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (e) {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  const s = event.data.object;
  const n = notion();

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    if (s.payment_status !== "paid") return NextResponse.json({ ok: true });
    const rows = await enrollmentsFor(s.id);
    await Promise.all(
      rows
        .filter((r) => r.properties.Status?.select?.name !== "Enrolled")
        .map((r) =>
          n.pages.update({
            page_id: r.id,
            properties: {
              Status: T.select("Enrolled"),
              "Amount Paid": T.num(numberOf(r, "Amount Due") ?? null),
              "Payment Method": T.select("Card"),
              "Date Paid": T.date(todayNY()),
            },
          })
        )
    );
  }

  if (event.type === "checkout.session.expired") {
    const rows = await enrollmentsFor(s.id);
    await Promise.all(
      rows
        .filter((r) => r.properties.Status?.select?.name === "Pending payment")
        .map((r) =>
          n.pages.update({ page_id: r.id, properties: { Status: T.select("Withdrawn"), Notes: T.text("Started registration but didn't finish paying") } })
        )
    );
  }

  return NextResponse.json({ ok: true });
}
