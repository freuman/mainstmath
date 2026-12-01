import { DB, notion, queryAll, T, numberOf } from "./notion";
import { todayNY } from "./cycles";

// Mark every enrollment held by this Stripe checkout as Enrolled and paid.
// Safe to run more than once (the webhook and the thank-you page both call it).
export async function markPaid(sessionId) {
  const rows = await queryAll(DB.enrollments, { filter: { property: "Stripe Session", rich_text: { equals: sessionId } } });
  const todo = rows.filter((r) => r.properties.Status?.select?.name !== "Enrolled");
  await Promise.all(
    todo.map((r) =>
      notion().pages.update({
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
  return todo.length;
}

// Release spots held by a checkout that was abandoned or expired.
export async function releaseHeld(sessionId) {
  const rows = await queryAll(DB.enrollments, { filter: { property: "Stripe Session", rich_text: { equals: sessionId } } });
  const held = rows.filter((r) => r.properties.Status?.select?.name === "Pending payment");
  await Promise.all(
    held.map((r) =>
      notion().pages.update({ page_id: r.id, properties: { Status: T.select("Withdrawn"), Notes: T.text("Started registration but didn't finish paying") } })
    )
  );
  return held.length;
}
