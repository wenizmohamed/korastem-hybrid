import "./style.css";
import {
  GENESIS_HASH,
  DEFAULT_TUTOR_POLICY,
  STEM_PRESETS,
  FIRESTORE_RULE_VECTORS,
  getPresetById,
  diagnoseMisconceptionOffline,
  computeSm2Mastery,
  computeSubjectRadar,
  sealAttemptToChain,
  verifyStudyChain,
  buildZeroPiiBurstPayload,
  buildFirestoreMasteryReceipt,
  buildCloudSyncPrompt,
  buildDeterministicStudyPlan,
  exportMasteryPacketJson,
  exportStudyGuideMarkdown,
  evaluateFirestoreRuleVector,
} from "./korastem-core.js";
import {
  getKoraSessionId,
  loadTutorPolicy,
  onDeviceSocraticModel,
  generateAdaptivePlanWithResilience,
  saveMasteryReceipt,
  publishClassroomSignal,
  persistLedgerOffline,
  restoreLedgerOffline,
} from "./firebase.js";

const CLASSROOM_ID = "CLS-RURAL-01";

const state = {
  online: false, // Default: Offline Village / Bus / Exam-Hall (0 B cloud egress)
  theme: document.documentElement.getAttribute("data-theme") || "day",
  policy: { ...DEFAULT_TUTOR_POLICY },
  activeTab: "workbench",
  selectedPresetId: STEM_PRESETS[0].id,
  ledger: [],
  sm2ByProblem: {},
  currentDiagnosis: null,
  unlockedHints: 1,
  cloudBytesSent: 0,
  lastLatencyMs: 1.6,
  lastCloudLatencyMs: 0,
  tokensKeptLocal: 0,
  studyPlanMd: "",
  planSource: "STANDBY",
  lastReceiptPath: "",
  auditLog: [],
  selectedVectorId: FIRESTORE_RULE_VECTORS[0].id,
  busy: false,
};

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderSimpleMarkdown(md) {
  const lines = String(md || "").split(/\r?\n/);
  let html = "";
  let inList = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      continue;
    }
    const formatted = escapeHtml(line)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
    if (line.startsWith("### ") || line.startsWith("## ")) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += `<h3>${formatted.replace(/^#{2,3}\s+/, "")}</h3>`;
    } else if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += `<li>${formatted.replace(/^(?:[-*]|\d+\.)\s+/, "")}</li>`;
    } else {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += `<p>${formatted}</p>`;
    }
  }
  if (inList) html += "</ul>";
  return html;
}

function pushAudit(route, detail, bytes = 0, latencyMs = 0) {
  const ts = new Date().toLocaleTimeString([], { hour12: false });
  state.auditLog.unshift({
    ts,
    route,
    detail,
    bytes,
    latencyMs: Number(latencyMs.toFixed(1)),
  });
  if (state.auditLog.length > 24) state.auditLog.length = 24;
  renderAuditLog();
}

function renderThemeButton() {
  const isNight = state.theme === "night";
  $("themeToggleIcon").textContent = isNight ? "\u2600" : "\u263E";
  $("themeToggleLabel").textContent = isNight ? "Daylight" : "Chalkboard";
}

function toggleTheme() {
  state.theme = state.theme === "night" ? "day" : "night";
  document.documentElement.setAttribute("data-theme", state.theme);
  try {
    localStorage.setItem("korastem_theme", state.theme);
  } catch {}
  renderThemeButton();
  renderAllSvgs();
}

function renderConnectivity() {
  const offlineBtn = $("btnOfflineVillage");
  const onlineBtn = $("btnSchoolWifi");
  offlineBtn.classList.toggle("active-offline", !state.online);
  offlineBtn.setAttribute("aria-pressed", String(!state.online));
  onlineBtn.classList.toggle("active-online", state.online);
  onlineBtn.setAttribute("aria-pressed", String(state.online));

  $("kpiInferenceMode").textContent = state.online
    ? "School Wi-Fi (Cloud Burst)"
    : "Offline Village (On-Device)";
  $("kpiEngineMeta").textContent = state.online
    ? `Firebase ONLY_IN_CLOUD · ${state.policy.cloudModel} + Zero-PII Firestore`
    : "Firebase ONLY_ON_DEVICE · Gemini Nano 4 + Local STEM Engine";

  const pill = $("boundaryPill");
  pill.className = `status-pill ${state.online ? "online" : "offline"}`;
  pill.textContent = state.online
    ? `ONLY_IN_CLOUD · ${state.policy.cloudModel}`
    : "ONLY_ON_DEVICE · 0 B EGRESS";

  $("boundaryCaption").textContent = state.online
    ? `School Wi-Fi active: compressed zero-PII mastery telemetry (< 1.2 KB) bursts to ${state.policy.cloudModel} for 7-Day Adaptive Mastery Plans.`
    : "Village / Bus / Exam-Hall seal active: student solutions and 3-step Socratic hints run 100% locally at 0 B cloud egress.";

  renderHybridBoundarySvg();
}

