import { describe, it, expect } from "vitest";
import {
  GENESIS_HASH,
  PROTOCOL_VERSION,
  MAX_BURST_BYTES,
  DEFAULT_TUTOR_POLICY,
  MISCONCEPTION_CODES,
  MISCONCEPTION_CATALOG,
  STEM_PRESETS,
  SOCRATIC_NANO_SCHEMA,
  CLOUD_TUTOR_SYSTEM,
  FIRESTORE_RULE_VECTORS,
  getPresetById,
  scrubPii,
  diagnoseMisconceptionOffline,
  computeSm2Mastery,
  computeSubjectRadar,
  sha256Hex,
  sealAttemptToChain,
  verifyStudyChain,
  aggregateMisconceptionCounts,
  buildZeroPiiBurstPayload,
  buildFirestoreMasteryReceipt,
  buildCloudSyncPrompt,
  buildDeterministicStudyPlan,
  exportMasteryPacketJson,
  exportStudyGuideMarkdown,
  evaluateFirestoreRuleVector,
} from "../src/korastem-core.js";

describe("KoraSTEM Core STEM Presets & Misconception Classification", () => {
  it("exposes exactly 6 interactive STEM presets spanning 6 STEM domains", () => {
    expect(STEM_PRESETS).toHaveLength(6);
    const ids = STEM_PRESETS.map((p) => p.id);
    expect(ids).toEqual(["PHY-01", "CALC-02", "CHEM-03", "ELEC-04", "ALG-05", "BIO-06"]);
    const subjects = new Set(STEM_PRESETS.map((p) => p.subject));
    expect(subjects.size).toBe(6);
  });

  it("defines all 7 misconception codes in catalog and Nano JSON schema", () => {
    expect(MISCONCEPTION_CODES).toHaveLength(7);
    for (const code of MISCONCEPTION_CODES) {
      expect(MISCONCEPTION_CATALOG[code]).toBeDefined();
      expect(SOCRATIC_NANO_SCHEMA.properties.misconceptionCode.enum).toContain(code);
    }
  });

  it("PHY-01 detects SIGN_ERROR on upward-gravity trap work", () => {
    const p = getPresetById("PHY-01");
    const res = diagnoseMisconceptionOffline(p, p.sampleTrapWork);
    expect(res.misconceptionCode).toBe("SIGN_ERROR");
    expect(res.isCorrect).toBe(false);
    expect(res.inferenceSource).toBe("on-device");
    expect(res.quality).toBe(2);
  });

  it("PHY-01 detects CONCEPT_VERIFIED on correct gravitational sign work", () => {
    const p = getPresetById("PHY-01");
    const res = diagnoseMisconceptionOffline(p, p.sampleCorrectWork);
    expect(res.misconceptionCode).toBe("CONCEPT_VERIFIED");
    expect(res.isCorrect).toBe(true);
    expect(res.quality).toBe(5);
  });

  it("CALC-02 detects CHAIN_RULE_OMISSION when inner derivative 6x is dropped", () => {
    const p = getPresetById("CALC-02");
    const res = diagnoseMisconceptionOffline(p, p.sampleTrapWork);
    expect(res.misconceptionCode).toBe("CHAIN_RULE_OMISSION");
    expect(res.isCorrect).toBe(false);
  });

  it("CALC-02 verifies 6x cos(3x^2 + 1) as CONCEPT_VERIFIED", () => {
    const p = getPresetById("CALC-02");
    const res = diagnoseMisconceptionOffline(p, p.sampleCorrectWork);
    expect(res.misconceptionCode).toBe("CONCEPT_VERIFIED");
    expect(res.isCorrect).toBe(true);
  });

  it("CHEM-03 detects STOICHIOMETRY_RATIO when student ignores limiting O2", () => {
    const p = getPresetById("CHEM-03");
    const res = diagnoseMisconceptionOffline(p, p.sampleTrapWork);
    expect(res.misconceptionCode).toBe("STOICHIOMETRY_RATIO");
    expect(res.isCorrect).toBe(false);
  });

  it("CHEM-03 verifies 2.0 mol H2O from limiting O2 as CONCEPT_VERIFIED", () => {
    const p = getPresetById("CHEM-03");
    const res = diagnoseMisconceptionOffline(p, p.sampleCorrectWork);
    expect(res.misconceptionCode).toBe("CONCEPT_VERIFIED");
    expect(res.isCorrect).toBe(true);
  });

  it("ELEC-04 detects PARALLEL_RESISTOR_SUM when resistors are summed as 9 Ohm", () => {
    const p = getPresetById("ELEC-04");
    const res = diagnoseMisconceptionOffline(p, p.sampleTrapWork);
    expect(res.misconceptionCode).toBe("PARALLEL_RESISTOR_SUM");
    expect(res.isCorrect).toBe(false);
  });

  it("ELEC-04 verifies reciprocal parallel equivalent 2 Ohm as CONCEPT_VERIFIED", () => {
    const p = getPresetById("ELEC-04");
    const res = diagnoseMisconceptionOffline(p, p.sampleCorrectWork);
    expect(res.misconceptionCode).toBe("CONCEPT_VERIFIED");
    expect(res.isCorrect).toBe(true);
  });

  it("ALG-05 detects DISCRIMINANT_SIGN when -4(1)(-5) is evaluated as -20", () => {
    const p = getPresetById("ALG-05");
    const res = diagnoseMisconceptionOffline(p, p.sampleTrapWork);
    expect(res.misconceptionCode).toBe("DISCRIMINANT_SIGN");
    expect(res.isCorrect).toBe(false);
  });

  it("ALG-05 verifies Delta = 36 and roots 5, -1 as CONCEPT_VERIFIED", () => {
    const p = getPresetById("ALG-05");
    const res = diagnoseMisconceptionOffline(p, p.sampleCorrectWork);
    expect(res.misconceptionCode).toBe("CONCEPT_VERIFIED");
    expect(res.isCorrect).toBe(true);
  });

  it("BIO-06 detects UNIT_CONVERSION when 30 g/L is misconverted to 0.3%", () => {
    const p = getPresetById("BIO-06");
    const res = diagnoseMisconceptionOffline(p, p.sampleTrapWork);
    expect(res.misconceptionCode).toBe("UNIT_CONVERSION");
    expect(res.isCorrect).toBe(false);
  });

  it("BIO-06 verifies 3.0% hypertonic crenation as CONCEPT_VERIFIED", () => {
    const p = getPresetById("BIO-06");
    const res = diagnoseMisconceptionOffline(p, p.sampleCorrectWork);
    expect(res.misconceptionCode).toBe("CONCEPT_VERIFIED");
    expect(res.isCorrect).toBe(true);
  });

  it("handles blank student work gracefully without crashing", () => {
    const res = diagnoseMisconceptionOffline("PHY-01", "");
    expect(res.misconceptionCode).toBe("SIGN_ERROR");
    expect(res.quality).toBe(1);
    expect(res.socraticLadder).toHaveLength(3);
  });

  it("getPresetById falls back safely to PHY-01 on unknown ID", () => {
    expect(getPresetById("UNKNOWN-99").id).toBe("PHY-01");
  });
});

