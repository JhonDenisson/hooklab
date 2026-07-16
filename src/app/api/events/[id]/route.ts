import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api";
import { serializeEvent } from "@/lib/serialize";
import { updateEventSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function GET(_: NextRequest, { params }: Context) {
  const { id } = await params;
  const event = await db.webhookEvent.findUnique({
    where: { id },
    include: { endpoint: true, replayAttempts: { orderBy: { createdAt: "desc" } } },
  });
  if (!event) return NextResponse.json({ error: "Evento não encontrado" }, { status: 404 });
  return NextResponse.json({ event: serializeEvent(event) });
}

export async function PATCH(request: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const input = updateEventSchema.parse(await request.json());
    const event = await db.webhookEvent.update({
      where: { id },
      data: { favorite: input.favorite, tags: input.tags ? JSON.stringify(input.tags) : undefined },
      include: { endpoint: true },
    });
    return NextResponse.json({ event: serializeEvent(event) });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const event = await db.webhookEvent.delete({ where: { id } });
    await db.endpoint.update({ where: { id: event.endpointId }, data: { eventCount: { decrement: 1 } } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return apiError(error);
  }
}
