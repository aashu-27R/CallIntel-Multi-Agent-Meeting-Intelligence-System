/**
 * LangGraph pipeline that wires the four CallIntel agents into a linear
 * graph:
 *
 *   START
 *     ↓
 *   transcriptAnalyzer   (Agent 1)
 *     ↓
 *   dealHealthScorer     (Agent 2)
 *     ↓
 *   riskFlagger          (Agent 3)
 *     ↓
 *   followUpWriter       (Agent 4)
 *     ↓
 *   END
 *
 * Each node returns a partial state update; LangGraph merges those into
 * the running CallIntelState object.
 */
import { StateGraph, START, END, Annotation } from "@langchain/langgraph";
import type { Transcript } from "../data/transcripts";
import type {
  ExtractedSignals,
  DealHealth,
  RiskReport,
  FollowUpEmail,
  CallIntelState,
} from "../types";

import { transcriptAnalyzer } from "../agents/transcriptAnalyzer";
import { dealHealthScorer } from "../agents/dealHealthScorer";
import { riskFlagger } from "../agents/riskFlagger";
import { followUpWriter } from "../agents/followUpWriter";

/**
 * LangGraph state annotation. Each channel's `reducer` says "if a node
 * returns a value for this key, replace whatever was there before".
 */
const StateAnnotation = Annotation.Root({
  transcript: Annotation<Transcript>({
    reducer: (_prev, next) => next,
  }),
  signals: Annotation<ExtractedSignals | undefined>({
    reducer: (_prev, next) => next,
    default: () => undefined,
  }),
  health: Annotation<DealHealth | undefined>({
    reducer: (_prev, next) => next,
    default: () => undefined,
  }),
  risks: Annotation<RiskReport | undefined>({
    reducer: (_prev, next) => next,
    default: () => undefined,
  }),
  email: Annotation<FollowUpEmail | undefined>({
    reducer: (_prev, next) => next,
    default: () => undefined,
  }),
});

export function buildPipeline() {
  const graph = new StateGraph(StateAnnotation)
    .addNode("transcriptAnalyzer", transcriptAnalyzer)
    .addNode("dealHealthScorer", dealHealthScorer)
    .addNode("riskFlagger", riskFlagger)
    .addNode("followUpWriter", followUpWriter)
    .addEdge(START, "transcriptAnalyzer")
    .addEdge("transcriptAnalyzer", "dealHealthScorer")
    .addEdge("dealHealthScorer", "riskFlagger")
    .addEdge("riskFlagger", "followUpWriter")
    .addEdge("followUpWriter", END);

  return graph.compile();
}

/** Convenience: run the whole pipeline on one transcript. */
export async function runPipeline(
  transcript: Transcript
): Promise<CallIntelState> {
  const app = buildPipeline();
  const result = await app.invoke({ transcript });
  return result as CallIntelState;
}
