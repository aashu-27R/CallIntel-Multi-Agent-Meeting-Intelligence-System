/**
 * Pretty-printer for a completed CallIntelState. Used by the CLI so the
 * terminal output mirrors the spec exactly.
 */
import type { CallIntelState } from "./types";

const SEP = "─".repeat(72);

function bullet(items: string[] | undefined, fallback = "(none)"): string {
  if (!items || items.length === 0) return `  ${fallback}`;
  return items.map((i) => `  • ${i}`).join("\n");
}

export function formatRun(state: CallIntelState): string {
  const t = state.transcript;
  const s = state.signals;
  const h = state.health;
  const r = state.risks;
  const e = state.email;

  const lines: string[] = [];
  lines.push(SEP);
  lines.push(
    `📞  ${t.id}  ·  ${t.company}  ·  ${t.contact}  ·  $${t.deal_value.toLocaleString()}  ·  ${t.stage}`
  );
  lines.push(SEP);

  if (s) {
    lines.push("");
    lines.push("🧠  Agent 1 — Transcript Analyzer");
    lines.push(`  Objections raised:`);
    lines.push(bullet(s.objections_raised));
    lines.push(`  Buying signals:`);
    lines.push(bullet(s.buying_signals));
    lines.push(
      `  Competitor mentioned: ${
        s.competitors_mentioned.length ? s.competitors_mentioned.join(", ") : "None"
      }`
    );
    lines.push(
      `  Decision maker present: ${s.decision_maker_present ? "Yes" : "No"} — ${s.decision_maker_detail}`
    );
    lines.push(`  Next steps agreed:`);
    lines.push(bullet(s.next_steps_agreed));
    lines.push(`  Sentiment: ${s.sentiment}`);
  }

  if (h) {
    lines.push("");
    lines.push("📊  Agent 2 — Deal Health Scorer");
    lines.push(`  Score: ${h.score}/10`);
    lines.push(`  Positive:`);
    lines.push(bullet(h.positive_factors));
    lines.push(`  Negative:`);
    lines.push(bullet(h.negative_factors));
    lines.push(`  Verdict: ${h.verdict}`);
  }

  if (r) {
    lines.push("");
    lines.push("🚨  Agent 3 — Risk Flagger");
    if (r.risks.length === 0) {
      lines.push("  (no material risks detected)");
    } else {
      r.risks.forEach((risk, i) => {
        lines.push(`  Risk ${i + 1} — ${risk.severity}: ${risk.title}`);
        lines.push(`     ${risk.reason}`);
      });
    }
    lines.push(`  Action needed: ${r.action_needed}`);
  }

  if (e) {
    lines.push("");
    lines.push("✉️   Agent 4 — Follow Up Writer");
    lines.push(`  Subject: ${e.subject}`);
    lines.push("");
    e.body.split("\n").forEach((ln) => lines.push(`  ${ln}`));
  }

  lines.push("");
  lines.push(SEP);
  return lines.join("\n");
}
