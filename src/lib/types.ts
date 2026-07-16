export type JsonRecord = Record<string, unknown>;

export type EndpointDTO = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  active: boolean;
  eventCount: number;
  publicUrl: string | null;
  responseStatus: number;
  responseHeaders: JsonRecord;
  responseContentType: string;
  responseBody: string;
  responseDelayMs: number;
  responseMode: string;
  createdAt: string;
  updatedAt: string;
};

export type ReplayDTO = {
  id: string;
  targetUrl: string;
  method: string;
  responseStatus: number | null;
  responseHeaders: JsonRecord | null;
  responseBody: string | null;
  durationMs: number;
  error: string | null;
  createdAt: string;
};

export type WebhookEventDTO = {
  id: string;
  endpointId: string;
  endpoint?: Pick<EndpointDTO, "id" | "name" | "slug">;
  method: string;
  url: string;
  query: JsonRecord;
  headers: Record<string, string>;
  bodyRaw: string;
  bodyParsed: unknown | null;
  bodyEncoding: string;
  contentType: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  payloadSize: number;
  processingMs: number;
  returnedStatus: number;
  eventType: string | null;
  summary: string | null;
  favorite: boolean;
  tags: string[];
  receivedAt: string;
  replayAttempts?: ReplayDTO[];
};
