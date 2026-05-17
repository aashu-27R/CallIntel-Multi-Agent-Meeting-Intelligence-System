/**
 * Agent 1 — Transcript Analyzer
 *
 * Input : raw sales-call transcript
 * Job   : pull out objections, buying signals, competitors, decision-maker
 *         presence, next steps, and overall sentiment
 * Output: ExtractedSignals (structured JSON)
 */
import { z } from "zod";
import { callJson } from "../llm";
import type { CallIntelState, ExtractedSignals } from "../types";

const SignalsSchema = z.object({
  objections_raised: z.array(z.string()),
  buying_signals: z.array(z.string()),
  competitors_mentioned: z.array(z.string()),
  decision_maker_present: z.boolean(),
  decision_maker_detail: z.string(),
  next_steps_agreed: z.array(z.string()),
  sentiment: z.enum([
    "Very Positive",
    "Cautiously Positive",
    "Neutral",
    "Cautiously Negative",
    "Very Negative",
  ]),
});

const SYSTEM = `You are a senior B2B sales analyst.
Your job is to read a sales-call transcript and extract structured intelligence.
Be precise: only list items that are actually present in the transcript.
Return strictly valid JSON matching the requested schema. Do not invent details.`;

function buildUserPrompt(state: CallIntelState): string {
  const t = state.transcript;
  return `Analyze the following sales call and return JSON with these keys:
- objections_raised: string[]  (concerns or pushback raised by the prospect)
- buying_signals: string[]     (positive indicators: budget, champion, urgency, etc.)
- competitors_mentioned: string[]
- decision_maker_present: boolean
- decision_maker_detail: string  (one short sentence explaining who & why)
- next_steps_agreed: string[]
- sentiment: one of "Very Positive" | "Cautiously Positive" | "Neutral" | "Cautiously Negative" | "Very Negative"

Call metadata:
  id: ${t.id}
  company: ${t.company}
  contact: ${t.contact}
  deal_value: $${t.deal_value.toLocaleString()}
  stage: ${t.stage}

Transcript:
"""
${t.transcript.trim()}
"""`;
}

export async function transcriptAnalyzer(
  state: CallIntelState
): Promise<{ signals: ExtractedSignals }> {
  const signals = await callJson({
    system: SYSTEM,
    user: buildUserPrompt(state),
    schema: SignalsSchema,
    temperature: 0.1,
  });
  return { signals };
}
