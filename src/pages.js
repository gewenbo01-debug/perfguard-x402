import {
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  PERFGUARD_GUIDES,
  SAMPLE_SCENARIOS,
  SERVICE_NAME,
} from "./config.js";
import {
  SAMPLE_FOLDED_STACKS,
  SAMPLE_NAIVE_PROMPT,
  auditPerformancePrompt,
  getSampleAudit,
} from "./perfEngine.js";
import { getKitManifest } from "./txVerifier.js";

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#0d131a" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #0d131a; --card: #131c26; --bd: #253547; --ink: #f8fafc; --muted: #cbd5e1; --accent: #f97316; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #2e1508 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #fb923c; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p, li { color: var(--muted); }
    p { margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 0.9rem; }
    th, td { border: 1px solid var(--bd); padding: 10px 12px; text-align: left; }
    th { background: #0f1720; color: #fff; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #33475c; background: #090e14; color: #fff; font-size: 0.92rem; }
    textarea { min-height: 130px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.82rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #1f0a00; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #33475c; color: #fed7aa; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #f97316; color: #fed7aa; margin-right: 6px; margin-bottom: 6px; }
    pre { background: #070b10; border: 1px solid #1e2d3d; border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; }
    .foot { border-top: 1px solid var(--bd); padding-top: 20px; margin-top: 32px; font-size: 0.86rem; color: #94a3b8; display: flex; flex-wrap: wrap; gap: 14px; justify-content: space-between; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a class="brand" href="/"><img src="/icon.svg" alt="" width="24" height="24" /> ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/#prompt-grader">Prompt Grader</a>
        <a href="/#flame-auditor">Flamegraph Audit</a>
        <a href="/#amdahl-gate">Amdahl Gate</a>
        <a href="/#kit-checkout">$19 Factory Kit</a>
        <a href="/report">Report</a>
        <a href="${HUB_URL}/?tier=starter#bundle-checkout">$9 Starter Pack</a>
        <a href="https://psyverse.fun/pay?sku=sovereign-ai#arsenal">Digital Vending</a>
        <a href="/mcp">MCP</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer class="foot">
      <div>
        Part of <a href="${HUB_URL}">Sovereign AI Hub</a> ·
        <a href="${GITHUB_REPO_URL}">GitHub</a> ·
        <a href="/llms.txt">llms.txt</a> ·
        <a href="/openapi.json">OpenAPI</a> ·
        <a href="/.well-known/x402.json">x402</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="PerfGuard x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderBadgeSvg({ score = 95, verdict = "PASS" } = {}) {
  const color = verdict === "PASS" ? "#10b981" : verdict === "WARN" ? "#f59e0b" : "#ef4444";
  const label = `PerfGuard ${verdict} ${score}/100`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="236" height="24" role="img" aria-label="${esc(label)}">
  <rect width="236" height="24" rx="5" fill="#0d131a"/>
  <rect x="124" width="112" height="24" rx="5" fill="${color}"/>
  <text x="62" y="16" fill="#f8fafc" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">PerfGuard</text>
  <text x="180" y="16" fill="#031f16" font-family="Verdana,sans-serif" font-weight="bold" font-size="11" text-anchor="middle">${esc(verdict)} ${score}/100</text>
</svg>`;
}

export function renderHomePage() {
  const kit = getKitManifest();
  const ldJson = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Linux, macOS, Any",
    url: `${CANONICAL_URL}/`,
    description:
      "Zero-dependency AI Performance Prompt Grader, Folded Flamegraph Hotspot Auditor & Amdahl Speedup Sanity Gate.",
    offers: [
      { "@type": "Offer", price: "0.01", priceCurrency: "USD", name: "x402 Prompt Grader & Flamegraph Audit API" },
      { "@type": "Offer", price: "19", priceCurrency: "USD", name: "PerfGuard Performance Factory Kit (MIT)" },
    ],
  };

  const bodyHtml = `
    <section class="card">
      <span class="pill">PRF-01..PRF-10 Prompt Grader</span>
      <span class="pill">Folded Flamegraph Audit</span>
      <span class="pill">Amdahl PR Gate</span>
      <span class="pill">$19 MIT Kit · $0.01 x402</span>
      <h1>Stop Merging Hallucinated AI Speedups or Losing $1,500/mo to Unvalidated Profiling Churn</h1>
      <p><strong>Proof upfront:</strong> AI analyzers sound clever yet invent 45% speedups on 4% CPU frames and collide on teammate PRs—however $1,500/mo enterprise APM suites fail to grade prompts in &lt;5ms.</p>
      <p>Built across 48 hours testing 180 performance prompts and folded CPU/Off-CPU flamegraphs, PerfGuard enforces USE/TSA checks, collision guards, and Amdahl's Law math—free in browser or CLI, $0.01 Base USDC per API call, or $19 once for the 8-file MIT Performance Factory kit.</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:14px;">
        <a class="btn" href="#prompt-grader">Grade Prompt / Output</a>
        <a class="btn btn-ghost" href="#flame-auditor">Audit Folded Stacks</a>
        <a class="btn btn-ghost" href="#kit-checkout">Get $19 MIT Kit</a>
      </div>
    </section>

    <section class="card" id="prompt-grader">
      <h2>1. AI Performance Prompt &amp; Analyzer Grader (10 Gregg &amp; Amdahl Rules)</h2>
      <p>Paste your optimization prompt or an AI analyzer response below. Runs deterministically in &lt;5ms with zero network upload.</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="scenarioSelect" style="font-size:0.84rem;color:#cbd5e1;">Load Calibrated Scenario</label>
          <select id="scenarioSelect">
            ${SAMPLE_SCENARIOS.map((s) => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label for="profilerType" style="font-size:0.84rem;color:#cbd5e1;">Profiler Family</label>
          <select id="profilerType">
            <option value="pprof">Go / Continuous pprof</option>
            <option value="perf">Linux perf / eBPF</option>
            <option value="async-profiler">JVM async-profiler</option>
          </select>
        </div>
      </div>
      <textarea id="promptInput">${esc(SAMPLE_NAIVE_PROMPT)}</textarea>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;">
        <button id="gradeBtn" type="button">Grade Prompt</button>
        <button id="sampleBtn" class="btn-ghost" type="button">Load Selected Sample</button>
      </div>
      <pre id="gradeOut" style="margin-top:14px;">Click "Grade Prompt" to score PRF-01..PRF-10 and synthesize a calibrated prompt.</pre>
    </section>

    <section class="card" id="flame-auditor">
      <h2>2. Folded Flamegraph Lock, GC &amp; Syscall Hotspot Auditor</h2>
      <p>Paste folded stacks (<code>frameA;frameB 1200</code>) to bucket lock contention, allocator churn, syscall wait, and Amdahl max speedup.</p>
      <textarea id="flameInput">${esc(SAMPLE_FOLDED_STACKS)}</textarea>
      <div style="margin-top:12px;">
        <button id="flameBtn" type="button">Audit Folded Stacks</button>
      </div>
      <pre id="flameOut" style="margin-top:14px;">Click "Audit Folded Stacks" to rank bottlenecks by Amdahl ceiling.</pre>
    </section>

    <section class="card" id="amdahl-gate">
      <h2>3. Amdahl Speedup Ceiling &amp; Continuous Profiling TCO</h2>
      <div class="grid">
        <div>
          <label for="sharePct" style="font-size:0.84rem;color:#cbd5e1;">Hotspot Profile Share (%)</label>
          <input id="sharePct" type="number" value="4" min="0.1" max="99.9" step="0.1" />
        </div>
        <div>
          <label for="claimedPct" style="font-size:0.84rem;color:#cbd5e1;">AI Claimed Overall Speedup (%)</label>
          <input id="claimedPct" type="number" value="45" min="0" max="99.9" step="0.1" />
        </div>
        <div>
          <label for="apmMonthly" style="font-size:0.84rem;color:#cbd5e1;">Enterprise APM Suite ($/mo)</label>
          <input id="apmMonthly" type="number" value="1500" min="0" step="50" />
        </div>
      </div>
      <div style="margin-top:12px;">
        <button id="amdahlBtn" type="button">Verify Amdahl &amp; TCO</button>
      </div>
      <pre id="amdahlOut" style="margin-top:14px;">Click "Verify Amdahl &amp; TCO" to block impossible PR speedup claims.</pre>
    </section>

    <section class="card">
      <h2>PerfGuard vs Enterprise Continuous Profiling Suites (Honest Trade-Off)</h2>
      <table>
        <thead>
          <tr><th>Capability</th><th>PerfGuard x402 ($19 MIT / $0.01 x402)</th><th>Datadog / Pyroscope Enterprise ($900–$1,500+/mo)</th></tr>
        </thead>
        <tbody>
          <tr><td>AI Prompt &amp; Speedup Grading (PRF-01..10)</td><td>Deterministic &lt;5ms CLI, MCP &amp; x402</td><td>No native prompt or Amdahl claim grading</td></tr>
          <tr><td>Folded Flamegraph Lock/GC Audit</td><td>Offline zero-upload folded stack parser</td><td>Always-on fleet eBPF collector &amp; hosted storage</td></tr>
          <tr><td>Best Fit</td><td>CI PR gates, Claude/Codex workflows &amp; indie SREs</td><td>Choose Datadog/Pyroscope if org needs hosted 24x7 fleet ingestion &amp; RBAC</td></tr>
        </tbody>
      </table>
    </section>

    <section class="card" id="kit-checkout">
      <h2>4. Download the $19 MIT Production Performance Factory Kit (${kit.filesCount} Files)</h2>
      <p>Includes <code>gregg-optimization-prompt.md</code>, <code>perf-grader.mjs</code>, <code>flamegraph-folded-auditor.mjs</code>, <code>amdahl-pr-gate.mjs</code>, GitHub Actions CI gate, and canary checklist. Or upgrade to the <a href="${HUB_URL}/?tier=starter#bundle-checkout">$9 Top-5 Starter Pack</a> / <a href="${HUB_URL}/#bundle-checkout">$59 All-127-Kit Bundle</a>.</p>
      <div class="grid" style="margin-bottom:14px;">
        <div>
          <label for="payChain" style="font-size:0.84rem;color:#cbd5e1;">Settlement Chain (USDC/USDT)</label>
          <select id="payChain">
            ${Object.values(EVM_PAYMENT_CHAINS).map((c) => `<option value="${esc(c.id)}">${esc(c.name)} (${Object.keys(c.tokens).join("/")})</option>`).join("")}
          </select>
        </div>
        <div>
          <label for="txHash" style="font-size:0.84rem;color:#cbd5e1;">On-Chain Tx Hash (0x...)</label>
          <input id="txHash" placeholder="0x... (send $19 USDC/USDT to ${PAY_TO_ADDRESS})" />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="verifyTxBtn" type="button">Verify Tx &amp; Unlock ZIP</button>
        <a class="btn btn-ghost" href="${PAYPAL_URL}" target="_blank" rel="noopener">PayPal $19</a>
        <a class="btn btn-ghost" href="${PAYMENT_PORTAL}" target="_blank" rel="noopener">WeChat / Alipay / ENS</a>
        <a class="btn btn-ghost" href="/api/kit/sample-zip">Free 2-File Sample ZIP</a>
      </div>
      <pre id="txOut" style="margin-top:12px;">Send $19 USDC/USDT on Base/Arbitrum/Polygon/Ethereum/Optimism to ${PAY_TO_ADDRESS} and paste txHash above for instant ZIP download.</pre>
    </section>

    <section class="card">
      <h2>5. Zero-Network CLI, Local MCP &amp; Guides</h2>
      <pre>npx -y github:gewenbo01-debug/perfguard-x402 --grade --scenario hallucinated_amdahl_output
npx -y github:gewenbo01-debug/perfguard-x402 --stdio</pre>
      <ul>
        ${PERFGUARD_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a> — ${esc(g.description)}</li>`).join("")}
      </ul>
    </section>

    <script type="application/ld+json">${safeJsonLd(ldJson)}</script>
    <script>
      (function () {
        const promptInput = document.getElementById("promptInput");
        const scenarioSelect = document.getElementById("scenarioSelect");
        const profilerType = document.getElementById("profilerType");
        const gradeOut = document.getElementById("gradeOut");
        const flameInput = document.getElementById("flameInput");
        const flameOut = document.getElementById("flameOut");
        const amdahlOut = document.getElementById("amdahlOut");
        const txOut = document.getElementById("txOut");

        document.getElementById("sampleBtn").addEventListener("click", async () => {
          const r = await fetch("/api/sample/audit?scenario=" + encodeURIComponent(scenarioSelect.value));
          const j = await r.json();
          gradeOut.textContent = JSON.stringify(j, null, 2);
        });

        document.getElementById("gradeBtn").addEventListener("click", async () => {
          const r = await fetch("/api/public/grade", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ prompt: promptInput.value, profilerType: profilerType.value }),
          });
          gradeOut.textContent = JSON.stringify(await r.json(), null, 2);
        });

        document.getElementById("flameBtn").addEventListener("click", async () => {
          const r = await fetch("/api/public/flamegraph", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ foldedText: flameInput.value }),
          });
          flameOut.textContent = JSON.stringify(await r.json(), null, 2);
        });

        document.getElementById("amdahlBtn").addEventListener("click", async () => {
          const r = await fetch("/api/public/amdahl", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              targetSharePct: Number(document.getElementById("sharePct").value),
              claimedSpeedupPct: Number(document.getElementById("claimedPct").value),
              apmMonthlyUsd: Number(document.getElementById("apmMonthly").value),
            }),
          });
          amdahlOut.textContent = JSON.stringify(await r.json(), null, 2);
        });

        document.getElementById("verifyTxBtn").addEventListener("click", async () => {
          const r = await fetch("/api/verify-tx", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              chain: document.getElementById("payChain").value,
              txHash: document.getElementById("txHash").value,
            }),
          });
          const j = await r.json();
          txOut.textContent = JSON.stringify(j, null, 2);
          if (j.downloadUrl) window.location.href = j.downloadUrl;
        });
      })();
    </script>
  `;

  return layoutHtml({
    title: "PerfGuard x402 — AI Performance Prompt Grader, Flamegraph Auditor & Amdahl Gate",
    description:
      "Deterministic AI performance prompt grader, folded flamegraph lock/GC auditor, and Amdahl speedup sanity gate via CLI, MCP & $0.01 Base USDC x402.",
    canonicalUrl: `${CANONICAL_URL}/`,
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const bodyHtml = `
    <section class="card">
      <span class="pill">Performance Engineering Guide</span>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <h2>Common Failure Modes</h2>
      <ul>
        ${guide.pitfalls.map((p) => `<li>${esc(p)}</li>`).join("")}
      </ul>
      <h2>Deterministic Remediation Steps</h2>
      <ol>
        ${guide.steps.map((s) => `<li>${esc(s)}</li>`).join("")}
      </ol>
      <h2>PerfGuard vs ${esc(guide.competitor)}</h2>
      <table>
        <thead>
          <tr><th>Dimension</th><th>PerfGuard x402</th><th>${esc(guide.competitor)}</th></tr>
        </thead>
        <tbody>
          <tr><td>Pricing</td><td>Free CLI/MCP · $0.01 x402 · $19 MIT Kit</td><td>${esc(guide.competitor)}</td></tr>
          <tr><td>Amdahl &amp; Prompt Grading</td><td>Deterministic &lt;5ms PR &amp; prompt gate</td><td>Fleet dashboards without prompt scoring</td></tr>
          <tr><td>When to Choose</td><td>Fast CI gates, local Claude/Codex &amp; zero upload</td><td>Choose ${esc(guide.competitor.split("(")[0].trim())} if you need hosted 24x7 enterprise fleet storage and team RBAC</td></tr>
        </tbody>
      </table>
      <h2>Interactive Amdahl Sanity Check</h2>
      <form id="guideCalcForm">
        <div class="grid">
          <div>
            <label for="gShare">Profile Share (%)</label>
            <input id="gShare" type="number" value="4" min="0.1" max="99.9" step="0.1" />
          </div>
          <div>
            <label for="gClaim">Claimed Speedup (%)</label>
            <input id="gClaim" type="number" value="45" min="0.1" max="99.9" step="0.1" />
          </div>
        </div>
        <button type="submit" style="margin-top:10px;">Compute Amdahl Ceiling</button>
      </form>
      <pre id="guideCalcOut" style="margin-top:10px;">Max Speedup = 1 / (1 - share).</pre>
      <h2>Frequently Asked Questions</h2>
      ${guide.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
    </section>
    <script type="application/ld+json">${safeJsonLd(faqLd)}</script>
    <script>
      document.getElementById("guideCalcForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const s = Number(document.getElementById("gShare").value) || 1;
        const c = Number(document.getElementById("gClaim").value) || 0;
        const maxX = (1 / (1 - s / 100)).toFixed(3);
        const ok = c <= s + 0.5;
        document.getElementById("guideCalcOut").textContent = ok
          ? "PLAUSIBLE: " + c + "% <= " + s + "% Amdahl limit (" + maxX + "x)."
          : "IMPOSSIBLE: " + c + "% exceeds " + s + "% Amdahl limit (" + maxX + "x).";
      });
    </script>
  `;

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${CANONICAL_URL}/guides/${guide.slug}`,
    bodyHtml,
  });
}

export function renderReportPage({ scenario = "hallucinated_amdahl_output", target = "" } = {}) {
  const sample = auditPerformancePrompt({
    prompt: target || getSampleAudit(scenario).improvedPrompt,
  });
  const chosen = target ? sample : getSampleAudit(scenario);
  const bodyHtml = `
    <section class="card">
      <span class="pill">Shareable PerfGuard Report</span>
      <h1>PerfGuard Grading Report · ${esc(chosen.grade)} (${chosen.score}/100)</h1>
      <p>${esc(chosen.summary)}</p>
      <p><img src="/badge.svg?score=${chosen.score}&verdict=${esc(chosen.verdict)}" alt="PerfGuard Badge" /></p>
      <pre>${esc(JSON.stringify(chosen, null, 2))}</pre>
      <p><a class="btn" href="/#prompt-grader">Run Your Own Prompt</a> <a class="btn btn-ghost" href="/#kit-checkout">Get $19 MIT Kit</a></p>
    </section>
  `;
  return layoutHtml({
    title: `PerfGuard Report (${chosen.verdict} ${chosen.score}/100) | ${SERVICE_NAME}`,
    description: chosen.summary,
    canonicalUrl: `${CANONICAL_URL}/report`,
    bodyHtml,
  });
}
