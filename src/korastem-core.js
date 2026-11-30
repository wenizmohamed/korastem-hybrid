// KoraSTEM Core Engine — Deterministic Offline STEM Misconception Analyzer,
// Progressive 3-Step Socratic Hint Ladder, SM-2 Spaced-Repetition Scheduler,
// WebCrypto SHA-256 Tamper-Evident Study Ledger, Zero-PII Telemetry Compressor,
// and 7-Vector Firestore Security Rules Compliance Evaluator.

export const GENESIS_HASH = "0".repeat(64);
export const PROTOCOL_VERSION = "KORASTEM-SM2-2026";
export const MAX_BURST_BYTES = 1200;

export const DEFAULT_TUTOR_POLICY = {
  cloudModel: "gemini-4-hydrogen",
  maxHints: 3,
  minEaseFactor: 1.3,
  maxOfflineQueue: 250,
  preferOnDeviceSocratic: true,
};

export const MISCONCEPTION_CODES = [
  "SIGN_ERROR",
  "CHAIN_RULE_OMISSION",
  "STOICHIOMETRY_RATIO",
  "PARALLEL_RESISTOR_SUM",
  "DISCRIMINANT_SIGN",
  "UNIT_CONVERSION",
  "CONCEPT_VERIFIED",
];

export const MISCONCEPTION_CATALOG = {
  SIGN_ERROR: {
    code: "SIGN_ERROR",
    label: "Directional Sign Inversion",
    subject: "Physics",
    severity: "HIGH",
    color: "#C2410C",
    summary: "Opposing vector direction (gravity g = -9.8 m/s^2) treated with the same sign as upward initial velocity.",
  },
  CHAIN_RULE_OMISSION: {
    code: "CHAIN_RULE_OMISSION",
    label: "Chain Rule Inner Derivative Omitted",
    subject: "Calculus",
    severity: "HIGH",
    color: "#B45309",
    summary: "Outer composite function differentiated accurately, but multiplication by the inner derivative du/dx was omitted.",
  },
  STOICHIOMETRY_RATIO: {
    code: "STOICHIOMETRY_RATIO",
    label: "Stoichiometric Limiting Reagent Ratio",
    subject: "Chemistry",
    severity: "HIGH",
    color: "#9A3412",
    summary: "Product yield calculated from the excess reactant without comparing molar availability against balanced coefficients.",
  },
  PARALLEL_RESISTOR_SUM: {
    code: "PARALLEL_RESISTOR_SUM",
    label: "Series Formula Applied to Parallel Branch",
    subject: "Circuits",
    severity: "HIGH",
    color: "#B91C1C",
    summary: "Branch resistances were summed linearly (R1 + R2) instead of combining reciprocals (1/Req = 1/R1 + 1/R2).",
  },
  DISCRIMINANT_SIGN: {
    code: "DISCRIMINANT_SIGN",
    label: "Discriminant Double-Negative Sign Drop",
    subject: "Algebra",
    severity: "MEDIUM",
    color: "#A16207",
    summary: "Subtracting 4ac with a negative constant term c < 0 was evaluated as subtraction instead of addition.",
  },
  UNIT_CONVERSION: {
    code: "UNIT_CONVERSION",
    label: "Concentration Unit Scaling Error",
    subject: "Biology",
    severity: "MEDIUM",
    color: "#7C2D12",
    summary: "Mass concentration in g/L misconverted to % w/v (g per 100 mL), inverting the osmotic tonicity prediction.",
  },
  CONCEPT_VERIFIED: {
    code: "CONCEPT_VERIFIED",
    label: "Concept Verified & Mastered",
    subject: "All STEM",
    severity: "NONE",
    color: "#15803D",
    summary: "Reasoning, sign conventions, units, and quantitative result align cleanly with STEM first principles.",
  },
};

