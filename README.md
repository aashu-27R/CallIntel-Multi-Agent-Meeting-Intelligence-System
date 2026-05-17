# CallIntel — Multi-Agent Meeting Intelligence System

Takes a sales call transcript, extracts buying signals and objections, scores deal health, and drafts a personalized follow-up email automatically.

Built with **Node.js + TypeScript + LangGraph.js + OpenAI GPT-4o**, with optional **Braintrust** tracing & evals.

---

## The four agents

| # | Agent | Input | Output |
|---|---|---|---|
| 1 | **Transcript Analyzer** | Raw transcript | Objections, buying signals, competitors, decision maker, next steps, sentiment |
| 2 | **Deal Health Scorer** | Signals from Agent 1 | Score 1-10, positive & negative factors, verdict |
| 3 | **Risk Flagger** | Signals + score | Ranked HIGH/MEDIUM/LOW risks + recommended action |
| 4 | **Follow Up Writer** | Everything above | Personalized follow-up email (subject + body) |

The agents are wired into a linear LangGraph: `START → 1 → 2 → 3 → 4 → END`. Each node returns a partial state update which LangGraph merges into the running `CallIntelState`.

---

## Folder structure

```
callIntel/
├── src/
│   ├── agents/
│   │   ├── transcriptAnalyzer.ts
│   │   ├── dealHealthScorer.ts
│   │   ├── riskFlagger.ts
│   │   └── followUpWriter.ts
│   ├── graph/
│   │   └── pipeline.ts
│   ├── data/
│   │   └── transcripts.ts
│   ├── eval/
│   │   └── braintrust.eval.ts
│   ├── braintrust.ts        # optional tracing wrapper
│   ├── format.ts            # pretty-printer for CLI output
│   ├── llm.ts               # OpenAI JSON-mode helper
│   ├── types.ts             # shared types for the graph state
│   └── index.ts             # CLI entry point
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

## Setup

```bash
cd callIntel
npm install
cp .env.example .env
# then edit .env and fill in OPENAI_API_KEY (BRAINTRUST_API_KEY is optional)
```

---

## Running the pipeline

```bash
# Run all 5 hardcoded transcripts end-to-end
npm run dev

# Run a single transcript by id
npm run dev -- --id CALL-002

# List available transcripts
npm run dev -- --list
```

You'll see each agent's output printed in order — extracted signals, deal-health score, risk report, and the drafted follow-up email — exactly matching the format in the project spec.

---

## Running the Braintrust eval

```bash
npm run eval
```

The eval harness runs the full pipeline on every hardcoded transcript and grades each run on three deterministic scorers:

- **signalsCompleteness** — did Agent 1 populate every required field?
- **healthScoreSanity** — does Agent 2's score fall in the expected range for each known-good / known-bad call?
- **emailGrounding** — does Agent 4's email actually reference real moments from the call (specific competitor names, agreed dates, etc.)?

Results are pushed to your Braintrust project so you can compare runs across prompt changes.

---

## Environment variables

| Var | Required | Purpose |
|---|---|---|
| `OPENAI_API_KEY` | yes | Auth for GPT-4o |
| `OPENAI_MODEL` | no | Override the default model (`gpt-4o`) |
| `BRAINTRUST_API_KEY` | no | Enables tracing + the `npm run eval` harness |
| `BRAINTRUST_PROJECT` | no | Braintrust project name (default `CallIntel`) |

If `BRAINTRUST_API_KEY` is missing, tracing silently no-ops and the CLI still works locally.

---

## Notes

- All OpenAI calls use `response_format: { type: "json_object" }` plus Zod validation, so a misbehaving model fails loudly rather than silently producing garbage downstream.
- Transcripts are hardcoded in `src/data/transcripts.ts`. To add your own, just append to that array — the pipeline and eval pick them up automatically.
- Temperatures: analyzer 0.1, scorer 0.2, risk 0.2, writer 0.5 — extraction stays deterministic, the email gets a little room to breathe.
