import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  SAMPLE_FOLDED_STACKS,
  SAMPLE_GREGG_PROMPT,
  SAMPLE_HALLUCINATED_PROMPT,
  SAMPLE_NAIVE_PROMPT,
  auditFlamegraphStacks,
  auditPerformancePrompt,
  evaluateAmdahlClaim,
  scanLocalPerfWorkspace,
} from "../src/perfEngine.js";
import { routeRequest } from "../src/router.js";
import {
  buildZipBuffer,
  evaluateTransferReceipt,
  signKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS } from "../src/config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

async function requestLocal(method, reqPath, { body = null, headers = {} } = {}) {
  const server = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}${reqPath}`, {
      method,
      headers: body ? { "content-type": "application/json", ...headers } : headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, text };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("1. Prompt Grader blocks naive & hallucinated prompts and passes Gregg prompt", () => {
  const naive = auditPerformancePrompt({ prompt: SAMPLE_NAIVE_PROMPT });
  assert.equal(naive.verdict, "BLOCK");
  assert.ok(naive.score < 55);

  const hall = auditPerformancePrompt({ prompt: SAMPLE_HALLUCINATED_PROMPT });
  assert.equal(hall.verdict, "BLOCK");
  assert.ok(hall.findings.some((f) => f.ruleId === "PRF-08"));

  const gregg = auditPerformancePrompt({ prompt: SAMPLE_GREGG_PROMPT });
  assert.equal(gregg.verdict, "PASS");
  assert.ok(gregg.score >= 90);
});

test("2. Flamegraph auditor classifies lock, GC, syscall, and Amdahl ceilings", () => {
  const out = auditFlamegraphStacks({ foldedText: SAMPLE_FOLDED_STACKS });
  assert.equal(out.ok, true);
  assert.equal(out.totalSamples, 10000);
  assert.equal(out.buckets.lock_contention, 34);
  assert.equal(out.buckets.gc_alloc, 19);
  assert.equal(out.hotpaths[0].frame, "futex_wait");
});

test("3. Amdahl evaluator catches impossible speedup claims", () => {
  const bad = evaluateAmdahlClaim({ targetSharePct: 4, claimedSpeedupPct: 45 });
  assert.equal(bad.verdict, "IMPOSSIBLE");
  assert.equal(bad.amdahlMaxReductionPct, 4);

  const ok = evaluateAmdahlClaim({ targetSharePct: 34, claimedSpeedupPct: 25 });
  assert.equal(ok.verdict, "PLAUSIBLE");
});

test("4. HTTP router serves 200 HTML/discovery/guides and 402 x402 endpoints", async () => {
  const home = await requestLocal("GET", "/");
  assert.equal(home.status, 200);
  assert.ok(home.text.includes("dashboard.psyverse.fun/tracker.js"));

  const health = await requestLocal("GET", "/api/health");
  assert.equal(health.status, 200);
  assert.equal(JSON.parse(health.text).mcpTools, 4);

  for (const ep of ["/api/perf/grade", "/api/perf/flamegraph", "/api/perf/amdahl"]) {
    const r = await requestLocal("POST", ep, { body: {} });
    assert.equal(r.status, 402);
    assert.ok(r.headers.get("payment-required"));
  }
  const fix = await requestLocal("GET", "/api/perf/fixtures");
  assert.equal(fix.status, 402);
});

test("5. MCP Streamable HTTP tools/list has 4 read-only annotated tools", async () => {
  const res = await requestLocal("POST", "/mcp", {
    body: { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} },
  });
  assert.equal(res.status, 200);
  const tools = JSON.parse(res.text).result.tools;
  assert.equal(tools.length, 4);
  for (const t of tools) {
    assert.equal(t.annotations.readOnlyHint, true);
    assert.equal(t.inputSchema.additionalProperties, false);
  }
});

test("6. ZIP builder, HMAC kit token, and Arbitrum USDT receipt verifier", () => {
  const zip = buildZipBuffer();
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  const tok = signKitToken({ txHash: "0x" + "a".repeat(64), chain: "arbitrum", symbol: "USDT", amountUsd: 19 });
  assert.equal(verifyKitToken(tok).valid, true);

  const paddedTo = `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`;
  const receipt = {
    status: "0x1",
    logs: [
      {
        address: EVM_PAYMENT_CHAINS.arbitrum.tokens.USDT,
        topics: ["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef", "0x0", paddedTo],
        data: "0x" + (19_000_000n).toString(16),
      },
    ],
  };
  const check = evaluateTransferReceipt(receipt, EVM_PAYMENT_CHAINS.arbitrum, 19);
  assert.equal(check.verified, true);
  assert.equal(check.symbol, "USDT");
});

test("7. CLI --stdio and --scan-dir work offline", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "perfguard-"));
  fs.writeFileSync(path.join(tmp, "PERF_PROMPT.md"), SAMPLE_HALLUCINATED_PROMPT);
  const scan = scanLocalPerfWorkspace(tmp);
  assert.equal(scan.verdict, "BLOCK");
  fs.rmSync(tmp, { recursive: true, force: true });

  const cli = spawnSync(
    process.execPath,
    [path.join(PROJECT_ROOT, "bin/cli.mjs"), "--stdio"],
    {
      input: `${JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list", params: {} })}\n`,
      encoding: "utf8",
    }
  );
  assert.equal(cli.status, 0);
  assert.equal(JSON.parse(cli.stdout.trim()).result.tools.length, 4);
});
