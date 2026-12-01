import { NextResponse } from "next/server";
import { DB, notion, queryAll, T, numberOf, textOf } from "@/lib/notion";
import { getCycle, openCycles } from "@/lib/cycles";
import { stripe, siteUrl } from "@/lib/stripe";

export const runtime = "nodejs";

const GRADES = ["2", "3", "4", "5", "6", "Other"];
const clean = (s, max = 200) => (typeof s === "string" ? s.trim().replace(/\s+/g, " ").slice(0, max) : "");
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const digits = (p) => (p || "").replace(/\D/g, "");
const phoneOk = (p) => digits(p).length >= 10 && digits(p).length <= 15;

function bad(message) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return bad("We couldn't read the form. Please try again.");
  }
  if (body.company) return NextResponse.json({ ok: true }); // spam trap field

  // ---- validate ----
  const parent = { name: clean(body.parent?.name), email: clean(body.parent?.email).toLowerCase(), phone: clean(body.parent?.phone, 40) };
  const second = { name: clean(body.second?.name), email: clean(body.second?.email).toLowerCase(), phone: clean(body.second?.phone, 40) };
  const emergency = { name: clean(body.emergency?.name), phone: clean(body.emergency?.phone, 40) };
  const pickup = clean(body.pickup, 500);
  const notes = clean(body.notes, 1500);
  if (!parent.name) return bad("Please enter the parent or guardian's name.");
  if (!emailOk(parent.email)) return bad("Please enter a valid email address.");
  if (!phoneOk(parent.phone)) return bad("Please enter a phone number with area code.");
  if (second.email && !emailOk(second.email)) return bad("The second parent's email doesn't look right.");
  if (second.phone && !phoneOk(second.phone)) return bad("The second parent's phone number doesn't look right.");
  if (!emergency.name || !phoneOk(emergency.phone)) return bad("Please add an emergency contact with a phone number.");
  if (!body.agree) return bad("Please confirm that you've read the policies.");

  const kids = Array.isArray(body.children) ? body.children.slice(0, 5) : [];
  if (!kids.length) return bad("Please add at least one student.");

  const cycles = await openCycles();
  const byId = new Map(cycles.map((c) => [c.id, c]));
  const children = [];
  for (const k of kids) {
    const child = { name: clean(k.name, 100), grade: clean(k.grade, 10), school: clean(k.school), teacher: clean(k.teacher), cycleIds: [] };
    if (!child.name) return bad("Please enter each student's name.");
    if (!GRADES.includes(child.grade)) return bad(`Please choose a grade for ${child.name}.`);
    for (const id of Array.isArray(k.cycleIds) ? k.cycleIds : []) {
      if (byId.has(id) && !child.cycleIds.includes(id)) child.cycleIds.push(id);
    }
    if (!child.cycleIds.length) return bad(`Please choose at least one program for ${child.name}.`);
    children.push(child);
  }

  const n = notion();

  // ---- family: match by parent email, else create ----
  const famHits = await queryAll(DB.families, {
    filter: { or: [{ property: "Email", email: { equals: parent.email } }, { property: "Second Email", email: { equals: parent.email } }] },
  });
  let familyId;
  const famProps = {
    Email: T.email(parent.email),
    Phone: T.phone(parent.phone),
    "Second Parent/Guardian": T.text(second.name),
    "Second Email": T.email(second.email),
    "Second Phone": T.phone(second.phone),
    "Emergency Contact": T.text(emergency.name),
    "Emergency Phone": T.phone(emergency.phone),
    "Authorized Pickup": T.text(pickup),
  };
  if (famHits.length) {
    familyId = famHits[0].id;
    // keep the latest contact details the family gave us
    const update = { ...famProps };
    if (!second.name) { delete update["Second Parent/Guardian"]; delete update["Second Email"]; delete update["Second Phone"]; }
    if (!pickup) delete update["Authorized Pickup"];
    if (famHits[0].properties.Email?.email !== parent.email) delete update.Email;
    await n.pages.update({ page_id: familyId, properties: update });
  } else {
    const fam = await n.pages.create({ parent: { database_id: DB.families }, properties: { "Parent/Guardian": T.title(parent.name), ...famProps } });
    familyId = fam.id;
  }

  // ---- students and enrollments ----
  const toPay = [];
  const waitlisted = [];
  const already = [];
  for (const child of children) {
    const stuHits = await queryAll(DB.students, {
      filter: { and: [{ property: "Student", title: { equals: child.name } }, { property: "Family", relation: { contains: familyId } }] },
    });
    const stuProps = {
      Grade: T.select(child.grade),
      School: T.text(child.school),
      "Math Teacher": T.text(child.teacher),
      Family: T.rel(familyId),
      Active: T.check(true),
    };
    let studentId;
    if (stuHits.length) {
      studentId = stuHits[0].id;
      const prev = textOf(stuHits[0], "Notes");
      await n.pages.update({ page_id: studentId, properties: { ...stuProps, ...(notes ? { Notes: T.text([prev, notes].filter(Boolean).join("\n")) } : {}) } });
    } else {
      const stu = await n.pages.create({ parent: { database_id: DB.students }, properties: { Student: T.title(child.name), ...stuProps, Notes: T.text(notes) } });
      studentId = stu.id;
    }

    const first = child.name.split(" ")[0];
    const lastInitial = child.name.split(" ").slice(1).join(" ").charAt(0);
    const shortName = lastInitial ? `${first} ${lastInitial}.` : first;

    for (const cycleId of child.cycleIds) {
      const dup = await queryAll(DB.enrollments, {
        filter: {
          and: [
            { property: "Student", relation: { contains: studentId } },
            { property: "Cycle", relation: { contains: cycleId } },
            { property: "Status", select: { does_not_equal: "Withdrawn" } },
          ],
        },
      });
      const cycle = await getCycle(cycleId); // fresh seat count
      if (dup.length) {
        already.push({ child: child.name, cycle: `${cycle.short}, ${cycle.label}` });
        continue;
      }
      const status = cycle.open > 0 ? "Pending payment" : "Waitlist";
      const page = await n.pages.create({
        parent: { database_id: DB.enrollments },
        properties: {
          Enrollment: T.title(`${shortName} – ${cycle.short} C${cycle.number ?? ""}`.trim()),
          Student: T.rel(studentId),
          Cycle: T.rel(cycleId),
          Status: T.select(status),
          Source: T.select("Website"),
        },
      });
      const item = { enrollmentId: page.id, child: child.name, cycle };
      (status === "Waitlist" ? waitlisted : toPay).push(item);
    }
  }

  const summary = {
    waitlisted: waitlisted.map((w) => ({ child: w.child, cycle: `${w.cycle.short}, ${w.cycle.label}` })),
    already,
  };
  if (!toPay.length) return NextResponse.json({ ok: true, ...summary });

  // ---- Stripe checkout for the spots we're holding ----
  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      customer_email: parent.email,
      line_items: toPay.map((p) => ({
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(p.cycle.price * 100),
          product_data: {
            name: `${p.cycle.program}: ${p.cycle.label}`,
            description: `For ${p.child}. ${p.cycle.sessions} Mondays, ${p.cycle.time}.`,
          },
        },
      })),
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      payment_intent_data: { description: "Main Street Math registration" },
      metadata: { family: familyId },
      success_url: `${siteUrl()}/register/thanks?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl()}/register/cancelled?session_id={CHECKOUT_SESSION_ID}`,
    });
    await Promise.all(toPay.map((p) => n.pages.update({ page_id: p.enrollmentId, properties: { "Stripe Session": T.text(session.id) } })));
    return NextResponse.json({ ok: true, url: session.url, ...summary });
  } catch (e) {
    console.error("stripe checkout failed", e);
    // release the held spots so they don't block other families
    await Promise.all(toPay.map((p) => n.pages.update({ page_id: p.enrollmentId, properties: { Status: T.select("Withdrawn"), Notes: T.text("Checkout could not start") } })));
    return NextResponse.json({ error: "We couldn't start the payment page. Please try again in a minute." }, { status: 502 });
  }
}
