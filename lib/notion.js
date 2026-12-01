import { Client } from "@notionhq/client";

// Main Street Math databases in Alex's Notion workspace.
export const DB = {
  families: "429e0d0b5e3681eca5dac64e59c72d05",
  students: "429e0d0b5e36815588f5c36f09401d02",
  cycles: "429e0d0b5e36816ca7f6fd6f04cbdfcc",
  enrollments: "429e0d0b5e3681cc9c4fc92541ed4589",
};

let client;
export function notion() {
  if (!process.env.NOTION_TOKEN) throw new Error("NOTION_TOKEN is not set");
  if (!client) client = new Client({ auth: process.env.NOTION_TOKEN });
  return client;
}

// ---- small helpers for reading and writing Notion properties ----
export const plain = (rich) => (rich || []).map((r) => r.plain_text).join("");
export const titleOf = (page, prop) => plain(page.properties[prop]?.title);
export const textOf = (page, prop) => plain(page.properties[prop]?.rich_text);

export function numberOf(page, prop) {
  const p = page.properties[prop];
  if (!p) return null;
  if (p.type === "number") return p.number;
  if (p.type === "formula") return p.formula.number ?? null;
  if (p.type === "rollup") return p.rollup.number ?? null;
  return null;
}

export const T = {
  title: (s) => ({ title: [{ text: { content: String(s).slice(0, 2000) } }] }),
  text: (s) => ({ rich_text: s ? [{ text: { content: String(s).slice(0, 2000) } }] : [] }),
  select: (s) => ({ select: s ? { name: s } : null }),
  email: (s) => ({ email: s || null }),
  phone: (s) => ({ phone_number: s || null }),
  check: (b) => ({ checkbox: !!b }),
  num: (n) => ({ number: n }),
  date: (iso) => ({ date: iso ? { start: iso } : null }),
  rel: (...ids) => ({ relation: ids.filter(Boolean).map((id) => ({ id })) }),
};

export async function queryAll(database_id, body = {}) {
  const out = [];
  let cursor;
  do {
    const res = await notion().databases.query({ database_id, start_cursor: cursor, page_size: 100, ...body });
    out.push(...res.results);
    cursor = res.has_more ? res.next_cursor : undefined;
  } while (cursor);
  return out;
}
