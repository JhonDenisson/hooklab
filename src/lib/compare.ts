export type DiffEntry = { path: string; kind: "added" | "removed" | "changed" | "type"; before?: unknown; after?: unknown };

export function compareValues(before: unknown, after: unknown, ignored = ["id", "timestamp", "token", "created_at", "updated_at"]): DiffEntry[] {
  const diffs: DiffEntry[] = [];
  const ignore = new Set(ignored);

  function walk(left: unknown, right: unknown, path: string) {
    const key = path.split(".").at(-1) ?? "";
    if (ignore.has(key)) return;
    if (left === undefined) return void diffs.push({ path, kind: "added", after: right });
    if (right === undefined) return void diffs.push({ path, kind: "removed", before: left });
    if (typeof left !== typeof right || Array.isArray(left) !== Array.isArray(right)) {
      return void diffs.push({ path, kind: "type", before: left, after: right });
    }
    if (left && right && typeof left === "object") {
      const leftRecord = left as Record<string, unknown>;
      const rightRecord = right as Record<string, unknown>;
      for (const child of new Set([...Object.keys(leftRecord), ...Object.keys(rightRecord)])) {
        walk(leftRecord[child], rightRecord[child], path ? `${path}.${child}` : child);
      }
    } else if (left !== right) diffs.push({ path, kind: "changed", before: left, after: right });
  }

  walk(before, after, "");
  return diffs;
}