export const STEM_PRESETS = [
  {
    id: "PHY-01",
    shortLabel: "PHY-01 Kinematics",
    subject: "Physics",
    topic: "1D Vertical Projectile Kinematics",
    gradeBand: "Grade 11 Physics",
    title: "Kinematics Sign Error",
    prompt:
      "A student launches a water rocket straight upward at v0 = 20 m/s from ground level (y0 = 0). Taking upward as positive and g = 9.8 m/s^2 downward, find its height y at t = 2.0 s.",
    givenFormula: "y(t) = v0 * t + (1/2) * a * t^2",
    sampleTrapWork:
      "v0 = 20 m/s, t = 2 s, a = +9.8 m/s^2.\ny = 20(2) + 0.5 * 9.8 * (2^2) = 40 + 19.6 = 59.6 m.",
    sampleCorrectWork:
      "Upward is positive, so gravity a = -9.8 m/s^2.\ny = 20(2) + 0.5(-9.8)(4) = 40 - 19.6 = 20.4 m.",
    canonicalAnswer: "20.4 m",
    forbiddenHint1Substrings: ["20.4", "40 - 19.6"],
    targetMisconception: "SIGN_ERROR",
    hintLadder: [
      "Check your coordinate axis: if upward velocity v0 is positive, which direction does gravity pull the rocket during those 2 seconds?",
      "In y = v0*t + 0.5*a*t^2, the second term opposes the upward climb when acceleration points downward. Re-examine the sign on 9.8 m/s^2.",
      "Substitute a = -9.8 m/s^2 so the displacement splits into upward motion (+40 m) minus gravitational drop (0.5 * 9.8 * 4). Recompute the difference and verify the rocket is lower than 40 m.",
    ],
  },
  {
    id: "CALC-02",
    shortLabel: "CALC-02 Chain Rule",
    subject: "Calculus",
    topic: "Differentiation of Composite Functions",
    gradeBand: "Grade 12 / AP Calculus",
    title: "Chain Rule Drop",
    prompt:
      "Compute the first derivative f'(x) of the composite trigonometric function f(x) = sin(3x^2 + 1).",
    givenFormula: "d/dx [g(u(x))] = g'(u(x)) * u'(x)",
    sampleTrapWork:
      "Since the derivative of sin(u) is cos(u), I get:\nf'(x) = cos(3x^2 + 1).",
    sampleCorrectWork:
      "Let u = 3x^2 + 1 so du/dx = 6x.\nBy the chain rule, f'(x) = cos(3x^2 + 1) * 6x = 6x cos(3x^2 + 1).",
    canonicalAnswer: "6x cos(3x^2 + 1)",
    forbiddenHint1Substrings: ["6x cos", "6x*cos", "6x * cos"],
    targetMisconception: "CHAIN_RULE_OMISSION",
    hintLadder: [
      "Look inside the sine function: is the input simply x, or a changing expression u(x) that scales how fast the angle moves?",
      "You differentiated the outer layer sin(u) -> cos(u) correctly. What factor does the Chain Rule require you to multiply by for the inner polynomial u(x) = 3x^2 + 1?",
      "Compute u'(x) using the power rule on 3x^2 + 1, then multiply that factor directly in front of cos(3x^2 + 1).",
    ],
  },
  {
    id: "CHEM-03",
    shortLabel: "CHEM-03 Stoichiometry",
    subject: "Chemistry",
    topic: "Limiting Reactant Molar Yield",
    gradeBand: "Grade 11 Chemistry",
    title: "Stoichiometry Limiting Reagent",
    prompt:
      "Given the balanced reaction 2 H2 + O2 -> 2 H2O, you react 4.0 mol of H2 with 1.0 mol of O2 in a sealed vessel. How many moles of H2O can form?",
    givenFormula: "n(product) = min(n_A / coeff_A, n_B / coeff_B) * coeff_product",
    sampleTrapWork:
      "There are 4 mol of H2 and the ratio H2:H2O is 2:2 (1:1), so 4.0 mol of H2O will be produced.",
    sampleCorrectWork:
      "Compare reaction equivalents: H2 gives 4/2 = 2 reaction cycles, O2 gives 1/1 = 1 cycle. O2 is limiting, so H2O = 1 * 2 = 2.0 mol.",
    canonicalAnswer: "2.0 mol H2O",
    forbiddenHint1Substrings: ["2.0 mol", "2 mol H2O"],
    targetMisconception: "STOICHIOMETRY_RATIO",
    hintLadder: [
      "Before predicting product moles from H2 alone, check whether there is enough O2 in the vessel to consume all 4.0 mol of H2.",
      "Divide each reactant's available moles by its coefficient in 2 H2 + 1 O2 -> 2 H2O. Which reactant runs out first?",
      "Use the limiting reactant (O2, with 1.0 mol available) and its 1:2 molar ratio to H2O to compute the maximum yield of water.",
    ],
  },
  {
    id: "ELEC-04",
    shortLabel: "ELEC-04 Circuits",
    subject: "Circuits",
    topic: "Parallel Resistive Networks",
    gradeBand: "Grade 11 Physics / Electronics",
    title: "Parallel Resistors Trap",
    prompt:
      "Two resistors, R1 = 6 Ohm and R2 = 3 Ohm, are connected in parallel across a 12 V solar battery. Find the equivalent resistance Req of the parallel pair.",
    givenFormula: "1 / Req = (1 / R1) + (1 / R2)",
    sampleTrapWork:
      "Total resistance is the sum of both resistors:\nReq = R1 + R2 = 6 + 3 = 9 Ohm.",
    sampleCorrectWork:
      "In parallel, conductances add: 1/Req = 1/6 + 1/3 = 1/6 + 2/6 = 3/6 = 1/2, so Req = 2 Ohm.",
    canonicalAnswer: "2 Ohm",
    forbiddenHint1Substrings: ["2 ohm", "2.0 ohm", "= 2"],
    targetMisconception: "PARALLEL_RESISTOR_SUM",
    hintLadder: [
      "Think about current flow: adding a second parallel path gives electric charge MORE routes to travel. Should total resistance become larger or smaller than the smallest branch (3 Ohm)?",
      "R1 + R2 applies only to resistors wired end-to-end in series. In parallel, branches share voltage, so their conductances (1/R) add together.",
      "Add the fractions 1/6 + 1/3 using a common denominator of 6, then take the reciprocal to recover Req, verifying it is strictly less than 3 Ohm.",
    ],
  },
  {
    id: "ALG-05",
    shortLabel: "ALG-05 Quadratic",
    subject: "Algebra",
    topic: "Quadratic Formula & Discriminant",
    gradeBand: "Grade 10 Algebra",
    title: "Quadratic Discriminant",
    prompt:
      "Find the discriminant Delta = b^2 - 4ac and the real roots of the quadratic equation x^2 - 4x - 5 = 0.",
    givenFormula: "Delta = b^2 - 4ac,  x = (-b +/- sqrt(Delta)) / (2a)",
    sampleTrapWork:
      "a = 1, b = -4, c = -5.\nDelta = (-4)^2 - 4(1)(5) = 16 - 20 = -4, so there are no real roots.",
    sampleCorrectWork:
      "a = 1, b = -4, c = -5.\nDelta = (-4)^2 - 4(1)(-5) = 16 - (-20) = 36.\nx = (4 +/- 6)/2 => x = 5 or x = -1.",
    canonicalAnswer: "Delta = 36; x = 5, -1",
    forbiddenHint1Substrings: ["36", "x = 5"],
    targetMisconception: "DISCRIMINANT_SIGN",
    hintLadder: [
      "Check the sign of the constant term c in x^2 - 4x - 5 = 0: when you multiply -4 * a * c with a negative c, what sign does that product carry?",
      "Your setup correctly identified a = 1, b = -4, c = -5, but dropped the minus sign on c inside -4ac. Subtracting a negative increases the discriminant.",
      "Re-evaluate (-4)^2 - 4(1)(-5) = 16 + 20, take its square root, and substitute into x = (4 +/- sqrt(Delta)) / 2 to obtain both real roots.",
    ],
  },
  {
    id: "BIO-06",
    shortLabel: "BIO-06 Osmosis",
    subject: "Biology",
    topic: "Cellular Osmosis & Tonicity Units",
    gradeBand: "Grade 11 Biology",
    title: "Osmosis Concentration",
    prompt:
      "A red blood cell (internal concentration 0.9% w/v NaCl) is placed in an extracellular bath prepared at 30 g/L NaCl. Convert 30 g/L to % w/v (g per 100 mL) and predict net water movement.",
    givenFormula: "% w/v = (grams of solute / 100 mL) = (g/L) / 10",
    sampleTrapWork:
      "30 g/L divided by 100 is 0.3% NaCl. Since 0.3% < 0.9%, the bath is hypotonic, so water enters and the cell swells.",
    sampleCorrectWork:
      "1 L = 1000 mL = 10 * 100 mL, so 30 g/L = 3.0 g / 100 mL = 3.0% w/v NaCl. Because 3.0% > 0.9%, the bath is hypertonic, so water leaves and the cell shrinks (crenates).",
    canonicalAnswer: "3.0% w/v (hypertonic -> cell shrinks / crenates)",
    forbiddenHint1Substrings: ["3.0%", "3%", "crenat"],
    targetMisconception: "UNIT_CONVERSION",
    hintLadder: [
      "Pause on the unit definition: % w/v means grams per 100 mL, whereas g/L means grams per 1000 mL. How many 100 mL portions fit inside 1 liter?",
      "Dividing by 100 instead of 10 shifted the decimal one place too far. Scale 30 g per 1000 mL down to 100 mL before comparing it to 0.9%.",
      "Divide 30 g/L by 10 to get the true % w/v concentration, compare against the cell's 0.9% interior, and trace water moving from lower solute % to higher solute %.",
    ],
  },
];

export const SOCRATIC_NANO_SCHEMA = {
  type: "object",
  properties: {
    misconceptionCode: {
      type: "string",
      enum: MISCONCEPTION_CODES,
    },
    conceptGap: { type: "string" },
    socraticQuestion1: { type: "string" },
    socraticQuestion2: { type: "string" },
    socraticQuestion3: { type: "string" },
    confidence: { type: "number" },
  },
  required: [
    "misconceptionCode",
    "conceptGap",
    "socraticQuestion1",
    "socraticQuestion2",
    "socraticQuestion3",
    "confidence",
  ],
};

