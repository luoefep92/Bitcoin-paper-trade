import type { ZodType, ZodTypeDef } from "zod";

/**
 * Parses a JSON string against a zod schema, throwing a descriptive error
 * on failure. Used by AI adapters to validate model output before it flows
 * further into the pipeline.
 *
 * Constrained only on the schema's Output type (not Input) so fields with
 * `.default(...)` correctly infer as non-optional in the returned type.
 */
export function parseJsonAgainstSchema<T>(schema: ZodType<T, ZodTypeDef, any>, raw: string): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Failed to parse JSON from model output: ${(err as Error).message}\nRaw: ${raw.slice(0, 500)}`);
  }
  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`Model output failed schema validation: ${JSON.stringify(result.error.flatten())}`);
  }
  return result.data;
}

/** Strips markdown code fences some models wrap JSON in. */
export function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenceMatch ? fenceMatch[1]! : trimmed;
}