describe("3-Step Socratic Hint Ladder No-Spoiler Invariant", () => {
  for (const preset of STEM_PRESETS) {
    it(`${preset.id} Hint 1 never spoils canonical answer and ladder has 3 progressive steps`, () => {
      const diag = diagnoseMisconceptionOffline(preset, preset.sampleTrapWork);
      expect(diag.socraticLadder).toHaveLength(3);
      const hint1Lower = diag.socraticLadder[0].toLowerCase();
      for (const forbidden of preset.forbiddenHint1Substrings) {
        expect(hint1Lower).not.toContain(forbidden.toLowerCase());
      }
      expect(diag.socraticLadder[0].length).toBeGreaterThan(25);
      expect(diag.socraticLadder[1].length).toBeGreaterThan(25);
      expect(diag.socraticLadder[2].length).toBeGreaterThan(25);
    });
  }
});

describe("SM-2 Spaced-Repetition Mastery Engine", () => {
  it("resets repetitions to 0 and schedules 1-day review on misconception (quality < 3)", () => {
    const sm2 = computeSm2Mastery({ easeFactor: 2.5, repetitions: 3, intervalDays: 14 }, 2);
    expect(sm2.repetitions).toBe(0);
    expect(sm2.intervalDays).toBe(1);
    expect(sm2.nextReviewLabel).toBe("Review in 24h");
    expect(sm2.easeFactor).toBeLessThan(2.5);
  });

  it("enforces minimum ease factor floor of 1.3 across repeated failures", () => {
    let state = { easeFactor: 1.4, repetitions: 0, intervalDays: 1 };
    for (let i = 0; i < 6; i++) {
      state = computeSm2Mastery(state, 0, { minEaseFactor: 1.3 });
    }
    expect(state.easeFactor).toBe(1.3);
  });

  it("progresses intervals 1d -> 6d -> round(6 * EF) across consecutive quality=5 recalls", () => {
    const r1 = computeSm2Mastery(null, 5);
    expect(r1.repetitions).toBe(1);
    expect(r1.intervalDays).toBe(1);
    const r2 = computeSm2Mastery(r1, 5);
    expect(r2.repetitions).toBe(2);
    expect(r2.intervalDays).toBe(6);
    const r3 = computeSm2Mastery(r2, 5);
    expect(r3.repetitions).toBe(3);
    expect(r3.intervalDays).toBeGreaterThanOrEqual(15);
    expect(r3.masteryScore).toBeGreaterThanOrEqual(90);
  });

  it("bounds masteryScore strictly inside [8, 100]", () => {
    const low = computeSm2Mastery(null, 0);
    const high = computeSm2Mastery({ easeFactor: 3.2, repetitions: 10, intervalDays: 60 }, 5);
    expect(low.masteryScore).toBeGreaterThanOrEqual(8);
    expect(high.masteryScore).toBeLessThanOrEqual(100);
  });

  it("computes 6-axis STEM Subject Radar with baseline 35% for unattempted domains", () => {
    const radar = computeSubjectRadar([]);
    expect(radar).toHaveLength(6);
    expect(radar.every((r) => r.score === 35 && r.attempts === 0)).toBe(true);
  });
});