export const CLOUD_TUTOR_SYSTEM = `You are KoraSTEM Cloud Curriculum Synthesizer (powered by Firebase AI Logic ONLY_IN_CLOUD on gemini-4-hydrogen).
You receive ONLY strictly zero-PII compressed mastery telemetry (< 1.2 KB: misconception code counts, SM-2 intervals, subject mastery scores, classroom ID). Never ask for or invent student names.
Produce two concise, actionable sections in clean Markdown:
1. **7-Day Adaptive Mastery Plan** (Days 1-7 mapped to the detected misconception codes and SM-2 spaced repetition review cadence).
2. **Teacher Classroom Misconception Heatmap & Mini-Lesson Intervention** (ranked priority gaps, 5-minute chalkboard warm-up drills, and remediation checkpoints for low-bandwidth rural classrooms).`;

export function getPresetById(id) {
  return STEM_PRESETS.find((p) => p.id === id) || STEM_PRESETS[0];
}

/**
 * Strips potential student PII (emails, phone numbers, names, IDs) from any text before telemetry or logs.
 */
export function scrubPii(text) {
  let clean = String(text || "");
  clean = clean.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]");
  clean = clean.replace(/\b(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g, "[REDACTED_PHONE]");
  clean = clean.replace(/\b(?:student|name|learner|pupil)\s*[:=-]\s*[A-Za-z]+(?:\s+[A-Za-z]+){0,2}/gi, "[REDACTED_NAME]");
  clean = clean.replace(/\b(?:SID|STU|ID)[-#:]?\s*\d{4,10}\b/gi, "[REDACTED_ID]");
  return clean.trim();
}

/**
 * Deterministic offline STEM misconception analyzer.
 * Runs at 0 B cloud traffic in rural villages, buses, and exam halls.
 */
export function diagnoseMisconceptionOffline(problemOrId, studentWork) {
  const problem = typeof problemOrId === "string" ? getPresetById(problemOrId) : (problemOrId || STEM_PRESETS[0]);
  const raw = String(studentWork || "").trim();
  const low = raw.toLowerCase();

  let code = problem.targetMisconception;
  let isCorrect = false;
  let confidence = 0.94;
  let quality = 2; // SM-2 quality grade (0-5)
  let conceptGap = MISCONCEPTION_CATALOG[code].summary;

  if (!raw) {
    code = problem.targetMisconception;
    isCorrect = false;
    quality = 1;
    confidence = 0.72;
    conceptGap = `No worked steps submitted yet; probing ${problem.topic} fundamentals via Socratic scaffold.`;
  } else if (problem.id === "PHY-01") {
    const hasCorrectHeight = /\b20\.4\b/.test(low) && (/-\s*9\.8|-\s*19\.6|downward/.test(low));
    const hasSignTrap = /\b59\.6\b|\+\s*19\.6|\+\s*9\.8|\+\s*0\.5\s*\*?\s*9\.8/.test(low);
    if (hasCorrectHeight && !/\b59\.6\b/.test(low)) {
      code = "CONCEPT_VERIFIED";
      isCorrect = true;
      quality = 5;
      confidence = 0.98;
      conceptGap = "Negative gravitational acceleration applied consistently; height y = 20.4 m verified.";
    } else if (hasSignTrap) {
      code = "SIGN_ERROR";
      isCorrect = false;
      quality = 2;
      confidence = 0.97;
      conceptGap = "Treated downward gravity g as +9.8 m/s^2 instead of -9.8 m/s^2, inflating height to 59.6 m.";
    } else {
      code = "SIGN_ERROR";
      isCorrect = false;
      quality = 2;
      confidence = 0.85;
      conceptGap = "Verify upward-positive sign convention for g and recompute v0*t + 0.5*a*t^2.";
    }
  } else if (problem.id === "CALC-02") {
    const hasOuter = /cos\s*\(\s*3x\^2\s*\+\s*1\s*\)/.test(low);
    const hasInner = /\b6\s*\*?\s*x\b/.test(low);
    if (hasOuter && hasInner) {
      code = "CONCEPT_VERIFIED";
      isCorrect = true;
      quality = 5;
      confidence = 0.98;
      conceptGap = "Outer trigonometric derivative and inner polynomial derivative 6x multiplied accurately.";
    } else if (hasOuter && !hasInner) {
      code = "CHAIN_RULE_OMISSION";
      isCorrect = false;
      quality = 2;
      confidence = 0.97;
      conceptGap = "Differentiated sin(u) -> cos(u) correctly but dropped the inner derivative u'(x) = 6x.";
    } else {
      code = "CHAIN_RULE_OMISSION";
      isCorrect = false;
      quality = 1;
      confidence = 0.84;
      conceptGap = "Identify outer function g(u)=sin(u) and inner function u(x)=3x^2+1 before differentiating.";
    }
  } else if (problem.id === "CHEM-03") {
    const hasCorrectYield = /\b2(?:\.0)?\s*mol(?:\s+of)?\s*h2o\b|\bh2o\s*=\s*2(?:\.0)?\b|limiting.*2(?:\.0)?\s*mol/.test(low);
    const hasTrapYield = /\b4(?:\.0)?\s*mol(?:\s+of)?\s*h2o\b|ratio\s*h2:h2o.*4/.test(low);
    if (hasCorrectYield && !hasTrapYield) {
      code = "CONCEPT_VERIFIED";
      isCorrect = true;
      quality = 5;
      confidence = 0.97;
      conceptGap = "Identified O2 as limiting reagent (1 mol O2 -> 2 mol H2O) with excess H2 remaining.";
    } else if (hasTrapYield) {
      code = "STOICHIOMETRY_RATIO";
      isCorrect = false;
      quality = 2;
      confidence = 0.96;
      conceptGap = "Computed 4.0 mol H2O from excess H2 while ignoring that 1.0 mol O2 caps yield at 2.0 mol.";
    } else {
      code = "STOICHIOMETRY_RATIO";
      isCorrect = false;
      quality = 2;
      confidence = 0.85;
      conceptGap = "Check both reactants against balanced stoichiometric coefficients to identify the limiting reagent.";
    }
  } else if (problem.id === "ELEC-04") {
    const hasCorrectReq = /\b2(?:\.0)?\s*(?:ohm|ω)\b|req\s*=\s*2\b/.test(low) && !/\b9\s*(?:ohm|ω)\b/.test(low);
    const hasSeriesTrap = /\b9\s*(?:ohm|ω)\b|6\s*\+\s*3\s*=\s*9|r1\s*\+\s*r2/.test(low);
    if (hasCorrectReq) {
      code = "CONCEPT_VERIFIED";
      isCorrect = true;
      quality = 5;
      confidence = 0.98;
      conceptGap = "Applied reciprocal parallel resistance formula (1/6 + 1/3 = 1/2 -> Req = 2 Ohm).";
    } else if (hasSeriesTrap) {
      code = "PARALLEL_RESISTOR_SUM";
      isCorrect = false;
      quality = 2;
      confidence = 0.97;
      conceptGap = "Added parallel resistors as series (6 + 3 = 9 Ohm) instead of adding conductances 1/R1 + 1/R2.";
    } else {
      code = "PARALLEL_RESISTOR_SUM";
      isCorrect = false;
      quality = 2;
      confidence = 0.85;
      conceptGap = "Equivalent resistance in parallel must be smaller than the smallest branch (3 Ohm).";
    }
  } else if (problem.id === "ALG-05") {
    const hasDelta36 = /\b36\b/.test(low) && /\b5\b/.test(low) && /-\s*1\b/.test(low);
    const hasNegDiscTrap = /16\s*-\s*20|(?:delta|discriminant)\s*=\s*-\s*4\b|no real roots/.test(low);
    if (hasDelta36 && !hasNegDiscTrap) {
      code = "CONCEPT_VERIFIED";
      isCorrect = true;
      quality = 5;
      confidence = 0.98;
      conceptGap = "Handled double-negative -4(1)(-5) = +20 cleanly to obtain Delta = 36 and roots x = 5, -1.";
    } else if (hasNegDiscTrap) {
      code = "DISCRIMINANT_SIGN";
      isCorrect = false;
      quality = 2;
      confidence = 0.97;
      conceptGap = "Evaluated -4(1)(-5) as -20 instead of +20, falsely concluding Delta = -4 and no real roots.";
    } else {
      code = "DISCRIMINANT_SIGN";
      isCorrect = false;
      quality = 2;
      confidence = 0.85;
      conceptGap = "Carefully preserve the minus sign on c = -5 inside Delta = b^2 - 4ac.";
    }
  } else if (problem.id === "BIO-06") {
    const hasCorrectTonicity = /\b3(?:\.0)?\s*%/.test(low) && /(hypertonic|shrink|crenat|leaves)/.test(low);
    const hasUnitTrap = /\b0\.3\s*%|hypotonic|swell|lyse|divided by 100/.test(low);
    if (hasCorrectTonicity && !hasUnitTrap) {
      code = "CONCEPT_VERIFIED";
      isCorrect = true;
      quality = 5;
      confidence = 0.98;
      conceptGap = "Converted 30 g/L -> 3.0% w/v accurately and predicted hypertonic water efflux (crenation).";
    } else if (hasUnitTrap) {
      code = "UNIT_CONVERSION";
      isCorrect = false;
      quality = 2;
      confidence = 0.97;
      conceptGap = "Divided 30 g/L by 100 instead of 10 (obtaining 0.3% instead of 3.0%), inverting tonicity to hypotonic.";
    } else {
      code = "UNIT_CONVERSION";
      isCorrect = false;
      quality = 2;
      confidence = 0.85;
      conceptGap = "Convert g per 1000 mL to g per 100 mL (% w/v) by dividing by 10 before comparing to 0.9%.";
    }
  } else {
    // Generic cross-STEM fallback detector for custom problems
    if (/no real roots|-\s*4ac/.test(low)) code = "DISCRIMINANT_SIGN";
    else if (/r1\s*\+\s*r2|parallel/.test(low)) code = "PARALLEL_RESISTOR_SUM";
    else if (/g\/l|%/.test(low)) code = "UNIT_CONVERSION";
    else if (/mol|limiting/.test(low)) code = "STOICHIOMETRY_RATIO";
    else if (/cos\(|sin\(|d\/dx/.test(low)) code = "CHAIN_RULE_OMISSION";
    else code = "SIGN_ERROR";
  }

  const ladder = isCorrect
    ? [
        `Strong conceptual alignment on ${problem.topic}. Can you explain in one sentence why your answer passes a physical or dimensional sanity check?`,
        `Try stress-testing an edge case: how would your result shift if the key parameter in ${problem.id} doubled?`,
        `Mastery confirmed (${problem.canonicalAnswer}). Sealed into your SM-2 spaced-repetition schedule for long-term retention.`,
      ]
    : [...problem.hintLadder];

  const meta = MISCONCEPTION_CATALOG[code];
  const tokensKeptLocal = Math.max(96, Math.round((problem.prompt.length + raw.length + ladder.join(" ").length) / 3.8));

  return {
    problemId: problem.id,
    subject: problem.subject,
    topic: problem.topic,
    title: problem.title,
    misconceptionCode: code,
    label: meta.label,
    severity: meta.severity,
    color: meta.color,
    conceptGap,
    diagnosticSummary: isCorrect
      ? `[VERIFIED] ${problem.id} (${problem.subject}): ${conceptGap}`
      : `[${code}] ${problem.id} (${problem.subject}): ${conceptGap}`,
    socraticLadder: ladder,
    quality,
    isCorrect,
    confidence,
    canonicalAnswer: problem.canonicalAnswer,
    tokensKeptLocal,
    inferenceSource: "on-device",
  };
}

/**
 * SuperMemo-2 (SM-2) local spaced-repetition mastery calculation.
 */
export function computeSm2Mastery(prevState = null, quality = 2, { minEaseFactor = 1.3 } = {}) {
  const q = Math.max(0, Math.min(5, Math.round(Number(quality) || 0)));
  const prevEf = Number(prevState?.easeFactor ?? 2.5);
  const prevReps = Number(prevState?.repetitions ?? 0);
  const prevInterval = Number(prevState?.intervalDays ?? 0);

  const efDelta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
  const easeFactor = Number(Math.max(minEaseFactor, prevEf + efDelta).toFixed(2));

  let repetitions;
  let intervalDays;
  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions = prevReps + 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.max(6, Math.round(prevInterval * easeFactor));
  }

  // Mastery score 0..100 combining quality, repetition depth, and ease factor stability
  const baseFromQuality = q * 15; // 0..75
  const repBonus = Math.min(18, repetitions * 6);
  const efBonus = Math.max(0, Math.min(7, Math.round((easeFactor - minEaseFactor) * 5)));
  const masteryScore = Math.max(8, Math.min(100, Math.round(baseFromQuality + repBonus + efBonus)));

  return {
    easeFactor,
    repetitions,
    intervalDays,
    nextReviewLabel: intervalDays === 1 ? "Review in 24h" : `Review in ${intervalDays} days`,
    masteryScore,
    lastQuality: q,
  };
}

/**
 * Computes per-subject mastery scores across all 6 STEM axes for the SM-2 Mastery Radar SVG.
 */
export function computeSubjectRadar(entries = []) {
  const subjects = ["Physics", "Calculus", "Chemistry", "Circuits", "Algebra", "Biology"];
  return subjects.map((subject) => {
    const matching = entries.filter((e) => e.subject === subject);
    if (!matching.length) {
      return { subject, score: 35, attempts: 0, latestCode: "PENDING" };
    }
    const latest = matching[matching.length - 1];
    const avg = Math.round(matching.reduce((acc, item) => acc + Number(item.sm2?.masteryScore || 0), 0) / matching.length);
    return {
      subject,
      score: Math.max(10, Math.min(100, Math.round(avg * 0.4 + Number(latest.sm2?.masteryScore || 0) * 0.6))),
      attempts: matching.length,
      latestCode: latest.misconceptionCode,
    };
  });
}

/**
 * Computes WebCrypto SHA-256 hex digest (browser & Node 20+/Vitest compatible).
 */
export async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input));
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("WebCrypto crypto.subtle is unavailable in this environment.");
  }
  const digest = await subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Seals an offline Socratic attempt into a tamper-evident SHA-256 hash chain (zero PII stored).
 */
