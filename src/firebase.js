// KoraSTEM Firebase AI Logic Hybrid Inference, Remote Config, Lazy App Check,
// IndexedDB Offline Ledger Persistence, and Zero-PII Cloud Firestore Mastery Receipts.
import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
} from "firebase/ai";
import { getRemoteConfig, fetchAndActivate, getValue } from "firebase/remote-config";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  serverTimestamp,
  query,
  orderBy,
  limit,
  getDocs,
  onSnapshot,
} from "firebase/firestore";
import { firebaseConfig, recaptchaSiteKey } from "./firebase-config.js";
import {
  SOCRATIC_NANO_SCHEMA,
  CLOUD_TUTOR_SYSTEM,
  DEFAULT_TUTOR_POLICY,
} from "./korastem-core.js";

export { InferenceMode, InferenceSource };

const app = initializeApp(firebaseConfig);
const ai = getAI(app, { backend: new GoogleAIBackend() });
const db = getFirestore(app);
const rc = getRemoteConfig(app);

rc.settings.minimumFetchIntervalMillis = 10 * 60 * 1000;
rc.defaultConfig = {
  tutor_cloud_model: DEFAULT_TUTOR_POLICY.cloudModel,
  socratic_max_hints: DEFAULT_TUTOR_POLICY.maxHints,
  sm2_min_ease_factor: DEFAULT_TUTOR_POLICY.minEaseFactor,
  max_offline_queue: DEFAULT_TUTOR_POLICY.maxOfflineQueue,
  prefer_on_device_socratic: DEFAULT_TUTOR_POLICY.preferOnDeviceSocratic,
};

