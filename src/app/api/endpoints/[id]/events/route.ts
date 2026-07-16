import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(_: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const [, endpoint] = await db.$transaction([
      db.webhookEvent.deleteMany({ where: { endpointId: id } }),
      db.endpoint.update({ where: { id }, data: { eventCount: 0 } }),
    ]);
    return NextResponse.json({ cleared: true, endpointId: endpoint.id });
  } catch (error) {
    return apiError(error);
  }
}
