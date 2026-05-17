/**
 * Agent 3 — Risk Flagger
 *
 * Input : ExtractedSignals + DealHealth
 * Job   : enumerate the specific things that could kill the deal, ranked
 *         HIGH / MEDIUM / LOW, plus a one-line action recommendation.
 * Output: RiskReport
 */
import { z } from "zod";
import { callJson } from "../llm";
import type { CallIntelState, RiskReport } from "../types";

const RiskSchema = z.object({
  risks: z
    .array(
      z.object({
        severity: z.enum(["HIGH", "MEDIUM", "LOW"]),
        title: z.string(),
        reason: z.string(),
      })
    )
    .min(0)
    .max(6),
  action_needed: z.string(),
});

const SYSTEM = `You are a deal-risk analyst on a B2B sales team.
Given the extracted signals and deal-health score, identify the specific
risks that could cause the deal to fall through. Rank each risk HIGH,
MEDIUM, or LOW. Be concrete — reference the actual objection, competitor,
or missing decision-maker (not generic advice). Return strictly valid JSON.`;

function buildUserPrompt(state: CallIntelState): string {
  const t = state.transcript;
  const s = state.signals!;
  const h = state.health!;
  return `Identify the risks that could kill this deal.

Deal:
  company: ${t.company}
  stage: ${t.stage}
  deal_value: $${t.deal_value.toLocaleString()}

Signals:
${JSON.stringify(s, null, 2)}

Health:
${JSON.stringify(h, null, 2)}

Return JSON with:
- risks: array of { severity: "HIGH"|"MEDIUM"|"LOW", title: short label, reason: one-sentence explanation }
- action_needed: one sentence telling the rep what to do before the next interaction

Order risks by severity (HIGH first). If no real risks exist, return an empty array and a confirming action_needed string.`;
}

export async function riskFlagger(
  state: CallIntelState
): Promise<{ risks: RiskReport }> {
  const risks = await callJson({
    system: SYSTEM,
    user: buildUserPrompt(state),
    schema: RiskSchema,
    temperature: 0.2,
  });
  return { risks };
}
