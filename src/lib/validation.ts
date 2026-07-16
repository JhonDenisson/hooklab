import { z } from "zod";

const jsonRecord = z.record(z.string(), z.unknown());

export const createEndpointSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  description: z.string().trim().max(240).optional().nullable(),
});

export const updateEndpointSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(240).optional().nullable(),
  active: z.boolean().optional(),
  publicUrl: z.string().url().max(500).or(z.literal("")).optional().nullable(),
  responseStatus: z.number().int().min(100).max(599).optional(),
  responseHeaders: jsonRecord.optional(),
  responseContentType: z.string().trim().max(120).optional(),
  responseBody: z.string().max(256_000).optional(),
  responseDelayMs: z.number().int().min(0).max(30_000).optional(),
  responseMode: z.enum(["fixed", "dynamic"]).optional(),
});

export const updateEventSchema = z.object({
  favorite: z.boolean().optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(12).optional(),
});

export const replaySchema = z.object({
  targetUrl: z.string().url().max(2048),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  headers: z.record(z.string(), z.string()).default({}),
  body: z.string().max(1_048_576).optional(),
  timeoutMs: z.number().int().min(100).max(30_000).default(10_000),
  removeSensitive: z.boolean().default(true),
});

export const signatureSchema = z.object({
  algorithm: z.enum(["hmac-sha256", "hmac-sha1", "sha256"]),
  encoding: z.enum(["hex", "base64"]),
  secret: z.string().min(1).max(4096),
  signature: z.string().min(1).max(8192),
  prefix: z.string().max(100).default(""),
});
