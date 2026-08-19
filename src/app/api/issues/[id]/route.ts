import { NextResponse } from "next/server";
import { deleteIssue, getChildren, getIssue, updateIssue } from "@/lib/micro";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const withChildren = new URL(request.url).searchParams.get("children");
    const issue = await getIssue(id);
    if (withChildren) {
      const children = await getChildren(id);
      return NextResponse.json({ issue, children });
    }
    return NextResponse.json({ issue });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Failed to load issue" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();
    const issue = await updateIssue(id, {
      title: body?.title,
      description: body?.description,
      status: body?.status,
      priority: body?.priority,
      assigneeId: body?.assigneeId,
      labels: body?.labels,
      due: body?.due,
      parentId: body?.parentId,
    });
    return NextResponse.json({ issue });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Failed to update issue" },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    await deleteIssue(id);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Failed to delete issue" },
      { status: 500 },
    );
  }
}
