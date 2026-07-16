import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/json";

export async function GET() {
  const templates = await db.payloadTemplate.findMany({ orderBy: [{ builtIn: "desc" }, { name: "asc" }] });
  return NextResponse.json({
    templates: templates.map((item) => ({ ...item, headers: parseJson(item.headers, {}), createdAt: item.createdAt.toISOString(), updatedAt: item.updatedAt.toISOString() })),
  });
}