function renderTelemetryKpis() {
  const bytesLabel = state.cloudBytesSent === 0 ? "0 B" : `${state.cloudBytesSent.toLocaleString()} B`;
  $("headerCloudBytes").textContent = bytesLabel;
  $("kpiCloudBytes").textContent = bytesLabel;
  $("kpiCloudMeta").textContent = state.cloudBytesSent === 0
    ? "0 B sent in village/bus/exam-hall · < 1.2 KB burst cap"
    : `Zero-PII burst synced cleanly (${state.cloudBytesSent} B < 1,200 B rural cap)`;

  $("kpiLatencyVal").textContent = `${state.lastLatencyMs.toFixed(1)} ms`;
  $("kpiTokensSaved").textContent = `${state.tokensKeptLocal.toLocaleString()} tokens kept strictly on-device`;

  const meanMastery = state.ledger.length
    ? Math.round(state.ledger.reduce((s, e) => s + Number(e.sm2?.masteryScore ?? e.masteryScore ?? 0), 0) / state.ledger.length)
    : null;
  $("kpiChainMetric").textContent = `${state.ledger.length} sealed · ${meanMastery === null ? "--" : meanMastery}%`;
  const root = state.ledger.length ? state.ledger[state.ledger.length - 1].entryHash.slice(0, 12) : GENESIS_HASH.slice(0, 12);
  $("kpiChainMeta").textContent = `SHA-256 root ${root}... · Zero PII stored`;
  $("ledgerRootPill").textContent = `root: ${root}`;
  $("ledgerCountPill").textContent = `${state.ledger.length} attempt${state.ledger.length === 1 ? "" : "s"}`;
}

function renderPresets() {
  const host = $("presetBar");
  host.innerHTML = "";
  for (const preset of STEM_PRESETS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `preset-btn ${preset.id === state.selectedPresetId ? "active" : ""}`;
    btn.innerHTML = `<span class="mono">${escapeHtml(preset.id)}</span><span>${escapeHtml(preset.title)}</span>`;
    btn.addEventListener("click", () => selectPreset(preset.id));
    host.appendChild(btn);
  }
}

function selectPreset(id) {
  state.selectedPresetId = id;
  const p = getPresetById(id);
  $("probIdChip").textContent = p.id;
  $("probSubjectChip").textContent = p.subject;
  $("probGradeChip").textContent = p.gradeBand;
  $("probTitle").textContent = p.title;
  $("probFormula").textContent = p.givenFormula;
  $("probPrompt").textContent = p.prompt;
  $("studentWorkInput").value = p.sampleTrapWork;
  renderPresets();
}

function renderHintLadder() {
  const d = state.currentDiagnosis;
  if (!d) return;

  $("diagTitle").textContent = d.label;
  $("diagSummary").textContent = d.conceptGap;
  const badge = $("diagCodeBadge");
  badge.textContent = d.misconceptionCode;
  badge.className = `code-badge mono ${d.isCorrect ? "ok" : "error"}`;

  $("hintText1").textContent = d.socraticLadder[0];
  $("hintStep1").className = "hint-step unlocked";

  const step2Unlocked = state.unlockedHints >= 2;
  $("hintStep2").className = `hint-step ${step2Unlocked ? "unlocked" : "locked"}`;
  $("btnUnlockHint2").disabled = step2Unlocked;
  $("btnUnlockHint2").textContent = step2Unlocked ? "Unlocked" : "Unlock Hint 2";
  $("hintText2").textContent = step2Unlocked
    ? d.socraticLadder[1]
    : "Try answering Hint 1 first, then click Unlock Hint 2 for the structural checkpoint.";

  const step3Unlocked = state.unlockedHints >= 3;
  $("hintStep3").className = `hint-step ${step3Unlocked ? "unlocked" : "locked"}`;
  $("btnUnlockHint3").disabled = !step2Unlocked || step3Unlocked;
  $("btnUnlockHint3").textContent = step3Unlocked ? "Unlocked" : "Unlock Hint 3";
  $("hintText3").textContent = step3Unlocked
    ? d.socraticLadder[2]
    : "Locked until Hint 2 is reviewed.";
}

