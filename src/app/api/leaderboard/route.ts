import { NextResponse } from "next/server";
import { listEntries, resetLeaderboard } from "@/lib/leaderboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ entries: listEntries() });
}

export async function DELETE() {
  resetLeaderboard();
  return NextResponse.json({ ok: true });
}
