import { z } from "zod";
import type { RawFinding } from "./types.js";

export const rawFindingSchema = z.object({
  id: z.string().min(1),
  entity: z.string(),
  type: z.string(),
  sourceUrl: z.string(),
  caseId: z.union([z.string(), z.array(z.string()), z.null()]),
  observedAt: z.union([z.string().min(1), z.number().finite()]),
  notes: z.string().nullable().optional(),
});

export const findingsFileSchema = z.object({
  _meta: z
    .object({
      description: z.string().optional(),
      generatedWithSeed: z.number().optional(),
      count: z.number().int().nonnegative().optional(),
    })
    .passthrough()
    .optional(),
  findings: z.array(rawFindingSchema).min(1),
});

export type FindingsFile = z.infer<typeof findingsFileSchema>;

export function parseFindingsFile(data: unknown): FindingsFile {
  return findingsFileSchema.parse(data);
}

export function toRawFinding(parsed: z.infer<typeof rawFindingSchema>): RawFinding {
  const raw: RawFinding = {
    id: parsed.id,
    entity: parsed.entity,
    type: parsed.type,
    sourceUrl: parsed.sourceUrl,
    caseId: parsed.caseId,
    observedAt: parsed.observedAt,
  };
  if ("notes" in parsed) {
    raw.notes = parsed.notes ?? null;
  }
  return raw;
}