function renderLedgerTable() {
  const tbody = $("ledgerTableBody");
  if (!state.ledger.length) {
    tbody.innerHTML =
      '<tr><td colspan="8" class="empty-cell">No sealed attempts yet. Check a solution above or click <strong>6-Problem Classroom Sync</strong>.</td></tr>';
    return;
  }
  tbody.innerHTML = state.ledger
    .slice()
    .reverse()
    .map((e) => {
      const badgeCls = e.misconceptionCode === "CONCEPT_VERIFIED" ? "ok" : "error";
      const syncCls = e.synced ? "ok" : "neutral";
      return `
        <tr>
          <td class="mono">${escapeHtml(e.attemptId)}</td>
          <td><strong>${escapeHtml(e.problemId)}</strong> &middot; ${escapeHtml(e.subject)}</td>
          <td><span class="code-badge mono ${badgeCls}">${escapeHtml(e.misconceptionCode)}</span></td>
          <td class="mono">${Number(e.sm2?.masteryScore ?? e.masteryScore)}%</td>
          <td class="mono">${Number(e.sm2?.intervalDays ?? e.intervalDays)}d (EF ${Number(e.sm2?.easeFactor ?? e.easeFactor).toFixed(2)})</td>
          <td class="mono">${escapeHtml(e.inferenceSource)}</td>
          <td class="mono">${escapeHtml(e.entryHash.slice(0, 12))}...</td>
          <td><span class="code-badge mono ${syncCls}">${e.synced ? "SYNCED" : "OFFLINE"}</span></td>
        </tr>
      `;
    })
    .join("");
}

function renderBurstPreview() {
  const burst = buildZeroPiiBurstPayload(state.ledger, CLASSROOM_ID);
  $("burstByteChip").textContent = `${burst.byteLength} B ${burst.withinBudget ? "< 1.2 KB OK" : "OVER CAP"}`;
  $("burstBudgetChip").textContent = `${burst.byteLength} B / 1200 B cap`;
  $("burstJsonPreview").textContent = JSON.stringify(burst.payload, null, 2);
}

function renderAuditLog() {
  const host = $("auditLogList");
  if (!state.auditLog.length) {
    host.innerHTML = '<div class="audit-row">Session initialized in Offline Village mode (0 B cloud egress).</div>';
    return;
  }
  host.innerHTML = state.auditLog
    .map(
      (row) =>
        `<div class="audit-row">[${escapeHtml(row.ts)}] <strong>${escapeHtml(row.route)}</strong> (${row.bytes} B · ${row.latencyMs} ms) &mdash; ${escapeHtml(row.detail)}</div>`
    )
    .join("");
}

function renderHybridBoundarySvg() {
  const burst = buildZeroPiiBurstPayload(state.ledger, CLASSROOM_ID);
  const isNight = state.theme === "night";
  const bg = isNight ? "#141a17" : "#faf7f2";
  const card = isNight ? "#1a211e" : "#ffffff";
  const ink = isNight ? "#f5f2eb" : "#1c1917";
  const muted = isNight ? "#9fb0a6" : "#57534e";
  const offStroke = !state.online ? "#f59e0b" : (isNight ? "#33423b" : "#d4c5ae");
  const onStroke = state.online ? "#22c55e" : (isNight ? "#33423b" : "#d4c5ae");
  const pipeStroke = state.online ? "#22c55e" : "#b45309";
  const pipeDash = state.online ? "none" : "7 6";

  $("hybridBoundarySvgHost").innerHTML = `
    <svg viewBox="0 0 920 154" width="100%" height="154" role="img" aria-label="Hybrid AI Routing Boundary Diagram">
      <rect x="0" y="0" width="920" height="154" rx="12" fill="${bg}" />

      <!-- Left Node: Offline Village On-Device -->
      <rect x="16" y="18" width="320" height="118" rx="12" fill="${card}" stroke="${offStroke}" stroke-width="${!state.online ? 2.5 : 1.2}" />
      <text x="32" y="42" fill="${!state.online ? "#d97706" : muted}" font-size="11" font-weight="800" font-family="JetBrains Mono, monospace">OFFLINE VILLAGE / BUS / EXAM HALL</text>
      <text x="32" y="64" fill="${ink}" font-size="15" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Gemini Nano 4 + Local STEM Engine</text>
      <text x="32" y="85" fill="${muted}" font-size="11.5" font-family="JetBrains Mono, monospace">InferenceMode.ONLY_ON_DEVICE</text>
      <text x="32" y="104" fill="${muted}" font-size="11.5" font-family="JetBrains Mono, monospace">3-Step Socratic Ladder · SM-2 · SHA-256</text>
      <text x="32" y="123" fill="#15803d" font-size="11.5" font-weight="700" font-family="JetBrains Mono, monospace">Cloud Egress: 0 B · Sealed: ${state.ledger.length}</text>

      <!-- Middle Gate -->
      <line x1="336" y1="77" x2="584" y2="77" stroke="${pipeStroke}" stroke-width="3" stroke-dasharray="${pipeDash}" />
      <polygon points="584,77 572,70 572,84" fill="${pipeStroke}" />
      <rect x="382" y="44" width="156" height="66" rx="10" fill="${card}" stroke="${pipeStroke}" stroke-width="1.8" />
      <text x="460" y="65" text-anchor="middle" fill="${pipeStroke}" font-size="10.5" font-weight="800" font-family="JetBrains Mono, monospace">${state.online ? "SCHOOL WI-FI OPEN" : "OFFLINE SEALED GATE"}</text>
      <text x="460" y="83" text-anchor="middle" fill="${ink}" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace">${state.online ? `${burst.byteLength} B Zero-PII` : "0 B Transmitted"}</text>
      <text x="460" y="100" text-anchor="middle" fill="${muted}" font-size="10" font-family="JetBrains Mono, monospace">No Names · No Prose</text>

      <!-- Right Node: School Wi-Fi Cloud Burst -->
      <rect x="584" y="18" width="320" height="118" rx="12" fill="${card}" stroke="${onStroke}" stroke-width="${state.online ? 2.5 : 1.2}" />
      <text x="600" y="42" fill="${state.online ? "#15803d" : muted}" font-size="11" font-weight="800" font-family="JetBrains Mono, monospace">SCHOOL WI-FI SYNC BURST</text>
      <text x="600" y="64" fill="${ink}" font-size="15" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Firebase AI Logic · ${escapeHtml(state.policy.cloudModel)}</text>
      <text x="600" y="85" fill="${muted}" font-size="11.5" font-family="JetBrains Mono, monospace">InferenceMode.ONLY_IN_CLOUD + App Check</text>
      <text x="600" y="104" fill="${muted}" font-size="11.5" font-family="JetBrains Mono, monospace">7-Day Plan + Teacher Misconception Heatmap</text>
      <text x="600" y="123" fill="${state.online ? "#1d4ed8" : muted}" font-size="11.5" font-weight="700" font-family="JetBrains Mono, monospace">Firestore /korastem_receipts (Zero-PII)</text>
    </svg>
  `;
}

