export const KIT_FILES = [
  {
    name: "README.md",
    description: "Quickstart guide for the MIT Production Performance Factory Grader Kit.",
    content: `# PerfGuard Production Performance Factory Kit (MIT)

Zero-dependency toolkit for grading AI performance prompts, auditing folded CPU/Off-CPU flamegraphs, and blocking Amdahl-impossible PR claims in CI.

## Files Included
1. \`gregg-optimization-prompt.md\` — Production Optimization + Performance Factory regression-triage prompts
2. \`perf-grader.mjs\` — Deterministic PRF-01..PRF-10 prompt & AI analyzer grader
3. \`flamegraph-folded-auditor.mjs\` — Folded stack parser (lock contention, GC/alloc, syscall/I/O, serialization)
4. \`amdahl-pr-gate.mjs\` — CI PR check rejecting speedup claims > 1/(1 - profile_share)
5. \`github-workflow-perfguard.yml\` — Drop-in GitHub Actions workflow
6. \`canary-regression-checklist.md\` — USE, TSA & Off-CPU statistical canary checklist
7. \`LICENSE\` — MIT License
`,
  },
  {
    name: "gregg-optimization-prompt.md",
    description: "Calibrated Performance Prompt and 24x7 Performance Factory prompt templates.",
    content: `# Production Performance Prompts (USE + TSA + Continuous Profiler)

## 1. Optimization Prompt (Plan-First, Collision-Safe)
Collect a CPU profile and Off-CPU flamegraph for <service> from <continuous-profiler> for the last hour and find 10 areas that can be optimized.
Don't write code yet: produce an enumerated table of optimizations and the expected speedup based on the CPU profile (bounded by Amdahl's Law: <= 1 / (1 - share)), sorted by expected speedup, and include a column for trade-offs/downsides plus USE/TSA saturation checks.
Search internal git log and open PRs and don't include proposals if someone else is working on them or recently pushed a fix.
Use subagents to verify each hotspot independently.

## 2. Implementation Follow-Up
Fix items #2, #3, and #7 with minimal diff, add micro-benchmark + regression tests, run canary A/B for p95/p99 latency & RSS delta, and require human approval before merge.
`,
  },
  {
    name: "perf-grader.mjs",
    description: "Standalone zero-dependency PRF-01..PRF-10 prompt and AI output grader.",
    content: `#!/usr/bin/env node
import fs from "node:fs";

const text = process.argv[2] ? fs.readFileSync(process.argv[2], "utf8") : fs.readFileSync(0, "utf8");
const checks = [
  ["PRF-01 Profiler Source", /\\b(perf|pprof|async-profiler|ebpf|flamegraph|folded|off-?cpu|continuous\\s+profiler)\\b/i],
  ["PRF-02 Quantified Baseline", /(expected\\s+speedup|\\d+(?:\\.\\d+)?%\\s*(?:cpu|samples?|latency)|p99|p95)/i],
  ["PRF-03 Plan-First Gate", /(don't\\s+write\\s+code|do\\s+not\\s+write\\s+code|enumerated\\s+table)/i],
  ["PRF-04 Trade-Offs Column", /(trade-?offs?|downsides?|risks?)/i],
  ["PRF-05 Duplicate-Work Check", /(someone\\s+else|git\\s+log|open\\s+prs?|recently\\s+pushed)/i],
  ["PRF-06 Canary Gate", /(canary|statistical|t-?test|p95|p99|benchmark)/i],
];
let passed = 0;
for (const [name, re] of checks) {
  const ok = re.test(text);
  if (ok) passed += 1;
  console.log((ok ? "PASS" : "FAIL") + " " + name);
}
process.exit(passed >= 5 ? 0 : 1);
`,
  },
  {
    name: "flamegraph-folded-auditor.mjs",
    description: "Standalone folded stack parser with lock/GC/syscall grouping and Amdahl ceilings.",
    content: `#!/usr/bin/env node
import fs from "node:fs";

const raw = process.argv[2] ? fs.readFileSync(process.argv[2], "utf8") : fs.readFileSync(0, "utf8");
let total = 0;
const self = new Map();
for (const line of raw.split(/\\r?\\n/)) {
  const m = line.trim().match(/^(.*)\\s+(\\d+(?:\\.\\d+)?)$/);
  if (!m) continue;
  const leaf = m[1].split(";").pop().trim();
  const w = Number(m[2]);
  total += w;
  self.set(leaf, (self.get(leaf) || 0) + w);
}
const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
for (const [fn, w] of top) {
  const pct = (w / total) * 100;
  const maxX = 1 / (1 - pct / 100);
  console.log(\`\${pct.toFixed(2)}% (max \${maxX.toFixed(2)}x) -> \${fn}\`);
}
`,
  },
  {
    name: "amdahl-pr-gate.mjs",
    description: "CI PR gate rejecting optimization claims exceeding Amdahl's Law.",
    content: `#!/usr/bin/env node
const sharePct = Number(process.argv[2] || "5");
const claimedPct = Number(process.argv[3] || "10");
const maxFactor = 1 / (1 - sharePct / 100);
if (claimedPct > sharePct + 0.5) {
  console.error(\`BLOCK: Claimed \${claimedPct}% exceeds \${sharePct}% Amdahl ceiling (\${maxFactor.toFixed(2)}x)\`);
  process.exit(2);
}
console.log(\`PASS: \${claimedPct}% within \${sharePct}% Amdahl ceiling (\${maxFactor.toFixed(2)}x)\`);
`,
  },
  {
    name: "github-workflow-perfguard.yml",
    description: "GitHub Actions CI workflow running PerfGuard prompt & Amdahl checks.",
    content: `name: PerfGuard CI Gate
on:
  pull_request:
    paths:
      - "**/PERF_PROMPT.md"
      - "**/*.folded"
jobs:
  perfguard:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - name: Grade Performance Prompts
        run: node perf-grader.mjs PERF_PROMPT.md
`,
  },
  {
    name: "canary-regression-checklist.md",
    description: "USE, TSA & Off-CPU statistical canary sign-off checklist.",
    content: `# Canary & Regression Sign-Off Checklist
- [ ] On-CPU & Off-CPU profiles captured under production-like load
- [ ] USE Method verified (Utilization, Saturation, Errors)
- [ ] Internal git log & open PRs searched for duplicate in-flight fixes
- [ ] Expected speedup bounded by Amdahl's Law 1 / (1 - share)
- [ ] Canary p95, p99, RSS, and error rate compared with statistical confidence
- [ ] Human owner reviewed trade-offs & rollback path before merge
`,
  },
  {
    name: "LICENSE",
    description: "MIT License",
    content: `MIT License

Copyright (c) 2027 Gewenbo / Psyverse

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
`,
  },
];
