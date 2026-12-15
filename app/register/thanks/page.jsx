import { stripe } from "@/lib/stripe";
import { markPaid } from "@/lib/fulfill";

export const metadata = { title: "You're registered | Main Street Math" };
export const dynamic = "force-dynamic";

export default async function Thanks({ searchParams }) {
  const { session_id } = await searchParams;
  let email = "", items = [];
  try {
    if (session_id) {
      const s = await stripe().checkout.sessions.retrieve(session_id, { expand: ["line_items"] });
      email = s.customer_details?.email || s.customer_email || "";
      items = (s.line_items?.data || []).map((li) => ({ name: li.description, amount: li.amount_total / 100 }));
      // Confirmed with Stripe directly, so record the payment now rather than waiting for the webhook.
      if (s.payment_status === "paid") await markPaid(s.id).catch((e) => console.error("markPaid failed", e));
    }
  } catch {}
  return (
    <main className="regpage">
      <div className="formwrap result">
        <h1>You're registered</h1>
        <p className="lede">Thank you! Your payment went through and your spot is saved.{email && ` A receipt is on its way to ${email}.`}</p>
        {items.length > 0 && (
          <ul className="paid">{items.map((it, i) => <li key={i}><span>{it.name}</span><b>${it.amount}</b></li>)}</ul>
        )}
        <h2>What to bring on the first Monday</h2>
        <p>Just your child and a pencil. Come to the 3rd floor at 70 Main St a few minutes early. Tutoring starts at 3:45 and enrichment at 5:00. Questions or running late? Call or text <a href="tel:+19173649949">917-364-9949</a>.</p>
        <a className="btn o" href="/">Back to the home page</a>
      </div>
    </main>
  );
}
