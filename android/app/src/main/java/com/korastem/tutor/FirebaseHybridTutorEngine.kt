@file:OptIn(com.google.firebase.ai.type.PublicPreviewAPI::class)

package com.korastem.tutor

import android.content.Context
import android.util.Log
import com.google.firebase.Firebase
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.InferenceMode
import com.google.firebase.ai.InferenceSource
import com.google.firebase.ai.OnDeviceConfig
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.GenerativeBackend
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.appcheck.FirebaseAppCheck
import com.google.firebase.appcheck.debug.DebugAppCheckProviderFactory
import com.google.firebase.appcheck.playintegrity.PlayIntegrityAppCheckProviderFactory
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.remoteconfig.FirebaseRemoteConfig
import com.google.firebase.remoteconfig.remoteConfig
import com.google.firebase.remoteconfig.remoteConfigSettings
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeout
import java.util.UUID

data class HybridSyncResult(
    val studyPlanText: String,
    val inferenceSource: String,
    val firestoreReceiptPath: String,
    val cloudBytesSent: Int
)

class FirebaseHybridTutorEngine(context: Context) {
    private val appContext = context.applicationContext
    private var initialized = false

    /**
     * Explicitly initializes Firebase using FirebaseOptions.Builder() targeting project
     * path-to-glory-478801 without requiring the google-services Gradle plugin so com.korastem.tutor
     * compiles cleanly as a standalone package.
     */
    fun ensureInitialized() {
        if (initialized) return
        initialized = true

        if (FirebaseApp.getApps(appContext).isEmpty()) {
            val options = FirebaseOptions.Builder()
                .setProjectId("path-to-glory-478801")
                .setApplicationId("1:789086501722:android:32b35b6ba477192a681163")
                .setApiKey("AIzaSyD0m7XYhTF8aVruL3dK_96H4GTJ9XjV4BY")
                .setGcmSenderId("789086501722")
                .setStorageBucket("path-to-glory-478801.firebasestorage.app")
                .build()
            FirebaseApp.initializeApp(appContext, options)
        }

        val appCheck = FirebaseAppCheck.getInstance()
        val factory = if (BuildConfig.DEBUG) {
            DebugAppCheckProviderFactory.getInstance()
        } else {
            PlayIntegrityAppCheckProviderFactory.getInstance()
        }
        appCheck.installAppCheckProviderFactory(factory)

        val rc: FirebaseRemoteConfig = Firebase.remoteConfig
        rc.setConfigSettingsAsync(
            remoteConfigSettings { minimumFetchIntervalInSeconds = 600 }
        )
        rc.setDefaultsAsync(
            mapOf(
                "tutor_cloud_model" to "gemini-4-hydrogen",
                "socratic_max_hints" to 3L,
                "sm2_min_ease_factor" to 1.3,
                "max_offline_queue" to 250L,
                "prefer_on_device_socratic" to true
            )
        )
    }

    suspend fun fetchRemotePolicy(): Pair<String, Double> {
        ensureInitialized()
        val rc = Firebase.remoteConfig
        runCatching { withTimeout(3500) { rc.fetchAndActivate().await() } }
        val model = rc.getString("tutor_cloud_model").ifBlank { "gemini-4-hydrogen" }
        val minEf = rc.getDouble("sm2_min_ease_factor").takeIf { it >= 1.1 } ?: 1.3
        return model to minEf
    }

    /**
     * Hybrid Socratic hint generator configured with InferenceMode.PREFER_ON_DEVICE
     * (executes on Android AICore Gemini Nano when available, seamless cloud fallback only when allowed).
     */
    private fun hybridSocraticModel(cloudModel: String): GenerativeModel {
        ensureInitialized()
        return Firebase.ai(backend = GenerativeBackend.googleAI()).generativeModel(
            modelName = cloudModel,
            generationConfig = generationConfig {
                temperature = 0.2f
                maxOutputTokens = 1024
            },
            systemInstruction = content("system") {
                text("You are KoraSTEM Android Socratic Tutor. Ask ONE guiding question about the student's conceptual error without giving away the final numeric answer.")
            },
            onDeviceConfig = OnDeviceConfig(mode = InferenceMode.PREFER_ON_DEVICE)
        )
    }

    /**
     * Strictly In-Cloud Curriculum Synthesizer invoked ONLY during School Wi-Fi Sync Bursts
     * targeting gemini-4-hydrogen.
     */
    private fun cloudCurriculumModel(cloudModel: String): GenerativeModel {
        ensureInitialized()
        return Firebase.ai(backend = GenerativeBackend.googleAI()).generativeModel(
            modelName = cloudModel,
            generationConfig = generationConfig {
                temperature = 0.25f
                maxOutputTokens = 4096
            },
            systemInstruction = content("system") {
                text(
                    "You are KoraSTEM Cloud Synthesizer (gemini-4-hydrogen). Given strictly zero-PII STEM misconception telemetry, " +
                        "write a crisp 7-Day Adaptive Mastery Plan and Teacher Misconception Heatmap. Never invent student names."
                )
            },
            onDeviceConfig = OnDeviceConfig(mode = InferenceMode.ONLY_IN_CLOUD)
        )
    }

