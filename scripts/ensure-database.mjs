import { mkdir, open } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const databaseUrl = process.env.DATABASE_URL || "file:./dev.db";

if (databaseUrl.startsWith("file:")) {
  const fileName = databaseUrl.slice("file:".length).split("?")[0];
  // URLs SQLite relativas no schema Prisma são resolvidas a partir de /prisma.
  const absolutePath = resolve(process.cwd(), "prisma", fileName);
  await mkdir(dirname(absolutePath), { recursive: true });
  const database = await open(absolutePath, "a");
  await database.close();
}
