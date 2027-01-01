# PerfGuard x402 · AI Performance Prompt Grader & Amdahl Gate

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-perfguard-x402-4b805420/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-perfguard-x402-4b805420)

Zero-dependency AI Performance Prompt Grader (`PRF-01..PRF-10`), Folded CPU/Off-CPU Flamegraph Hotspot Auditor, and Amdahl's Law Speedup Sanity Gate via CLI, Streamable HTTP MCP, and Base USDC x402 v2.

## Links
- **Live:** [perfguard.psyverse.fun](https://perfguard.psyverse.fun)
- **Hub:** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **GitHub:** [github.com/gewenbo01-debug/perfguard-x402](https://github.com/gewenbo01-debug/perfguard-x402)
- **Payments:** [psyverse.fun/payment](https://psyverse.fun/payment)

## Quick CLI / Local stdio MCP
```bash
npx -y github:gewenbo01-debug/perfguard-x402 --grade --scenario hallucinated_amdahl_output
npx -y github:gewenbo01-debug/perfguard-x402 --amdahl --share 4 --claimed 45
npx -y github:gewenbo01-debug/perfguard-x402 --stdio
```

## Paid x402 v2 Endpoints ($0.01 Base USDC)
- `POST /api/perf/grade`
- `POST /api/perf/flamegraph`
- `POST /api/perf/amdahl`
- `GET /api/perf/fixtures`
