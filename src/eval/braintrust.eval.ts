/**
 * Braintrust eval harness.
 *
 * Run:    npm run eval
 *
 * For each hardcoded transcript we run the full multi-agent pipeline and
 * grade the output on three deterministic heuristics:
 *   1. signalsCompleteness  — did Agent 1 extract every required field?
 *   2. healthScoreSanity    — does Agent 2's score align with known good/bad calls?
 *   3. emailGrounding       — does Agent 4's email reference real call details?
 *
 * These scores then get sent to Braintrust where they can be compared
 * across prompt changes.
 */
import "dotenv/config";
import { Eval } from "braintrust";
import { transcripts, type Transcript } from "../data/transcripts";
import { runPipeline } from "../graph/pipeline";
import type { CallIntelState } from "../types";

/* ────────────────────────────────────────────────────────────────────── *
 *  Expected ground truth per transcript (used for scoring sanity)
 * ────────────────────────────────────────────────────────────────────── */

interface GroundTruth {
  id: string;
  expectedScoreMin: number;
  expectedScoreMax: number;
  expectedCompetitor?: string;
  expectedDecisionMaker: boolean;
  mustMentionInEmail: string[]; // substrings the email body should contain
}

const GROUND_TRUTH: Record<string, GroundTruth> = {
  "CALL-001": {
    id: "CALL-001",
    expectedScoreMin: 5,
    expectedScoreMax: 8,
    expectedCompetitor: "Salesforce",
    expectedDecisionMaker: true,
    mustMentionInEmail: ["Tuesday"],
  },
  "CALL-002": {
    id: "CALL-002",
    expectedScoreMin: 8,
    expectedScoreMax: 10,
    expectedDecisionMaker: true,
    mustMentionInEmail: ["Friday"],
  },
  "CALL-003": {
    id: "CALL-003",
    expectedScoreMin: 1,
    expectedScoreMax: 5,
    expectedCompetitor: "HubSpot",
    expectedDecisionMaker: false,
    mustMentionInEmail: ["HubSpot"],
  },
  "CALL-004": {
    id: "CALL-004",
    expectedScoreMin: 6,
    expectedScoreMax: 9,
    expectedDecisionMaker: true,
    mustMentionInEmail: ["Q3"],
  },
  "CALL-005": {
    id: "CALL-005",
    expectedScoreMin: 8,
    expectedScoreMax: 10,
    expectedDecisionMaker: true,
    mustMentionInEmail: ["redline"],
  },
};

/* ────────────────────────────────────────────────────────────────────── *
 *  Scorers — each returns a 0..1 number
 * ────────────────────────────────────────────────────────────────────── */

function signalsCompleteness({ output }: { output: CallIntelState }): number {
  const s = output.signals;
  if (!s) return 0;
  let hits = 0;
  const checks = [
    Array.isArray(s.objections_raised),
    Array.isArray(s.buying_signals),
    Array.isArray(s.competitors_mentioned),
    typeof s.decision_maker_present === "boolean",
    typeof s.decision_maker_detail === "string" && s.decision_maker_detail.length > 0,
    Array.isArray(s.next_steps_agreed),
    typeof s.sentiment === "string",
  ];
  hits = checks.filter(Boolean).length;
  return hits / checks.length;
}

function healthScoreSanity({
  input,
  output,
}: {
  input: Transcript;
  output: CallIntelState;
}): number {
  const truth = GROUND_TRUTH[input.id];
  const h = output.health;
  if (!truth || !h) return 0;
  return h.score >= truth.expectedScoreMin && h.score <= truth.expectedScoreMax
    ? 1
    : 0;
}

function emailGrounding({
  input,
  output,
}: {
  input: Transcript;
  output: CallIntelState;
}): number {
  const truth = GROUND_TRUTH[input.id];
  const email = output.email;
  if (!truth || !email) return 0;
  const blob = `${email.subject}\n${email.body}`.toLowerCase();
  const hits = truth.mustMentionInEmail.filter((needle) =>
    blob.includes(needle.toLowerCase())
  ).length;
  return hits / truth.mustMentionInEmail.length;
}

/* ────────────────────────────────────────────────────────────────────── *
 *  Eval definition
 * ────────────────────────────────────────────────────────────────────── */

void Eval<Transcript, CallIntelState, Transcript>(
  process.env.BRAINTRUST_PROJECT || "CallIntel",
  {
    data: () =>
      transcripts.map((t) => ({
        input: t,
        expected: t,
        metadata: {
          company: t.company,
          stage: t.stage,
          deal_value: t.deal_value,
        },
      })),
    task: async (input) => runPipeline(input),
    scores: [signalsCompleteness, healthScoreSanity, emailGrounding],
  }
);
