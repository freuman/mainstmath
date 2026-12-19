import { DB, notion, numberOf, queryAll, titleOf, textOf } from "./notion";

export const PROGRAMS = {
  "Small Group Tutoring": { short: "Tutoring", time: "Mondays, 3:45–4:45 pm", regular: 200 },
  "Math Enrichment": { short: "Enrichment", time: "Mondays, 5:00–6:00 pm", regular: 150 },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Dates come from Notion as YYYY-MM-DD; treat them as plain calendar dates.
function parts(iso) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return { y, m, d };
}
export function fmt(iso) {
  const { m, d } = parts(iso);
  return `${MONTHS[m - 1]} ${d}`;
}
// "no class Jan 18 (MLK Day)"
export function noClassText(list) {
  return list.map((n) => `${fmt(n.date)}${n.why ? ` for ${n.why}` : ""}`).join(", ");
}

export function addDays(iso, n) {
  const { y, m, d } = parts(iso);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}
export function todayNY() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
}

// One date a week from the start, skipping "No class" dates, until we have enough meetings.
function weekly(start, sessions, skips) {
  const out = [];
  for (let d = start; out.length < sessions && out.length + skips.length < sessions + 10; d = addDays(d, 7)) {
    if (!skips.includes(d)) out.push(d);
  }
  return out;
}

export function toCycle(page) {
  const dates = page.properties.Dates?.date;
  const start = dates?.start?.slice(0, 10) || null;
  const end = (dates?.end || dates?.start || "").slice(0, 10) || null;
  const sessions = numberOf(page, "Sessions") || 4;
  const capacity = numberOf(page, "Capacity") ?? 0;
  const enrolled = numberOf(page, "Enrolled") ?? 0;
  const program = page.properties.Program?.select?.name || "";
  // "No class" holds dates, each optionally followed by a reason: "2027-01-18 MLK Day, 2027-02-15 Presidents Day"
  const noClass = [...(textOf(page, "No class") || "").matchAll(/(\d{4}-\d{2}-\d{2})\s*([^,\d][^,]*)?/g)].map((m) => ({ date: m[1], why: (m[2] || "").trim() }));
  const skips = noClass.map((n) => n.date);
  return {
    id: page.id,
    name: titleOf(page, "Cycle"),
    program,
    short: PROGRAMS[program]?.short || program,
    time: textOf(page, "Day & Time") || PROGRAMS[program]?.time || "",
    number: numberOf(page, "Cycle #"),
    start,
    end,
    sessions,
    meetings: start ? weekly(start, sessions, skips) : [],
    skips,
    noClass,
    registration: page.properties.Registration?.select?.name || "Open",
    price: numberOf(page, "Price") ?? 0,
    capacity,
    enrolled,
    open: Math.max(0, capacity - enrolled),
    label: start ? `${fmt(start)} – ${fmt(end)}` : "Dates to be announced",
  };
}

// Cycles that haven't finished yet, soonest first.
export async function openCycles() {
  const today = todayNY();
  const pages = await queryAll(DB.cycles, {
    filter: { property: "Dates", date: { on_or_after: addDays(today, -40) } },
    sorts: [{ property: "Dates", direction: "ascending" }],
  });
  return pages
    .map(toCycle)
    .filter((c) => c.start && c.end >= today && c.program in PROGRAMS && c.registration !== "Closed")
    .sort((a, b) => a.start.localeCompare(b.start) || (a.program === "Small Group Tutoring" ? -1 : 1));
}

export async function getCycle(id) {
  return toCycle(await notion().pages.retrieve({ page_id: id }));
}
