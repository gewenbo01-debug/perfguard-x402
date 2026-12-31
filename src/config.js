export const PORT = Number(process.env.PORT || 3000);
export const SERVICE_ID = "io.github.gewenbo01-debug/perfguard-x402";
export const SERVICE_NAME = "PerfGuard x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://perfguard.psyverse.fun";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/perfguard-x402";
export const GLAMA_CONNECTOR_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/perfguard-x402";
export const GLAMA_BADGE_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/perfguard-x402/badges/score.svg";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payapi.network";

export const PERFGUARD_SIGNING_SECRET =
  process.env.PERFGUARD_SIGNING_SECRET || "perfguard-x402-v1-hmac-signing-key-gewenbo";

export const PRICING = {
  gradeUsd: 0.01,
  gradeAtomic: "10000",
  flamegraphUsd: 0.01,
  flamegraphAtomic: "10000",
  amdahlUsd: 0.01,
  amdahlAtomic: "10000",
  fixturesUsd: 0.01,
  fixturesAtomic: "10000",
  kitUsd: 19,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    chainId: 8453,
    name: "Base Mainnet",
    rpc: process.env.BASE_RPC_URL || "https://base-rpc.publicnode.com",
    tokens: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    decimals: 6,
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    id: "arbitrum",
    chainId: 42161,
    name: "Arbitrum One",
    rpc: process.env.ARBITRUM_RPC_URL || "https://arbitrum-one-rpc.publicnode.com",
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
    decimals: 6,
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    id: "polygon",
    chainId: 137,
    name: "Polygon PoS",
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
    decimals: 6,
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    id: "ethereum",
    chainId: 1,
    name: "Ethereum Mainnet",
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
    decimals: 6,
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    id: "optimism",
    chainId: 10,
    name: "Optimism",
    rpc: process.env.OPTIMISM_RPC_URL || "https://mainnet.optimism.io",
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
    decimals: 6,
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const SAMPLE_SCENARIOS = [
  { id: "naive_ai_prompt_slop", label: "Naive AI Performance Prompt (No profiler, no trade-offs, no collision check)" },
  { id: "hallucinated_amdahl_output", label: "Hallucinated AI Speedup Claim (Claims 45% speedup on a 4% CPU frame)" },
  { id: "gregg_production_prompt", label: "Calibrated Performance Prompt (Continuous profiler, Amdahl-bounded, canary gate)" },
];

export const PERFGUARD_GUIDES = [
  {
    slug: "grading-ai-performance-prompts-amdahl-law",
    title: "Grading AI Performance Prompts Against Hallucinated Speedups",
    description:
      "How to grade AI performance analyzers with Brendan Gregg's Performance Prompt criteria, folded flamegraphs, and Amdahl's Law ceilings.",
    competitor: "Datadog Continuous Profiler ($1,500+/mo fleet billing)",
    summary:
      "AI performance analyzers produce convincing prose that sounds senior while inventing impossible 30-50% speedups on 3% CPU frames or proposing fixes a colleague already landed hours ago.",
    pitfalls: [
      "Asking an AI agent to 'make this service faster' without attaching continuous profiler or folded stack data.",
      "Letting agents edit code immediately instead of outputting an enumerated speedup and trade-off table first.",
      "Accepting claimed speedups that exceed Amdahl's Law ceiling 1 / (1 - frame_share).",
      "Skipping internal git log and open PR collision checks when multiple engineers run agents on the same hotpaths.",
    ],
    steps: [
      "Attach the last hour of CPU and Off-CPU folded stacks from perf, pprof, or async-profiler before prompting.",
      "Require an enumerated table sorted by expected speedup with an explicit trade-offs/downsides column and zero code edits first.",
      "Verify every proposed speedup against Amdahl's Law and run a statistical canary benchmark before merging.",
    ],
    faqs: [
      {
        q: "Why do AI performance analyzers need deterministic grading?",
        a: "LLMs sound plausible even when they miss top hotpaths or overstate speedups; deterministic rules catch missing profiler baselines, collision blind spots, and Amdahl violations.",
      },
      {
        q: "What is Amdahl's Law ceiling for a single CPU frame?",
        a: "If a function consumes share p of total runtime, even eliminating it completely yields at most 1 / (1 - p) speedup, or p% runtime reduction.",
      },
      {
        q: "How does PerfGuard compare to Datadog Continuous Profiler?",
        a: "Choose Datadog Continuous Profiler if your SRE org needs hosted fleet-wide eBPF collection and alerting; use PerfGuard for <5ms offline prompt grading, flamegraph checks, and PR Amdahl gates.",
      },
      {
        q: "Does PerfGuard upload our source code or flamegraphs?",
        a: "No. The CLI and MCP tools run locally in memory with zero outbound telemetry or SaaS ingestion fees.",
      },
      {
        q: "How can CI/CD agents pay per audit automatically?",
        a: "Agents can call POST /api/perf/grade or /api/perf/amdahl for $0.01 Base USDC via x402 v2 or buy the $19 MIT kit once.",
      },
    ],
  },
  {
    slug: "continuous-performance-factory-canary-gate",
    title: "Continuous Performance Factory Canary & Duplicate-Work Gate",
    description:
      "Stop autonomous 24/7 regression-fixing agents from colliding on recent commits or shipping unverified cargo-cult tuning PRs.",
    competitor: "Grafana Pyroscope Enterprise ($900-$2,400/mo)",
    summary:
      "When 24/7 performance agents scan continuous profiles every week, they repeatedly rediscover optimizations a teammate already committed hours earlier unless gated by collision and statistical canary rules.",
    pitfalls: [
      "Re-proposing optimizations already fixed in recent commits or open PRs that have not hit production canary yet.",
      "Allowing agents to auto-merge performance PRs without human approval or statistical t-test confidence.",
      "Tuning GC heap limits or thread counts blindly with cargo-cult sysctl numbers.",
      "Ignoring Off-CPU futex and I/O wait time while chasing 2% on-CPU micro-optimizations.",
    ],
    steps: [
      "Add an explicit instruction to search recent commits and open PRs before proposing any hotspot optimization.",
      "Require canary A/B p95/p99 latency proof and rollback bounds in every generated PR description.",
      "Enforce PRF-01..PRF-10 checks in CI so ungraded or Amdahl-impossible agent PRs block before human review.",
    ],
    faqs: [
      {
        q: "Why do 24x7 performance agents propose duplicate fixes?",
        a: "Continuous profiles reflect deployed builds, so un-deployed fixes merged hours ago still appear as hotpaths until production rolls.",
      },
      {
        q: "What should replace cargo-cult tuning flags?",
        a: "Every memory, GC, or thread-pool parameter change must cite measured lock contention, allocation rate, or queueing telemetry.",
      },
      {
        q: "When should teams choose Grafana Pyroscope Enterprise instead?",
        a: "Choose Grafana Pyroscope Enterprise if you need multi-cluster long-term profile storage and Grafana dashboard correlation; use PerfGuard as a lightweight PR and prompt grading gate.",
      },
      {
        q: "What does the $19 MIT Performance Factory Kit include?",
        a: "8 zero-dependency files: prompt templates, folded stack auditor, Amdahl PR gate, GitHub Action workflow, and canary checklist.",
      },
      {
        q: "Can PerfGuard run inside Claude Code or Codex CLI?",
        a: "Yes, via npx -y github:gewenbo01-debug/perfguard-x402 --stdio as a read-only local MCP server.",
      },
    ],
  },
  {
    slug: "folded-flamegraph-lock-and-gc-hotspot-audit",
    title: "Folded Flamegraph Lock Contention, GC Churn & Syscall Audit",
    description:
      "Parse perf, pprof, and async-profiler folded stacks deterministically to separate real lock/GC bottlenecks from noise.",
    competitor: "Polar Signals / Parca Cloud ($600-$1,800/mo)",
    summary:
      "Raw flamegraphs hide mutex futex stalls, allocator churn, and JSON serialization tax across hundreds of frames; deterministic stack grouping surfaces exact Amdahl-weighted wins in <5ms.",
    pitfalls: [
      "Optimizing leaf functions under 1% self-time while futex_wait or malloc burns 28% of samples.",
      "Conflating inclusive stack weight with actionable self-time cost in recursive calls.",
      "Missing runtime GC pauses and serde/JSON overhead concentrated in hot request loops.",
      "Guessing total impact without summing disjoint frame shares.",
    ],
    steps: [
      "Export folded stacks (`perf script | stackcollapse-perf.pl` or `go tool pprof -raw`).",
      "Run `perfguard-x402 --flame` to bucket samples into lock contention, GC/alloc, syscall/I/O, and serialization.",
      "Rank targets by maximum theoretical Amdahl speedup before writing a single line of code.",
    ],
    faqs: [
      {
        q: "Which stack formats does PerfGuard parse?",
        a: "Standard semicolon-delimited folded stacks (`frameA;frameB;frameC 1200`) used by FlameGraph, perf, async-profiler, and pprof converters.",
      },
      {
        q: "How does PerfGuard detect lock contention?",
        a: "It matches kernel and runtime synchronization symbols such as futex, pthread_mutex, sync.Mutex, parking_lot, and MonitorEnter.",
      },
      {
        q: "When is Polar Signals Cloud a better fit?",
        a: "Choose Polar Signals Cloud if you need always-on eBPF fleet ingestion with continuous symbolization across Kubernetes nodes.",
      },
      {
        q: "What is the API cost for automated flamegraph audits?",
        a: "POST /api/perf/flamegraph costs $0.01 USDC on Base via x402 v2, or runs free locally via CLI/MCP.",
      },
      {
        q: "Does the auditor handle recursive stack frames safely?",
        a: "Yes, inclusive percentages deduplicate repeated frames within the same stack line so weights never exceed 100%.",
      },
    ],
  },
  {
    slug: "use-tsa-offcpu-prompt-checklist",
    title: "USE, TSA & Off-CPU Performance Prompt Engineering Checklist",
    description:
      "Encode Brendan Gregg's USE Method, Thread State Analysis, and Off-CPU profiling directly into AI SRE prompts.",
    competitor: "New Relic / Dynatrace APM ($1,200+/mo)",
    summary:
      "CPU-only prompts miss 60% of latency regressions caused by lock waiting, disk stalls, and thread pool exhaustion; structured USE + TSA prompts force AI analyzers to check utilization, saturation, errors, and off-CPU time.",
    pitfalls: [
      "Profiling only on-CPU samples when p99 latency spikes stem from off-CPU blocking.",
      "Omitting saturation and queue-depth checks from SRE incident prompts.",
      "Generating micro-benchmarks that ignore production concurrency and cache pressure.",
      "Treating single-run timings as proof without variance or tail-latency checks.",
    ],
    steps: [
      "Include Utilization, Saturation, and Errors (USE) metrics alongside CPU and Off-CPU stack captures.",
      "Ask the model to classify thread states (running, runnable, sleeping, uninterruptible I/O) before suggesting fixes.",
      "Require explicit rollback criteria and canary sample thresholds before shipping.",
    ],
    faqs: [
      {
        q: "What is the USE Method in performance prompts?",
        a: "For every hardware or software resource, check Utilization, Saturation (queueing), and Errors before jumping to code-level guesses.",
      },
      {
        q: "Why include Off-CPU stacks in AI prompts?",
        a: "On-CPU profilers miss threads blocked on mutexes, network sockets, or disk I/O, which dominate tail latency.",
      },
      {
        q: "When should teams use Dynatrace or New Relic?",
        a: "Choose Dynatrace or New Relic if you want managed distributed tracing, RUM, and enterprise SLA dashboards across microservices.",
      },
      {
        q: "Can PerfGuard score both prompts and AI responses?",
        a: "Yes, POST /api/perf/grade evaluates prompt rigor, analyzer output claims, and Amdahl feasibility together.",
      },
      {
        q: "Is there a smaller starter option than the full $59 bundle?",
        a: "Yes, Sovereign AI Hub offers a $9 Top-5 Starter Pack in addition to the $19 PerfGuard MIT kit and $59 All-127-Kit bundle.",
      },
    ],
  },
  {
    slug: "amdahl-speedup-verification-for-ai-code-reviews",
    title: "Amdahl Speedup Verification for AI-Generated Optimization PRs",
    description:
      "Reject inflated AI PR performance claims automatically using deterministic Amdahl ceiling math in CI.",
    competitor: "CodSpeed / Enterprise Benchmark Suites ($400-$1,500/mo)",
    summary:
      "AI coding agents frequently claim '40% faster API response' in PR summaries for functions taking 3% of CPU time; automated Amdahl verification catches inflated claims in <1ms.",
    pitfalls: [
      "Merging optimization PRs based on LLM-estimated speedup percentages without profile share bounds.",
      "Replacing readable code with unsafe or complex hacks for <1.02x theoretical whole-app gain.",
      "Confusing micro-benchmark speedup of one helper with end-to-end service latency reduction.",
      "Accepting memory-growth trade-offs without documenting RSS ceiling impact.",
    ],
    steps: [
      "Extract the target function's production CPU or wall-time share percentage from the profiler.",
      "Compute theoretical ceiling 1 / (1 - share) and reject any PR claiming gains above that bound.",
      "Gate merges on real canary p95 delta unless algorithmic complexity changed across the full request path.",
    ],
    faqs: [
      {
        q: "How does PerfGuard detect an impossible speedup claim?",
        a: "It compares the claimed end-to-end improvement against the theoretical Amdahl limit implied by the target frame's measured profile share.",
      },
      {
        q: "What if an optimization changes algorithmic complexity from O(n^2) to O(n)?",
        a: "Even then, if that stage is 5% of total request wall time today, end-to-end latency cannot drop by more than 5% at current N.",
      },
      {
        q: "When should teams choose CodSpeed Enterprise?",
        a: "Choose CodSpeed if you want dedicated bare-metal deterministic CPU instruction-count CI runners across every PR.",
      },
      {
        q: "Can I run PerfGuard's Amdahl gate in GitHub Actions?",
        a: "Yes, the $19 MIT kit includes amdahl-pr-gate.mjs and a drop-in GitHub Actions workflow.",
      },
      {
        q: "How fast does the Amdahl verification run?",
        a: "Under 5 milliseconds in pure Node.js with zero external network calls or dependencies.",
      },
    ],
  },
];
