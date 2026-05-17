/**
 * Shared types used across the CallIntel pipeline.
 * Each agent reads / writes one slice of this state object.
 */
import type { Transcript } from "./data/transcripts";

export type Sentiment =
  | "Very Positive"
  | "Cautiously Positive"
  | "Neutral"
  | "Cautiously Negative"
  | "Very Negative";

/** Output of Agent 1 — Transcript Analyzer */
export interface ExtractedSignals {
  objections_raised: string[];
  buying_signals: string[];
  competitors_mentioned: string[];
  decision_maker_present: boolean;
  decision_maker_detail: string;
  next_steps_agreed: string[];
  sentiment: Sentiment;
}

/** Output of Agent 2 — Deal Health Scorer */
export interface DealHealth {
  score: number; // 1-10
  positive_factors: string[];
  negative_factors: string[];
  verdict: string;
}

export type RiskSeverity = "HIGH" | "MEDIUM" | "LOW";

export interface Risk {
  severity: RiskSeverity;
  title: string;
  reason: string;
}

/** Output of Agent 3 — Risk Flagger */
export interface RiskReport {
  risks: Risk[];
  action_needed: string;
}

/** Output of Agent 4 — Follow Up Writer */
export interface FollowUpEmail {
  subject: string;
  body: string;
}

/** Full graph state — populated incrementally by each agent. */
export interface CallIntelState {
  transcript: Transcript;
  signals?: ExtractedSignals;
  health?: DealHealth;
  risks?: RiskReport;
  email?: FollowUpEmail;
}