export async function sealAttemptToChain(prevEntries, diagnosis, sm2State, meta = {}) {
  const list = Array.isArray(prevEntries) ? prevEntries : [];
  const prevHash = list.length > 0 ? list[list.length - 1].entryHash : GENESIS_HASH;
  const timestamp = meta.timestamp || new Date().toISOString();
  const attemptId = meta.attemptId || `ATT-${String(list.length + 1).padStart(3, "0")}-${diagnosis.problemId}`;

  const canonicalCore = {
    attemptId,
    problemId: diagnosis.problemId,
    subject: diagnosis.subject,
    misconceptionCode: diagnosis.misconceptionCode,
    quality: diagnosis.quality,
    masteryScore: sm2State.masteryScore,
    intervalDays: sm2State.intervalDays,
    easeFactor: sm2State.easeFactor,
    inferenceSource: meta.inferenceSource || diagnosis.inferenceSource || "on-device",
    hintsRevealed: Number(meta.hintsRevealed ?? 1),
    timestamp,
    prevHash,
  };

  const entryHash = await sha256Hex(JSON.stringify(canonicalCore));

  return {
    ...canonicalCore,
    title: diagnosis.title,
    topic: diagnosis.topic,
    label: diagnosis.label,
    conceptGap: scrubPii(diagnosis.conceptGap),
    socraticLadder: diagnosis.socraticLadder,
    sm2: sm2State,
    latencyMs: Number(meta.latencyMs ?? 1.8),
    tokensKeptLocal: Number(diagnosis.tokensKeptLocal ?? 140),
    platform: meta.platform === "android" ? "android" : "web",
    synced: Boolean(meta.synced),
    entryHash,
  };
}

