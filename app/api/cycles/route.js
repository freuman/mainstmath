import { NextResponse } from "next/server";
import { openCycles } from "@/lib/cycles";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cycles = await openCycles();
    return NextResponse.json({
      cycles: cycles.map(({ id, program, short, time, label, price, open, sessions, meetings, skips, noClass }) => ({
        id, program, short, time, label, price, open, sessions, meetings, skips, noClass,
      })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Couldn't load the schedule." }, { status: 500 });
  }
}
