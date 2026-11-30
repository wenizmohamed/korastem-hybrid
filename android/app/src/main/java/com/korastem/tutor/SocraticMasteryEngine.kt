package com.korastem.tutor

import java.security.MessageDigest
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

enum class MisconceptionCode(val code: String, val label: String, val subject: String) {
    SIGN_ERROR("SIGN_ERROR", "Directional Sign Inversion", "Physics"),
    CHAIN_RULE_OMISSION("CHAIN_RULE_OMISSION", "Chain Rule Inner Derivative Omitted", "Calculus"),
    STOICHIOMETRY_RATIO("STOICHIOMETRY_RATIO", "Stoichiometric Limiting Reagent Ratio", "Chemistry"),
    PARALLEL_RESISTOR_SUM("PARALLEL_RESISTOR_SUM", "Series Formula Applied to Parallel Branch", "Circuits"),
    DISCRIMINANT_SIGN("DISCRIMINANT_SIGN", "Discriminant Double-Negative Sign Drop", "Algebra"),
    UNIT_CONVERSION("UNIT_CONVERSION", "Concentration Unit Scaling Error", "Biology"),
    CONCEPT_VERIFIED("CONCEPT_VERIFIED", "Concept Verified & Mastered", "All STEM")
}

data class StemProblemPreset(
    val id: String,
    val shortLabel: String,
    val subject: String,
    val title: String,
    val prompt: String,
    val givenFormula: String,
    val sampleTrapWork: String,
    val sampleCorrectWork: String,
    val canonicalAnswer: String,
    val targetMisconception: MisconceptionCode,
    val hintLadder: List<String>
)

data class SocraticDiagnosis(
    val problemId: String,
    val subject: String,
    val title: String,
    val misconceptionCode: MisconceptionCode,
    val conceptGap: String,
    val socraticLadder: List<String>,
    val quality: Int,
    val isCorrect: Boolean
)

data class Sm2State(
    val easeFactor: Double = 2.5,
    val repetitions: Int = 0,
    val intervalDays: Int = 1,
    val masteryScore: Int = 35,
    val lastQuality: Int = 2
)

data class SealedAttemptRecord(
    val attemptId: String,
    val problemId: String,
    val subject: String,
    val title: String,
    val misconceptionCode: MisconceptionCode,
    val quality: Int,
    val sm2: Sm2State,
    val inferenceSource: String,
    val aiHintNote: String,
    val prevHash: String,
    val entryHash: String,
    val timestampMs: Long,
    val synced: Boolean = false
)

data class ChainVerificationResult(
    val valid: Boolean,
    val count: Int,
    val brokenIndex: Int,
    val rootHash: String,
    val reason: String
)

object SocraticMasteryEngine {
    const val PROTOCOL_VERSION = "KORASTEM-SM2-2026"
    const val GENESIS_HASH = "0000000000000000000000000000000000000000000000000000000000000000"
    const val MAX_BURST_BYTES = 1200