/**
 * Verifies the entire SHA-256 study ledger chain from GENESIS_HASH forward.
 */
export async function verifyStudyChain(entries = []) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return { valid: true, count: 0, brokenIndex: -1, rootHash: GENESIS_HASH, reason: "Empty ledger at genesis state." };
  }
  let expectedPrev = GENESIS_HASH;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.prevHash !== expectedPrev) {
      return {
        valid: false,
        count: entries.length,
        brokenIndex: i,
        rootHash: expectedPrev,
        reason: `Broken prevHash link at index ${i} (${e.attemptId}).`,
      };
    }
    const canonicalCore = {
      attemptId: e.attemptId,
      problemId: e.problemId,
      subject: e.subject,
      misconceptionCode: e.misconceptionCode,
      quality: e.quality,
      masteryScore: e.masteryScore,
      intervalDays: e.intervalDays,
      easeFactor: e.easeFactor,
      inferenceSource: e.inferenceSource,
      hintsRevealed: Number(e.hintsRevealed ?? 1),
      timestamp: e.timestamp,
      prevHash: e.prevHash,
    };
    const recomputed = await sha256Hex(JSON.stringify(canonicalCore));
    if (recomputed !== e.entryHash) {
      return {
        valid: false,
        count: entries.length,
        brokenIndex: i,
        rootHash: recomputed,
        reason: `Hash mismatch (tamper detected) at index ${i} (${e.attemptId}).`,
      };
    }
    expectedPrev = e.entryHash;
  }
  return {
    valid: true,
    count: entries.length,
    brokenIndex: -1,
    rootHash: expectedPrev,
    reason: `All ${entries.length} ledger link(s) cryptographically verified from GENESIS_HASH.`,
  };
}

/**
 * Builds an aggregate misconception count map matching firestore.rules allowlist exactly.
 */
export function aggregateMisconceptionCounts(entries = []) {
  const counts = {
    SIGN_ERROR: 0,
    CHAIN_RULE_OMISSION: 0,
    STOICHIOMETRY_RATIO: 0,
    PARALLEL_RESISTOR_SUM: 0,
    DISCRIMINANT_SIGN: 0,
    UNIT_CONVERSION: 0,
    CONCEPT_VERIFIED: 0,
  };
  for (const e of entries) {
    if (e?.misconceptionCode && Object.prototype.hasOwnProperty.call(counts, e.misconceptionCode)) {
      counts[e.misconceptionCode] += 1;
    }
  }
  return counts;
}

/**
 * Compresses offline STEM attempts into a strictly zero-PII cloud burst telemetry packet (< 1.2 KB).
 * Zero student names, zero emails, zero raw prose essays.
 */
export function buildZeroPiiBurstPayload(entries = [], classroomId = "CLS-RURAL-01") {
  const safeClass = /^CLS-[A-Z0-9-]{4,24}$/.test(classroomId) ? classroomId : "CLS-RURAL-01";
  const counts = aggregateMisconceptionCounts(entries);
  const meanMastery = entries.length
    ? Math.round(entries.reduce((s, e) => s + Number(e.sm2?.masteryScore ?? e.masteryScore ?? 0), 0) / entries.length)
    : 0;
  const rootHash = entries.length ? entries[entries.length - 1].entryHash : GENESIS_HASH;

  // Compact attempt tuples: [problemId, misconceptionCode, masteryScore, intervalDays]
  const compactSignals = entries.slice(-12).map((e) => [
    e.problemId,
    e.misconceptionCode,
    Number(e.sm2?.masteryScore ?? e.masteryScore ?? 0),
    Number(e.sm2?.intervalDays ?? e.intervalDays ?? 1),
  ]);

  const payload = {
    v: PROTOCOL_VERSION,
    cls: safeClass,
    n: entries.length,
    m: meanMastery,
    c: counts,
    s: compactSignals,
    r: rootHash.slice(0, 16),
  };

  const json = JSON.stringify(payload);
  const byteLength = new TextEncoder().encode(json).length;
  return {
    payload,
    json,
    byteLength,
    withinBudget: byteLength < MAX_BURST_BYTES,
  };
}

/**
 * Builds a strictly zero-PII Firestore mastery receipt matching firestore.rules /korastem_receipts/{receiptId}.
 */
export function buildFirestoreMasteryReceipt(entries = [], opts = {}) {
  const classroomId = opts.classroomId && /^CLS-[A-Z0-9-]{4,24}$/.test(opts.classroomId)
    ? opts.classroomId
    : "CLS-RURAL-01";
  const sessionId = opts.sessionId && /^kora_[0-9a-f-]{36}$/.test(opts.sessionId)
    ? opts.sessionId
    : "kora_00000000-0000-4000-8000-000000000000";
  const counts = aggregateMisconceptionCounts(entries);
  const totalAttempts = Object.values(counts).reduce((a, b) => a + b, 0);
  const meanMasteryScore = entries.length
    ? Number((entries.reduce((s, e) => s + Number(e.sm2?.masteryScore ?? e.masteryScore ?? 0), 0) / entries.length).toFixed(1))
    : 0;
  const rootHash = opts.rootHash || (entries.length ? entries[entries.length - 1].entryHash : GENESIS_HASH);
  const burst = buildZeroPiiBurstPayload(entries, classroomId);

  return {
    classroomId,
    sessionId,
    protocolVersion: PROTOCOL_VERSION,
    misconceptionCounts: counts,
    totalAttempts,
    meanMasteryScore,
    inferenceSource: opts.inferenceSource || "hybrid_burst",
    offlineQueueFlushed: Number(opts.offlineQueueFlushed ?? entries.length),
    cloudBytesSent: Number(opts.cloudBytesSent ?? burst.byteLength),
    platform: opts.platform === "android" ? "android" : "web",
    chainRootSha256: rootHash,
  };
}

/**
 * Builds the Cloud prompt sent to Firebase AI Logic ONLY_IN_CLOUD (gemini-4-hydrogen) during School Wi-Fi Sync Burst.
 */
