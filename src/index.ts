/**
 * CallIntel CLI entry point.
 *
 * Usage:
 *   npm run dev                 # run the pipeline on all 5 transcripts
 *   npm run dev -- --id CALL-002    # run on a single transcript
 *   npm run dev -- --list           # list available transcripts
 */
import "dotenv/config";
import { transcripts, getTranscriptById, type Transcript } from "./data/transcripts";
import { runPipeline } from "./graph/pipeline";
import { formatRun } from "./format";
import { flushBraintrust, logRunToBraintrust } from "./braintrust";

function parseArgs(argv: string[]): { id?: string; list?: boolean } {
  const out: { id?: string; list?: boolean } = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--id" && argv[i + 1]) {
      out.id = argv[i + 1];
      i++;
    } else if (a === "--list") {
      out.list = true;
    }
  }
  return out;
}

function listTranscripts(): void {
  console.log("\nAvailable transcripts:\n");
  transcripts.forEach((t) => {
    console.log(
      `  ${t.id}   ${t.company.padEnd(10)}  ${t.contact.padEnd(20)}  $${t.deal_value
        .toLocaleString()
        .padStart(8)}  (${t.stage})`
    );
  });
  console.log("");
}

async function runOne(transcript: Transcript): Promise<void> {
  const t0 = Date.now();
  console.log(`\n▶  Running pipeline on ${transcript.id} (${transcript.company})...`);
  const state = await runPipeline(transcript);
  const durationMs = Date.now() - t0;
  console.log(formatRun(state));
  console.log(`⏱   completed in ${(durationMs / 1000).toFixed(1)}s`);
  await logRunToBraintrust(state, durationMs);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  if (args.list) {
    listTranscripts();
    return;
  }

  if (args.id) {
    const t = getTranscriptById(args.id);
    if (!t) {
      console.error(`No transcript with id "${args.id}". Try --list.`);
      process.exit(1);
    }
    await runOne(t);
  } else {
    for (const t of transcripts) {
      await runOne(t);
    }
  }

  await flushBraintrust();
}

main().catch((err) => {
  console.error("\n❌  Pipeline failed:");
  console.error(err);
  process.exit(1);
});