describe("WebCrypto SHA-256 Study Ledger & Tamper Detection", () => {
  it("computes deterministic 64-char lowercase hex SHA-256 digests", async () => {
    const h1 = await sha256Hex("korastem-deterministic");
    const h2 = await sha256Hex("korastem-deterministic");
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
  });

  it("seals 6 offline attempts into an unbroken SHA-256 hash chain from GENESIS_HASH", async () => {
    const ledger = [];
    for (const preset of STEM_PRESETS) {
      const diag = diagnoseMisconceptionOffline(preset, preset.sampleTrapWork);
      const sm2 = computeSm2Mastery(null, diag.quality);
      const rec = await sealAttemptToChain(ledger, diag, sm2, { timestamp: "2026-11-30T06:00:00.000Z" });
      ledger.push(rec);
    }
    expect(ledger[0].prevHash).toBe(GENESIS_HASH);
    expect(ledger[1].prevHash).toBe(ledger[0].entryHash);
    const check = await verifyStudyChain(ledger);
    expect(check.valid).toBe(true);
    expect(check.count).toBe(6);
    expect(check.rootHash).toBe(ledger[5].entryHash);
  });

  it("detects retroactive tampering on misconceptionCode in the middle of the chain", async () => {
    const ledger = [];
    for (const preset of STEM_PRESETS.slice(0, 3)) {
      const diag = diagnoseMisconceptionOffline(preset, preset.sampleTrapWork);
      const sm2 = computeSm2Mastery(null, diag.quality);
      ledger.push(await sealAttemptToChain(ledger, diag, sm2, { timestamp: "2026-11-30T06:00:00.000Z" }));
    }
    ledger[1].misconceptionCode = "CONCEPT_VERIFIED";
    const check = await verifyStudyChain(ledger);
    expect(check.valid).toBe(false);
    expect(check.brokenIndex).toBe(1);
  });

  it("detects broken prevHash link insertion", async () => {
    const diag = diagnoseMisconceptionOffline("PHY-01", getPresetById("PHY-01").sampleTrapWork);
    const sm2 = computeSm2Mastery(null, diag.quality);
    const rec = await sealAttemptToChain([], diag, sm2);
    rec.prevHash = "f".repeat(64);
    const check = await verifyStudyChain([rec]);
    expect(check.valid).toBe(false);
    expect(check.brokenIndex).toBe(0);
  });

  it("verifies empty ledger cleanly at GENESIS_HASH", async () => {
    const check = await verifyStudyChain([]);
    expect(check.valid).toBe(true);
    expect(check.rootHash).toBe(GENESIS_HASH);
  });
});

