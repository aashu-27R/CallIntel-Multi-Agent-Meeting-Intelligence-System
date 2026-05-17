/**
 * Agent 4 — Follow Up Writer
 *
 * Input : everything produced by agents 1-3
 * Job   : draft a personalised follow-up email referencing specific
 *         moments from the call (objections, competitor, agreed next step)
 * Output: FollowUpEmail { subject, body }
 */
import { z } from "zod";
import { callJson } from "../llm";
import type { CallIntelState, FollowUpEmail } from "../types";

const EmailSchema = z.object({
  subject: z.string().min(3),
  body: z.string().min(20),
});

const SYSTEM = `You are an account executive writing a follow-up email after a sales call.
Tone: warm, concise, professional, never salesy. Reference specific moments
from the call — the actual objection raised, the actual competitor named,
the actual next step agreed. Do not invent facts. Keep the body under 180 words.
Use "[Name]" as the placeholder for the contact's first name and "[Signature]"
as the placeholder for the rep's signature. Return strictly valid JSON.`;

function buildUserPrompt(state: CallIntelState): string {
  const t = state.transcript;
  const s = state.signals!;
  const h = state.health!;
  const r = state.risks!;
  return `Write a follow-up email for this call.

Deal:
  company: ${t.company}
  contact: ${t.contact}
  stage: ${t.stage}
  deal_value: $${t.deal_value.toLocaleString()}

Signals (from Agent 1):
${JSON.stringify(s, null, 2)}

Health (from Agent 2):
${JSON.stringify(h, null, 2)}

Risks (from Agent 3):
${JSON.stringify(r, null, 2)}

Return JSON:
- subject: short, specific, references the conversation (not generic)
- body: plain-text email. Start with "Hi [Name],". End with "[Signature]".
        Include 2-3 short paragraphs covering: (a) a warm opener referencing
        a real moment, (b) addressing the top objection / risk, (c) confirming
        the next step agreed in the call.`;
}

export async function followUpWriter(
  state: CallIntelState
): Promise<{ email: FollowUpEmail }> {
  const email = await callJson({
    system: SYSTEM,
    user: buildUserPrompt(state),
    schema: EmailSchema,
    temperature: 0.5,
  });
  return { email };
}
