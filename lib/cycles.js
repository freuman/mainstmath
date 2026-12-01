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
export function addDays(iso, n) {
  const { y, m, d } = parts(iso);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}
export function todayNY() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
}

export function toCycle(page) {
  const dates = page.properties.Dates?.date;
  const start = dates?.start?.slice(0, 10) || null;
  const end = (dates?.end || dates?.start || "").slice(0, 10) || null;
  const sessions = numberOf(page, "Sessions") || 4;
  const capacity = numberOf(page, "Capacity") ?? 0;
  const enrolled = numberOf(page, "Enrolled") ?? 0;
  const program = page.properties.Program?.select?.name || "";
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
    meetings: start ? Array.from({ length: sessions }, (_, i) => addDays(start, i * 7)) : [],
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
    .filter((c) => c.start && c.end >= today && c.program in PROGRAMS);
}

export async function getCycle(id) {
  return toCycle(await notion().pages.retrieve({ page_id: id }));
}
