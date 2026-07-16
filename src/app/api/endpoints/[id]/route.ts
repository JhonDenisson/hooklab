import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api";
import { serializeEndpoint } from "@/lib/serialize";
import { updateEndpointSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const input = updateEndpointSchema.parse(await request.json());
    const endpoint = await db.endpoint.update({
      where: { id },
      data: {
        ...input,
        publicUrl: input.publicUrl || null,
        responseHeaders: input.responseHeaders ? JSON.stringify(input.responseHeaders) : undefined,
      },
    });
    return NextResponse.json({ endpoint: serializeEndpoint(endpoint) });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    await db.endpoint.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return apiError(error);
  }
}
