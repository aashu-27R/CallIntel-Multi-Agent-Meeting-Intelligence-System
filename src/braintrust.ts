/**
 * Optional Braintrust tracing wrapper.
 *
 * If BRAINTRUST_API_KEY is set, every pipeline run becomes a Braintrust
 * trace with inputs, outputs, and per-agent spans. If the key is missing
 * we no-op so the CLI still works locally without observability set up.
 */
import type { CallIntelState } from "./types";

type Logger = {
  log: (entry: Record<string, unknown>) => void;
  flush: () => Promise<void>;
} | null;

let _logger: Logger = null;
let _initialized = false;

async function getLogger(): Promise<Logger> {
  if (_initialized) return _logger;
  _initialized = true;

  if (!process.env.BRAINTRUST_API_KEY) {
    return null;
  }

  try {
    // Lazy-loaded so the dependency is optional at runtime.
    const bt = await import("braintrust");
    _logger = bt.initLogger({
      projectName: process.env.BRAINTRUST_PROJECT || "CallIntel",
      apiKey: process.env.BRAINTRUST_API_KEY,
    });
    return _logger;
  } catch (e) {
    // Braintrust not installed or failed to init — fall back silently.
    return null;
  }
}

export async function logRunToBraintrust(
  state: CallIntelState,
  durationMs: number
): Promise<void> {
  const logger = await getLogger();
  if (!logger) return;

  logger.log({
    input: {
      id: state.transcript.id,
      company: state.transcript.company,
      contact: state.transcript.contact,
      deal_value: state.transcript.deal_value,
      stage: state.transcript.stage,
      transcript: state.transcript.transcript,
    },
    output: {
      signals: state.signals,
      health: state.health,
      risks: state.risks,
      email: state.email,
    },
    metadata: {
      duration_ms: durationMs,
      model: process.env.OPENAI_MODEL || "gpt-4o",
    },
    scores: state.health
      ? { deal_health: state.health.score / 10 }
      : undefined,
  });
}

export async function flushBraintrust(): Promise<void> {
  if (_logger) await _logger.flush();
}
