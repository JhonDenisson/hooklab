import { Buffer } from "node:buffer";

export type ParsedPayload = {
  bodyRaw: string;
  bodyParsed: string | null;
  bodyEncoding: "utf8" | "base64";
  eventType: string | null;
  summary: string;
};

function looksBinary(buffer: Buffer): boolean {
  const sample = buffer.subarray(0, Math.min(buffer.length, 8000));
  let suspicious = 0;
  for (const byte of sample) {
    if (byte === 0) return true;
    if (byte < 7 || (byte > 13 && byte < 32)) suspicious += 1;
  }
  return sample.length > 0 && suspicious / sample.length > 0.1;
}

function detectType(value: unknown, headers: Record<string, string>): string | null {
  const github = headers["x-github-event"];
  if (github) return `github.${github}`;
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  for (const key of ["type", "event", "event_type", "action", "topic"]) {
    if (typeof record[key] === "string") return record[key] as string;
  }
  return null;
}

function summarize(value: unknown, raw: string): string {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const preferred = [record.type, record.event, record.action, record.id, record.message].find(
      (item) => typeof item === "string" || typeof item === "number",
    );
    if (preferred !== undefined) return String(preferred).slice(0, 110);
    return Object.keys(record).slice(0, 5).join(", ") || "Objeto vazio";
  }
  return raw.replace(/\s+/g, " ").trim().slice(0, 110) || "Payload vazio";
}

export function parsePayload(buffer: Buffer, contentType: string, headers: Record<string, string>): ParsedPayload {
  if (looksBinary(buffer)) {
    return { bodyRaw: buffer.toString("base64"), bodyParsed: null, bodyEncoding: "base64", eventType: null, summary: `Binário · ${buffer.length} bytes` };
  }
  const raw = buffer.toString("utf8");
  let parsed: unknown = null;
  try {
    if (contentType.includes("json")) parsed = JSON.parse(raw || "null");
    else if (contentType.includes("application/x-www-form-urlencoded")) parsed = Object.fromEntries(new URLSearchParams(raw));
  } catch {
    parsed = null;
  }
  return {
    bodyRaw: raw,
    bodyParsed: parsed === null ? null : JSON.stringify(parsed),
    bodyEncoding: "utf8",
    eventType: detectType(parsed, headers),
    summary: summarize(parsed, raw),
  };
}