export function buildCloudSyncPrompt(burstPayload, classroomId = "CLS-RURAL-01") {
  return [
    `Classroom ID: ${classroomId} (Zero-PII Rural STEM Telemetry Packet, ${burstPayload.byteLength} bytes).`,
    `Compact Telemetry JSON: ${burstPayload.json}`,
    `Generate:`,
    `1. A 7-Day Adaptive Mastery Plan (Days 1-7) scheduled by SM-2 intervals to repair every detected misconception code.`,
    `2. A Teacher Classroom Misconception Heatmap ranking the highest-priority STEM gaps with 5-minute chalkboard warm-up interventions.`,
    `Keep total response concise, structured, and strictly zero-PII.`,
  ].join("\n");
}

/**
 * Deterministic local synthesis fallback for the 7-Day Adaptive Mastery Plan & Teacher Heatmap.
 */
export function buildDeterministicStudyPlan(entries = [], classroomId = "CLS-RURAL-01") {
  const counts = aggregateMisconceptionCounts(entries);
  const activeGaps = Object.entries(counts)
    .filter(([code, count]) => code !== "CONCEPT_VERIFIED" && count > 0)
    .sort((a, b) => b[1] - a[1]);

  const gapLines = activeGaps.length
    ? activeGaps.map(([code, count], idx) => {
        const meta = MISCONCEPTION_CATALOG[code];
        return `${idx + 1}. **${meta.subject} — ${code}** (${count} occurrence${count > 1 ? "s" : ""}, ${meta.severity} Priority): ${meta.summary}`;
      })
    : ["1. **All STEM Domains Verified** — Focus on spaced-repetition retention and multi-step transfer problems."];

  return [
    `### 7-Day Adaptive Mastery Plan (${classroomId})`,
    `- **Day 1 (Immediate 24h SM-2 Repair):** Re-drill ${activeGaps[0]?.[0] || "SIGN_ERROR"} & ${activeGaps[1]?.[0] || "CHAIN_RULE_OMISSION"} with 3 scaffolded problems using Socratic Hint 1 only.`,
    `- **Day 2 (Sign & Algebra Precision):** Chalkboard vector-arrow check for Physics kinematics (` + "`g = -9.8 m/s^2`" + `) and double-negative bracket isolation in quadratic discriminants.`,
    `- **Day 3 (Ratio & Circuit Intuition):** Limiting reagent mole-cycle tables (` + "`n / coeff`" + `) paired with parallel conductance verification (` + "`Req < min(R1, R2)`" + `).`,
    `- **Day 4 (Unit Scaling & Osmosis):** Dimensional analysis ladder converting g/L -> g/100mL (% w/v) and predicting hypertonic vs hypotonic cell shifts.`,
    `- **Day 5 (Mixed Retrieval Interleaving):** 4 timed offline village/bus problems mixing Physics, Calculus, Circuits, and Biology with zero hints.`,
    `- **Day 6 (SM-2 Interval Checkpoint):** Target SM-2 quality grade >= 4 across all previously flagged misconceptions to push next review interval to 6+ days.`,
    `- **Day 7 (Exam-Hall Readiness Simulation):** Full 6-problem offline verification run sealed to the SHA-256 study ledger.`,
    ``,
    `### Teacher Classroom Misconception Heatmap`,
    ...gapLines,
    `- **5-Minute Chalkboard Intervention:** Start tomorrow's lesson with a 2-column "Common Trap vs First-Principles Check" focusing on the top ranked misconception before independent practice.`,
  ].join("\n");
}

/**
 * Exports portable JSON Mastery Packet (.json).
 */
export function exportMasteryPacketJson(entries = [], studyPlan = "", meta = {}) {
  const classroomId = meta.classroomId || "CLS-RURAL-01";
  const burst = buildZeroPiiBurstPayload(entries, classroomId);
  const receipt = buildFirestoreMasteryReceipt(entries, {
    classroomId,
    sessionId: meta.sessionId,
    inferenceSource: meta.inferenceSource || "hybrid_burst",
    cloudBytesSent: meta.cloudBytesSent ?? burst.byteLength,
  });

  const packet = {
    schema: "korastem.mastery.packet.v1",
    exportedAt: meta.exportedAt || new Date().toISOString(),
    zeroPiiVerified: true,
    classroomId,
    protocolVersion: PROTOCOL_VERSION,
    hybridMetrics: {
      totalAttempts: entries.length,
      offlineZeroByteAttempts: entries.filter((e) => e.inferenceSource === "on-device").length,
      cloudBurstBytes: burst.byteLength,
      within1200ByteBudget: burst.withinBudget,
      cloudModel: meta.cloudModel || DEFAULT_TUTOR_POLICY.cloudModel,
    },
    subjectRadar: computeSubjectRadar(entries),
    firestoreReceipt: receipt,
    studyLedger: entries.map((e) => ({
      attemptId: e.attemptId,
      problemId: e.problemId,
      subject: e.subject,
      misconceptionCode: e.misconceptionCode,
      masteryScore: e.sm2?.masteryScore ?? e.masteryScore,
      sm2IntervalDays: e.sm2?.intervalDays ?? e.intervalDays,
      sm2EaseFactor: e.sm2?.easeFactor ?? e.easeFactor,
      inferenceSource: e.inferenceSource,
      prevHash: e.prevHash,
      entryHash: e.entryHash,
      timestamp: e.timestamp,
    })),
    adaptiveStudyPlanMarkdown: studyPlan || buildDeterministicStudyPlan(entries, classroomId),
  };

  return JSON.stringify(packet, null, 2);
}

/**
 * Exports portable Markdown Study Guide (.md).
 */
export function exportStudyGuideMarkdown(entries = [], studyPlan = "", meta = {}) {
  const classroomId = meta.classroomId || "CLS-RURAL-01";
  const burst = buildZeroPiiBurstPayload(entries, classroomId);
  const rootHash = entries.length ? entries[entries.length - 1].entryHash : GENESIS_HASH;
  const rows = entries.length
    ? entries.map(
        (e) =>
          `| ${e.problemId} | ${e.subject} | \`${e.misconceptionCode}\` | ${e.sm2?.masteryScore ?? e.masteryScore}% | ${e.sm2?.intervalDays ?? e.intervalDays}d | \`${e.entryHash.slice(0, 12)}\` |`
      )
    : ["| — | — | No attempts recorded yet | — | — | — |"];

  return [
    `# KoraSTEM Offline-First STEM Study Guide`,
    ``,
    `- **Classroom ID:** \`${classroomId}\``,
    `- **Protocol:** \`${PROTOCOL_VERSION}\``,
    `- **Zero-PII Telemetry Size:** \`${burst.byteLength} B\` (< 1,200 B rural burst budget)`,
    `- **SHA-256 Ledger Root:** \`${rootHash}\``,
    `- **Hybrid Architecture:** Gemini Nano 4 (\`ONLY_ON_DEVICE\`) <-> \`${meta.cloudModel || "gemini-4-hydrogen"}\` (\`ONLY_IN_CLOUD\`)`,
    ``,
    `## Sealed Local Study Ledger`,
    ``,
    `| Problem | Subject | Misconception Code | SM-2 Mastery | Next Review | SHA-256 |`,
    `|---|---|---|---|---|---|`,
    ...rows,
    ``,
    `## Adaptive Mastery Plan & Teacher Misconception Heatmap`,
    ``,
    studyPlan || buildDeterministicStudyPlan(entries, classroomId),
    ``,
  ].join("\n");
}