// Lazy App Check: NEVER initializes during boot or Offline Village/Bus/Exam-Hall tutoring,
// guaranteeing strictly 0 B network beacons and zero boot-time console errors.
let appCheckInitialized = false;
export function ensureAppCheck() {
  if (appCheckInitialized) return;
  appCheckInitialized = true;
  if (!firebaseConfig.enableAppCheck || (typeof navigator !== "undefined" && navigator.webdriver)) {
    return;
  }
  if (typeof location !== "undefined" && (location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn("App Check lazy init skipped:", err?.message || err);
  }
}

export function getKoraSessionId() {
  const key = "korastem_session_id";
  try {
    let id = localStorage.getItem(key);
    if (!id || !/^kora_[0-9a-f-]{36}$/.test(id)) {
      const uuid = (typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : "00000000-0000-4000-8000-000000000000"
      ).toLowerCase();
      id = `kora_${uuid}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return "kora_00000000-0000-4000-8000-000000000000";
  }
}

/**
 * Loads Socratic hint & SM-2 policy from Firebase Remote Config.
 * When offline (Village / Bus / Exam-Hall), resolves immediately from defaultConfig at 0 B.
 */
export async function loadTutorPolicy({ online = false } = {}) {
  if (online) {
    try {
      await fetchAndActivate(rc);
    } catch (err) {
      console.warn("Remote Config fetch skipped; using local defaults:", err?.message || err);
    }
  }
  const maxHints = Number(getValue(rc, "socratic_max_hints").asNumber()) || DEFAULT_TUTOR_POLICY.maxHints;
  const minEaseFactor = Number(getValue(rc, "sm2_min_ease_factor").asNumber()) || DEFAULT_TUTOR_POLICY.minEaseFactor;
  return {
    cloudModel: getValue(rc, "tutor_cloud_model").asString() || DEFAULT_TUTOR_POLICY.cloudModel,
    maxHints,
    minEaseFactor,
    maxOfflineQueue: Number(getValue(rc, "max_offline_queue").asNumber()) || DEFAULT_TUTOR_POLICY.maxOfflineQueue,
    preferOnDeviceSocratic: getValue(rc, "prefer_on_device_socratic").asBoolean(),
    source: online ? getValue(rc, "tutor_cloud_model").getSource() : "default_offline",
  };
}

export const CLOUD_FALLBACK_MODEL = "gemini-3.5-flash-lite";

/**
 * Strictly on-device Chrome Built-in AI (Gemini Nano 4) Socratic misconception detector.
 * Zero bytes transmitted to the cloud; works offline in rural villages, school buses, and exam halls.
 */
export function onDeviceSocraticModel() {
  return getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: {
      createOptions: {
        temperature: 0.15,
        topK: 1,
        expectedInputs: [{ type: "text", languages: ["en"] }],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
      },
      promptOptions: {
        responseConstraint: SOCRATIC_NANO_SCHEMA,
      },
    },
  });
}

/**
 * Adaptive PREFER_ON_DEVICE hybrid Socratic model (Gemini Nano first, cloud only if explicitly permitted).
 */
export function adaptiveSocraticModel(policy) {
  return getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: {
      model: policy?.cloudModel || "gemini-4-hydrogen",
      systemInstruction: CLOUD_TUTOR_SYSTEM,
      generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
    },
    onDeviceParams: {
      createOptions: {
        temperature: 0.15,
        topK: 1,
        expectedInputs: [{ type: "text", languages: ["en"] }],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
      },
    },
  });
}

/**
 * Strictly in-cloud Firebase AI Logic model (gemini-4-hydrogen) invoked ONLY during
 * School Wi-Fi Sync Bursts to synthesize 7-Day Adaptive Mastery Plans and Teacher Misconception Heatmaps.
 */
export function cloudTutorModel(policy, { withAppCheck = true, modelOverride = null } = {}) {
  if (withAppCheck) ensureAppCheck();
  return getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: {
      model: modelOverride || policy?.cloudModel || "gemini-4-hydrogen",
      systemInstruction: CLOUD_TUTOR_SYSTEM,
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: 4096,
      },
    },
  });
}

function isTransientCloudError(err) {
  const msg = String(err?.message || err || "");
  return /\b(500|502|503|429)\b|high demand|temporarily|unavailable|INTERNAL|fetch-error|cloud_timeout|empty_response|network/i.test(msg);
}

function canUseVercelSdkRelay() {
  if (typeof location === "undefined") return false;
  return /^https?:$/.test(location.protocol);
}

function isSparkThrottledSession() {
  try {
    return typeof sessionStorage !== "undefined" && sessionStorage.getItem("korastem_spark_throttled") === "1";
  } catch {
    return false;
  }
}

function markSparkThrottledSession() {
  try {
    if (typeof sessionStorage !== "undefined") sessionStorage.setItem("korastem_spark_throttled", "1");
  } catch {}
}

async function runTimedCloudAttempt(policy, prompt, modelName, timeoutMs) {
  const model = cloudTutorModel(policy, { modelOverride: modelName });
  const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("cloud_timeout")), timeoutMs));
  const res = await Promise.race([model.generateContent(prompt), timeoutPromise]);
  const text = (res?.response?.text?.() || "").trim();
  if (text.length <= 40) {
    throw new Error("empty_response");
  }
  return { text, modelUsed: modelName, viaSdk: null };
}

async function tryVercelGeminiRelay(modelName, prompt) {
  const resp = await fetch("/api/hybrid-gemini", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: modelName,
      systemInstruction: CLOUD_TUTOR_SYSTEM,
      temperature: 0.25,
      maxOutputTokens: 4096,
      prompt,
    }),
  });
  if (!resp.ok) {
    const errTxt = await resp.text().catch(() => "");
    throw new Error(`sdk_relay_${resp.status}: ${errTxt.slice(0, 140)}`);
  }
  const data = await resp.json();
  const text = (data?.text || "").trim();
  if (text.length <= 25) throw new Error("sdk_relay_empty");
  return {
    text,
    modelUsed: data.modelUsed || modelName,
    failedOver: Boolean(data.failedOver),
    viaSdk: data.sdk || "@google/genai",
  };
}

/**
 * Invokes Firebase AI Logic ONLY_IN_CLOUD synthesis on School Wi-Fi Sync Burst with automatic
 * @google/genai paid relay failover and Flash-Lite resilience backup.
 */
export async function generateAdaptivePlanWithResilience(policy, prompt, { timeoutMs = 25000 } = {}) {
  const primary = policy?.cloudModel || "gemini-4-hydrogen";
  const hasSdkRelay = canUseVercelSdkRelay();

  if (hasSdkRelay && isSparkThrottledSession()) {
    try {
      return await tryVercelGeminiRelay(primary, prompt);
    } catch {}
  }

  try {
    const out = await runTimedCloudAttempt(policy, prompt, primary, timeoutMs);
    return { ...out, failedOver: false };
  } catch (firstErr) {
    if (!isTransientCloudError(firstErr)) throw firstErr;
    if (/429|quota/i.test(String(firstErr?.message || ""))) {
      markSparkThrottledSession();
    }
    if (hasSdkRelay) {
      try {
        return await tryVercelGeminiRelay(primary, prompt);
      } catch {}
    }
    await new Promise((r) => setTimeout(r, 350));
    try {
      const out = await runTimedCloudAttempt(policy, prompt, primary, timeoutMs);
      return { ...out, failedOver: false };
    } catch (secondErr) {
      if (!isTransientCloudError(secondErr) || primary === CLOUD_FALLBACK_MODEL) {
        throw secondErr;
      }
      const out = await runTimedCloudAttempt(policy, prompt, CLOUD_FALLBACK_MODEL, timeoutMs);
      return { ...out, failedOver: true };
    }
  }
}

/**
 * Persists a strictly zero-PII mastery receipt to Cloud Firestore at /korastem_receipts/{receiptId}.
 * Enforced server-side by firestore.rules (zero names, zero emails, zero raw homework prose).
 */
export async function saveMasteryReceipt(receipt) {
  ensureAppCheck();
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  const receiptId = `KORA-${Date.now().toString(36).toUpperCase()}-${suffix}`;
  const ref = doc(db, "korastem_receipts", receiptId);
  await setDoc(ref, {
    ...receipt,
    at: serverTimestamp(),
  });
  return { receiptId, path: `korastem_receipts/${receiptId}` };
}

export async function loadRecentMasteryReceipts() {
  const q = query(collection(db, "korastem_receipts"), orderBy("at", "desc"), limit(8));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Publishes a zero-PII classroom signal so Android tablets and Chrome teacher desks stay synced.
 */
export async function publishClassroomSignal(classroomId, entry) {
  if (!classroomId || !entry?.attemptId) return;
  const signalId = String(entry.attemptId).replace(/[^A-Z0-9-]/gi, "").toUpperCase().slice(0, 26);
  const ref = doc(db, "classrooms", classroomId, "mastery_signals", signalId);
  return setDoc(ref, {
    problemId: entry.problemId,
    subject: entry.subject,
    misconceptionCode: entry.misconceptionCode,
    masteryScore: Number(entry.sm2?.masteryScore ?? entry.masteryScore ?? 0),
    sm2IntervalDays: Number(entry.sm2?.intervalDays ?? entry.intervalDays ?? 1),
    inferenceSource: entry.inferenceSource === "in-cloud" ? "in_cloud" : "on_device",
    platform: entry.platform === "android" ? "android" : "web",
    entryHash: entry.entryHash,
    at: serverTimestamp(),
  });
}

export function subscribeClassroomSignals(classroomId, onUpdate) {
  const q = query(
    collection(db, "classrooms", classroomId, "mastery_signals"),
    orderBy("at", "desc"),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => onUpdate(snap.docs.map((d) => d.data())),
    (err) => console.warn("Classroom relay standby:", err?.message || err)
  );
}

// ============================================================================
// Offline IndexedDB + localStorage Study Ledger Persistence (0 B network)
// ============================================================================

const IDB_NAME = "korastem_offline_studio";
const IDB_STORE = "study_ledger";
const LS_LEDGER_KEY = "korastem_study_ledger_v1";

function openLedgerDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const idb = req.result;
      if (!idb.objectStoreNames.contains(IDB_STORE)) {
        idb.createObjectStore(IDB_STORE, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function persistLedgerOffline(entries) {
  try {
    localStorage.setItem(LS_LEDGER_KEY, JSON.stringify(entries));
  } catch {}
  try {
    const idb = await openLedgerDb();
    await new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put({ key: "chain", entries, updatedAt: Date.now() });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch {}
}

export async function restoreLedgerOffline() {
  try {
    const idb = await openLedgerDb();
    const saved = await new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get("chain");
      req.onsuccess = () => resolve(req.result?.entries || null);
      req.onerror = () => reject(req.error);
    });
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {}
  try {
    const raw = localStorage.getItem(LS_LEDGER_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
