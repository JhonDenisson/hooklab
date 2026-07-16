import { describe, expect, it } from "vitest";
import { compareValues } from "@/lib/compare";
import { generateCurl } from "@/lib/curl";

describe("generateCurl", () => {
  it("gera comando reproduzível e omite autorização", () => {
    const command = generateCurl({
      method: "POST",
      url: "http://localhost:3000/api/hooks/demo",
      headers: { "content-type": "application/json", authorization: "Bearer secret" },
      body: '{"event":"payment.approved"}',
    });
    expect(command).toContain("curl --request POST");
    expect(command).toContain("content-type: application/json");
    expect(command).toContain("payment.approved");
    expect(command).not.toContain("Bearer secret");
  });
});

describe("compareValues", () => {
  it("identifica campos adicionados, removidos, alterados e tipos", () => {
    const diffs = compareValues(
      { id: "old", name: "Ada", count: 1, removed: true },
      { id: "new", name: "Grace", count: "1", added: true },
    );
    expect(diffs).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: "name", kind: "changed" }),
      expect.objectContaining({ path: "count", kind: "type" }),
      expect.objectContaining({ path: "removed", kind: "removed" }),
      expect.objectContaining({ path: "added", kind: "added" }),
    ]));
    expect(diffs.some((item) => item.path === "id")).toBe(false);
  });
});