describe("Zero-PII Scrubbing, < 1.2 KB Cloud Burst Compression & Exports", () => {
  it("scrubPii removes emails, phone numbers, student names, and numeric IDs", () => {
    const dirty = "Student: Amina Ali (amina@school.edu, +249-912-345-6789, SID-998812) wrote 59.6m";
    const clean = scrubPii(dirty);
    expect(clean).not.toContain("Amina");
    expect(clean).not.toContain("amina@school.edu");
    expect(clean).not.toContain("998812");
    expect(clean).toContain("[REDACTED_EMAIL]");
    expect(clean).toContain("[REDACTED_ID]");
  });

  it("compresses a full 6-problem rural classroom batch strictly under 1,200 bytes with zero PII", async () => {
    const ledger = [];
    for (const preset of STEM_PRESETS) {
      const diag = diagnoseMisconceptionOffline(preset, preset.sampleTrapWork);
      const sm2 = computeSm2Mastery(null, diag.quality);
      ledger.push(await sealAttemptToChain(ledger, diag, sm2));
    }
    const burst = buildZeroPiiBurstPayload(ledger, "CLS-RURAL-01");
    expect(burst.byteLength).toBeLessThan(MAX_BURST_BYTES);
    expect(burst.withinBudget).toBe(true);
    expect(burst.json).not.toContain("sampleTrapWork");
    expect(burst.payload.n).toBe(6);
    expect(burst.payload.v).toBe(PROTOCOL_VERSION);
  });

  it("builds a schema-valid Firestore mastery receipt passing our rule evaluator", async () => {
    const ledger = [];
    for (const preset of STEM_PRESETS) {
      const diag = diagnoseMisconceptionOffline(preset, preset.sampleTrapWork);
      const sm2 = computeSm2Mastery(null, diag.quality);
      ledger.push(await sealAttemptToChain(ledger, diag, sm2));
    }
    const receipt = buildFirestoreMasteryReceipt(ledger, {
      classroomId: "CLS-RURAL-01",
      sessionId: "kora_11111111-2222-4333-8444-555555555555",
    });
    const evalRes = evaluateFirestoreRuleVector({
      operation: "create",
      path: "/korastem_receipts/KORA-LIVE-TEST-01",
      payload: { ...receipt, at: "__SERVER_TIMESTAMP__" },
    });
    expect(evalRes.verdict).toBe("ALLOW");
    expect(receipt.totalAttempts).toBe(6);
  });

  it("aggregates misconception counts across all 7 codes accurately", () => {
    const counts = aggregateMisconceptionCounts([
      { misconceptionCode: "SIGN_ERROR" },
      { misconceptionCode: "SIGN_ERROR" },
      { misconceptionCode: "CONCEPT_VERIFIED" },
    ]);
    expect(counts.SIGN_ERROR).toBe(2);
    expect(counts.CONCEPT_VERIFIED).toBe(1);
    expect(counts.UNIT_CONVERSION).toBe(0);
  });

  it("builds cloud sync prompt targeting zero-PII 7-Day Plan and Teacher Heatmap", () => {
    const burst = buildZeroPiiBurstPayload([], "CLS-RURAL-01");
    const prompt = buildCloudSyncPrompt(burst, "CLS-RURAL-01");
    expect(prompt).toContain("7-Day Adaptive Mastery Plan");
    expect(prompt).toContain("Teacher Classroom Misconception Heatmap");
    expect(CLOUD_TUTOR_SYSTEM).toContain("gemini-4-hydrogen");
  });

  it("generates deterministic 7-Day Study Plan fallback covering days 1-7", async () => {
    const diag = diagnoseMisconceptionOffline("PHY-01", getPresetById("PHY-01").sampleTrapWork);
    const sm2 = computeSm2Mastery(null, diag.quality);
    const rec = await sealAttemptToChain([], diag, sm2);
    const md = buildDeterministicStudyPlan([rec], "CLS-RURAL-01");
    expect(md).toContain("Day 1");
    expect(md).toContain("Day 7");
    expect(md).toContain("SIGN_ERROR");
  });

  it("exports valid portable JSON Mastery Packet (.json)", async () => {
    const diag = diagnoseMisconceptionOffline("ELEC-04", getPresetById("ELEC-04").sampleTrapWork);
    const sm2 = computeSm2Mastery(null, diag.quality);
    const rec = await sealAttemptToChain([], diag, sm2);
    const jsonStr = exportMasteryPacketJson([rec], "", { classroomId: "CLS-RURAL-01" });
    const parsed = JSON.parse(jsonStr);
    expect(parsed.schema).toBe("korastem.mastery.packet.v1");
    expect(parsed.zeroPiiVerified).toBe(true);
    expect(parsed.studyLedger).toHaveLength(1);
    expect(parsed.hybridMetrics.within1200ByteBudget).toBe(true);
  });

  it("exports valid portable Markdown Study Guide (.md)", async () => {
    const diag = diagnoseMisconceptionOffline("BIO-06", getPresetById("BIO-06").sampleTrapWork);
    const sm2 = computeSm2Mastery(null, diag.quality);
    const rec = await sealAttemptToChain([], diag, sm2);
    const md = exportStudyGuideMarkdown([rec], "", { classroomId: "CLS-RURAL-01" });
    expect(md).toContain("# KoraSTEM Offline-First STEM Study Guide");
    expect(md).toContain("BIO-06");
    expect(md).toContain("UNIT_CONVERSION");
    expect(md).toContain(rec.entryHash);
  });

  it("defaults Remote Config tutor policy to gemini-4-hydrogen and ONLY_ON_DEVICE first", () => {
    expect(DEFAULT_TUTOR_POLICY.cloudModel).toBe("gemini-4-hydrogen");
    expect(DEFAULT_TUTOR_POLICY.preferOnDeviceSocratic).toBe(true);
    expect(DEFAULT_TUTOR_POLICY.maxHints).toBe(3);
  });
});