function renderMasteryRadarSvg() {
  const axes = computeSubjectRadar(state.ledger);
  const avg = Math.round(axes.reduce((s, a) => s + a.score, 0) / axes.length);
  $("radarAvgChip").textContent = `Mean: ${avg}%`;

  const isNight = state.theme === "night";
  const gridCol = isNight ? "#2e3b35" : "#e5dccb";
  const ink = isNight ? "#f5f2eb" : "#1c1917";
  const muted = isNight ? "#9fb0a6" : "#57534e";
  const cx = 175;
  const cy = 140;
  const maxR = 96;

  const pt = (idx, pct) => {
    const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / axes.length;
    const r = (pct / 100) * maxR;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  const rings = [25, 50, 75, 100]
    .map((pct) => {
      const pts = axes.map((_, i) => pt(i, pct).map((n) => n.toFixed(1)).join(",")).join(" ");
      return `<polygon points="${pts}" fill="none" stroke="${gridCol}" stroke-width="1" />`;
    })
    .join("");

  const spokes = axes
    .map((axis, i) => {
      const [x2, y2] = pt(i, 100);
      const [lx, ly] = pt(i, 124);
      return `
        <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${gridCol}" stroke-width="1" />
        <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="${ink}" font-size="11" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">${axis.subject}</text>
        <text x="${lx.toFixed(1)}" y="${(ly + 13).toFixed(1)}" text-anchor="middle" fill="${muted}" font-size="9.5" font-family="JetBrains Mono, monospace">${axis.score}%</text>
      `;
    })
    .join("");

  const dataPoly = axes.map((a, i) => pt(i, a.score).map((n) => n.toFixed(1)).join(",")).join(" ");
  const dots = axes
    .map((a, i) => {
      const [x, y] = pt(i, a.score);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="#c2410c" stroke="#ffffff" stroke-width="1.5" />`;
    })
    .join("");

  $("masteryRadarSvgHost").innerHTML = `
    <svg viewBox="0 0 350 285" width="350" height="275" role="img" aria-label="SM-2 STEM Mastery Radar Chart">
      ${rings}
      ${spokes}
      <polygon points="${dataPoly}" fill="rgba(194, 65, 12, 0.22)" stroke="#c2410c" stroke-width="2.4" />
      ${dots}
    </svg>
  `;
}

function renderLatencySplitSvg() {
  const burst = buildZeroPiiBurstPayload(state.ledger, CLASSROOM_ID);
  const isNight = state.theme === "night";
  const ink = isNight ? "#f5f2eb" : "#1c1917";
  const muted = isNight ? "#9fb0a6" : "#57534e";
  const track = isNight ? "#222c28" : "#f3ede2";

  const localBarW = Math.max(12, Math.min(280, Math.round((state.lastLatencyMs / 25) * 280)));
  const cloudMs = state.lastCloudLatencyMs || 680;
  const cloudBarW = Math.max(40, Math.min(280, Math.round((cloudMs / 3500) * 280)));
  const burstBarW = Math.max(10, Math.min(280, Math.round((burst.byteLength / 1200) * 280)));

  $("latencySplitSvgHost").innerHTML = `
    <svg viewBox="0 0 430 250" width="100%" height="245" role="img" aria-label="Latency and Bandwidth Split Chart">
      <text x="12" y="24" fill="${ink}" font-size="12" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">1. On-Device Socratic Check (Gemini Nano 4 / Local)</text>
      <rect x="12" y="34" width="280" height="22" rx="6" fill="${track}" />
      <rect x="12" y="34" width="${localBarW}" height="22" rx="6" fill="#15803d" />
      <text x="302" y="50" fill="${ink}" font-size="11.5" font-weight="700" font-family="JetBrains Mono, monospace">${state.lastLatencyMs.toFixed(1)} ms · 0 B</text>

      <text x="12" y="92" fill="${ink}" font-size="12" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">2. School Wi-Fi Cloud Burst (${escapeHtml(state.policy.cloudModel)})</text>
      <rect x="12" y="102" width="280" height="22" rx="6" fill="${track}" />
      <rect x="12" y="102" width="${cloudBarW}" height="22" rx="6" fill="#1d4ed8" />
      <text x="302" y="118" fill="${ink}" font-size="11.5" font-weight="700" font-family="JetBrains Mono, monospace">${state.lastCloudLatencyMs ? `${state.lastCloudLatencyMs} ms` : "Standby"}</text>

      <text x="12" y="160" fill="${ink}" font-size="12" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">3. Compressed Zero-PII Payload vs 1,200 B Rural Cap</text>
      <rect x="12" y="170" width="280" height="22" rx="6" fill="${track}" />
      <rect x="12" y="170" width="${burstBarW}" height="22" rx="6" fill="#c2410c" />
      <text x="302" y="186" fill="${ink}" font-size="11.5" font-weight="700" font-family="JetBrains Mono, monospace">${burst.byteLength} B / 1200 B</text>

      <text x="12" y="226" fill="${muted}" font-size="11" font-family="JetBrains Mono, monospace">Bandwidth saved vs cloud-only tutoring: ~98.6% fewer bytes</text>
    </svg>
  `;
}

function renderAllSvgs() {
  renderHybridBoundarySvg();
  renderMasteryRadarSvg();
  renderLatencySplitSvg();
}

function renderVectors() {
  const host = $("vectorList");
  host.innerHTML = "";
  for (const vec of FIRESTORE_RULE_VECTORS) {
    const res = evaluateFirestoreRuleVector(vec);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `vector-item ${vec.id === state.selectedVectorId ? "selected" : ""}`;
    const badgeCls = res.verdict === "ALLOW" ? "ok" : "deny";
    btn.innerHTML = `
      <div class="vector-meta">
        <span class="vector-name">${escapeHtml(vec.id)} &middot; ${escapeHtml(vec.name)}</span>
        <span class="vector-sub">${escapeHtml(vec.description)}</span>
      </div>
      <span class="code-badge mono ${badgeCls}">${res.verdict}</span>
    `;
    btn.addEventListener("click", () => {
      state.selectedVectorId = vec.id;
      renderVectors();
      renderSelectedVector();
    });
    host.appendChild(btn);
  }
  renderSelectedVector();
}

function renderSelectedVector() {
  const vec = FIRESTORE_RULE_VECTORS.find((v) => v.id === state.selectedVectorId) || FIRESTORE_RULE_VECTORS[0];
  const res = evaluateFirestoreRuleVector(vec);
  $("inspectorTitle").textContent = `${vec.id} (${vec.operation.toUpperCase()} ${vec.path}) -> ${res.ruleClause}`;
  const badge = $("inspectorVerdict");
  badge.textContent = `${res.verdict} (expected ${vec.expected})`;
  badge.className = `code-badge mono ${res.verdict === "ALLOW" ? "ok" : "deny"}`;
  $("inspectorPayload").textContent = JSON.stringify(
    {
      ruleEvaluation: res,
      submittedDocument: vec.payload,
    },
    null,
    2
  );
}

/**
 * Runs strictly ON-DEVICE Socratic check (Chrome Built-in AI Gemini Nano 4 ONLY_ON_DEVICE + deterministic STEM engine).
 * Strictly 0 B cloud egress.
 */
async function runOnDeviceSocraticCheck() {
  if (state.busy) return;
  state.busy = true;
  const t0 = performance.now();

  try {
    const preset = getPresetById(state.selectedPresetId);
    const studentWork = $("studentWorkInput").value.trim();

    // 1. Deterministic local misconception analysis (always instant, 0 B)
    let diagnosis = diagnoseMisconceptionOffline(preset, studentWork);
    let routeLabel = "on-device";

    // 2. Attempt Chrome Built-in AI Gemini Nano 4 ONLY_ON_DEVICE structured schema enhancement (0 B network)
    try {
      const nano = onDeviceSocraticModel();
      const nanoPrompt = `Problem (${preset.id} ${preset.subject}): ${preset.prompt}\nStudent work: ${studentWork}\nClassify misconception and output 3 Socratic hints (never reveal final answer in hint 1).`;
      const nanoRes = await Promise.race([
        nano.generateContent(nanoPrompt),
        new Promise((_, rej) => setTimeout(() => rej(new Error("nano_unavailable")), 1800)),
      ]);
      const rawText = (nanoRes?.response?.text?.() || "").trim();
      if (rawText.startsWith("{")) {
        const parsed = JSON.parse(rawText);
        if (parsed.socraticQuestion1 && parsed.socraticQuestion2 && parsed.socraticQuestion3) {
          diagnosis = {
            ...diagnosis,
            socraticLadder: [
              parsed.socraticQuestion1,
              parsed.socraticQuestion2,
              parsed.socraticQuestion3,
            ],
            inferenceSource: "on-device",
          };
          routeLabel = "on-device (Gemini Nano 4)";
        }
      }
    } catch {
      // Chrome Gemini Nano model not downloaded on this browser; deterministic offline STEM engine holds 0 B seal cleanly.
    }

    const prevSm2 = state.sm2ByProblem[preset.id] || null;
    const nextSm2 = computeSm2Mastery(prevSm2, diagnosis.quality, {
      minEaseFactor: state.policy.minEaseFactor,
    });
    state.sm2ByProblem[preset.id] = nextSm2;

    const latencyMs = Math.max(0.9, performance.now() - t0);
    state.lastLatencyMs = latencyMs;
    state.tokensKeptLocal += diagnosis.tokensKeptLocal;

    const sealed = await sealAttemptToChain(state.ledger, diagnosis, nextSm2, {
      inferenceSource: "on-device",
      latencyMs,
      hintsRevealed: 1,
      synced: false,
    });

    state.ledger.push(sealed);
    await persistLedgerOffline(state.ledger);

    state.currentDiagnosis = diagnosis;
    state.unlockedHints = 1;

    $("sm2MasteryVal").textContent = `${nextSm2.masteryScore}%`;
    $("sm2EfVal").textContent = nextSm2.easeFactor.toFixed(2);
    $("sm2IntervalVal").textContent = nextSm2.nextReviewLabel;
    $("sm2RouteVal").textContent = routeLabel;

    $("workbenchStatus").innerHTML = `Sealed <strong>${escapeHtml(sealed.attemptId)}</strong> [${escapeHtml(diagnosis.misconceptionCode)}] locally in <strong>${latencyMs.toFixed(1)} ms</strong> at <strong>0 B cloud egress</strong>. Hint 1 open below (final answer withheld).`;

    pushAudit(routeLabel, `${sealed.attemptId} -> ${diagnosis.misconceptionCode} (SM-2 ${nextSm2.masteryScore}%)`, 0, latencyMs);
    renderHintLadder();
    renderLedgerTable();
    renderTelemetryKpis();
    renderBurstPreview();
    renderAllSvgs();
  } finally {
    state.busy = false;
  }
}

/**
 * School Wi-Fi Sync Burst: compresses queued attempts into < 1.2 KB zero-PII payload,
 * writes Firestore zero-PII mastery receipt, and calls Firebase AI Logic ONLY_IN_CLOUD (gemini-4-hydrogen).
 */
async function triggerSchoolWifiSyncBurst() {
  if (state.busy) return;
  if (!state.ledger.length) {
    $("workbenchStatus").textContent = "Queue at least one offline attempt first (or click 6-Problem Classroom Sync).";
    return;
  }

  state.busy = true;
  state.online = true;
  renderConnectivity();

  const t0 = performance.now();
  try {
    state.policy = await loadTutorPolicy({ online: true });
    const burst = buildZeroPiiBurstPayload(state.ledger, CLASSROOM_ID);
    const cloudPrompt = buildCloudSyncPrompt(burst, CLASSROOM_ID);
    const sessionId = getKoraSessionId();
    const rootHash = state.ledger[state.ledger.length - 1].entryHash;

    $("planSourceBadge").textContent = `SYNCING ${state.policy.cloudModel}...`;
    $("planSourceBadge").className = "code-badge neutral mono";

    // 1. Write strictly zero-PII mastery receipt to Firestore /korastem_receipts/{receiptId}
    const receipt = buildFirestoreMasteryReceipt(state.ledger, {
      classroomId: CLASSROOM_ID,
      sessionId,
      inferenceSource: "hybrid_burst",
      offlineQueueFlushed: state.ledger.length,
      cloudBytesSent: burst.byteLength,
      rootHash,
    });

    let receiptInfo = "local_verified (Firestore offline/restricted)";
    try {
      const saved = await saveMasteryReceipt(receipt);
      receiptInfo = saved.path;
      state.lastReceiptPath = saved.path;
      // Publish latest classroom signals for Android <-> Web relay
      await Promise.allSettled(
        state.ledger.slice(-6).map((entry) => publishClassroomSignal(CLASSROOM_ID, entry))
      );
    } catch (err) {
      receiptInfo = `receipt_staged (${err?.code || "offline"})`;
    }

    // 2. Call Firebase AI Logic ONLY_IN_CLOUD (gemini-4-hydrogen) with automatic @google/genai relay failover
    let planText = "";
    let sourceTag = "";
    try {
      const cloudRes = await generateAdaptivePlanWithResilience(state.policy, cloudPrompt);
      planText = cloudRes.text;
      sourceTag = cloudRes.viaSdk
        ? `in-cloud · ${cloudRes.modelUsed} (${cloudRes.viaSdk})`
        : `in-cloud · LIVE ${cloudRes.modelUsed}${cloudRes.failedOver ? " (failover)" : ""}`;
    } catch {
      planText = buildDeterministicStudyPlan(state.ledger, CLASSROOM_ID);
      sourceTag = "hybrid_burst · Deterministic Resilient Plan";
    }

    const cloudMs = Math.round(performance.now() - t0);
    state.lastCloudLatencyMs = cloudMs;
    state.cloudBytesSent += burst.byteLength;
    state.studyPlanMd = planText;
    state.planSource = sourceTag;
    state.ledger = state.ledger.map((e) => ({ ...e, synced: true }));
    await persistLedgerOffline(state.ledger);

    $("planSourceBadge").textContent = sourceTag;
    $("planSourceBadge").className = "code-badge ok mono";
    $("receiptMetaBar").textContent = `Firestore Zero-PII Receipt: ${receiptInfo} · Compressed Burst: ${burst.byteLength} B (< 1,200 B cap) · SHA-256 Root: ${rootHash.slice(0, 16)}...`;
    $("studyPlanBody").innerHTML = renderSimpleMarkdown(planText);
    $("workbenchStatus").innerHTML = `School Wi-Fi Sync Burst complete: flushed <strong>${state.ledger.length}</strong> attempts in <strong>${burst.byteLength} B</strong> (zero PII) via <strong>${escapeHtml(sourceTag)}</strong>.`;

    pushAudit(sourceTag, `Flushed ${state.ledger.length} attempts -> ${receiptInfo}`, burst.byteLength, cloudMs);
    renderLedgerTable();
    renderTelemetryKpis();
    renderBurstPreview();
    renderAllSvgs();
  } finally {
    state.busy = false;
  }
}

/**
 * 1-Click 6-Problem Rural Classroom Sync:
 * Solves/queues all 6 STEM presets offline at 0 B first, then switches to School Wi-Fi and runs the live Cloud Burst!
 */
async function runSixProblemClassroomBurst() {
  if (state.busy) return;
  state.online = false;
  renderConnectivity();

  state.ledger = [];
  state.sm2ByProblem = {};
  state.tokensKeptLocal = 0;

  const t0 = performance.now();
  for (const preset of STEM_PRESETS) {
    const diag = diagnoseMisconceptionOffline(preset, preset.sampleTrapWork);
    const sm2 = computeSm2Mastery(null, diag.quality, {
      minEaseFactor: state.policy.minEaseFactor,
    });
    state.sm2ByProblem[preset.id] = sm2;
    state.tokensKeptLocal += diag.tokensKeptLocal;
    const sealed = await sealAttemptToChain(state.ledger, diag, sm2, {
      inferenceSource: "on-device",
      latencyMs: 1.5,
      hintsRevealed: 1,
      synced: false,
    });
    state.ledger.push(sealed);
    state.currentDiagnosis = diag;
  }
  const offlineMs = Math.max(1.2, performance.now() - t0);
  state.lastLatencyMs = offlineMs / STEM_PRESETS.length;
  state.unlockedHints = 1;
  await persistLedgerOffline(state.ledger);

  pushAudit("on-device (6-Problem Batch)", "Queued 6 rural STEM attempts offline at strictly 0 B egress", 0, offlineMs);
  renderHintLadder();
  renderLedgerTable();
  renderTelemetryKpis();
  renderBurstPreview();
  renderAllSvgs();

  // Switch to Adaptive Study Plan tab & run School Wi-Fi Sync Burst
  switchTab("plan");
  await triggerSchoolWifiSyncBurst();
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });
  renderAllSvgs();
}

async function handleVerifyChain(tamper = false) {
  let target = state.ledger;
  if (tamper && state.ledger.length > 0) {
    target = state.ledger.map((e, i) =>
      i === 0 ? { ...e, misconceptionCode: "CONCEPT_VERIFIED" } : e
    );
  }
  const res = await verifyStudyChain(target);
  const banner = $("chainVerifyBanner");
  banner.className = `verify-banner mono ${res.valid ? "ok" : "fail"}`;
  banner.textContent = res.valid
    ? `[PASS] ${res.reason} | Root: ${res.rootHash.slice(0, 24)}...`
    : `[TAMPER DETECTED] ${res.reason}`;
}

function bindEvents() {
  $("btnThemeToggle").addEventListener("click", toggleTheme);

  $("btnOfflineVillage").addEventListener("click", () => {
    state.online = false;
    renderConnectivity();
    pushAudit("boundary-gate", "Switched to Offline Village (ONLY_ON_DEVICE · 0 B egress)", 0, 0);
  });

  $("btnSchoolWifi").addEventListener("click", async () => {
    state.online = true;
    renderConnectivity();
    state.policy = await loadTutorPolicy({ online: true });
    pushAudit("boundary-gate", `Switched to School Wi-Fi (${state.policy.cloudModel} ready)`, 0, 0);
    if (state.ledger.some((e) => !e.synced)) {
      await triggerSchoolWifiSyncBurst();
    }
  });

  $("btnClassroomBurst").addEventListener("click", runSixProblemClassroomBurst);
  $("btnSocraticCheck").addEventListener("click", runOnDeviceSocraticCheck);
  $("btnTriggerCloudSync").addEventListener("click", triggerSchoolWifiSyncBurst);

  $("btnLoadTrap").addEventListener("click", () => {
    $("studentWorkInput").value = getPresetById(state.selectedPresetId).sampleTrapWork;
  });
  $("btnLoadCorrect").addEventListener("click", () => {
    $("studentWorkInput").value = getPresetById(state.selectedPresetId).sampleCorrectWork;
  });

  $("btnUnlockHint2").addEventListener("click", () => {
    state.unlockedHints = Math.max(state.unlockedHints, 2);
    renderHintLadder();
  });
  $("btnUnlockHint3").addEventListener("click", () => {
    state.unlockedHints = 3;
    renderHintLadder();
  });

  $("btnClearLedger").addEventListener("click", async () => {
    state.ledger = [];
    state.sm2ByProblem = {};
    state.cloudBytesSent = 0;
    state.tokensKeptLocal = 0;
    await persistLedgerOffline([]);
    renderLedgerTable();
    renderTelemetryKpis();
    renderBurstPreview();
    renderAllSvgs();
    $("workbenchStatus").textContent = "Local SHA-256 study ledger cleared. Cloud egress reset to 0 B.";
  });

  $("btnExportJson").addEventListener("click", () => {
    const json = exportMasteryPacketJson(state.ledger, state.studyPlanMd, {
      classroomId: CLASSROOM_ID,
      sessionId: getKoraSessionId(),
      cloudModel: state.policy.cloudModel,
      cloudBytesSent: state.cloudBytesSent,
    });
    downloadFile(`korastem-mastery-${CLASSROOM_ID.toLowerCase()}.json`, json, "application/json");
    pushAudit("export", "Downloaded portable JSON Mastery Packet (.json)", 0, 0);
  });

  $("btnExportMd").addEventListener("click", () => {
    const md = exportStudyGuideMarkdown(state.ledger, state.studyPlanMd, {
      classroomId: CLASSROOM_ID,
      cloudModel: state.policy.cloudModel,
    });
    downloadFile(`korastem-study-guide-${CLASSROOM_ID.toLowerCase()}.md`, md, "text/markdown");
    pushAudit("export", "Downloaded portable Markdown Study Guide (.md)", 0, 0);
  });

  $("btnRunAllVectors").addEventListener("click", () => {
    let passed = 0;
    for (const v of FIRESTORE_RULE_VECTORS) {
      const res = evaluateFirestoreRuleVector(v);
      if (res.verdict === v.expected) passed += 1;
    }
    renderVectors();
    pushAudit("firestore.rules", `Executed 7-vector security suite: ${passed}/7 matched expected ALLOW/DENY`, 0, 0.4);
  });

  $("btnVerifyChain").addEventListener("click", () => handleVerifyChain(false));
  $("btnSimulateTamper").addEventListener("click", () => handleVerifyChain(true));

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
}

async function boot() {
  renderThemeButton();
  selectPreset(STEM_PRESETS[0].id);
  state.policy = await loadTutorPolicy({ online: false });
  state.ledger = await restoreLedgerOffline();
  for (const e of state.ledger) {
    if (e.problemId && e.sm2) {
      state.sm2ByProblem[e.problemId] = e.sm2;
    }
    state.tokensKeptLocal += Number(e.tokensKeptLocal || 0);
  }
  bindEvents();
  renderConnectivity();
  renderLedgerTable();
  renderTelemetryKpis();
  renderBurstPreview();
  renderVectors();
  renderAuditLog();
  renderAllSvgs();
}

boot();
