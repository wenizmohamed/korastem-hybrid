package com.korastem.tutor

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private lateinit var engine: FirebaseHybridTutorEngine

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT)
        )
        engine = FirebaseHybridTutorEngine(this)
        engine.ensureInitialized()

        setContent {
            MaterialTheme {
                KoraStemTutorScreen(engine = engine)
            }
        }
    }
}

@Composable
fun KoraStemTutorScreen(engine: FirebaseHybridTutorEngine) {
    val scope = rememberCoroutineScope()
    val classroomId = "CLS-RURAL-01"

    var isOnline by remember { mutableStateOf(false) }
    var cloudModel by remember { mutableStateOf("gemini-4-hydrogen") }
    var minEaseFactor by remember { mutableDoubleStateOf(1.3) }

    var selectedProblem by remember { mutableStateOf(SocraticMasteryEngine.PRELOADED_PROBLEMS.first()) }
    var studentWork by remember { mutableStateOf(selectedProblem.sampleTrapWork) }
    var currentDiagnosis by remember { mutableStateOf<SocraticDiagnosis?>(null) }
    var unlockedHints by remember { mutableIntStateOf(1) }

    var ledger by remember { mutableStateOf(listOf<SealedAttemptRecord>()) }
    var sm2Map by remember { mutableStateOf(mapOf<String, Sm2State>()) }
    var cloudBytesSent by remember { mutableIntStateOf(0) }
    var statusText by remember { mutableStateOf("OFFLINE VILLAGE · 0 B cloud egress · Ready for local Socratic STEM check.") }
    var studyPlanText by remember { mutableStateOf("") }
    var studyPlanSource by remember { mutableStateOf("STANDBY (OFFLINE)") }
    var busy by remember { mutableStateOf(false) }

    fun pickProblem(p: StemProblemPreset) {
        selectedProblem = p
        studentWork = p.sampleTrapWork
        currentDiagnosis = null
        unlockedHints = 1
    }

    val paperBg = Color(0xFFFAF7F2)
    val terracotta = Color(0xFFC2410C)
    val walnut = Color(0xFF1C1917)
    val forest = Color(0xFF15803D)

    Surface(modifier = Modifier.fillMaxSize(), color = paperBg) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
                .padding(horizontal = 14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item {
                // Header + Offline Village / School Wi-Fi Toggle
                Card(
                    colors = CardDefaults.cardColors(containerColor = walnut),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.padding(top = 8.dp)
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("KoraSTEM Android Tutor", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                                Text(
                                    "Firebase AI Logic · PREFER_ON_DEVICE <-> ONLY_IN_CLOUD",
                                    color = Color(0xFFD6CFC4),
                                    fontSize = 11.sp
                                )
                            }
                            Switch(
                                checked = isOnline,
                                onCheckedChange = { next ->
                                    isOnline = next
                                    if (next) {
                                        statusText = "SCHOOL WI-FI CONNECTED: Loading Remote Config & ready for Cloud Burst..."
                                        scope.launch {
                                            val (m, ef) = engine.fetchRemotePolicy()
                                            cloudModel = m
                                            minEaseFactor = ef
                                        }
                                    } else {
                                        statusText = "OFFLINE VILLAGE MODE: 0 B cloud egress · Gemini Nano / local STEM engine active."
                                    }
                                }
                            )
                        }
                        Spacer(modifier = Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            AssistChip(
                                onClick = {},
                                label = {
                                    Text(
                                        if (isOnline) "SCHOOL WI-FI · $cloudModel" else "OFFLINE · 0 B EGRESS",
                                        fontSize = 10.5.sp,
                                        maxLines = 1,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isOnline) Color(0xFF86EFAC) else Color(0xFFFDE68A)
                                    )
                                }
                            )
                            AssistChip(
                                onClick = {},
                                label = {
                                    Text(
                                        "SHA-256 (${ledger.size}) · ${cloudBytesSent}B",
                                        fontSize = 10.5.sp,
                                        maxLines = 1,
                                        fontFamily = FontFamily.Monospace,
                                        color = Color.White
                                    )
                                }
                            )
                        }
                    }
                }
            }

            item {
                // 6 STEM Preset Chips
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SocraticMasteryEngine.PRELOADED_PROBLEMS.forEach { p ->
                        FilterChip(
                            selected = selectedProblem.id == p.id,
                            onClick = { pickProblem(p) },
                            label = { Text(p.shortLabel, fontSize = 12.sp, fontWeight = FontWeight.SemiBold) }
                        )
                    }
                }
            }

            item {
                // Problem + Solution Input + Actions
                Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(14.dp)) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("${selectedProblem.id} · ${selectedProblem.title}", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = walnut)
                        Text(selectedProblem.prompt, fontSize = 13.sp, color = Color(0xFF44403C))
                        Text(
                            "Formula: ${selectedProblem.givenFormula}",
                            fontFamily = FontFamily.Monospace,
                            fontSize = 11.5.sp,
                            color = Color(0xFF1D4ED8)
                        )
                        OutlinedTextField(
                            value = studentWork,
                            onValueChange = { studentWork = it },
                            label = { Text("Student Worked Solution (Kept 100% Local)") },
                            modifier = Modifier.fillMaxWidth(),
                            minLines = 3
                        )
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                modifier = Modifier.weight(1f),
                                enabled = !busy,
                                colors = ButtonDefaults.buttonColors(containerColor = terracotta),
                                onClick = {
                                    busy = true
                                    scope.launch {
                                        val diag = SocraticMasteryEngine.diagnoseOffline(selectedProblem, studentWork)
                                        val (hintNote, src) = engine.evaluateSocraticHybrid(
                                            selectedProblem,
                                            studentWork,
                                            onlineAllowed = isOnline,
                                            cloudModel = cloudModel
                                        )
                                        val nextSm2 = SocraticMasteryEngine.computeSm2(
                                            sm2Map[selectedProblem.id],
                                            diag.quality,
                                            minEaseFactor
                                        )
                                        sm2Map = sm2Map + (selectedProblem.id to nextSm2)
                                        val sealed = SocraticMasteryEngine.appendToChain(ledger, diag, nextSm2, src, hintNote)
                                        ledger = ledger + sealed
                                        currentDiagnosis = diag
                                        unlockedHints = 1
                                        statusText = "Sealed ${sealed.attemptId} [${diag.misconceptionCode}] ($src) · SM-2 ${nextSm2.masteryScore}%"
                                        busy = false
                                    }
                                }
                            ) {
                                Text("Socratic Check", fontSize = 12.sp, maxLines = 1)
                            }
                            Button(
                                modifier = Modifier.weight(1f),
                                enabled = !busy,
                                colors = ButtonDefaults.buttonColors(containerColor = forest),
                                onClick = {
                                    busy = true
                                    scope.launch {
                                        val batch = mutableListOf<SealedAttemptRecord>()
                                        val nextMap = sm2Map.toMutableMap()
                                        for (p in SocraticMasteryEngine.PRELOADED_PROBLEMS) {
                                            val d = SocraticMasteryEngine.diagnoseOffline(p, p.sampleTrapWork)
                                            val s = SocraticMasteryEngine.computeSm2(nextMap[p.id], d.quality, minEaseFactor)
                                            nextMap[p.id] = s
                                            batch += SocraticMasteryEngine.appendToChain(batch, d, s, "on_device", d.socraticLadder.first())
                                        }
                                        sm2Map = nextMap
                                        ledger = batch
                                        isOnline = true
                                        val res = engine.syncBurstAndSynthesizePlan(classroomId, batch, cloudModel)
                                        ledger = batch.map { it.copy(synced = true) }
                                        cloudBytesSent += res.cloudBytesSent
                                        studyPlanText = res.studyPlanText
                                        studyPlanSource = res.inferenceSource
                                        statusText = "6-Problem Burst Synced (${res.cloudBytesSent} B zero-PII) · ${res.firestoreReceiptPath}"
                                        busy = false
                                    }
                                }
                            ) {
                                Text("6-Problem Burst", fontSize = 12.sp, maxLines = 1)
                            }
                        }
                        Text(statusText, fontSize = 12.sp, color = forest, fontWeight = FontWeight.Medium)
                    }
                }
            }

            currentDiagnosis?.let { diag ->
                item {
                    val accent = if (diag.isCorrect) forest else terracotta
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(Color.White, RoundedCornerShape(14.dp))
                            .border(2.dp, accent, RoundedCornerShape(14.dp))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Text(
                            "${diag.misconceptionCode.code} · ${diag.misconceptionCode.label}",
                            color = accent,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 14.sp
                        )
                        Text(diag.conceptGap, fontSize = 12.5.sp, color = walnut)
                        Text("Hint 1 (No Spoiler): ${diag.socraticLadder[0]}", fontSize = 12.5.sp, fontWeight = FontWeight.SemiBold)
                        if (unlockedHints >= 2) {
                            Text("Hint 2: ${diag.socraticLadder[1]}", fontSize = 12.sp, color = Color(0xFF44403C))
                        }
                        if (unlockedHints >= 3) {
                            Text("Hint 3: ${diag.socraticLadder[2]}", fontSize = 12.sp, color = Color(0xFF44403C))
                        }
                        if (unlockedHints < 3) {
                            OutlinedButton(onClick = { unlockedHints++ }) {
                                Text("Unlock Hint ${unlockedHints + 1}")
                            }
                        }
                    }
                }
            }

            if (studyPlanText.isNotBlank()) {
                item {
                    Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFEFF6FF)), shape = RoundedCornerShape(14.dp)) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Text("7-Day Adaptive Plan ($studyPlanSource)", fontWeight = FontWeight.Bold, color = Color(0xFF1D4ED8), fontSize = 13.sp)
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(studyPlanText.replace("**", ""), fontSize = 12.sp, color = walnut)
                        }
                    }
                }
            }

            items(ledger, key = { it.attemptId }) { rec ->
                Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("${rec.attemptId} · ${rec.title}", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            Text(
                                "SM-2 ${rec.sm2.masteryScore}% · ${rec.sm2.intervalDays}d · EF ${rec.sm2.easeFactor}",
                                fontFamily = FontFamily.Monospace,
                                fontSize = 11.sp,
                                color = Color(0xFF57534E)
                            )
                            Text(
                                "sha256:${rec.entryHash.take(12)} · ${rec.inferenceSource} · ${if (rec.synced) "SYNCED" else "OFFLINE"}",
                                fontFamily = FontFamily.Monospace,
                                fontSize = 10.5.sp,
                                color = if (rec.synced) forest else Color(0xFFB45309)
                            )
                        }
                        Badge(
                            containerColor = if (rec.misconceptionCode == MisconceptionCode.CONCEPT_VERIFIED) forest else terracotta
                        ) {
                            Text(rec.misconceptionCode.code.take(10), color = Color.White, modifier = Modifier.padding(4.dp))
                        }
                    }
                }
            }

            item { Spacer(modifier = Modifier.height(16.dp)) }
        }
    }
}
