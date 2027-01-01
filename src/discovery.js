import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PERFGUARD_GUIDES,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  SAMPLE_FOLDED_STACKS,
  SAMPLE_NAIVE_PROMPT,
  auditFlamegraphStacks,
  evaluateAmdahlClaim,
  getSampleAudit,
} from "./perfEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      maxAmountRequired: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      resource: resourceUrl,
      description,
      mimeType: "application/json",
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "POST",
      url: `${baseUrl}/api/perf/grade`,
      pricing: "$0.01 USDC (Base)",
      description:
        "10-rule AI Performance Prompt & Analyzer Grader (PRF-01..PRF-10: profiler grounding, Amdahl ceiling, trade-offs, collision & canary gates) ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.gradeAtomic,
        "AI Performance Prompt & Analyzer Grader ($0.01 Base USDC)",
        `${baseUrl}/api/perf/grade`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/perf/flamegraph`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Folded CPU/Off-CPU flamegraph hotspot parser classifying lock contention, GC/alloc churn, syscall I/O & Amdahl ceilings ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.flamegraphAtomic,
        "Folded Flamegraph Hotspot & Contention Auditor ($0.01 Base USDC)",
        `${baseUrl}/api/perf/flamegraph`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/perf/amdahl`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Deterministic Amdahl's Law speedup sanity gate rejecting hallucinated AI optimization PR claims ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.amdahlAtomic,
        "Amdahl Speedup Ceiling & PR ROI Sanity Check ($0.01 Base USDC)",
        `${baseUrl}/api/perf/amdahl`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/perf/fixtures`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Calibrated Performance Prompt grading fixtures, hallucinated speedup scenarios & folded flamegraph benchmarks ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.fixturesAtomic,
        "Calibrated Performance Prompt & Flamegraph Fixtures ($0.01 Base USDC)",
        `${baseUrl}/api/perf/fixtures`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — AI Performance Prompt Grader, Flamegraph Auditor & Amdahl Gate`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/audit`,
    resources: endpoints.map((e) => e.url),
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Grade AI performance prompts, audit folded CPU/Off-CPU flamegraphs for lock & GC contention, and verify Amdahl speedup ceilings via x402 ($0.01), MCP & CLI.",
    url: baseUrl,
    mcpEndpoint: `${baseUrl}/mcp`,
    transport: "streamable-http",
    repository: GITHUB_REPO_URL,
    paymentPortal: PAYMENT_PORTAL,
    payTo: PAY_TO_ADDRESS,
    hub: HUB_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sampleGrade = getSampleAudit("naive_ai_prompt_slop");
  const sampleFlame = auditFlamegraphStacks({ foldedText: SAMPLE_FOLDED_STACKS });
  const sampleAmdahl = evaluateAmdahlClaim({ targetSharePct: 4, claimedSpeedupPct: 45 });

  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "10-rule AI Performance Prompt & Analyzer Grader (PRF-01..PRF-10), folded flamegraph lock/GC hotspot auditor, and deterministic Amdahl's Law PR speedup gate.",
      "x-guidance":
        "Use free GET /api/sample/audit for calibrated demos. Call POST /api/perf/grade, /api/perf/flamegraph, /api/perf/amdahl, or GET /api/perf/fixtures ($0.01 Base USDC) for paid x402 workflows, or connect Streamable HTTP MCP at /mcp.",
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { summary: "Service health & pricing metadata", responses: { 200: { description: "Healthy JSON payload" } } },
      },
      "/api/sample/audit": {
        get: {
          summary: "Free calibrated performance prompt sample audit",
          parameters: [{ name: "scenario", in: "query", schema: { type: "string" } }],
          responses: { 200: { description: "Sample audit output" } },
        },
      },
      "/api/perf/grade": {
        post: {
          summary: "10-rule AI Performance Prompt & Analyzer Grader",
          "x-payment-info": {
            protocols: ["x402"],
            pricing: { currency: "USDC", network: "eip155:8453", amount: "0.01" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    prompt: { type: "string" },
                    output: { type: "string" },
                    profilerType: { type: "string" },
                  },
                },
                example: { prompt: SAMPLE_NAIVE_PROMPT, profilerType: "pprof" },
              },
            },
          },
          responses: {
            200: {
              description: "Prompt grading scorecard",
              content: { "application/json": { example: sampleGrade } },
            },
            402: { description: "x402 Payment Required ($0.01 Base USDC)" },
          },
        },
      },
      "/api/perf/flamegraph": {
        post: {
          summary: "Folded flamegraph lock/GC/syscall hotspot audit",
          "x-payment-info": {
            protocols: ["x402"],
            pricing: { currency: "USDC", network: "eip155:8453", amount: "0.01" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    foldedText: { type: "string" },
                    topN: { type: "number" },
                  },
                  required: ["foldedText"],
                },
                example: { foldedText: SAMPLE_FOLDED_STACKS, topN: 6 },
              },
            },
          },
          responses: {
            200: {
              description: "Folded stack hotspot breakdown",
              content: { "application/json": { example: sampleFlame } },
            },
            402: { description: "x402 Payment Required ($0.01 Base USDC)" },
          },
        },
      },
      "/api/perf/amdahl": {
        post: {
          summary: "Amdahl speedup ceiling & PR ROI sanity check",
          "x-payment-info": {
            protocols: ["x402"],
            pricing: { currency: "USDC", network: "eip155:8453", amount: "0.01" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    targetSharePct: { type: "number" },
                    claimedSpeedupPct: { type: "number" },
                    engineeringHours: { type: "number" },
                  },
                },
                example: { targetSharePct: 4, claimedSpeedupPct: 45, engineeringHours: 6 },
              },
            },
          },
          responses: {
            200: {
              description: "Amdahl verification output",
              content: { "application/json": { example: sampleAmdahl } },
            },
            402: { description: "x402 Payment Required ($0.01 Base USDC)" },
          },
        },
      },
      "/api/perf/fixtures": {
        get: {
          summary: "Calibrated performance prompt & flamegraph fixtures",
          parameters: [{ name: "scenario", in: "query", required: false, schema: { type: "string" } }],
          "x-payment-info": {
            protocols: ["x402"],
            pricing: { currency: "USDC", network: "eip155:8453", amount: "0.01" },
          },
          responses: {
            200: { description: "Fixtures JSON" },
            402: { description: "x402 Payment Required ($0.01 Base USDC)" },
          },
        },
      },
    },
    "x-guides": PERFGUARD_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`),
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Deterministic AI Performance Prompt Grader, Folded Flamegraph Hotspot Auditor & Amdahl Speedup Gate.

