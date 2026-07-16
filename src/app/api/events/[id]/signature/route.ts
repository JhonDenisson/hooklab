import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api";
import { verifySignature } from "@/lib/security/hmac";
import { signatureSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const input = signatureSchema.parse(await request.json());
    const event = await db.webhookEvent.findUnique({ where: { id }, select: { bodyRaw: true, bodyEncoding: true } });
    if (!event) return NextResponse.json({ error: "Evento não encontrado" }, { status: 404 });
    if (event.bodyEncoding === "base64") return NextResponse.json({ error: "Validação de binário ainda não disponível no MVP" }, { status: 422 });
    const valid = verifySignature(event.bodyRaw, input.secret, input.signature, input.algorithm, input.encoding, input.prefix);
    return NextResponse.json({ valid });
  } catch (error) {
    return apiError(error);
  }
}
