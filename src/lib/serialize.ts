import type { Endpoint, ReplayAttempt, WebhookEvent } from "@prisma/client";
import { maskSensitiveHeaders } from "./security/mask";
import { parseJson } from "./json";
import type { EndpointDTO, JsonRecord, ReplayDTO, WebhookEventDTO } from "./types";

export function serializeEndpoint(endpoint: Endpoint): EndpointDTO {
  return {
    ...endpoint,
    description: endpoint.description,
    publicUrl: endpoint.publicUrl,
    secretEncrypted: undefined,
    responseHeaders: parseJson<JsonRecord>(endpoint.responseHeaders, {}),
    createdAt: endpoint.createdAt.toISOString(),
    updatedAt: endpoint.updatedAt.toISOString(),
  } as EndpointDTO;
}

export function serializeReplay(attempt: ReplayAttempt): ReplayDTO {
  return {
    id: attempt.id,
    targetUrl: attempt.targetUrl,
    method: attempt.method,
    responseStatus: attempt.responseStatus,
    responseHeaders: parseJson<JsonRecord | null>(attempt.responseHeaders, null),
    responseBody: attempt.responseBody,
    durationMs: attempt.durationMs,
    error: attempt.error,
    createdAt: attempt.createdAt.toISOString(),
  };
}

type EventWithRelations = WebhookEvent & {
  endpoint?: Endpoint;
  replayAttempts?: ReplayAttempt[];
};

export function serializeEvent(event: EventWithRelations, revealSensitive = false): WebhookEventDTO {
  const headers = parseJson<Record<string, string>>(event.headers, {});
  return {
    id: event.id,
    endpointId: event.endpointId,
    endpoint: event.endpoint
      ? { id: event.endpoint.id, name: event.endpoint.name, slug: event.endpoint.slug }
      : undefined,
    method: event.method,
    url: event.url,
    query: parseJson<JsonRecord>(event.query, {}),
    headers: revealSensitive ? headers : maskSensitiveHeaders(headers),
    bodyRaw: event.bodyRaw,
    bodyParsed: parseJson<unknown | null>(event.bodyParsed, null),
    bodyEncoding: event.bodyEncoding,
    contentType: event.contentType,
    ipAddress: event.ipAddress,
    userAgent: event.userAgent,
    payloadSize: event.payloadSize,
    processingMs: event.processingMs,
    returnedStatus: event.returnedStatus,
    eventType: event.eventType,
    summary: event.summary,
    favorite: event.favorite,
    tags: parseJson<string[]>(event.tags, []),
    receivedAt: event.receivedAt.toISOString(),
    replayAttempts: event.replayAttempts?.map(serializeReplay),
  };
}
