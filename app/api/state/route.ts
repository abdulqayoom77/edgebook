import { NextResponse } from "next/server";
import { fetchAppState, getDb, upsertAppState } from "@/lib/db";

export const dynamic = "force-dynamic";

export const STATE_VERSION = 2;

export async function GET() {
  try {
    const row = await fetchAppState();
    if (!row) {
      return NextResponse.json({ data: null, updatedAt: null }, { status: 200 });
    }
    return NextResponse.json({ data: row.data, updatedAt: row.updatedAt });
  } catch (err) {
    console.error("[api/state] GET failed", err);
    return NextResponse.json(
      { error: "Failed to read remote state." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    if (body == null || body.data == null) {
      return NextResponse.json({ error: "Missing data payload." }, { status: 400 });
    }
    const row = await upsertAppState(body.data, STATE_VERSION);
    return NextResponse.json({ data: row.data, updatedAt: row.updatedAt });
  } catch (err) {
    console.error("[api/state] PUT failed", err);
    return NextResponse.json(
      { error: "Failed to write remote state." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await getDb()`DELETE FROM app_state WHERE id = 1`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/state] DELETE failed", err);
    return NextResponse.json(
      { error: "Failed to clear remote state." },
      { status: 500 }
    );
  }
}