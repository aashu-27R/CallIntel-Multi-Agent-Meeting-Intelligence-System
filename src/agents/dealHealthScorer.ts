/**
 * Agent 2 — Deal Health Scorer
 *
 * Input : ExtractedSignals from Agent 1 + deal metadata
 * Job   : produce a 1-10 score with positive / negative factors and a verdict
 * Output: DealHealth
 */
import { z } from "zod";
import { callJson } from "../llm";
import type { CallIntelState, DealHealth } from "../types";

const HealthSchema = z.object({
  score: z.number().int().min(1).max(10),
  positive_factors: z.array(z.string()),
  negative_factors: z.array(z.string()),
  verdict: z.string(),
});

const SYSTEM = `You are a sales pipeline analyst grading deal health.
You score deals 1 (dead) to 10 (sure-thing close) based on the signals provided.
Use this rubric:
  9-10  Multiple strong buying signals, no active competitor, decision maker engaged
  7-8   Healthy but with one solvable risk (e.g. pricing, competitor present)
  5-6   Mixed — real interest but meaningful blockers
  3-4   Weak — losing to competitor, no budget, or no champion
  1-2   Cold / lost
Return strictly valid JSON.`;

function buildUserPrompt(state: CallIntelState): string {
  const t = state.transcript;
  const s = state.signals!;
  return `Score the deal health based on these extracted signals.

Deal:
  company: ${t.company}
  contact: ${t.contact}
  stage: ${t.stage}
  deal_value: $${t.deal_value.toLocaleString()}

Signals:
${JSON.stringify(s, null, 2)}

Return JSON with:
- score: integer 1-10
- positive_factors: string[]  (concrete things from the signals working in our favor)
- negative_factors: string[]  (concrete blockers from the signals)
- verdict: one sentence summarising deal status and what's needed next`;
}

export async function dealHealthScorer(
  state: CallIntelState
): Promise<{ health: DealHealth }> {
  const health = await callJson({
    system: SYSTEM,
    user: buildUserPrompt(state),
    schema: HealthSchema,
    temperature: 0.2,
  });
  return { health };
}
