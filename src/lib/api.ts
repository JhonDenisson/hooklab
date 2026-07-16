import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function apiError(error: unknown, fallback = "Não foi possível concluir a operação") {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Dados inválidos", issues: error.issues }, { status: 400 });
  }
  if (error instanceof Error) {
    if (error.message.includes("Unique constraint")) return NextResponse.json({ error: "Identificador já está em uso" }, { status: 409 });
    return NextResponse.json({ error: error.message || fallback }, { status: 400 });
  }
  return NextResponse.json({ error: fallback }, { status: 500 });
}