## Free Endpoints & Discovery
- Landing & Interactive Grader: ${baseUrl}/
- Free Sample Audit: ${baseUrl}/api/sample/audit?scenario=naive_ai_prompt_slop
- Shareable Report: ${baseUrl}/report
- README Badge SVG: ${baseUrl}/badge.svg
- MCP Streamable HTTP: ${baseUrl}/mcp
- MCP Manifest: ${baseUrl}/.well-known/mcp.json
- OpenAPI 3.1: ${baseUrl}/openapi.json
- x402 Catalog: ${baseUrl}/.well-known/x402.json

## Paid x402 v2 Endpoints ($0.01 Base USDC)
- POST ${baseUrl}/api/perf/grade
- POST ${baseUrl}/api/perf/flamegraph
- POST ${baseUrl}/api/perf/amdahl
- GET ${baseUrl}/api/perf/fixtures

## Offline CLI & Local stdio MCP
\`\`\`bash
npx -y github:gewenbo01-debug/perfguard-x402 --grade
npx -y github:gewenbo01-debug/perfguard-x402 --stdio
\`\`\`

## Self-Hosted MIT Kits & Bundle
- $19 MIT Production Performance Factory Kit: ${baseUrl}/#kit-checkout
- $9 Starter Pack / $59 All-127-Kit Bundle: ${HUB_URL}
`;
}
