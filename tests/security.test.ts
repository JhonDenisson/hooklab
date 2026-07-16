import { describe, expect, it } from "vitest";
import { generateSignature, verifySignature } from "@/lib/security/hmac";
import { maskSensitiveHeaders, stripSensitiveHeaders } from "@/lib/security/mask";
import { assertSafeReplayUrl } from "@/lib/security/ssrf";
import { consumeRateLimit } from "@/lib/rate-limit";

describe("assinaturas", () => {
  it("gera e valida HMAC SHA-256 em hex", () => {
    const signature = generateSignature('{"ok":true}', "super-secret", "hmac-sha256", "hex");
    expect(verifySignature('{"ok":true}', "super-secret", signature, "hmac-sha256", "hex")).toBe(true);
    expect(verifySignature('{"ok":false}', "super-secret", signature, "hmac-sha256", "hex")).toBe(false);
  });

  it("aceita prefixo na assinatura", () => {
    const signature = generateSignature("payload", "secret", "hmac-sha1", "base64");
    expect(verifySignature("payload", "secret", `sha1=${signature}`, "hmac-sha1", "base64", "sha1=")).toBe(true);
  });
});

describe("dados sensíveis", () => {
  const headers = { authorization: "Bearer long-secret-token", "x-api-key": "1234567890", "content-type": "application/json" };
  it("mascara headers sensíveis", () => {
    const masked = maskSensitiveHeaders(headers);
    expect(masked.authorization).not.toContain("long-secret-token");
    expect(masked["content-type"]).toBe("application/json");
  });
  it("remove headers sensíveis antes do reenvio", () => {
    expect(stripSensitiveHeaders(headers)).toEqual({ "content-type": "application/json" });
  });
});

describe("proteção de reenvio", () => {
  it("bloqueia protocolos que não sejam HTTP", async () => {
    await expect(assertSafeReplayUrl("file:///etc/passwd")).rejects.toThrow("HTTP");
  });
  it("bloqueia localhost quando o modo privado está desativado", async () => {
    await expect(assertSafeReplayUrl("http://127.0.0.1:3000/internal")).rejects.toThrow("privada");
  });
  it("permite localhost explicitamente no desenvolvimento", async () => {
    await expect(assertSafeReplayUrl("http://localhost:3001/hook", true)).resolves.toBeInstanceOf(URL);
  });
});

describe("rate limit", () => {
  it("recusa chamadas acima do limite da janela", () => {
    const key = `test-${crypto.randomUUID()}`;
    expect(consumeRateLimit(key, 2)).toBe(true);
    expect(consumeRateLimit(key, 2)).toBe(true);
    expect(consumeRateLimit(key, 2)).toBe(false);
  });
});