    /**
     * Evaluates student work on-device in Offline Village mode (ONLY_ON_DEVICE, 0 B cloud egress)
     * or via PREFER_ON_DEVICE when School Wi-Fi is active.
     */
    suspend fun evaluateSocraticHybrid(
        problem: StemProblemPreset,
        studentWork: String,
        onlineAllowed: Boolean,
        cloudModel: String
    ): Pair<String, String> {
        if (!onlineAllowed) {
            return try {
                ensureInitialized()
                val nanoOnly = Firebase.ai(backend = GenerativeBackend.googleAI()).generativeModel(
                    modelName = cloudModel,
                    onDeviceConfig = OnDeviceConfig(mode = InferenceMode.ONLY_ON_DEVICE)
                )
                val res = withTimeout(2500) {
                    nanoOnly.generateContent(
                        "Give 1 Socratic guiding question (no final answer) for ${problem.id} (${problem.title}). Student wrote: $studentWork"
                    )
                }
                val txt = res.text?.trim().orEmpty().ifBlank { problem.hintLadder.first() }
                txt to "on_device (Gemini Nano)"
            } catch (_: Throwable) {
                problem.hintLadder.first() to "on_device"
            }
        }

        return try {
            val res = withTimeout(5000) {
                hybridSocraticModel(cloudModel).generateContent(
                    "Problem ${problem.id}: ${problem.prompt}\nStudent work: $studentWork"
                )
            }
            val src = if (res.inferenceSource == InferenceSource.ON_DEVICE) "on_device" else "in_cloud"
            val txt = res.text?.trim().orEmpty().ifBlank { problem.hintLadder.first() }
            txt to src
        } catch (t: Throwable) {
            Log.w("KoraSTEMAI", "Hybrid Socratic fallback: ${t.message}")
            problem.hintLadder.first() to "on_device"
        }
    }

    /**
     * School Wi-Fi Sync Burst: compresses offline attempts (< 1.2 KB, zero PII), writes immutable
     * receipt to Firestore /korastem_receipts/{receiptId}, and synthesizes a 7-Day Adaptive Plan via gemini-4-hydrogen.
     */
    suspend fun syncBurstAndSynthesizePlan(
        classroomId: String,
        records: List<SealedAttemptRecord>,
        cloudModel: String
    ): HybridSyncResult {
        ensureInitialized()
        val db = FirebaseFirestore.getInstance()
        val sessionId = getOrCreateSessionId()
        val compactJson = SocraticMasteryEngine.buildCompressedZeroPiiJson(records, classroomId)
        val cloudBytes = compactJson.toByteArray(Charsets.UTF_8).size

        val receiptId = "KORA-ANDR-${System.currentTimeMillis().toString(36).uppercase()}"
        val receiptData = SocraticMasteryEngine.toZeroPiiFirestoreReceipt(
            records = records,
            classroomId = classroomId,
            sessionId = sessionId,
            cloudBytesSent = cloudBytes
        ).toMutableMap().apply {
            this["at"] = FieldValue.serverTimestamp()
        }

        var receiptPath = "local_pending"
        runCatching {
            withTimeout(4500) {
                db.collection("korastem_receipts").document(receiptId).set(receiptData).await()
            }
            receiptPath = "korastem_receipts/$receiptId"
        }.onFailure {
            Log.w("KoraSTEMSync", "Firestore receipt deferred: ${it.message}")
        }

        val cloudPrompt = "Classroom $classroomId ($cloudBytes B zero-PII JSON): $compactJson\n" +
            "Generate a concise 7-Day Adaptive Mastery Plan and Teacher Misconception Heatmap."

        val (planText, srcLabel) = try {
            val res = withTimeout(25000) { cloudCurriculumModel(cloudModel).generateContent(cloudPrompt) }
            val text = res.text?.trim().orEmpty()
            if (text.length > 30) {
                text to "in_cloud · LIVE $cloudModel"
            } else {
                val fb = withTimeout(12000) { cloudCurriculumModel("gemini-3.5-flash-lite").generateContent(cloudPrompt) }
                val fbTxt = fb.text?.trim().orEmpty()
                if (fbTxt.length > 30) fbTxt to "in_cloud · gemini-3.5-flash-lite (failover)" else fallbackPlan(records, classroomId) to "hybrid_burst · Resilient Guard"
            }
        } catch (t: Throwable) {
            Log.w("KoraSTEMCloud", "Cloud burst failover: ${t.message}")
            runCatching {
                val fb = withTimeout(12000) { cloudCurriculumModel("gemini-3.5-flash-lite").generateContent(cloudPrompt) }
                val fbTxt = fb.text?.trim().orEmpty()
                if (fbTxt.length > 30) fbTxt to "in_cloud · gemini-3.5-flash-lite (failover)" else null
            }.getOrNull() ?: (fallbackPlan(records, classroomId) to "offline_guard")
        }

        return HybridSyncResult(
            studyPlanText = planText,
            inferenceSource = srcLabel,
            firestoreReceiptPath = receiptPath,
            cloudBytesSent = cloudBytes
        )
    }

    private fun fallbackPlan(records: List<SealedAttemptRecord>, classroomId: String): String {
        val counts = SocraticMasteryEngine.aggregateCounts(records).filter { it.key != "CONCEPT_VERIFIED" && it.value > 0 }
        val topGaps = counts.entries.joinToString(", ") { "${it.key}(${it.value})" }.ifBlank { "All verified" }
        return buildString {
            append("7-Day Adaptive Mastery Plan ($classroomId)\n")
            append("• Days 1-2: Repair priority misconceptions: $topGaps using Hint 1 Socratic drills.\n")
            append("• Days 3-5: Interleaved offline practice across Physics, Calculus, Circuits, and Biology.\n")
            append("• Days 6-7: SM-2 retention verification aiming for 6-day review intervals.")
        }
    }

    private fun getOrCreateSessionId(): String {
        val prefs = appContext.getSharedPreferences("korastem_prefs", Context.MODE_PRIVATE)
        val existing = prefs.getString("kora_session_id", null)
        if (!existing.isNullOrBlank() && Regex("^kora_[0-9a-f-]{36}$").matches(existing)) {
            return existing
        }
        val created = "kora_${UUID.randomUUID().toString().lowercase()}"
        prefs.edit().putString("kora_session_id", created).apply()
        return created
    }
}