describe("Interactive firestore.rules 7-Vector Security & Compliance Evaluator", () => {
  it("contains exactly 7 test vectors (2 ALLOW + 5 DENY)", () => {
    expect(FIRESTORE_RULE_VECTORS).toHaveLength(7);
    expect(FIRESTORE_RULE_VECTORS.filter((v) => v.expected === "ALLOW")).toHaveLength(2);
    expect(FIRESTORE_RULE_VECTORS.filter((v) => v.expected === "DENY")).toHaveLength(5);
  });

  for (const vec of FIRESTORE_RULE_VECTORS) {
    it(`${vec.id}: ${vec.name} -> ${vec.expected}`, () => {
      const res = evaluateFirestoreRuleVector(vec);
      expect(res.verdict).toBe(vec.expected);
    });
  }

  it("denies writes to unknown top-level collections via default-deny catch-all", () => {
    const res = evaluateFirestoreRuleVector({
      operation: "create",
      path: "/students_private/student_01",
      payload: { name: "Blocked" },
    });
    expect(res.verdict).toBe("DENY");
  });

  it("denies client-forged non-server timestamps", () => {
    const valid = FIRESTORE_RULE_VECTORS[0];
    const res = evaluateFirestoreRuleVector({
      ...valid,
      payload: { ...valid.payload, at: "2026-01-01T00:00:00Z" },
    });
    expect(res.verdict).toBe("DENY");
    expect(res.ruleClause).toContain("request.time");
  });
});
