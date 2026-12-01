import { stripe } from "@/lib/stripe";
import { releaseHeld } from "@/lib/fulfill";

export const metadata = { title: "Payment not finished | Main Street Math" };
export const dynamic = "force-dynamic";

export default async function Cancelled({ searchParams }) {
  const { session_id } = await searchParams;
  // Close the checkout right away so the held spots go back to other families.
  try {
    if (session_id) {
      await stripe().checkout.sessions.expire(session_id).catch(() => {});
      await releaseHeld(session_id);
    }
  } catch {}
  return (
    <main className="regpage">
      <div className="formwrap result">
        <h1>Payment not finished</h1>
        <p className="lede">No charge was made, and the spots we were holding have been released. You can register again whenever you're ready.</p>
        <a className="btn p" href="/register">Start again</a>
      </div>
    </main>
  );
}
