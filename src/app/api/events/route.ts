import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { serializeEvent } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;
  const endpointId = search.get("endpointId");
  const method = search.get("method");
  const status = search.get("status");
  const query = search.get("q")?.trim();
  const from = search.get("from");
  const to = search.get("to");
  const take = Math.min(Math.max(Number(search.get("limit")) || 100, 1), 250);

  const where: Prisma.WebhookEventWhereInput = {
    endpointId: endpointId || undefined,
    method: method || undefined,
    returnedStatus: status ? Number(status) : undefined,
    receivedAt: from || to ? { gte: from ? new Date(from) : undefined, lte: to ? new Date(to) : undefined } : undefined,
    OR: query
      ? [
          { bodyRaw: { contains: query } },
          { eventType: { contains: query } },
          { summary: { contains: query } },
          { headers: { contains: query } },
        ]
      : undefined,
  };

  const events = await db.webhookEvent.findMany({
    where,
    include: { endpoint: true },
    orderBy: { receivedAt: "desc" },
    take,
  });
  return NextResponse.json({ events: events.map((event) => serializeEvent(event)), hasMore: events.length === take });
}

export async function DELETE() {
  await db.$transaction([db.webhookEvent.deleteMany(), db.endpoint.updateMany({ data: { eventCount: 0 } })]);
  return NextResponse.json({ cleared: true });
}
