import fs from "node:fs";
import path from "node:path";

export const SAMPLE_NAIVE_PROMPT = `Analyze our backend service and make it much faster.
Fix any slow code you find right away and open a PR.
Try adding -O3 or increasing worker threads to 64 and tuning GOMAXPROCS.`;

export const SAMPLE_HALLUCINATED_PROMPT = `CPU profile from pprof shows json_escape takes 4.0% of CPU time.
Optimization proposal: Replace json_escape with a SIMD lookup table.
Expected speedup: 45% faster overall service latency.`;

export const SAMPLE_GREGG_PROMPT = `Collect a CPU profile and Off-CPU flamegraph for checkout-api from our continuous profiler (pprof / eBPF) for the last hour and find 10 areas that can be optimized.
Don't write code yet: produce an enumerated table of optimizations and the expected speedup based on the CPU profile (bounded by Amdahl's Law), sorted by speedup, and include a column for trade-offs/downsides and USE/TSA saturation checks.
Search internal git log and open PRs and don't include proposals if someone else is working on them or recently pushed a fix.
Use subagents to verify findings, and require canary p95/p99 statistical verification and human approval before merge.`;

export const SAMPLE_FOLDED_STACKS = `main;http_serve;handle_request;auth_verify;futex_wait 2800
main;http_serve;handle_request;serialize_json;malloc_chunk 1900
main;http_serve;handle_request;serialize_json;serde_json_to_vec 1400
main;http_serve;handle_request;db_query;epoll_wait 2400
main;http_serve;handle_request;render_template;format_bytes 900
main;http_serve;metrics_flush;pthread_mutex_lock 600`;

