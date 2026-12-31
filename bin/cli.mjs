#!/usr/bin/env node
import readline from "node:readline";
import { handleMcpRequest } from "../src/mcp.js";
import {
  SAMPLE_FOLDED_STACKS,
  auditFlamegraphStacks,
  calculatePerfTco,
  evaluateAmdahlClaim,
  getSampleAudit,
  scanLocalPerfWorkspace,
} from "../src/perfEngine.js";

const args = process.argv.slice(2);

function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith("--")) return args[idx + 1];
  return fallback;
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const reply = await handleMcpRequest(rpc);
      if (reply !== null) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (args.includes("--scan-dir")) {
  const dir = getArg("--scan-dir", ".");
  const res = scanLocalPerfWorkspace(dir);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--grade")) {
  const scenario = getArg("--scenario", "naive_ai_prompt_slop");
  const res = getSampleAudit(scenario);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--flame")) {
  const res = auditFlamegraphStacks({ foldedText: SAMPLE_FOLDED_STACKS });
  console.log(JSON.stringify(res, null, 2));
} else if (args.includes("--amdahl")) {
  const share = Number(getArg("--share", "4"));
  const claimed = Number(getArg("--claimed", "45"));
  const res = evaluateAmdahlClaim({ targetSharePct: share, claimedSpeedupPct: claimed });
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "IMPOSSIBLE" ? 2 : 0);
} else if (args.includes("--tco")) {
  const apm = Number(getArg("--apm", "1500"));
  console.log(JSON.stringify(calculatePerfTco({ apmMonthlyUsd: apm }), null, 2));
} else {
  console.log(
    JSON.stringify(
      {
        name: "perfguard-x402",
        usage: [
          "perfguard-x402 --stdio",
          "perfguard-x402 --scan-dir .",
          "perfguard-x402 --grade --scenario hallucinated_amdahl_output",
          "perfguard-x402 --flame",
          "perfguard-x402 --amdahl --share 4 --claimed 45",
          "perfguard-x402 --tco --apm 1500",
        ],
      },
      null,
      2
    )
  );
}
