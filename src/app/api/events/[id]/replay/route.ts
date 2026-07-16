import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api";
import { parseJson } from "@/lib/json";
import { serializeReplay } from "@/lib/serialize";
import { assertSafeReplayUrl } from "@/lib/security/ssrf";
import { stripSensitiveHeaders } from "@/lib/security/mask";
import { replaySchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };
const BLOCKED_FORWARD_HEADERS = new Set(["host", "content-length", "connection", "transfer-encoding"]);

async function readLimitedResponse(response: Response, limit = 524_288): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let result = "";
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      result += "\n[resposta truncada em 512 KB]";
      break;
    }
    result += decoder.decode(value, { stream: true });
  }
  return result + decoder.decode();
}

export async function POST(request: NextRequest, { params }: Context) {
  const startedAt = Date.now();
  let eventId = "";
  let targetUrl = "";
  let method = "POST";
  let requestHeaders: Record<string, string> = {};
  let requestBody: string | undefined;
  try {
    eventId = (await params).id;
    const event = await db.webhookEvent.findUnique({ where: { id: eventId } });
    if (!event) return NextResponse.json({ error: "Evento não encontrado" }, { status: 404 });
    const input = replaySchema.parse(await request.json());
    targetUrl = input.targetUrl;
    method = input.method;
    requestBody = input.body ?? event.bodyRaw;
    const originalHeaders = parseJson<Record<string, string>>(event.headers, {});
    const merged = { ...originalHeaders, ...input.headers };
    requestHeaders = Object.fromEntries(Object.entries(input.removeSensitive ? stripSensitiveHeaders(merged) : merged).filter(([name]) => !BLOCKED_FORWARD_HEADERS.has(name.toLowerCase())));
    const allowPrivate = process.env.HOOKLAB_ALLOW_PRIVATE_TARGETS === "true";
    const safeUrl = await assertSafeReplayUrl(input.targetUrl, allowPrivate);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), input.timeoutMs);
    try {
      const response = await fetch(safeUrl, {
        method,
        headers: requestHeaders,
        body: ["GET", "HEAD"].includes(method) ? undefined : requestBody,
        redirect: "manual",
        signal: controller.signal,
      });
      const responseBody = await readLimitedResponse(response);
      const attempt = await db.replayAttempt.create({
        data: {
          eventId,
          targetUrl,
          method,
          requestHeaders: JSON.stringify(requestHeaders),
          requestBody,
          responseStatus: response.status,
          responseHeaders: JSON.stringify(Object.fromEntries(response.headers)),
          responseBody,
          durationMs: Date.now() - startedAt,
        },
      });
      return NextResponse.json({ attempt: serializeReplay(attempt) });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    if (eventId && targetUrl) {
      const attempt = await db.replayAttempt.create({
        data: {
          eventId,
          targetUrl,
          method,
          requestHeaders: JSON.stringify(requestHeaders),
          requestBody,
          durationMs: Date.now() - startedAt,
          error: error instanceof Error ? error.message : "Falha de conexão",
        },
      });
      return NextResponse.json({ attempt: serializeReplay(attempt) }, { status: 422 });
    }
    return apiError(error);
  }
}