    val PRELOADED_PROBLEMS: List<StemProblemPreset> = listOf(
        StemProblemPreset(
            id = "PHY-01",
            shortLabel = "PHY-01 Kinematics",
            subject = "Physics",
            title = "Kinematics Sign Error",
            prompt = "A water rocket launches upward at v0 = 20 m/s from ground (y0 = 0). Taking upward as positive and g = 9.8 m/s^2 downward, find height y at t = 2.0 s.",
            givenFormula = "y(t) = v0*t + 0.5*a*t^2",
            sampleTrapWork = "v0 = 20 m/s, t = 2 s, a = +9.8 m/s^2. y = 20(2) + 0.5*9.8*(2^2) = 40 + 19.6 = 59.6 m.",
            sampleCorrectWork = "Upward positive => a = -9.8 m/s^2. y = 20(2) + 0.5(-9.8)(4) = 40 - 19.6 = 20.4 m.",
            canonicalAnswer = "20.4 m",
            targetMisconception = MisconceptionCode.SIGN_ERROR,
            hintLadder = listOf(
                "Check your coordinate axis: if upward velocity v0 is positive, which direction does gravity pull the rocket?",
                "In y = v0*t + 0.5*a*t^2, the gravity term opposes upward motion. Re-check the sign of 9.8 m/s^2.",
                "Use a = -9.8 m/s^2 so upward displacement (+40 m) is reduced by gravitational drop (0.5 * 9.8 * 4), then recompute."
            )
        ),
        StemProblemPreset(
            id = "CALC-02",
            shortLabel = "CALC-02 Chain Rule",
            subject = "Calculus",
            title = "Chain Rule Drop",
            prompt = "Compute the derivative f'(x) of the composite function f(x) = sin(3x^2 + 1).",
            givenFormula = "d/dx[g(u(x))] = g'(u(x)) * u'(x)",
            sampleTrapWork = "Derivative of sin(u) is cos(u), so f'(x) = cos(3x^2 + 1).",
            sampleCorrectWork = "Let u = 3x^2 + 1 so u'(x) = 6x. By chain rule, f'(x) = 6x cos(3x^2 + 1).",
            canonicalAnswer = "6x cos(3x^2 + 1)",
            targetMisconception = MisconceptionCode.CHAIN_RULE_OMISSION,
            hintLadder = listOf(
                "Look inside the sine function: is the argument simply x, or a changing expression u(x)?",
                "You differentiated the outer layer sin(u) -> cos(u) properly. Which factor does the Chain Rule require for u(x) = 3x^2 + 1?",
                "Take the power-rule derivative of 3x^2 + 1 and multiply it in front of cos(3x^2 + 1)."
            )
        ),
        StemProblemPreset(
            id = "CHEM-03",
            shortLabel = "CHEM-03 Stoichiometry",
            subject = "Chemistry",
            title = "Stoichiometry Limiting Reagent",
            prompt = "In 2 H2 + O2 -> 2 H2O, you react 4.0 mol H2 with 1.0 mol O2. How many moles of H2O form?",
            givenFormula = "n(prod) = min(nA/cA, nB/cB) * cProd",
            sampleTrapWork = "4 mol H2 with 2:2 ratio gives 4.0 mol H2O.",
            sampleCorrectWork = "H2 gives 4/2 = 2 cycles, O2 gives 1/1 = 1 cycle. O2 is limiting, so 2.0 mol H2O forms.",
            canonicalAnswer = "2.0 mol H2O",
            targetMisconception = MisconceptionCode.STOICHIOMETRY_RATIO,
            hintLadder = listOf(
                "Before predicting yield from H2 alone, check whether there is enough O2 to react with all 4.0 mol of H2.",
                "Divide each reactant's moles by its balanced coefficient in 2 H2 + 1 O2 -> 2 H2O. Which reactant runs out first?",
                "Use the limiting reactant (O2, 1.0 mol) and its 1:2 molar ratio to H2O to find the true product yield."
            )
        ),
        StemProblemPreset(
            id = "ELEC-04",
            shortLabel = "ELEC-04 Circuits",
            subject = "Circuits",
            title = "Parallel Resistors Trap",
            prompt = "Resistors R1 = 6 Ohm and R2 = 3 Ohm are connected in parallel across 12 V. Find Req.",
            givenFormula = "1/Req = 1/R1 + 1/R2",
            sampleTrapWork = "Req = R1 + R2 = 6 + 3 = 9 Ohm.",
            sampleCorrectWork = "1/Req = 1/6 + 1/3 = 3/6 = 1/2, so Req = 2 Ohm.",
            canonicalAnswer = "2 Ohm",
            targetMisconception = MisconceptionCode.PARALLEL_RESISTOR_SUM,
            hintLadder = listOf(
                "Adding a parallel branch gives current MORE paths to flow. Should equivalent resistance be larger or smaller than 3 Ohm?",
                "R1 + R2 is for series wiring. In parallel, branch conductances (1/R) add together.",
                "Sum 1/6 + 1/3 over a common denominator of 6, then take the reciprocal to find Req."
            )
        ),
        StemProblemPreset(
            id = "ALG-05",
            shortLabel = "ALG-05 Quadratic",
            subject = "Algebra",
            title = "Quadratic Discriminant",
            prompt = "Compute Delta = b^2 - 4ac and the real roots of x^2 - 4x - 5 = 0.",
            givenFormula = "Delta = b^2 - 4ac",
            sampleTrapWork = "a=1, b=-4, c=-5. Delta = (-4)^2 - 4(1)(5) = 16 - 20 = -4, no real roots.",
            sampleCorrectWork = "a=1, b=-4, c=-5. Delta = (-4)^2 - 4(1)(-5) = 16 + 20 = 36, roots x = 5 and x = -1.",
            canonicalAnswer = "Delta = 36; x = 5, -1",
            targetMisconception = MisconceptionCode.DISCRIMINANT_SIGN,
            hintLadder = listOf(
                "Check the sign of constant c in x^2 - 4x - 5 = 0: what sign results from multiplying -4 * a * c when c is negative?",
                "You set a=1, b=-4, c=-5, but dropped the minus sign on c inside -4ac.",
                "Re-evaluate (-4)^2 - 4(1)(-5) = 16 + 20, take its square root, and solve for both real roots."
            )
        ),
        StemProblemPreset(
            id = "BIO-06",
            shortLabel = "BIO-06 Osmosis",
            subject = "Biology",
            title = "Osmosis Concentration",
            prompt = "A red blood cell (0.9% w/v NaCl) sits in 30 g/L NaCl. Convert 30 g/L to % w/v and predict water flow.",
            givenFormula = "% w/v = (g/L) / 10",
            sampleTrapWork = "30 g/L divided by 100 = 0.3% NaCl. Since 0.3% < 0.9%, bath is hypotonic and cell swells.",
            sampleCorrectWork = "30 g/L = 3.0 g per 100 mL = 3.0% w/v NaCl (> 0.9%). Bath is hypertonic so water leaves and cell shrinks (crenates).",
            canonicalAnswer = "3.0% w/v hypertonic -> cell shrinks",
            targetMisconception = MisconceptionCode.UNIT_CONVERSION,
            hintLadder = listOf(
                "Remember what % w/v means: grams per 100 mL, while g/L means grams per 1000 mL. How many 100 mL portions are in 1 liter?",
                "Dividing by 100 shifted the decimal too far. Scale 30 g per 1000 mL down to 100 mL before comparing with 0.9%.",
                "Divide 30 g/L by 10 to get % w/v, compare against 0.9%, and trace water flowing from lower to higher solute concentration."
            )
        )
    )

