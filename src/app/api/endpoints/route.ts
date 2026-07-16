import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api";
import { serializeEndpoint } from "@/lib/serialize";
import { createEndpointSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function slugify(name: string) {
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 42);
  return `${base || "hook"}-${randomBytes(3).toString("hex")}`;
}

export async function GET() {
  const endpoints = await db.endpoint.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json({ endpoints: endpoints.map(serializeEndpoint) });
}

export async function POST(request: NextRequest) {
  try {
    const input = createEndpointSchema.parse(await request.json());
    const endpoint = await db.endpoint.create({
      data: {
        name: input.name,
        slug: input.slug || slugify(input.name),
        description: input.description || null,
      },
    });
    return NextResponse.json({ endpoint: serializeEndpoint(endpoint) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
