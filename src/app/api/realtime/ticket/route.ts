import { NextResponse } from "next/server";
import { createRealtimeTicket } from "@/lib/micro";

// Mint a short-lived WebSocket ticket. The API key stays on the server —
// the browser only ever sees the ticket + ws_url.
export async function POST() {
  try {
    const ticket = await createRealtimeTicket();
    return NextResponse.json(ticket);
  } catch (e: any) {
    console.error("realtime ticket failed", e?.status, e?.message);
    return NextResponse.json(
      { error: e?.message ?? "Failed to mint realtime ticket" },
      { status: e?.status && e.status < 500 ? e.status : 502 },
    );
  }
}