    fun diagnoseOffline(problem: StemProblemPreset, studentWork: String): SocraticDiagnosis {
        val low = studentWork.trim().lowercase()
        var code = problem.targetMisconception
        var isCorrect = false
        var quality = 2
        var gap = "Conceptual checkpoint needed on ${problem.title}."

        if (low.isBlank()) {
            quality = 1
            gap = "No worked steps submitted yet; initiating Socratic Hint 1."
        } else {
            when (problem.id) {
                "PHY-01" -> {
                    val correct = Regex("""\b20\.4\b""").containsMatchIn(low) &&
                        Regex("""-\s*9\.8|-\s*19\.6""").containsMatchIn(low) &&
                        !Regex("""\b59\.6\b""").containsMatchIn(low)
                    if (correct) {
                        code = MisconceptionCode.CONCEPT_VERIFIED; isCorrect = true; quality = 5
                        gap = "Downward gravity (-9.8 m/s^2) applied consistently; y = 20.4 m verified."
                    } else {
                        code = MisconceptionCode.SIGN_ERROR
                        gap = "Gravity treated as +9.8 m/s^2 instead of opposing upward motion (-9.8 m/s^2)."
                    }
                }
                "CALC-02" -> {
                    val hasOuter = Regex("""cos\s*\(\s*3x\^2\s*\+\s*1\s*\)""").containsMatchIn(low)
                    val hasInner = Regex("""\b6\s*\*?\s*x\b""").containsMatchIn(low)
                    if (hasOuter && hasInner) {
                        code = MisconceptionCode.CONCEPT_VERIFIED; isCorrect = true; quality = 5
                        gap = "Outer derivative and inner derivative 6x multiplied cleanly."
                    } else {
                        code = MisconceptionCode.CHAIN_RULE_OMISSION
                        gap = "Inner derivative u'(x) = 6x omitted from composite trigonometric derivative."
                    }
                }
                "CHEM-03" -> {
                    val hasYield = Regex("""\b2(?:\.0)?\s*mol(?:\s+of)?\s*h2o\b""").containsMatchIn(low)
                    val hasTrap = Regex("""\b4(?:\.0)?\s*mol(?:\s+of)?\s*h2o\b""").containsMatchIn(low)
                    if (hasYield && !hasTrap) {
                        code = MisconceptionCode.CONCEPT_VERIFIED; isCorrect = true; quality = 5
                        gap = "O2 identified as limiting reactant producing 2.0 mol H2O."
                    } else {
                        code = MisconceptionCode.STOICHIOMETRY_RATIO
                        gap = "Product computed from excess H2 without checking limiting O2 stoichiometry."
                    }
                }
                "ELEC-04" -> {
                    val hasTwo = Regex("""\b2(?:\.0)?\s*ohm\b|req\s*=\s*2\b""").containsMatchIn(low) &&
                        !Regex("""\b9\s*ohm\b""").containsMatchIn(low)
                    if (hasTwo) {
                        code = MisconceptionCode.CONCEPT_VERIFIED; isCorrect = true; quality = 5
                        gap = "Reciprocal parallel sum (1/6 + 1/3 = 1/2 -> Req = 2 Ohm) verified."
                    } else {
                        code = MisconceptionCode.PARALLEL_RESISTOR_SUM
                        gap = "Parallel branches summed linearly as series (6 + 3 = 9 Ohm)."
                    }
                }
                "ALG-05" -> {
                    val has36 = Regex("""\b36\b""").containsMatchIn(low) &&
                        Regex("""\b5\b""").containsMatchIn(low) &&
                        Regex("""-\s*1\b""").containsMatchIn(low) &&
                        !Regex("""16\s*-\s*20|no real roots""").containsMatchIn(low)
                    if (has36) {
                        code = MisconceptionCode.CONCEPT_VERIFIED; isCorrect = true; quality = 5
                        gap = "Double-negative -4(1)(-5) = +20 handled cleanly -> Delta = 36, roots 5 and -1."
                    } else {
                        code = MisconceptionCode.DISCRIMINANT_SIGN
                        gap = "Dropped minus sign on c = -5 inside b^2 - 4ac."
                    }
                }
                "BIO-06" -> {
                    val has3Pct = Regex("""\b3(?:\.0)?\s*%""").containsMatchIn(low) &&
                        Regex("""hypertonic|shrink|crenat|leaves""").containsMatchIn(low) &&
                        !Regex("""\b0\.3\s*%|hypotonic|swell""").containsMatchIn(low)
                    if (has3Pct) {
                        code = MisconceptionCode.CONCEPT_VERIFIED; isCorrect = true; quality = 5
                        gap = "30 g/L = 3.0% w/v hypertonic bath accurately predicted cell crenation."
                    } else {
                        code = MisconceptionCode.UNIT_CONVERSION
                        gap = "Divided 30 g/L by 100 (0.3%) instead of 10 (3.0% w/v)."
                    }
                }
            }
        }

        val ladder = if (isCorrect) {
            listOf(
                "Strong conceptual mastery on ${problem.title}. How would you explain your dimensional sanity check to a peer?",
                "How would the result change if the primary input parameter in ${problem.id} doubled?",
                "Verified (${problem.canonicalAnswer}). Sealed into your SM-2 schedule."
            )
        } else {
            problem.hintLadder
        }

        return SocraticDiagnosis(
            problemId = problem.id,
            subject = problem.subject,
            title = problem.title,
            misconceptionCode = code,
            conceptGap = gap,
            socraticLadder = ladder,
            quality = quality,
            isCorrect = isCorrect
        )
    }

