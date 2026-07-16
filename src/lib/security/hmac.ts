import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type SignatureAlgorithm = "hmac-sha256" | "hmac-sha1" | "sha256";
export type SignatureEncoding = "hex" | "base64";

export function generateSignature(
  payload: string,
  secret: string,
  algorithm: SignatureAlgorithm,
  encoding: SignatureEncoding = "hex",
): string {
  if (algorithm === "sha256") return createHash("sha256").update(`${payload}${secret}`).digest(encoding);
  const digest = algorithm === "hmac-sha1" ? "sha1" : "sha256";
  return createHmac(digest, secret).update(payload).digest(encoding);
}

export function verifySignature(
  payload: string,
  secret: string,
  received: string,
  algorithm: SignatureAlgorithm,
  encoding: SignatureEncoding = "hex",
  prefix = "",
): boolean {
  const normalized = prefix && received.startsWith(prefix) ? received.slice(prefix.length) : received;
  const expected = generateSignature(payload, secret, algorithm, encoding);
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(normalized.trim());
  return expectedBuffer.length === receivedBuffer.length && timingSafeEqual(expectedBuffer, receivedBuffer);
}
