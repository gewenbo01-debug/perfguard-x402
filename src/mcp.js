import { CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  auditFlamegraphStacks,
  auditPerformancePrompt,
  evaluateAmdahlClaim,
} from "./perfEngine.js";

const TOOL_LIST = [
  {
    name: "grade_performance_prompt",
    description:
      "Grade an AI performance prompt or analyzer output against 10 deterministic criteria (PRF-01..PRF-10: continuous profiler grounding, plan-first table, trade-offs, git/PR collision guard, canary check, and Amdahl ceiling).",
    annotations: {
      title: "AI Performance Prompt & Analyzer Grader",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        prompt: { type: "string", maxLength: 65536, description: "Performance prompt or AI analyzer text to grade" },
        output: { type: "string", maxLength: 65536, description: "Optional AI analyzer response text to grade alongside prompt" },
        profilerType: { type: "string", maxLength: 32, description: "Profiler family (pprof, perf, async-profiler, ebpf)" },
      },
    },
  },
  {
    name: "audit_flamegraph_stacks",
    description:
      "Parse folded CPU or Off-CPU flamegraph stacks (<frameA;frameB> <samples>) to quantify lock contention, GC/alloc churn, syscall/I/O wait, serialization tax, and Amdahl ceilings.",
    annotations: {
      title: "Folded Flamegraph Hotspot Auditor",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        foldedText: { type: "string", maxLength: 262144, description: "Folded stack lines (e.g. main;foo;futex_wait 1200)" },
        topN: { type: "number", minimum: 1, maximum: 25, description: "Number of top leaf hotpaths to return" },
      },
      required: ["foldedText"],
    },
  },
  {
    name: "verify_amdahl_speedup",
    description:
      "Verify whether a claimed optimization PR speedup is mathematically possible given the target function's measured profile share using Amdahl's Law.",
    annotations: {
      title: "Amdahl Speedup Ceiling Verifier",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        targetSharePct: { type: "number", minimum: 0.01, maximum: 99.99, description: "Measured CPU or wall-time % of target function" },
        claimedSpeedupPct: { type: "number", minimum: 0, maximum: 99.99, description: "Claimed whole-service latency reduction %" },
        engineeringHours: { type: "number", minimum: 0.5, maximum: 500, description: "Estimated engineering hours for ROI calculation" },
      },
      required: ["targetSharePct", "claimedSpeedupPct"],
    },
  },
  {
    name: "get_perfguard_health",
    description: "Return PerfGuard x402 service metadata, Base USDC settlement address, and pricing tiers.",
    annotations: {
      title: "PerfGuard Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function jsonRpcError(id, code, message, data) {
  return { jsonrpc: "2.0", id, error: data ? { code, message, data } : { code, message } };
}

export async function handleMcpRequest(rpc) {
  if (!rpc || typeof rpc !== "object") {
    return jsonRpcError(null, -32600, "Invalid JSON-RPC payload");
  }
  const { id = null, method, params = {} } = rpc;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    const requestedVersion = params?.protocolVersion || "2026-07-28";
    return jsonRpcResult(id, {
      protocolVersion: requestedVersion,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: SERVICE_ID, version: SERVICE_VERSION },
    });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: TOOL_LIST });
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === "get_perfguard_health") {
      return jsonRpcResult(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ok: true,
                service: SERVICE_NAME,
                version: SERVICE_VERSION,
                canonicalUrl: CANONICAL_URL,
                pricing: PRICING,
              },
              null,
              2
            ),
          },
        ],
      });
    }

    if (toolName === "grade_performance_prompt") {
      const result = auditPerformancePrompt(args);
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] });
    }

    if (toolName === "audit_flamegraph_stacks") {
      const result = auditFlamegraphStacks(args);
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] });
    }

    if (toolName === "verify_amdahl_speedup") {
      const result = evaluateAmdahlClaim(args);
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] });
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`);
  }

  return jsonRpcError(id, -32601, `Unknown method: ${method}`);
}