// ============================================================================
// Interactive 7-Vector firestore.rules Security & Zero-PII Compliance Evaluator
// ============================================================================

const VALID_SAMPLE_HASH = "a3f5c8d9e1b20476a3f5c8d9e1b20476a3f5c8d9e1b20476a3f5c8d9e1b20476";
const VALID_SESSION_ID = "kora_11111111-2222-4333-8444-555555555555";

export const FIRESTORE_RULE_VECTORS = [
  {
    id: "VEC-01",
    name: "Valid Rural Classroom Hybrid Burst Receipt",
    operation: "create",
    path: "/korastem_receipts/KORA-CLS-RURAL01-01",
    expected: "ALLOW",
    description: "Zero-PII aggregate misconception counts summing to totalAttempts, 64-hex SHA-256 root, server timestamp, 842 B payload.",
    payload: {
      at: "__SERVER_TIMESTAMP__",
      classroomId: "CLS-RURAL-01",
      sessionId: VALID_SESSION_ID,
      protocolVersion: PROTOCOL_VERSION,
      misconceptionCounts: {
        SIGN_ERROR: 1,
        CHAIN_RULE_OMISSION: 1,
        STOICHIOMETRY_RATIO: 1,
        PARALLEL_RESISTOR_SUM: 1,
        DISCRIMINANT_SIGN: 1,
        UNIT_CONVERSION: 1,
        CONCEPT_VERIFIED: 0,
      },
      totalAttempts: 6,
      meanMasteryScore: 34.5,
      inferenceSource: "hybrid_burst",
      offlineQueueFlushed: 6,
      cloudBytesSent: 842,
      platform: "web",
      chainRootSha256: VALID_SAMPLE_HASH,
    },
  },
  {
    id: "VEC-02",
    name: "Valid Android On-Device Mastery Receipt",
    operation: "create",
    path: "/korastem_receipts/KORA-ANDR-2026-02",
    expected: "ALLOW",
    description: "Native Android APK zero-PII receipt with all concepts verified and 0 B extra telemetry.",
    payload: {
      at: "__SERVER_TIMESTAMP__",
      classroomId: "CLS-BUS-WEST04",
      sessionId: VALID_SESSION_ID,
      protocolVersion: PROTOCOL_VERSION,
      misconceptionCounts: {
        SIGN_ERROR: 0,
        CHAIN_RULE_OMISSION: 0,
        STOICHIOMETRY_RATIO: 0,
        PARALLEL_RESISTOR_SUM: 0,
        DISCRIMINANT_SIGN: 0,
        UNIT_CONVERSION: 0,
        CONCEPT_VERIFIED: 4,
      },
      totalAttempts: 4,
      meanMasteryScore: 88.0,
      inferenceSource: "on_device",
      offlineQueueFlushed: 4,
      cloudBytesSent: 410,
      platform: "android",
      chainRootSha256: VALID_SAMPLE_HASH,
    },
  },
  {
    id: "VEC-03",
    name: "Attack: Student Name & Email PII Exfiltration",
    operation: "create",
    path: "/korastem_receipts/KORA-PII-LEAK-03",
    expected: "DENY",
    description: "Injects studentName and studentEmail fields; rejected by data.keys().hasOnly(...) strict allowlist.",
    payload: {
      at: "__SERVER_TIMESTAMP__",
      classroomId: "CLS-RURAL-01",
      sessionId: VALID_SESSION_ID,
      protocolVersion: PROTOCOL_VERSION,
      studentName: "Amina Al-Mansoor",
      studentEmail: "amina@village-school.edu",
      misconceptionCounts: {
        SIGN_ERROR: 1,
        CHAIN_RULE_OMISSION: 0,
        STOICHIOMETRY_RATIO: 0,
        PARALLEL_RESISTOR_SUM: 0,
        DISCRIMINANT_SIGN: 0,
        UNIT_CONVERSION: 0,
        CONCEPT_VERIFIED: 0,
      },
      totalAttempts: 1,
      meanMasteryScore: 30,
      inferenceSource: "hybrid_burst",
      offlineQueueFlushed: 1,
      cloudBytesSent: 512,
      platform: "web",
      chainRootSha256: VALID_SAMPLE_HASH,
    },
  },
  {
    id: "VEC-04",
    name: "Attack: Raw Student Essay / Homework Transcript Leak",
    operation: "create",
    path: "/korastem_receipts/KORA-RAW-ESSAY-04",
    expected: "DENY",
    description: "Attempts to store rawStudentWork text in Firestore; blocked at rules boundary to keep homework strictly local.",
    payload: {
      at: "__SERVER_TIMESTAMP__",
      classroomId: "CLS-RURAL-01",
      sessionId: VALID_SESSION_ID,
      protocolVersion: PROTOCOL_VERSION,
      rawStudentWork: "My homework answer is 59.6 m because gravity pulls up.",
      misconceptionCounts: {
        SIGN_ERROR: 1,
        CHAIN_RULE_OMISSION: 0,
        STOICHIOMETRY_RATIO: 0,
        PARALLEL_RESISTOR_SUM: 0,
        DISCRIMINANT_SIGN: 0,
        UNIT_CONVERSION: 0,
        CONCEPT_VERIFIED: 0,
      },
      totalAttempts: 1,
      meanMasteryScore: 30,
      inferenceSource: "in_cloud",
      offlineQueueFlushed: 1,
      cloudBytesSent: 620,
      platform: "web",
      chainRootSha256: VALID_SAMPLE_HASH,
    },
  },
  {
    id: "VEC-05",
    name: "Attack: Forged SHA-256 Chain Root Tampering",
    operation: "create",
    path: "/korastem_receipts/KORA-BAD-HASH-05",
    expected: "DENY",
    description: "Supplies non-64-hex chainRootSha256 ('FORGED_HASH'); blocked by regex ^[a-f0-9]{64}$.",
    payload: {
      at: "__SERVER_TIMESTAMP__",
      classroomId: "CLS-RURAL-01",
      sessionId: VALID_SESSION_ID,
      protocolVersion: PROTOCOL_VERSION,
      misconceptionCounts: {
        SIGN_ERROR: 0,
        CHAIN_RULE_OMISSION: 0,
        STOICHIOMETRY_RATIO: 0,
        PARALLEL_RESISTOR_SUM: 0,
        DISCRIMINANT_SIGN: 0,
        UNIT_CONVERSION: 0,
        CONCEPT_VERIFIED: 2,
      },
      totalAttempts: 2,
      meanMasteryScore: 85,
      inferenceSource: "hybrid_burst",
      offlineQueueFlushed: 2,
      cloudBytesSent: 480,
      platform: "web",
      chainRootSha256: "FORGED_HASH_NOT_64_HEX",
    },
  },
  {
    id: "VEC-06",
    name: "Attack: Misconception Sum Forgery & Bandwidth Cap Breach",
    operation: "create",
    path: "/korastem_receipts/KORA-SUM-MISMATCH-06",
    expected: "DENY",
    description: "Claims totalAttempts=20 while counts sum to 2 and cloudBytesSent=9500 (> 2048 B rural egress cap).",
    payload: {
      at: "__SERVER_TIMESTAMP__",
      classroomId: "CLS-RURAL-01",
      sessionId: VALID_SESSION_ID,
      protocolVersion: PROTOCOL_VERSION,
      misconceptionCounts: {
        SIGN_ERROR: 1,
        CHAIN_RULE_OMISSION: 1,
        STOICHIOMETRY_RATIO: 0,
        PARALLEL_RESISTOR_SUM: 0,
        DISCRIMINANT_SIGN: 0,
        UNIT_CONVERSION: 0,
        CONCEPT_VERIFIED: 0,
      },
      totalAttempts: 20,
      meanMasteryScore: 42,
      inferenceSource: "hybrid_burst",
      offlineQueueFlushed: 2,
      cloudBytesSent: 9500,
      platform: "web",
      chainRootSha256: VALID_SAMPLE_HASH,
    },
  },
  {
    id: "VEC-07",
    name: "Attack: Retroactive Ledger Update / Delete Tamper",
    operation: "delete",
    path: "/korastem_receipts/KORA-CLS-RURAL01-01",
    expected: "DENY",
    description: "Attempts to delete or overwrite an immutable mastery receipt; blocked by allow update, delete: if false.",
    payload: {},
  },
];

