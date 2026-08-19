import { NextResponse } from "next/server";
import { listLabels } from "@/lib/micro";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const labels = await listLabels();
    return NextResponse.json({ labels });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Failed to load labels" },
      { status: 500 },
    );
  }
}