    fun computeSm2(prev: Sm2State?, quality: Int, minEaseFactor: Double = 1.3): Sm2State {
        val q = min(5, max(0, quality))
        val prevEf = prev?.easeFactor ?: 2.5
        val prevReps = prev?.repetitions ?: 0
        val prevInterval = prev?.intervalDays ?: 0

        val efDelta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)
        val rawEf = max(minEaseFactor, prevEf + efDelta)
        val easeFactor = (rawEf * 100.0).roundToInt() / 100.0

        val reps: Int
        val interval: Int
        if (q < 3) {
            reps = 0
            interval = 1
        } else {
            reps = prevReps + 1
            interval = when (reps) {
                1 -> 1
                2 -> 6
                else -> max(6, (prevInterval * easeFactor).roundToInt())
            }
        }

        val mastery = min(
            100,
            max(
                8,
                (q * 15) + min(18, reps * 6) + max(0, min(7, ((easeFactor - minEaseFactor) * 5.0).roundToInt()))
            )
        )

        return Sm2State(
            easeFactor = easeFactor,
            repetitions = reps,
            intervalDays = interval,
            masteryScore = mastery,
            lastQuality = q
        )
    }

    fun sha256Hex(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    private fun canonicalPayload(
        attemptId: String,
        problemId: String,
        subject: String,
        code: MisconceptionCode,
        quality: Int,
        sm2: Sm2State,
        inferenceSource: String,
        timestampMs: Long,
        prevHash: String
    ): String {
        return "$attemptId|$problemId|$subject|${code.code}|$quality|${sm2.masteryScore}|${sm2.intervalDays}|${sm2.easeFactor}|$inferenceSource|$timestampMs|$prevHash"
    }

    fun appendToChain(
        existing: List<SealedAttemptRecord>,
        diagnosis: SocraticDiagnosis,
        sm2: Sm2State,
        inferenceSource: String = "on_device",
        aiHintNote: String = "",
        timestampMs: Long = System.currentTimeMillis()
    ): SealedAttemptRecord {
        val prevHash = existing.lastOrNull()?.entryHash ?: GENESIS_HASH
        val attemptId = "ATT-%03d-%s".format(existing.size + 1, diagnosis.problemId)
        val hash = sha256Hex(
            canonicalPayload(
                attemptId,
                diagnosis.problemId,
                diagnosis.subject,
                diagnosis.misconceptionCode,
                diagnosis.quality,
                sm2,
                inferenceSource,
                timestampMs,
                prevHash
            )
        )
        return SealedAttemptRecord(
            attemptId = attemptId,
            problemId = diagnosis.problemId,
            subject = diagnosis.subject,
            title = diagnosis.title,
            misconceptionCode = diagnosis.misconceptionCode,
            quality = diagnosis.quality,
            sm2 = sm2,
            inferenceSource = inferenceSource,
            aiHintNote = aiHintNote,
            prevHash = prevHash,
            entryHash = hash,
            timestampMs = timestampMs,
            synced = false
        )
    }

    fun verifyChain(records: List<SealedAttemptRecord>): ChainVerificationResult {
        if (records.isEmpty()) {
            return ChainVerificationResult(true, 0, -1, GENESIS_HASH, "Empty study ledger at genesis.")
        }
        var expectedPrev = GENESIS_HASH
        records.forEachIndexed { idx, rec ->
            if (rec.prevHash != expectedPrev) {
                return ChainVerificationResult(false, records.size, idx, expectedPrev, "Broken prevHash at index $idx")
            }
            val recomputed = sha256Hex(
                canonicalPayload(
                    rec.attemptId,
                    rec.problemId,
                    rec.subject,
                    rec.misconceptionCode,
                    rec.quality,
                    rec.sm2,
                    rec.inferenceSource,
                    rec.timestampMs,
                    rec.prevHash
                )
            )
            if (recomputed != rec.entryHash) {
                return ChainVerificationResult(false, records.size, idx, recomputed, "Hash tamper detected at index $idx")
            }
            expectedPrev = rec.entryHash
        }
        return ChainVerificationResult(true, records.size, -1, expectedPrev, "Verified ${records.size} SHA-256 links.")
    }

    fun aggregateCounts(records: List<SealedAttemptRecord>): Map<String, Int> {
        return MisconceptionCode.entries.associate { code ->
            code.code to records.count { it.misconceptionCode == code }
        }
    }

    fun buildCompressedZeroPiiJson(records: List<SealedAttemptRecord>, classroomId: String = "CLS-RURAL-01"): String {
        val counts = aggregateCounts(records)
        val meanMastery = if (records.isEmpty()) 0 else records.map { it.sm2.masteryScore }.average().roundToInt()
        val rootShort = (records.lastOrNull()?.entryHash ?: GENESIS_HASH).take(16)
        val countsJson = counts.entries.joinToString(",") { "\"${it.key}\":${it.value}" }
        val signalsJson = records.takeLast(12).joinToString(",") {
            "[\"${it.problemId}\",\"${it.misconceptionCode.code}\",${it.sm2.masteryScore},${it.sm2.intervalDays}]"
        }
        return "{\"v\":\"$PROTOCOL_VERSION\",\"cls\":\"$classroomId\",\"n\":${records.size},\"m\":$meanMastery,\"c\":{$countsJson},\"s\":[$signalsJson],\"r\":\"$rootShort\"}"
    }

    fun toZeroPiiFirestoreReceipt(
        records: List<SealedAttemptRecord>,
        classroomId: String,
        sessionId: String,
        cloudBytesSent: Int
    ): Map<String, Any> {
        val counts = aggregateCounts(records)
        val meanMastery = if (records.isEmpty()) 0.0 else (records.map { it.sm2.masteryScore }.average() * 10.0).roundToInt() / 10.0
        val rootHash = records.lastOrNull()?.entryHash ?: GENESIS_HASH
        return mapOf(
            "classroomId" to classroomId,
            "sessionId" to sessionId,
            "protocolVersion" to PROTOCOL_VERSION,
            "misconceptionCounts" to counts,
            "totalAttempts" to records.size,
            "meanMasteryScore" to meanMastery,
            "inferenceSource" to "hybrid_burst",
            "offlineQueueFlushed" to records.size,
            "cloudBytesSent" to cloudBytesSent,
            "platform" to "android",
            "chainRootSha256" to rootHash
        )
    }
}
