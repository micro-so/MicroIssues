import { NextResponse } from "next/server";
import { createIssue, listIssues } from "@/lib/micro";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const issues = await listIssues();
    return NextResponse.json({ issues });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Failed to load issues" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const title = (body?.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    const issue = await createIssue({
      title,
      description: body?.description,
      status: body?.status,
      priority: body?.priority,
      assigneeId: body?.assigneeId ?? null,
      labels: body?.labels,
      due: body?.due ?? null,
      parentId: body?.parentId ?? null,
    });
    return NextResponse.json({ issue }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Failed to create issue" },
      { status: 500 },
    );
  }
}
