/**
 * Thin wrapper around the OpenAI Chat Completions API that:
 *   1. Reads the model + key from env
 *   2. Forces JSON-mode responses for the structured agents
 *   3. Parses + validates the JSON with Zod
 *
 * Keeping this in one place means every agent stays small and focused
 * on its prompt rather than transport / parsing concerns.
 */
import OpenAI from "openai";
import { z, ZodTypeAny } from "zod";

const MODEL = process.env.OPENAI_MODEL || "gpt-4o";

let _client: OpenAI | null = null;
function client(): OpenAI {
  if (!_client) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error(
        "OPENAI_API_KEY is not set. Copy .env.example to .env and fill it in."
      );
    }
    _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return _client;
}

export interface CallJsonOptions<T extends ZodTypeAny> {
  system: string;
  user: string;
  schema: T;
  temperature?: number;
}

/**
 * Call the LLM and parse the returned JSON against a Zod schema.
 * Throws a helpful error if validation fails.
 */
export async function callJson<T extends ZodTypeAny>(
  opts: CallJsonOptions<T>
): Promise<z.infer<T>> {
  const { system, user, schema, temperature = 0.2 } = opts;

  const resp = await client().chat.completions.create({
    model: MODEL,
    temperature,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });

  const raw = resp.choices[0]?.message?.content ?? "{}";
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    throw new Error(`LLM did not return valid JSON. Raw: ${raw}`);
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `LLM JSON failed schema validation: ${result.error.message}\nRaw: ${raw}`
    );
  }
  return result.data;
}

/** Plain-text call — used by the Follow-Up Writer for the email body. */
export async function callText(opts: {
  system: string;
  user: string;
  temperature?: number;
}): Promise<string> {
  const { system, user, temperature = 0.4 } = opts;
  const resp = await client().chat.completions.create({
    model: MODEL,
    temperature,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  return resp.choices[0]?.message?.content?.trim() ?? "";
}
