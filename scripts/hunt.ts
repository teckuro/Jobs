#!/usr/bin/env npx tsx
/**
 * CLI: run one autonomous hunt cycle.
 * Usage: npm run hunt
 */
import { runHuntCycle } from "../src/lib/agent/orchestrator";
import { ensureCandidate } from "../src/lib/db/repository";
import { closeDb } from "../src/lib/db/client";

async function main() {
  ensureCandidate();
  const result = await runHuntCycle();
  console.log(JSON.stringify(result, null, 2));
  closeDb();
}

main().catch((err) => {
  console.error(err);
  closeDb();
  process.exit(1);
});
