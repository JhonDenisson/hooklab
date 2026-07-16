import { describe, expect, it } from "vitest";
import { parsePayload } from "@/lib/payload";

describe("parsePayload", () => {
  it("preserva e interpreta JSON", () => {
    const raw = '{"type":"payment.approved","amount":1200}';
    const result = parsePayload(Buffer.from(raw), "application/json", {});
    expect(result.bodyRaw).toBe(raw);
    expect(JSON.parse(result.bodyParsed!)).toEqual({ type: "payment.approved", amount: 1200 });
    expect(result.eventType).toBe("payment.approved");
  });

  it("preserva XML sem tentar executá-lo", () => {
    const raw = "<event><type>order.created</type></event>";
    const result = parsePayload(Buffer.from(raw), "application/xml", {});
    expect(result.bodyRaw).toBe(raw);
    expect(result.bodyParsed).toBeNull();
  });

  it("interpreta form urlencoded", () => {
    const result = parsePayload(Buffer.from("name=HookLab&active=true"), "application/x-www-form-urlencoded", {});
    expect(JSON.parse(result.bodyParsed!)).toEqual({ name: "HookLab", active: "true" });
  });

  it("armazena binário em Base64", () => {
    const bytes = Buffer.from([0, 1, 2, 3, 255]);
    const result = parsePayload(bytes, "application/octet-stream", {});
    expect(result.bodyEncoding).toBe("base64");
    expect(Buffer.from(result.bodyRaw, "base64")).toEqual(bytes);
  });

  it("detecta eventos do GitHub por header", () => {
    const result = parsePayload(Buffer.from("{}"), "application/json", { "x-github-event": "push" });
    expect(result.eventType).toBe("github.push");
  });
});
