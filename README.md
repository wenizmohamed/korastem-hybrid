# KoraSTEM — Offline-First Rural STEM Socratic Tutor (Chrome Web + Native Android)

[![Demo Video](https://img.shields.io/badge/Demo_Video-YouTube-FF0000?logo=youtube)](https://youtu.be/LEhdbhLSIAA)

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Firebase AI Logic](https://img.shields.io/badge/Firebase_AI_Logic-Hybrid_Inference-orange.svg)](https://firebase.google.com/docs/ai-logic)
[![BuildHybridAI 2026](https://img.shields.io/badge/Google-%23BuildHybridAI_2026-C2410C.svg)](https://firebasehybridaihackathon.devpost.com/)
[![Vitest Suite](https://img.shields.io/badge/Web_Tests-51%2F51_Passing-15803D.svg)](tests/korastem.test.js)
[![Android JUnit](https://img.shields.io/badge/Android_JUnit-14%2F14_Passing-15803D.svg)](android/app/src/test/java/com/korastem/tutor/SocraticMasteryEngineTest.kt)

**KoraSTEM** is an offline-first rural STEM Socratic tutor built across **Chrome Web** and **Native Kotlin Android (`com.korastem.tutor`)**, powered by **Firebase AI Logic Hybrid Inference** (`ONLY_ON_DEVICE` / `PREFER_ON_DEVICE` <-> `ONLY_IN_CLOUD`).

Millions of secondary students in rural villages, school buses, and exam-prep halls study without reliable mobile data. Cloud-only AI tutors stop working the moment connectivity drops, leak student prose over metered networks, and prematurely spoil final answers instead of teaching conceptual mastery. **KoraSTEM** keeps every student's step-by-step work strictly on-device at **0 B cloud egress** using Chrome Built-in AI (**Gemini Nano 4** structured JSON schema) and a deterministic local STEM misconception engine + **3-Step Socratic Hint Ladder** (never spoiling the final answer on Hint 1) + **SM-2 Spaced Repetition** + **WebCrypto SHA-256 hash-chained local IndexedDB study ledger**. When the student reaches **School Wi-Fi**, KoraSTEM compresses offline attempts into a strictly **zero-PII `< 1.2 KB` telemetry burst** and invokes Firebase AI Logic **`ONLY_IN_CLOUD` (`gemini-4-hydrogen`)** to synthesize a **7-Day Adaptive Mastery Plan** and **Teacher Classroom Misconception Heatmap**, backed by immutable zero-PII Cloud Firestore receipts (`/korastem_receipts/{receiptId}`).

---

## Hybrid AI Architecture

```
+-------------------------------------------------------------------------+
|               OFFLINE VILLAGE / BUS / EXAM-HALL (0 B EGRESS)            |
|  Chrome Built-in AI (Gemini Nano 4) · InferenceMode.ONLY_ON_DEVICE      |
|  Android AICore (firebase-ai-ondevice) · InferenceMode.PREFER_ON_DEVICE |
|  + Deterministic Local STEM Misconception Engine (7 Conceptual Codes)   |
|  + Progressive 3-Step Socratic Hint Ladder (Zero Spoiler on Hint 1)     |
|  + Local SM-2 Spaced-Repetition Scheduler & SHA-256 Study Ledger        |
+------------------------------------+------------------------------------+
                                     |
                     [ Connectivity Boundary Gate ]
              Offline Village (0 B)  <--->  School Wi-Fi Sync Burst
                                     |
+------------------------------------v------------------------------------+
|                    SCHOOL WI-FI SYNC BURST (< 1.2 KB)                   |
|  Firebase AI Logic · InferenceMode.ONLY_IN_CLOUD (gemini-4-hydrogen)    |
|  + Lazy App Check (reCAPTCHA Enterprise / Play Integrity)               |
|  + Firebase Remote Config + Resilient @google/genai Paid Relay          |
|  -> 7-Day Adaptive Mastery Plan + Teacher Misconception Heatmap         |
|  -> Hardened Zero-PII Cloud Firestore Receipts (/korastem_receipts/*)   |
|  -> Portable JSON Mastery Packet (.json) & Markdown Study Guide (.md)   |
+-------------------------------------------------------------------------+
```

---

## Core Capabilities

1. **Warm Academic Studio UI with Dual Themes (`Daylight Paper` Default / `Midnight Chalkboard`)**
   - Persisted via `localStorage.korastem_theme` with an anti-flash `<head>` bootstrap script.
   - Organized into 3 focused tabs: **Socratic Tutor Workbench**, **Adaptive Study Plan & Export**, and **Hybrid Audit & Zero-PII Rules**.
2. **6 Interactive Rural STEM Presets & 7 Misconception Classifications**
   - `PHY-01` Kinematics Sign Error (`SIGN_ERROR`)
   - `CALC-02` Chain Rule Drop (`CHAIN_RULE_OMISSION`)
   - `CHEM-03` Stoichiometry Limiting Reagent (`STOICHIOMETRY_RATIO`)
   - `ELEC-04` Parallel Resistors Trap (`PARALLEL_RESISTOR_SUM`)
   - `ALG-05` Quadratic Discriminant (`DISCRIMINANT_SIGN`)
   - `BIO-06` Osmosis Concentration (`UNIT_CONVERSION`)
   - Verified solutions classify cleanly as `CONCEPT_VERIFIED`.
3. **1-Click 6-Problem Classroom Sync & Interactive Telemetry SVGs**
   - Live **Hybrid Routing Boundary SVG**, **6-Domain SM-2 Mastery Radar SVG**, and **Latency & Bandwidth Split SVG**.
   - Compresses 6 full offline STEM attempts into **< 1.2 KB** (`~390-550 B`) with strictly zero student names, emails, or raw homework prose.
4. **Hardened Zero-PII `firestore.rules` + Interactive 7-Vector Tester**
   - Append-only `/korastem_receipts/{receiptId}` rules rejecting PII keys, raw student work, forged non-64-hex SHA-256 hashes, mismatched misconception sums, oversized payloads (`> 2048 B`), and retroactive updates/deletes.
   - Test all 7 security vectors interactively directly inside the **Hybrid Audit & Zero-PII Rules** tab.
5. **Native Kotlin Jetpack Compose Android APK (`android/`)**
   - Built under unique package `com.korastem.tutor` using explicit `FirebaseOptions.Builder()` (zero `google-services` plugin lock-in), `firebase-bom:35.2.0`, `firebase-ai`, `firebase-ai-ondevice:16.0.0-beta08` (`ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, `ONLY_IN_CLOUD` targeting `gemini-4-hydrogen`), App Check, Remote Config, and Firestore.
   - Prebuilt debug APK output: [`android/releases/KoraSTEM-debug.apk`](android/releases/KoraSTEM-debug.apk) (20.75 MB).

---

## Built With Antigravity, Android Studio & Firebase Agent Skills

- **Agentic Architecture & Verification:** Designed, implemented, and end-to-end verified in **Google Antigravity** alongside **Android Studio** (JBR 17 + Gradle 9.1.0 + Jetpack Compose BOM `2026.06.00`) and **Firebase Agent Skills** covering `firebase/ai` (`GoogleAIBackend`, `InferenceMode`), `firebase-ai-ondevice`, `firebase/remote-config`, lazy `firebase/app-check`, and hardened zero-PII `firestore.rules`.
- **Firebase AI Logic Runtime Integration:**
  - Web (`src/firebase.js`): `getAI(app, { backend: new GoogleAIBackend() })`, `InferenceMode.ONLY_ON_DEVICE` (`SOCRATIC_NANO_SCHEMA` with `expectedInputs`/`expectedOutputs` `languages: ['en']`), `InferenceMode.PREFER_ON_DEVICE`, and `InferenceMode.ONLY_IN_CLOUD` (`gemini-4-hydrogen` + automatic `/api/hybrid-gemini` `@google/genai` fallback relay).
  - Android (`android/app/src/main/java/com/korastem/tutor/FirebaseHybridTutorEngine.kt`): `Firebase.ai(backend = GenerativeBackend.googleAI()).generativeModel(...)` with `OnDeviceConfig(mode = InferenceMode.ONLY_ON_DEVICE | PREFER_ON_DEVICE | ONLY_IN_CLOUD)`.

---

## Local Development & Verification

### Web Studio (Chrome + Firebase AI Logic)

```bash
npm install
npm test        # 51/51 Vitest unit tests (misconceptions, Hint-1 no-spoiler, SM-2, SHA-256, <1.2KB zero-PII, 7-vector rules)
npm run dev     # Launches Vite dev server
npm run build   # Builds production bundle into dist/
```

### Native Kotlin Android App (`android/`)

```bash
cd android
./gradlew testDebugUnitTest assembleDebug --no-daemon   # 14/14 JUnit tests + APK build
```

Compiled APK artifact: `android/releases/KoraSTEM-debug.apk`.

---

## License

Licensed under the [Apache License 2.0](LICENSE).