const ALLOWED_RECEIPT_KEYS = new Set([
  "at",
  "classroomId",
  "sessionId",
  "protocolVersion",
  "misconceptionCounts",
  "totalAttempts",
  "meanMasteryScore",
  "inferenceSource",
  "offlineQueueFlushed",
  "cloudBytesSent",
  "platform",
  "chainRootSha256",
]);

/**
 * Evaluates a Firestore rule vector using the exact predicates deployed in firestore.rules.
 */
export function evaluateFirestoreRuleVector(vector) {
  const op = vector?.operation || "create";
  const path = String(vector?.path || "");
  const data = vector?.payload || {};

  const receiptMatch = /^\/korastem_receipts\/(KORA-[A-Z0-9-]{4,36})$/.exec(path);
  if (!receiptMatch) {
    return { verdict: "DENY", ruleClause: "match /{document=**} -> default deny", reason: "Document path does not match /korastem_receipts/KORA-*." };
  }
  if (op === "update" || op === "delete") {
    return { verdict: "DENY", ruleClause: "allow update, delete: if false", reason: "Receipts are append-only immutable audit records." };
  }
  if (op !== "create") {
    return { verdict: "ALLOW", ruleClause: "allow read: if receiptId.matches('^KORA-[A-Z0-9-]{4,36}$')", reason: "Valid scoped read." };
  }

  const keys = Object.keys(data);
  const extraKeys = keys.filter((k) => !ALLOWED_RECEIPT_KEYS.has(k));
  if (extraKeys.length > 0) {
    return {
      verdict: "DENY",
      ruleClause: "data.keys().hasOnly([...])",
      reason: `Rejected prohibited/PII key(s): ${extraKeys.join(", ")}.`,
    };
  }
  if (keys.length !== ALLOWED_RECEIPT_KEYS.size) {
    return {
      verdict: "DENY",
      ruleClause: "validMasteryReceipt(request.resource.data)",
      reason: "Missing required schema fields in receipt.",
    };
  }
  if (typeof data.classroomId !== "string" || !/^CLS-[A-Z0-9-]{4,24}$/.test(data.classroomId)) {
    return { verdict: "DENY", ruleClause: "data.classroomId.matches('^CLS-[A-Z0-9-]{4,24}$')", reason: "Invalid classroomId pattern." };
  }
  if (typeof data.sessionId !== "string" || !/^kora_[0-9a-f-]{36}$/.test(data.sessionId)) {
    return { verdict: "DENY", ruleClause: "data.sessionId.matches('^kora_[0-9a-f-]{36}$')", reason: "Invalid anonymous sessionId format." };
  }
  if (data.protocolVersion !== PROTOCOL_VERSION) {
    return { verdict: "DENY", ruleClause: `data.protocolVersion == '${PROTOCOL_VERSION}'`, reason: "Unsupported protocol version." };
  }

  const mc = data.misconceptionCounts;
  if (!mc || typeof mc !== "object" || Array.isArray(mc)) {
    return { verdict: "DENY", ruleClause: "data.misconceptionCounts is map", reason: "misconceptionCounts must be a map." };
  }
  const mcKeys = Object.keys(mc);
  if (mcKeys.length !== MISCONCEPTION_CODES.length || !MISCONCEPTION_CODES.every((k) => Object.prototype.hasOwnProperty.call(mc, k))) {
    return { verdict: "DENY", ruleClause: "data.misconceptionCounts.keys().hasOnly([...])", reason: "misconceptionCounts keys mismatch allowlist." };
  }
  let sum = 0;
  for (const k of MISCONCEPTION_CODES) {
    const val = mc[k];
    if (!Number.isInteger(val) || val < 0 || val > 500) {
      return { verdict: "DENY", ruleClause: `validCodeCount(data.misconceptionCounts, '${k}')`, reason: `Invalid integer count for ${k}.` };
    }
    sum += val;
  }
  if (!Number.isInteger(data.totalAttempts) || data.totalAttempts < 1 || data.totalAttempts !== sum) {
    return {
      verdict: "DENY",
      ruleClause: "data.totalAttempts == sum(misconceptionCounts)",
      reason: `totalAttempts (${data.totalAttempts}) does not equal sum of misconceptionCounts (${sum}).`,
    };
  }
  if (typeof data.meanMasteryScore !== "number" || data.meanMasteryScore < 0 || data.meanMasteryScore > 100) {
    return { verdict: "DENY", ruleClause: "data.meanMasteryScore in [0, 100]", reason: "meanMasteryScore out of bounds." };
  }
  if (!["on_device", "in_cloud", "hybrid_burst"].includes(data.inferenceSource)) {
    return { verdict: "DENY", ruleClause: "data.inferenceSource in ['on_device', 'in_cloud', 'hybrid_burst']", reason: "Invalid inferenceSource." };
  }
  if (!Number.isInteger(data.offlineQueueFlushed) || data.offlineQueueFlushed < 0 || data.offlineQueueFlushed > 500) {
    return { verdict: "DENY", ruleClause: "data.offlineQueueFlushed in [0, 500]", reason: "Invalid offlineQueueFlushed." };
  }
  if (!Number.isInteger(data.cloudBytesSent) || data.cloudBytesSent < 0 || data.cloudBytesSent > 2048) {
    return { verdict: "DENY", ruleClause: "data.cloudBytesSent <= 2048", reason: `cloudBytesSent (${data.cloudBytesSent} B) exceeds 2048 B rural cap.` };
  }
  if (!["web", "android"].includes(data.platform)) {
    return { verdict: "DENY", ruleClause: "data.platform in ['web', 'android']", reason: "Invalid platform." };
  }
  if (typeof data.chainRootSha256 !== "string" || !/^[a-f0-9]{64}$/.test(data.chainRootSha256)) {
    return { verdict: "DENY", ruleClause: "data.chainRootSha256.matches('^[a-f0-9]{64}$')", reason: "chainRootSha256 must be a valid 64-char hex SHA-256." };
  }
  if (data.at !== "__SERVER_TIMESTAMP__") {
    return { verdict: "DENY", ruleClause: "data.at == request.time", reason: "Timestamp must be server-verified request.time." };
  }

  return {
    verdict: "ALLOW",
    ruleClause: "validMasteryReceipt(request.resource.data)",
    reason: "Passed all zero-PII, integrity, bandwidth, and timestamp predicates.",
  };
}