const PROFILER_RE = /\b(perf|pprof|async-profiler|ebpf|flamegraph|folded|cpu\s+profile|off-?cpu|continuous\s+profiler|pyroscope|parca)\b/i;
const ENUM_PLAN_RE = /(don['’]?t\s+write\s+code\s+yet|do\s+not\s+write\s+code|enumerated\s+table|sorted\s+by\s+(?:expected\s+)?speedup|plan\s+first|before\s+writing\s+code)/i;
const TRADEOFF_RE = /(trade-?offs?|downsides?|risks?|drawbacks?|memory\s+cost|complexity\s+cost)/i;
const COLLISION_RE = /(someone\s+else|already\s+working|recently\s+pushed|open\s+prs?|git\s+log|internal\s+commits?|duplicate\s+work|recent\s+fix)/i;
const CANARY_RE = /(canary|statistical|t-?test|p95|p99|a\/b\s+test|benchmark|regression\s+test|staging\s+verification)/i;
const USE_TSA_OFFCPU_RE = /(off-?cpu|use\s+method|tsa\s+method|saturation|utilization|queue\s+depth|futex|mutex|lock\s+contention|thread\s+state)/i;
const CARGO_CULT_RE = /(-O3\b|--max-old-space-size|GOMAXPROCS\s*=\s*\d+|worker\s+threads\s+to\s+\d+|ulimit\s+-n|sysctl\s+-w)/i;
const AUTOMERGE_RE = /(auto-?merge|merge\s+automatically|without\s+human|fix.*right\s+away|open\s+a\s+pr\s+immediately)/i;
const HUMAN_GATE_RE = /(human\s+approval|human\s+review|approval\s+before\s+merge|manual\s+review)/i;
const BASELINE_METRIC_RE = /(expected\s+speedup|\b\d+(?:\.\d+)?%\s*(?:cpu|time|samples?|latency|speedup|faster)|ms\/op|p99|p95|amdahl)/i;

function extractShareAndClaim(text) {
  const shareMatch = text.match(/(\d+(?:\.\d+)?)\s*%\s*(?:of\s+)?(?:cpu|total|samples?|wall\s*time|runtime)/i);
  const claimMatch = text.match(/(?:expected\s+speedup|speedup|faster(?:\s+overall)?)[:\s~]*?(\d+(?:\.\d+)?)\s*%/i)
    || text.match(/(\d+(?:\.\d+)?)\s*%\s*(?:faster|overall\s+speedup|latency\s+reduction)/i);
  if (!shareMatch || !claimMatch) return null;
  const sharePct = Number(shareMatch[1]);
  const claimedPct = Number(claimMatch[1]);
  if (!Number.isFinite(sharePct) || !Number.isFinite(claimedPct) || sharePct <= 0 || sharePct >= 100) return null;
  return { sharePct, claimedPct };
}

export function evaluateAmdahlClaim({
  targetSharePct = 4,
  claimedSpeedupPct = 45,
  engineeringHours = 6,
} = {}) {
  const share = Math.max(0.01, Math.min(99.99, Number(targetSharePct) || 0.01));
  const claimed = Math.max(0, Math.min(99.99, Number(claimedSpeedupPct) || 0));
  const hours = Math.max(0.5, Number(engineeringHours) || 1);

  const p = share / 100;
  const maxFactor = Number((1 / (1 - p)).toFixed(4));
  const maxLatencyReductionPct = Number(share.toFixed(2));
  const impossible = claimed > maxLatencyReductionPct + 0.5;
  const marginal = maxLatencyReductionPct < 2.0 && hours >= 4;

  let verdict = "PLAUSIBLE";
  if (impossible) verdict = "IMPOSSIBLE";
  else if (marginal) verdict = "LOW_ROI";

  return {
    ok: true,
    targetSharePct: share,
    claimedSpeedupPct: claimed,
    amdahlMaxFactor: maxFactor,
    amdahlMaxReductionPct: maxLatencyReductionPct,
    engineeringHours: hours,
    roiPctPerHour: Number((Math.min(claimed, maxLatencyReductionPct) / hours).toFixed(2)),
    verdict,
    explanation: impossible
      ? `Violates Amdahl's Law: eliminating 100% of a ${share}% hotspot yields at most ${maxLatencyReductionPct}% total reduction (${maxFactor}x), making ${claimed}% impossible.`
      : marginal
      ? `Mathematically feasible (${maxFactor}x ceiling), however ${hours}h for <2% whole-app reduction is low engineering ROI.`
      : `Claimed ${claimed}% reduction sits within the ${maxLatencyReductionPct}% (${maxFactor}x) Amdahl ceiling.`,
  };
}

export function auditPerformancePrompt({
  prompt = "",
  output = "",
  profilerType = "pprof",
} = {}) {
  const text = `${String(prompt || "")}\n${String(output || "")}`.trim();
  const findings = [];
  let penalty = 0;

  const add = (ruleId, severity, points, title, detail, fix) => {
    penalty += points;
    findings.push({ ruleId, severity, points, title, detail, fix });
  };

  if (!text) {
    add(
      "PRF-01",
      "CRITICAL",
      40,
      "Empty performance prompt or analyzer text",
      "No prompt or AI analyzer text provided.",
      "Provide a continuous profiler prompt with CPU/Off-CPU targets and trade-off gates."
    );
  } else {
    if (!PROFILER_RE.test(text)) {
      add(
        "PRF-01",
        "CRITICAL",
        25,
        "Missing continuous profiler or telemetry source",
        "Prompt asks for optimization without grounding in perf, pprof, async-profiler, eBPF, or folded flamegraphs.",
        "Specify the exact profiler source and time window (e.g. last 1h CPU & Off-CPU pprof/perf profile)."
      );
    }
    if (!BASELINE_METRIC_RE.test(text)) {
      add(
        "PRF-02",
        "CRITICAL",
        20,
        "Missing quantified baseline & expected speedup",
        "No target % CPU, p95/p99 latency, or expected speedup metric is required.",
        "Require an enumerated expected speedup column grounded in % profile share."
      );
    }
    if (!ENUM_PLAN_RE.test(text)) {
      add(
        "PRF-03",
        "HIGH",
        15,
        "Missing plan-first / don't-write-code-yet gate",
        "Agent is allowed to jump directly to edits before ranking top 10 wins.",
        "Instruct: 'Don't write code yet; produce an enumerated table sorted by expected speedup.'"
      );
    }
    if (!TRADEOFF_RE.test(text)) {
      add(
        "PRF-04",
        "HIGH",
        12,
        "Missing trade-offs and downsides column",
        "Proposals omit memory, readability, or tail-latency risk trade-offs.",
        "Require an explicit trade-offs/downsides column for every proposed optimization."
      );
    }
    if (!COLLISION_RE.test(text)) {
      add(
        "PRF-05",
        "HIGH",
        12,
        "Missing internal git/PR duplicate-work collision check",
        "Continuous profilers show wins already fixed by teammates in recent commits or un-deployed PRs.",
        "Add: 'Search internal git log and open PRs; skip proposals someone else already fixed or is working on.'"
      );
    }
    if (!CANARY_RE.test(text)) {
      add(
        "PRF-06",
        "HIGH",
        10,
        "Missing canary & statistical regression gate",
        "No benchmark, canary A/B, or p95/p99 statistical check gates the optimization.",
        "Require canary or statistical benchmark verification before opening or merging PRs."
      );
    }
    if (!USE_TSA_OFFCPU_RE.test(text)) {
      add(
        "PRF-07",
        "MEDIUM",
        8,
        "Missing USE / TSA / Off-CPU contention visibility",
        "Analysis ignores off-CPU blocking, mutex/futex contention, and resource saturation.",
        "Include Off-CPU and USE (Utilization, Saturation, Errors) checks alongside on-CPU samples."
      );
    }

    const amdahlPair = extractShareAndClaim(text);
    if (amdahlPair) {
      const check = evaluateAmdahlClaim({
        targetSharePct: amdahlPair.sharePct,
        claimedSpeedupPct: amdahlPair.claimedPct,
      });
      if (check.verdict === "IMPOSSIBLE") {
        add(
          "PRF-08",
          "CRITICAL",
          35,
          "Hallucinated speedup violates Amdahl's Law",
          check.explanation,
          `Cap expected end-to-end speedup at <= ${check.amdahlMaxReductionPct}% (${check.amdahlMaxFactor}x) or inspect larger hotspots.`
        );
      }
    }

    if (CARGO_CULT_RE.test(text) && !PROFILER_RE.test(text)) {
      add(
        "PRF-09",
        "HIGH",
        15,
        "Ungrounded cargo-cult flag or sysctl tuning",
        "Suggests magic compiler, heap, or thread-count flags without measured bottleneck proof.",
        "Remove blind flag tweaks until profiler utilization/saturation proves the constraint."
      );
    }

    if (AUTOMERGE_RE.test(text) && !HUMAN_GATE_RE.test(text)) {
      add(
        "PRF-10",
        "MEDIUM",
        10,
        "Unbounded auto-merge without human approval gate",
        "Allows autonomous code changes to merge without human or canary sign-off.",
        "Require human approval after canary statistical tests pass."
      );
    }
  }

  const score = Math.max(0, 100 - penalty);
  const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 65 ? "C" : score >= 50 ? "D" : "F";
  const verdict = score >= 80 && !findings.some((f) => f.severity === "CRITICAL")
    ? "PASS"
    : score >= 55
    ? "WARN"
    : "BLOCK";

  return {
    ok: true,
    profilerType,
    score,
    grade,
    verdict,
    findingsCount: findings.length,
    findings,
    improvedPrompt: SAMPLE_GREGG_PROMPT,
    summary: `Score ${score}/100 (Grade ${grade}, ${verdict}) across 10 Gregg Performance Prompt & Amdahl rules; ${findings.length} finding(s).`,
  };
}

function classifyFrame(frameName) {
  const f = frameName.toLowerCase();
  if (/(futex|mutex|rwlock|spin_lock|parking_lot|sem_wait|cond_wait|monitorenter|lock)/.test(f)) return "lock_contention";
  if (/(malloc|free|calloc|realloc|jemalloc|tcmalloc|gc|heap|alloc|sweep)/.test(f)) return "gc_alloc";
  if (/(epoll|kqueue|read|write|recv|send|syscall|io_submit|fsync|socket|tcp_)/.test(f)) return "syscall_io";
  if (/(json|serde|protobuf|marshal|unmarshal|parse|encode|decode)/.test(f)) return "serialization";
  return "compute";
}

export function auditFlamegraphStacks({ foldedText = "", topN = 8 } = {}) {
  const lines = String(foldedText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (!lines.length) {
    return {
      ok: false,
      error: "Empty folded stack input",
      totalSamples: 0,
      hotpaths: [],
      buckets: {},
    };
  }

  let totalSamples = 0;
  const selfMap = new Map();
  const inclusiveMap = new Map();
  const bucketTotals = {
    lock_contention: 0,
    gc_alloc: 0,
    syscall_io: 0,
    serialization: 0,
    compute: 0,
  };

  for (const line of lines) {
    const match = line.match(/^(.*)\s+(\d+(?:\.\d+)?)$/);
    if (!match) continue;
    const stack = match[1].split(";").map((s) => s.trim()).filter(Boolean);
    const weight = Number(match[2]);
    if (!stack.length || !Number.isFinite(weight) || weight <= 0) continue;

    totalSamples += weight;
    const leaf = stack[stack.length - 1];
    selfMap.set(leaf, (selfMap.get(leaf) || 0) + weight);

    const cat = classifyFrame(leaf);
    bucketTotals[cat] = (bucketTotals[cat] || 0) + weight;

    for (const uniqueFrame of new Set(stack)) {
      inclusiveMap.set(uniqueFrame, (inclusiveMap.get(uniqueFrame) || 0) + weight);
    }
  }

  if (totalSamples <= 0) {
    return {
      ok: false,
      error: "No valid '<frameA;frameB> <samples>' lines found",
      totalSamples: 0,
      hotpaths: [],
      buckets: {},
    };
  }

  const hotpaths = [...selfMap.entries()]
    .map(([frame, samples]) => {
      const selfPct = Number(((samples / totalSamples) * 100).toFixed(2));
      const inclusivePct = Number((((inclusiveMap.get(frame) || samples) / totalSamples) * 100).toFixed(2));
      const amdahl = evaluateAmdahlClaim({ targetSharePct: selfPct, claimedSpeedupPct: selfPct });
      return {
        frame,
        category: classifyFrame(frame),
        samples,
        selfPct,
        inclusivePct,
        amdahlMaxFactor: amdahl.amdahlMaxFactor,
      };
    })
    .sort((a, b) => b.samples - a.samples)
    .slice(0, Math.max(1, Math.min(25, Number(topN) || 8)));

  const buckets = Object.fromEntries(
    Object.entries(bucketTotals).map(([k, v]) => [k, Number(((v / totalSamples) * 100).toFixed(2))])
  );

  const nonComputePct = Number((100 - (buckets.compute || 0)).toFixed(2));
  const verdict = buckets.lock_contention >= 20 || buckets.gc_alloc >= 20 ? "WARN" : "PASS";

  return {
    ok: true,
    totalSamples,
    hotpathCount: selfMap.size,
    verdict,
    nonComputePct,
    buckets,
    hotpaths,
    summary: `Parsed ${totalSamples} samples across ${selfMap.size} leaf frames: lock=${buckets.lock_contention}%, gc_alloc=${buckets.gc_alloc}%, syscall_io=${buckets.syscall_io}%, serialization=${buckets.serialization}%.`,
  };
}

export function calculatePerfTco({
  apmMonthlyUsd = 1500,
  engineersCount = 6,
  incidentsPerMonth = 4,
} = {}) {
  const apm = Math.max(0, Number(apmMonthlyUsd) || 1500);
  const eng = Math.max(1, Number(engineersCount) || 6);
  const incidents = Math.max(1, Number(incidentsPerMonth) || 4);
  const annualApmUsd = apm * 12;
  const wastedHoursPerYear = incidents * 3.5 * 12;
  const wastedEngCostUsd = Math.round(wastedHoursPerYear * 110);
  const totalBaselineCostUsd = annualApmUsd + wastedEngCostUsd;
  const perfguardKitUsd = 19;
  const annualSavingsUsd = Math.max(0, totalBaselineCostUsd - perfguardKitUsd);
  const paybackHours = Number(((perfguardKitUsd / Math.max(1, totalBaselineCostUsd / 8760))).toFixed(1));

  return {
    ok: true,
    apmMonthlyUsd: apm,
    engineersCount: eng,
    incidentsPerMonth: incidents,
    annualApmUsd,
    wastedEngCostUsd,
    totalBaselineCostUsd,
    perfguardKitUsd,
    annualSavingsUsd,
    paybackHours,
    summary: `Replacing/gating $${apm}/mo APM + ${Math.round(wastedHoursPerYear)}h/yr regression churn ($${totalBaselineCostUsd.toLocaleString()}/yr) with $19 MIT PerfGuard saves ~$${annualSavingsUsd.toLocaleString()}/yr.`,
  };
}

export function getSampleAudit(scenario = "naive_ai_prompt_slop") {
  if (scenario === "gregg_production_prompt") {
    return { scenario, ...auditPerformancePrompt({ prompt: SAMPLE_GREGG_PROMPT }) };
  }
  if (scenario === "hallucinated_amdahl_output") {
    return { scenario, ...auditPerformancePrompt({ prompt: SAMPLE_HALLUCINATED_PROMPT }) };
  }
  return { scenario: "naive_ai_prompt_slop", ...auditPerformancePrompt({ prompt: SAMPLE_NAIVE_PROMPT }) };
}

export function generateFixtures() {
  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    scenarios: {
      naive_ai_prompt_slop: getSampleAudit("naive_ai_prompt_slop"),
      hallucinated_amdahl_output: getSampleAudit("hallucinated_amdahl_output"),
      gregg_production_prompt: getSampleAudit("gregg_production_prompt"),
    },
    sampleFoldedAudit: auditFlamegraphStacks({ foldedText: SAMPLE_FOLDED_STACKS }),
  };
}

export function scanLocalPerfWorkspace(dirPath = ".") {
  const absDir = path.resolve(dirPath);
  const targets = [
    "PERF_PROMPT.md",
    "AGENTS.md",
    "CLAUDE.md",
    "profile.folded",
    "cpu.folded",
    "prompts/perf.md",
  ];
  const scanned = [];
  for (const rel of targets) {
    const full = path.join(absDir, rel);
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) continue;
    const content = fs.readFileSync(full, "utf8");
    if (rel.endsWith(".folded")) {
      scanned.push({ file: rel, kind: "folded_stacks", result: auditFlamegraphStacks({ foldedText: content }) });
    } else {
      scanned.push({ file: rel, kind: "prompt", result: auditPerformancePrompt({ prompt: content }) });
    }
  }
  const hasBlock = scanned.some((s) => s.result?.verdict === "BLOCK");
  return {
    ok: true,
    dir: absDir,
    filesScanned: scanned.length,
    verdict: scanned.length === 0 ? "PASS" : hasBlock ? "BLOCK" : "PASS",
    results: scanned,
  };
}
