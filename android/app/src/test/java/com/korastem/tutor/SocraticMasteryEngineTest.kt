package com.korastem.tutor

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SocraticMasteryEngineTest {

    @Test
    fun preloadedProblemsContainsAllSixStemDomains() {
        assertEquals(6, SocraticMasteryEngine.PRELOADED_PROBLEMS.size)
        val ids = SocraticMasteryEngine.PRELOADED_PROBLEMS.map { it.id }
        assertEquals(listOf("PHY-01", "CALC-02", "CHEM-03", "ELEC-04", "ALG-05", "BIO-06"), ids)
    }

    @Test
    fun phy01DetectsSignErrorOnTrapAndVerifiesCorrectSolution() {
        val p = SocraticMasteryEngine.PRELOADED_PROBLEMS.first { it.id == "PHY-01" }
        val trap = SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork)
        assertEquals(MisconceptionCode.SIGN_ERROR, trap.misconceptionCode)
        assertFalse(trap.isCorrect)

        val ok = SocraticMasteryEngine.diagnoseOffline(p, p.sampleCorrectWork)
        assertEquals(MisconceptionCode.CONCEPT_VERIFIED, ok.misconceptionCode)
        assertTrue(ok.isCorrect)
    }

    @Test
    fun calc02DetectsChainRuleOmissionAndVerifiesCorrectDerivative() {
        val p = SocraticMasteryEngine.PRELOADED_PROBLEMS.first { it.id == "CALC-02" }
        assertEquals(MisconceptionCode.CHAIN_RULE_OMISSION, SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork).misconceptionCode)
        assertEquals(MisconceptionCode.CONCEPT_VERIFIED, SocraticMasteryEngine.diagnoseOffline(p, p.sampleCorrectWork).misconceptionCode)
    }

    @Test
    fun chem03DetectsStoichiometryRatioAndVerifiesLimitingReagent() {
        val p = SocraticMasteryEngine.PRELOADED_PROBLEMS.first { it.id == "CHEM-03" }
        assertEquals(MisconceptionCode.STOICHIOMETRY_RATIO, SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork).misconceptionCode)
        assertEquals(MisconceptionCode.CONCEPT_VERIFIED, SocraticMasteryEngine.diagnoseOffline(p, p.sampleCorrectWork).misconceptionCode)
    }

    @Test
    fun elec04DetectsParallelResistorSumAndVerifiesReciprocalResult() {
        val p = SocraticMasteryEngine.PRELOADED_PROBLEMS.first { it.id == "ELEC-04" }
        assertEquals(MisconceptionCode.PARALLEL_RESISTOR_SUM, SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork).misconceptionCode)
        assertEquals(MisconceptionCode.CONCEPT_VERIFIED, SocraticMasteryEngine.diagnoseOffline(p, p.sampleCorrectWork).misconceptionCode)
    }

    @Test
    fun alg05DetectsDiscriminantSignAndVerifiesDelta36() {
        val p = SocraticMasteryEngine.PRELOADED_PROBLEMS.first { it.id == "ALG-05" }
        assertEquals(MisconceptionCode.DISCRIMINANT_SIGN, SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork).misconceptionCode)
        assertEquals(MisconceptionCode.CONCEPT_VERIFIED, SocraticMasteryEngine.diagnoseOffline(p, p.sampleCorrectWork).misconceptionCode)
    }

    @Test
    fun bio06DetectsUnitConversionAndVerifiesHypertonicCrenation() {
        val p = SocraticMasteryEngine.PRELOADED_PROBLEMS.first { it.id == "BIO-06" }
        assertEquals(MisconceptionCode.UNIT_CONVERSION, SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork).misconceptionCode)
        assertEquals(MisconceptionCode.CONCEPT_VERIFIED, SocraticMasteryEngine.diagnoseOffline(p, p.sampleCorrectWork).misconceptionCode)
    }

    @Test
    fun hint1NeverSpoilsCanonicalAnswerAcrossAllPresets() {
        for (p in SocraticMasteryEngine.PRELOADED_PROBLEMS) {
            val diag = SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork)
            assertEquals(3, diag.socraticLadder.size)
            assertFalse("Hint 1 leaked answer for ${p.id}", diag.socraticLadder.first().lowercase().contains(p.canonicalAnswer.lowercase()))
        }
    }

    @Test
    fun sm2ResetsOnMisconceptionAndAdvancesOnRecall() {
        val reset = SocraticMasteryEngine.computeSm2(Sm2State(2.5, 3, 12, 85, 5), 2)
        assertEquals(0, reset.repetitions)
        assertEquals(1, reset.intervalDays)

        val r1 = SocraticMasteryEngine.computeSm2(null, 5)
        val r2 = SocraticMasteryEngine.computeSm2(r1, 5)
        val r3 = SocraticMasteryEngine.computeSm2(r2, 5)
        assertEquals(1, r1.intervalDays)
        assertEquals(6, r2.intervalDays)
        assertTrue(r3.intervalDays >= 15)
        assertTrue(r3.masteryScore >= 90)
    }

    @Test
    fun sm2EnforcesMinimumEaseFactorFloor() {
        var st = Sm2State(1.4, 0, 1, 20, 1)
        repeat(6) { st = SocraticMasteryEngine.computeSm2(st, 0, 1.3) }
        assertEquals(1.3, st.easeFactor, 0.001)
    }

    @Test
    fun sha256ChainLinksFromGenesisAndVerifiesCleanly() {
        val list = mutableListOf<SealedAttemptRecord>()
        for (p in SocraticMasteryEngine.PRELOADED_PROBLEMS) {
            val d = SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork)
            val s = SocraticMasteryEngine.computeSm2(null, d.quality)
            list += SocraticMasteryEngine.appendToChain(list, d, s, "on_device", "", 1732946400000L)
        }
        assertEquals(SocraticMasteryEngine.GENESIS_HASH, list.first().prevHash)
        assertEquals(list[0].entryHash, list[1].prevHash)
        val verify = SocraticMasteryEngine.verifyChain(list)
        assertTrue(verify.valid)
        assertEquals(6, verify.count)
    }

    @Test
    fun sha256ChainDetectsMidChainTamper() {
        val list = mutableListOf<SealedAttemptRecord>()
        for (p in SocraticMasteryEngine.PRELOADED_PROBLEMS.take(3)) {
            val d = SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork)
            val s = SocraticMasteryEngine.computeSm2(null, d.quality)
            list += SocraticMasteryEngine.appendToChain(list, d, s, "on_device", "", 1732946400000L)
        }
        list[1] = list[1].copy(misconceptionCode = MisconceptionCode.CONCEPT_VERIFIED)
        val verify = SocraticMasteryEngine.verifyChain(list)
        assertFalse(verify.valid)
        assertEquals(1, verify.brokenIndex)
    }

    @Test
    fun compressedZeroPiiBurstPayloadStaysUnder1200Bytes() {
        val list = mutableListOf<SealedAttemptRecord>()
        for (p in SocraticMasteryEngine.PRELOADED_PROBLEMS) {
            val d = SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork)
            val s = SocraticMasteryEngine.computeSm2(null, d.quality)
            list += SocraticMasteryEngine.appendToChain(list, d, s, "on_device", "", 1732946400000L)
        }
        val json = SocraticMasteryEngine.buildCompressedZeroPiiJson(list, "CLS-RURAL-01")
        val bytes = json.toByteArray(Charsets.UTF_8).size
        assertTrue("Expected < 1200 bytes, got $bytes", bytes < SocraticMasteryEngine.MAX_BURST_BYTES)
        assertFalse(json.contains("sampleTrapWork"))
    }

    @Test
    fun firestoreReceiptMatchesZeroPiiSchemaAndTotals() {
        val list = mutableListOf<SealedAttemptRecord>()
        for (p in SocraticMasteryEngine.PRELOADED_PROBLEMS) {
            val d = SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork)
            val s = SocraticMasteryEngine.computeSm2(null, d.quality)
            list += SocraticMasteryEngine.appendToChain(list, d, s, "on_device", "", 1732946400000L)
        }
        val receipt = SocraticMasteryEngine.toZeroPiiFirestoreReceipt(
            records = list,
            classroomId = "CLS-RURAL-01",
            sessionId = "kora_11111111-2222-4333-8444-555555555555",
            cloudBytesSent = 512
        )
        assertEquals(6, receipt["totalAttempts"])
        assertEquals("android", receipt["platform"])
        assertEquals(SocraticMasteryEngine.PROTOCOL_VERSION, receipt["protocolVersion"])
        assertFalse(receipt.containsKey("studentName"))
    }
}
