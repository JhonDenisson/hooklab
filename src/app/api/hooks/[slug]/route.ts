import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/json";
import { parsePayload } from "@/lib/payload";
import { consumeRateLimit } from "@/lib/rate-limit";
import { publishEvent } from "@/lib/realtime";
import { serializeEvent } from "@/lib/serialize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ slug: string }> };

async function readLimitedBody(request: NextRequest, maxBytes: number): Promise<Buffer> {
  if (!request.body) return Buffer.alloc(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error("PAYLOAD_TOO_LARGE");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

async function handle(request: NextRequest, context: Context) {
  const startedAt = Date.now();
  const { slug } = await context.params;
  const endpoint = await db.endpoint.findUnique({ where: { slug } });
  if (!endpoint) return NextResponse.json({ error: "Endpoint não encontrado" }, { status: 404 });
  if (!endpoint.active) return NextResponse.json({ error: "Endpoint desativado" }, { status: 410 });

  const headers = Object.fromEntries(request.headers.entries());
  const ipAddress = headers["x-forwarded-for"]?.split(",")[0]?.trim() || headers["x-real-ip"] || null;
  const rateLimit = Number(process.env.HOOKLAB_RATE_LIMIT_PER_MINUTE) || 120;
  if (!consumeRateLimit(`${slug}:${ipAddress || "local"}`, rateLimit)) {
    return NextResponse.json({ error: "Limite de requisições excedido" }, { status: 429, headers: { "Retry-After": "60" } });
  }

  const maxBytes = Number(process.env.HOOKLAB_MAX_PAYLOAD_BYTES) || 1_048_576;
  const declaredSize = Number(headers["content-length"] || 0);
  if (declaredSize > maxBytes) return NextResponse.json({ error: "Payload excede o limite configurado" }, { status: 413 });

  let buffer: Buffer;
  try {
    buffer = await readLimitedBody(request, maxBytes);
  } catch (error) {
    if (error instanceof Error && error.message === "PAYLOAD_TOO_LARGE") {
      return NextResponse.json({ error: "Payload excede o limite configurado" }, { status: 413 });
    }
    throw error;
  }

  const contentType = headers["content-type"] || "application/octet-stream";
  const parsed = parsePayload(buffer, contentType, headers);
  const responseHeaders = parseJson<Record<string, string>>(endpoint.responseHeaders, {});
  if (!Object.keys(responseHeaders).some((name) => name.toLowerCase() === "content-type")) {
    responseHeaders["content-type"] = endpoint.responseContentType;
  }
  const processingMs = Date.now() - startedAt + endpoint.responseDelayMs;
  const query = Object.fromEntries(request.nextUrl.searchParams.entries());

  const [, event] = await db.$transaction([
    db.endpoint.update({ where: { id: endpoint.id }, data: { eventCount: { increment: 1 } } }),
    db.webhookEvent.create({
      data: {
        endpointId: endpoint.id,
        method: request.method,
        url: request.url,
        query: JSON.stringify(query),
        headers: JSON.stringify(headers),
        bodyRaw: parsed.bodyRaw,
        bodyParsed: parsed.bodyParsed,
        bodyEncoding: parsed.bodyEncoding,
        contentType,
        ipAddress,
        userAgent: headers["user-agent"] || null,
        payloadSize: buffer.byteLength,
        processingMs,
        returnedStatus: endpoint.responseStatus,
        eventType: parsed.eventType,
        summary: parsed.summary,
      },
      include: { endpoint: true },
    }),
  ]);

  const serialized = serializeEvent(event);
  publishEvent(serialized);
  if (endpoint.responseDelayMs) await new Promise((resolve) => setTimeout(resolve, endpoint.responseDelayMs));

  const body = endpoint.responseMode === "dynamic"
    ? endpoint.responseBody.replaceAll("{{event.id}}", event.id).replaceAll("{{event.type}}", event.eventType || "unknown")
    : endpoint.responseBody;
  return new NextResponse(body, { status: endpoint.responseStatus, headers: responseHeaders });
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
