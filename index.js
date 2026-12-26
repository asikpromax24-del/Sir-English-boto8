```javascript
/**
 * SIR ENGLISH AI — Complete Cloudflare Workers Backend (KV-Only, Zero D1/SQL Needed)
 * Preserves all 36 Academy modules (EN + BN + quizzes), Coach Maya, Voice Pro,
 * Groq Whisper STT, Capstone, CEFR Placement, Adaptive Study Plan, Mistake Notebook,
 * Spaced-Repetition Vocabulary, Academic Portfolio, Leaderboard, and Admin Overview.
 *
 * Only ONE binding required: `BOT_KV` (Cloudflare Workers KV namespace).
 * No separate D1 database or SQL migrations needed!
 */

import PAGE from "./app.html";
import CURRICULUM from "./academy_curriculum.json";
import CAPSTONE_DATA from "./capstone_data.json";
import VOICE_PRO_DATA from "./voice_pro_data.json";

const enc = new TextEncoder();
const RATE_WINDOW_SEC = 60;
const RATE_MAX = 60;
const RATE_MAX_AI = 20;
const MAX_CAPSTONE_PROJECTS = 10;

// ---------- Server-side CEFR Placement Quiz (answers NEVER sent to client) ----------
const PLACEMENT_QUIZ = [
  { q: "She ___ to work every day.", options: ["go", "goes", "going", "gone"], answer: 1, level: "A1" },
  { q: "I haven't finished my report ___.", options: ["already", "yet", "since", "ago"], answer: 1, level: "A2" },
  { q: "If it rains tomorrow, we ___ the meeting online.", options: ["hold", "will hold", "would held", "holding"], answer: 1, level: "B1" },
  { q: "Despite ___ tired, she delivered a clear presentation.", options: ["be", "to be", "being", "been"], answer: 2, level: "B2" },
  { q: "Hardly ___ the proposal submitted when the client replied.", options: ["had", "was", "did", "has"], answer: 0, level: "C1" },
  { q: "Choose the most diplomatic disagreement in a meeting:", options: ["You are wrong.", "I see your point; however, have we considered the cost?", "That makes no sense.", "Stop talking about that."], answer: 1, level: "B2" },
];

// ---------- Helpers ----------
function nowSec() { return Math.floor(Date.now() / 1000); }

function originOf(url) {
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.host}`;
  } catch { return null; }
}

function isDev(env) {
  return ["dev", "development", "test", "testing"].includes((env.APP_ENV || "production").trim().toLowerCase());
}

function getSecret(env) {
  const raw = typeof env.SESSION_SECRET === "string" ? env.SESSION_SECRET : "";
  if (!raw) throw new Error("MISCONFIGURED: SESSION_SECRET is not set.");
  if (raw.length < 32 && !(isDev(env) && env.ALLOW_WEAK_SESSION_SECRET === "1")) {
    throw new Error("MISCONFIGURED: SESSION_SECRET must be at least 32 characters.");
  }
  return raw;
}

function getCorsOrigins(env) {
  const raw = (env.CORS_ORIGINS || "").trim();
  const list = raw
    ? raw.split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean)
    : [originOf(env.FRONTEND_URL || "https://tafikbd.github.io/sir-english-ai/")].filter(Boolean);
  if (list.includes("*") && !isDev(env)) {
    throw new Error('MISCONFIGURED: Wildcard "*" in CORS_ORIGINS is not allowed in production.');
  }
  return new Set(list);
}

function corsHeaders(req, env) {
  const origin = req.headers.get("Origin") || "";
  if (!origin) return {};
  const allowed = getCorsOrigins(env);
  if (!allowed.has(origin.replace(/\/+$/, "")) && !(allowed.has("*") && isDev(env))) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "Content-Type,X-Init-Data,X-Session,X-Admin-Token,X-NL",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Max-Age": "86400",
  };
}

function jsonResp(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...extra },
  });
}

function errResp(code, detail, status = 400, extra = {}) {
  return jsonResp({ error: code, detail }, status, extra);
}

class AIProviderError extends Error {
  constructor(code, message, status = 502) {
    super(message);
    this.name = "AIProviderError";
    this.code = code;
    this.status = status;
  }
}

// Bounded provider requests: no blind retries for POST requests because a timed-out
// generation may already have been processed and retried requests can double-bill.
async function providerFetch(url, init = {}, timeoutMs = 25000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort("provider_timeout"), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new AIProviderError("provider_timeout", "AI provider timed out. Please try again.", 504);
    }
    throw new AIProviderError("provider_unavailable", "AI provider is temporarily unavailable. Please try again.", 503);
  } finally {
    clearTimeout(timer);
  }
}

async function providerJson(response, label = "AI provider") {
  try {
    const data = await response.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("invalid_json_shape");
    return data;
  } catch {
    throw new AIProviderError("provider_invalid_response", `${label} returned an invalid response.`, 502);
  }
}

// ---------- Web Crypto HMAC-SHA256 ----------
function bufToHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmacHex(keyBytes, message) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return bufToHex(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

async function hmacBytes(keyBytes, message) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

async function signSession(uid, env) {
  const secret = getSecret(env);
  const configuredTtl = Number.parseInt(env.SESSION_TTL_DAYS || "30", 10);
  const ttlDays = Number.isSafeInteger(configuredTtl) ? Math.min(30, Math.max(1, configuredTtl)) : 30;
  const exp = nowSec() + ttlDays * 86400;
  const payload = `${uid}.${exp}`;
  const sig = (await hmacHex(enc.encode(secret), payload)).slice(0, 32);
  return `${payload}.${sig}`;
}

async function verifySession(tok, env) {
  if (!tok || typeof tok !== "string" || tok.length > 160) return null;
  const secret = getSecret(env);
  const parts = tok.split(".");
  // Only expiring v2 sessions are accepted. Legacy non-expiring tokens are rejected.
  if (parts.length !== 3) return null;
  const [uid, expStr, sig] = parts;
  if (!/^(?:an[a-f0-9]{16}|tg[0-9]{1,20})$/.test(uid)) return null;
  if (!/^\d{10}$/.test(expStr) || !/^[a-f0-9]{32}$/.test(sig)) return null;
  const exp = Number(expStr);
  if (!Number.isSafeInteger(exp) || exp <= nowSec()) return null;
  const expected = (await hmacHex(enc.encode(secret), `${uid}.${expStr}`)).slice(0, 32);
  return timingSafeEqual(sig, expected) ? uid : null;
}

async function verifyTelegramInit(initData, env) {
  if (!initData || !env.BOT_TOKEN) return null;
  try {
    if (typeof initData !== "string" || initData.length > 8192) return null;
    const params = new URLSearchParams(initData);
    const hashValues = params.getAll("hash");
    const authDates = params.getAll("auth_date");
    const userValues = params.getAll("user");
    if (hashValues.length !== 1 || authDates.length !== 1 || userValues.length !== 1) return null;
    const hash = hashValues[0];
    if (!/^[a-f0-9]{64}$/.test(hash)) return null;
    params.delete("hash");
    const chk = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
    const secretKey = await hmacBytes(enc.encode("WebAppData"), env.BOT_TOKEN);
    const expected = await hmacHex(secretKey, chk);
    if (!timingSafeEqual(expected, hash)) return null;
    const authDate = Number(authDates[0]);
    const age = nowSec() - authDate;
    if (!Number.isSafeInteger(authDate) || age < -60 || age > 86400) return null;
    const user = JSON.parse(userValues[0] || "{}");
    if (!user || !/^[0-9]{1,20}$/.test(String(user.id || ""))) return null;
    return { uid: `tg${user.id}`, name: user.first_name || "" };
  } catch { return null; }
}

// ---------- Request/Data Validation ----------
const CEFR_LEVELS = new Set(["A1", "A2", "B1", "B2", "C1", "C2"]);
const USER_DATA_MAX_BYTES = 16 * 1024;
function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function jsonByteLength(value) {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength;
}

const REQUEST_LIMITS = Object.freeze({
  "/api/ai/vision": 5 * 1024 * 1024,
  "/api/ai/transcribe": 10 * 1024 * 1024,
  "/webhook": 64 * 1024,
  "/api/ai/chat": 48 * 1024,
  "/api/user/save": 20 * 1024,
  "/api/pro/quiz": 24 * 1024,
  "/api/tts": 8 * 1024,
});
const DEFAULT_JSON_LIMIT = 64 * 1024;
async function enforceRequestBodyLimit(req, path) {
  if (req.method !== "POST" || !req.body) return { request: req, error: null };
  const limit = REQUEST_LIMITS[path] || DEFAULT_JSON_LIMIT;
  const declared = req.headers.get("Content-Length");
  if (declared && (!/^\d+$/.test(declared) || Number(declared) > limit)) {
    return { request: null, error: "payload_too_large" };
  }
  const reader = req.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        return { request: null, error: "payload_too_large" };
      }
      chunks.push(value);
    }
  } catch {
    return { request: null, error: "invalid_body" };
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  const headers = new Headers(req.headers);
  headers.delete("Content-Length");
  return { request: new Request(req.url, { method: req.method, headers, body: bytes }), error: null };
}

// ---------- KV Storage Layer (Zero D1 Needed) ----------
class KVStorageUnavailableError extends Error {
  constructor() { super("Persistent storage is temporarily unavailable."); this.name = "KVStorageUnavailableError"; }
}
class KVDataIntegrityError extends Error {
  constructor() { super("Stored data failed integrity validation; no data was overwritten."); this.name = "KVDataIntegrityError"; }
}
const memFallback = new Map();
async function kvGetJson(env, key, fallback = null) {
  let raw;
  try {
    raw = env.BOT_KV ? await env.BOT_KV.get(key) : memFallback.get(key);
  } catch {
    throw new KVStorageUnavailableError();
  }
  // A genuinely missing key may use its documented default. Corrupt/empty values must not.
  if (raw === null || raw === undefined) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    throw new KVDataIntegrityError();
  }
}

async function kvPutJson(env, key, value, ttl = undefined) {
  let raw;
  try { raw = JSON.stringify(value); }
  catch { throw new KVDataIntegrityError(); }
  if (typeof raw !== "string") throw new KVDataIntegrityError();
  try {
    if (env.BOT_KV) {
      await env.BOT_KV.put(key, raw, ttl ? { expirationTtl: ttl } : undefined);
    } else {
      memFallback.set(key, raw);
    }
  } catch {
    throw new KVStorageUnavailableError();
  }
}


async function kvGetArray(env, key) {
  const value = await kvGetJson(env, key, []);
  if (!Array.isArray(value)) throw new KVDataIntegrityError();
  return value;
}

async function isRateLimited(env, ip, path) {
  if (!env.BOT_KV) return false;
  const isAi = path.startsWith("/api/ai/") || path === "/api/tts" || path.startsWith("/api/pro/voice/") || path.startsWith("/api/capstone/");
  const limit = path === "/api/session" ? 10 : (isAi ? RATE_MAX_AI : RATE_MAX);
  const key = `rl:${Math.floor(nowSec() / RATE_WINDOW_SEC)}:${ip}:${path}`;
  let raw;
  try { raw = await env.BOT_KV.get(key); }
  catch { throw new KVStorageUnavailableError(); }
  const cur = raw === null ? 0 : Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(cur) || cur < 0) throw new KVDataIntegrityError();
  if (cur >= limit) return true;
  try { await env.BOT_KV.put(key, String(cur + 1), { expirationTtl: RATE_WINDOW_SEC * 2 }); }
  catch { throw new KVStorageUnavailableError(); }
  return false;
}

async function getUser(env, uid) {
  const user = await kvGetJson(env, `u:${uid}`, null);
  if (user === null) return null;
  if (!isPlainObject(user) || user.uid !== uid || !Number.isFinite(user.xp) || user.xp < 0) {
    throw new KVDataIntegrityError();
  }
  return user;
}

async function ensureUser(env, uid, name = "") {
  let u = await getUser(env, uid);
  if (!u) {
    u = {
      uid,
      name: name || "",
      data: {},
      xp: 0,
      minutes: 0,
      streak: 0,
      last_day: null,
      cefr: "A1",
      created: nowSec(),
    };
    await kvPutJson(env, `u:${uid}`, u);
    const stats = await kvGetJson(env, "meta:stats", { users: 0 });
    if (!isPlainObject(stats) || !Number.isSafeInteger(stats.users) || stats.users < 0) throw new KVDataIntegrityError();
    stats.users = stats.users + 1;
    await kvPutJson(env, "meta:stats", stats);
  } else if (name && u.name !== name) {
    u.name = name;
    await kvPutJson(env, `u:${uid}`, u);
  }
  return u;
}

async function addXp(env, uid, amount) {
  if (!amount) return;
  const u = await ensureUser(env, uid);
  u.xp = (u.xp || 0) + amount;
  await kvPutJson(env, `u:${uid}`, u);
  // Maintain lightweight top-20 leaderboard index in KV
  const board = await kvGetArray(env, "meta:leaderboard");
  if (!Array.isArray(board) || board.some((r) => !isPlainObject(r) || typeof r.uid !== "string")) throw new KVDataIntegrityError();
  const idx = board.findIndex((r) => r.uid === uid);
  const entry = { uid, name: u.name || "Learner", xp: u.xp, streak: u.streak || 0, cefr: u.cefr || "A1" };
  if (idx >= 0) board[idx] = entry;
  else board.push(entry);
  board.sort((a, b) => (b.xp || 0) - (a.xp || 0));
  await kvPutJson(env, "meta:leaderboard", board.slice(0, 50));
}

async function requireAuth(req, env) {
  const initData = req.headers.get("X-Init-Data");
  if (initData) {
    const r = await verifyTelegramInit(initData, env);
    if (r) { await ensureUser(env, r.uid, r.name); return r.uid; }
  }
  const sess = req.headers.get("X-Session");
  if (sess) {
    const uid = await verifySession(sess, env);
    if (uid) { await ensureUser(env, uid); return uid; }
  }
  return null;
}

async function getProgress(env, uid, course) {
  const p = await kvGetJson(env, `p:${uid}:${course}`, { lessons: [], quizzes: {} });
  if (!isPlainObject(p) || !Array.isArray(p.lessons) || !isPlainObject(p.quizzes)) throw new KVDataIntegrityError();
  return p;
}

async function saveProgress(env, uid, course, prog) {
  await kvPutJson(env, `p:${uid}:${course}`, prog);
}

// ---------- Curriculum Helpers (Zero Answer Leaks) ----------
function hasModuleContent(course, modNum) {
  return Boolean(CURRICULUM.CONTENT?.[course]?.[String(modNum)]);
}

function isModuleComplete(prog, modNum) {
  for (let w = 1; w <= 4; w++) {
    if (!prog.quizzes?.[`m${modNum}w${w}`]?.passed) return false;
  }
  return true;
}

function isModuleUnlocked(prog, modNum) {
  if (modNum <= 1) return true;
  for (let m = 1; m < modNum; m++) {
    if (!isModuleComplete(prog, m)) return false;
  }
  return true;
}

// A week is available only after the previous week's quiz has been passed.
// Keep this rule server-side; client-side locked states are not a security boundary.
function isWeekUnlocked(prog, modNum, week) {
  if (!Number.isInteger(week) || week < 1 || week > 4) return false;
  if (week === 1) return true;
  return Boolean(prog.quizzes?.[`m${modNum}w${week - 1}`]?.passed);
}

function publicModulePayload(course, modNum, prog) {
  const raw = CURRICULUM.CONTENT?.[course]?.[String(modNum)];
  if (!raw) return null;
  const done = new Set(prog.lessons || []);
  const qz = prog.quizzes || {};
  const weeks = {};
  for (let w = 1; w <= 4; w++) {
    const wd = raw[String(w)];
    if (!wd) continue;
    weeks[String(w)] = {
      week: w,
      stage: CURRICULUM.WEEK_STAGES?.[w] || `Week ${w}`,
      unlocked: w === 1 || Boolean(qz[`m${modNum}w${w - 1}`]?.passed),
      lessons: (wd.lessons || []).map((l, idx) => ({ ...l, index: idx + 1, completed: done.has(`m${modNum}w${w}l${idx + 1}`) })),
      quiz: (wd.quiz || []).map((q) => ({ q: q.q, options: q.options || [] })), // answer keys omitted!
      quiz_state: qz[`m${modNum}w${w}`] || null,
    };
  }
  return { course, module: modNum, weeks, complete: isModuleComplete(prog, modNum) };
}

// ---------- Groq REST Helper ----------
async function groqChat(env, messages, { maxTokens = 450, temperature = 0.5, jsonMode = false } = {}) {
  if (!env.GROQ_API_KEY) throw new AIProviderError("misconfigured", "GROQ_API_KEY is not configured.", 503);
  const preferred = env.CHAT_MODEL || "openai/gpt-oss-20b";
  const models = [preferred, "openai/gpt-oss-20b", "openai/gpt-oss-120b"].filter((m, i, a) => m && a.indexOf(m) === i);
  let lastErr = null;
  for (const model of models) {
    const payload = {
      model,
      messages,
      max_tokens: Math.max(maxTokens, 700),
      temperature,
      ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
    };
    if (jsonMode) payload.response_format = { type: "json_object" };
    const r = await providerFetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }, 30000);
    if (r.ok) {
      const d = await providerJson(r, "Groq");
      const content = d.choices?.[0]?.message?.content;
      if (typeof content === "string" && content.trim()) return content.trim();
      throw new AIProviderError("provider_empty_response", "AI provider returned an empty answer.", 502);
    }
    // Model fallback is only safe for explicit model/parameter rejection.
    // Do not retry rate limits, auth failures, server errors, or timeouts.
    const detail = (await r.text().catch(() => "")).slice(0, 160);
    lastErr = new AIProviderError(
      r.status === 429 ? "provider_rate_limited" : "provider_request_failed",
      r.status === 429 ? "AI service is busy. Please wait briefly and try again." : `AI request failed (${r.status}).`,
      r.status === 429 ? 429 : (r.status >= 500 ? 503 : 502),
    );
    if (![400, 404, 422].includes(r.status)) throw lastErr;
    // A model rejection can be useful diagnostic context, but never expose provider body/secrets.
    if (detail) lastErr.message = `AI model request was rejected (${r.status}).`;
  }
  throw lastErr || new AIProviderError("provider_failed", "No AI model could complete the request.", 502);
}

const COACH_IDENTITY = {
  communication: "You are Maya, the Communication Mastery coach: clear, confident public-speaking and workplace-communication mentor.",
  networking: "You are Maya, the Networking Mastery coach: warm mentor for genuine professional relationship-building.",
  industry: "You are Maya, the Industry Intelligence coach: practical business, economics, and market-strategy mentor.",
};

// ---------- Main Worker Handler ----------
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (req.method === "GET" && (path === "/" || path === "/index.html")) {
      return new Response(PAGE, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }
    let ch = {};
    try { ch = corsHeaders(req, env); }
    catch (e) { return errResp("config_error", e.message, 500); }

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: ch });

    const ip = (req.headers.get("CF-Connecting-IP") || req.headers.get("X-Forwarded-For") || "unknown").split(",")[0].trim();
    if (path !== "/api/health" && (await isRateLimited(env, ip, path))) {
      return errResp("rate_limited", "Too many requests, please slow down.", 429, ch);
    }

    try {
      if (req.method === "POST") {
        const bounded = await enforceRequestBodyLimit(req, path);
        if (bounded.error === "payload_too_large") {
          return errResp("payload_too_large", "Request body exceeds the endpoint size limit.", 413, ch);
        }
        if (bounded.error) return errResp("invalid_body", "Request body could not be read safely.", 400, ch);
        req = bounded.request;
      }

      // --- Health ---
      if (path === "/api/health" && req.method === "GET") {
        return jsonResp({
          ok: true,
          runtime: "cloudflare-workers-kv",
          storage: env.BOT_KV ? "cloudflare-kv" : "memory-dev",
          groq: Boolean(env.GROQ_API_KEY),
          version: "5.4.0",
          modules: 36,
          time: nowSec(),
        }, 200, ch);
      }

      // --- Session ---
      if (path === "/api/session" && req.method === "POST") {
        const uid = "an" + bufToHex(crypto.getRandomValues(new Uint8Array(8)));
        await ensureUser(env, uid, "");
        return jsonResp({ session: await signSession(uid, env) }, 200, ch);
      }

      // --- Telegram Webhook (Secret-Verified) ---
      if (path === "/webhook" && req.method === "POST") {
        if (!env.WEBHOOK_SECRET) return errResp("webhook_unconfigured", "WEBHOOK_SECRET is not set.", 503, ch);
        if (!timingSafeEqual(req.headers.get("X-Telegram-Bot-Api-Secret-Token") || "", env.WEBHOOK_SECRET)) {
          return errResp("forbidden", "Invalid webhook secret token.", 403, ch);
        }
        const update = await req.json().catch(() => null);
        const msg = update?.message;
        if (msg?.text?.startsWith("/start") && env.BOT_TOKEN) {
          const front = env.FRONTEND_URL || "https://tafikbd.github.io/sir-english-ai/";
          await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: msg.chat.id,
              text: "Hi! I'm Coach Maya. আপনার ব্যক্তিগত AI ইংরেজি শিক্ষক 👇",
              reply_markup: { inline_keyboard: [[{ text: "🎓 Open Sir English AI", web_app: { url: front } }]] },
            }),
          });
        }
        return new Response("ok", { status: 200, headers: ch });
      }

      // --- Leaderboard ---
      if (path === "/api/leaderboard" && req.method === "GET") {
        const board = await kvGetArray(env, "meta:leaderboard");
        return jsonResp({ board: board.slice(0, 20).map(({ name, xp, streak, cefr }) => ({ name, xp, streak, cefr })) }, 200, ch);
      }

      // --- Admin Overview (Fail-Closed) ---
      if (path === "/api/admin/overview" && req.method === "GET") {
        if (!env.ADMIN_TOKEN || !timingSafeEqual(req.headers.get("X-Admin-Token") || "", env.ADMIN_TOKEN)) {
          return errResp("forbidden", "Admin token required.", 403, ch);
        }
        const stats = await kvGetJson(env, "meta:stats", { users: 0 });
        if (!isPlainObject(stats) || !Number.isSafeInteger(stats.users) || stats.users < 0) throw new KVDataIntegrityError();
        return jsonResp({ users: stats.users, storage: "cloudflare-kv" }, 200, ch);
      }

      // --- Authenticated Routes ---
      const uid = await requireAuth(req, env);
      if (!uid) return errResp("auth", "Authentication required.", 401, ch);

      // User Load / Save
      if (path === "/api/user/load" && req.method === "GET") {
        const u = await ensureUser(env, uid);
        return jsonResp(u, 200, ch);
      }
      if (path === "/api/user/save" && req.method === "POST") {
        const body = await req.json().catch(() => null);
        if (!isPlainObject(body)) return errResp("bad_request", "A valid JSON object is required.", 400, ch);
        if (Object.prototype.hasOwnProperty.call(body, "data")) {
          if (!isPlainObject(body.data)) return errResp("bad_request", "User data must be a JSON object.", 400, ch);
          let dataBytes = 0;
          try { dataBytes = jsonByteLength(body.data); } catch { return errResp("bad_request", "User data is not valid JSON.", 400, ch); }
          if (dataBytes > USER_DATA_MAX_BYTES) return errResp("payload_too_large", "User data exceeds the 16 KB limit.", 413, ch);
        }
        if (Object.prototype.hasOwnProperty.call(body, "name") && (typeof body.name !== "string" || body.name.length > 80)) {
          return errResp("bad_request", "Name must be text with at most 80 characters.", 400, ch);
        }
        if (Object.prototype.hasOwnProperty.call(body, "cefr") && !CEFR_LEVELS.has(body.cefr)) {
          return errResp("bad_request", "CEFR must be A1, A2, B1, B2, C1, or C2.", 400, ch);
        }
        if (Object.prototype.hasOwnProperty.call(body, "minutes") && (!Number.isFinite(body.minutes) || body.minutes < 0 || body.minutes > 1000000)) {
          return errResp("bad_request", "Minutes must be a number between 0 and 1000000.", 400, ch);
        }
        const u = await ensureUser(env, uid);
        if (Object.prototype.hasOwnProperty.call(body, "data")) u.data = body.data;
        if (Object.prototype.hasOwnProperty.call(body, "name")) u.name = body.name.trim();
        if (Object.prototype.hasOwnProperty.call(body, "cefr")) u.cefr = body.cefr;
        if (Object.prototype.hasOwnProperty.call(body, "minutes")) u.minutes = body.minutes;
        await kvPutJson(env, `u:${uid}`, u);
        return jsonResp({ ok: true }, 200, ch);
      }

      // --- CEFR Placement Check ---
      if (path === "/api/placement" && req.method === "GET") {
        return jsonResp({ questions: PLACEMENT_QUIZ.map(({ q, options }) => ({ q, options })) }, 200, ch);
      }
      if (path === "/api/placement/submit" && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const answers = body.answers;
        if (!Array.isArray(answers) || answers.length !== PLACEMENT_QUIZ.length) {
          return errResp("bad_request", "Provide answers for all placement questions.", 400, ch);
        }
        let correct = 0;
        PLACEMENT_QUIZ.forEach((q, i) => { if (answers[i] === q.answer) correct++; });
        const cefr = correct <= 1 ? "A1" : correct === 2 ? "A2" : correct === 3 ? "B1" : correct === 4 ? "B2" : "C1";
        const u = await ensureUser(env, uid);
        u.cefr = cefr;
        u.placement_evidence = { score: correct, total: PLACEMENT_QUIZ.length, cefr, at: nowSec() };
        await kvPutJson(env, `u:${uid}`, u);
        return jsonResp({ ok: true, score: correct, total: PLACEMENT_QUIZ.length, cefr }, 200, ch);
      }

      // --- Academy Pro (All 36 Modules) ---
      if (path === "/api/pro/overview" && req.method === "GET") {
        const coursesOut = {};
        for (const course of Object.keys(CURRICULUM.COURSES || {})) {
          const prog = await getProgress(env, uid, course);
          const modules = (CURRICULUM.COURSES[course].levels || []).flatMap((l) => l.modules.map((d) => ({ ...d, level: l.level }))).map((d, idx) => {
            const m = d.no || idx + 1;
            const available = hasModuleContent(course, m);
            return {
              module: m,
              title: d.title || `Module ${m}`,
              level: d.level,
              available,
              unlocked: available && isModuleUnlocked(prog, m),
              complete: isModuleComplete(prog, m),
            };
          });
          coursesOut[course] = {
            title: CURRICULUM.COURSE_TITLES?.[course] || CURRICULUM.COURSES[course].title,
            modules_total: modules.length,
            modules_done: modules.filter((x) => x.complete).length,
            modules,
          };
        }
        return jsonResp({ courses: coursesOut, pass_percent: CURRICULUM.PASS_PERCENT || 70 }, 200, ch);
      }

      if (path === "/api/pro/module" && req.method === "GET") {
        const course = url.searchParams.get("course") || "";
        const modNum = parseInt(url.searchParams.get("module") || "", 10);
        if (!CURRICULUM.CONTENT?.[course] || !Number.isInteger(modNum) || modNum < 1) {
          return errResp("bad_request", "Invalid course or module.", 400, ch);
        }
        if (!hasModuleContent(course, modNum)) return errResp("not_found", "Module not published.", 404, ch);
        const prog = await getProgress(env, uid, course);
        if (!isModuleUnlocked(prog, modNum)) return errResp("locked", "Complete previous module first.", 403, ch);
        return jsonResp(publicModulePayload(course, modNum, prog), 200, ch);
      }

      if (path === "/api/pro/lesson" && req.method === "POST") {
        const { course, module: modNum, week, lesson } = await req.json().catch(() => ({}));
        if (!Number.isInteger(modNum) || !hasModuleContent(course, modNum) || !Number.isInteger(week) || week < 1 || week > 4 || !Number.isInteger(lesson) || lesson < 1 || lesson > 2) {
          return errResp("bad_request", "Invalid lesson identifier.", 400, ch);
        }
        const prog = await getProgress(env, uid, course);
        if (!isModuleUnlocked(prog, modNum)) return errResp("locked", "Module is locked.", 403, ch);
        if (!isWeekUnlocked(prog, modNum, week)) return errResp("locked", "Pass the previous week's quiz before opening this week.", 403, ch);
        const key = `m${modNum}w${week}l${lesson}`;
        let xpAwarded = 0;
        if (!prog.lessons.includes(key)) {
          prog.lessons.push(key);
          xpAwarded = 5;
          await saveProgress(env, uid, course, prog);
          await addXp(env, uid, xpAwarded);
        }
        return jsonResp({ ok: true, key, xp_awarded: xpAwarded }, 200, ch);
      }

      if (path === "/api/pro/quiz" && req.method === "POST") {
        const { course, module: modNum, week, answers } = await req.json().catch(() => ({}));
        if (!Number.isInteger(modNum) || !hasModuleContent(course, modNum) || !Number.isInteger(week) || week < 1 || week > 4) {
          return errResp("bad_request", "Invalid quiz identifier.", 400, ch);
        }
        const prog = await getProgress(env, uid, course);
        if (!isModuleUnlocked(prog, modNum)) return errResp("locked", "Module is locked.", 403, ch);
        if (!isWeekUnlocked(prog, modNum, week)) return errResp("locked", "Pass the previous week's quiz before attempting this quiz.", 403, ch);
        if (!prog.lessons.includes(`m${modNum}w${week}l1`) || !prog.lessons.includes(`m${modNum}w${week}l2`)) {
          return errResp("conflict", "Complete both lessons for this week first.", 409, ch);
        }
        const qDef = CURRICULUM.CONTENT[course][String(modNum)][String(week)].quiz || [];
        if (!Array.isArray(qDef) || qDef.length === 0) return errResp("unavailable", "This week's quiz is not published.", 503, ch);
        if (!Array.isArray(answers) || answers.length !== qDef.length || answers.some((a, i) => !Number.isInteger(a) || a < 0 || a >= (qDef[i].options || []).length)) {
          return errResp("bad_request", "Each answer must be a valid option for its question.", 400, ch);
        }
        let correct = 0;
        const details = qDef.map((q, i) => {
          const ok = answers[i] === q.answer;
          if (ok) correct++;
          return { index: i, correct: ok, why: q.why || "" };
        });
        const percent = Math.round((correct / qDef.length) * 100);
        const passed = percent >= (CURRICULUM.PASS_PERCENT || 70);
        const qKey = `m${modNum}w${week}`;
        const prev = prog.quizzes[qKey] || { best: 0, passed: false, attempts: 0 };
        let xpAwarded = 0;
        if (passed && !prev.passed) { xpAwarded = 20; await addXp(env, uid, xpAwarded); }
        prog.quizzes[qKey] = { best: Math.max(prev.best || 0, percent), passed: Boolean(prev.passed || passed), attempts: (prev.attempts || 0) + 1 };
        await saveProgress(env, uid, course, prog);
        return jsonResp({ passed, percent, correct, total: qDef.length, xp_awarded: xpAwarded, details }, 200, ch);
      }

      if (path === "/api/pro/adaptive" && req.method === "GET") {
        const adaptive = {};
        for (const course of Object.keys(CURRICULUM.CONTENT || {})) {
          const prog = await getProgress(env, uid, course);
          adaptive[course] = {
            lessons_done: prog.lessons.length,
            weak_weeks: Object.entries(prog.quizzes || {}).filter(([, v]) => !v.passed || (v.best || 0) < 80).map(([k, v]) => ({ key: k, best: v.best || 0, attempts: v.attempts || 0 })),
          };
        }
        return jsonResp({ adaptive }, 200, ch);
      }

      // --- Study Plan (KV) ---
      if (path === "/api/plan" && req.method === "GET") {
        const plan = await kvGetJson(env, `plan:${uid}`, { daily_minutes: 15, goal: "Speaking & Professional Communication", updated: null });
        return jsonResp({ plan }, 200, ch);
      }
      if (path === "/api/plan" && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const plan = {
          daily_minutes: [5, 10, 15, 20].includes(body.daily_minutes) ? body.daily_minutes : 15,
          goal: String(body.goal || "Speaking & Professional Communication").trim().slice(0, 160),
          updated: nowSec(),
        };
        await kvPutJson(env, `plan:${uid}`, plan);
        return jsonResp({ ok: true, plan }, 200, ch);
      }

      // --- Mistake Notebook (KV) ---
      if (path === "/api/mistakes" && req.method === "GET") {
        return jsonResp({ items: await kvGetArray(env, `mk:${uid}`) }, 200, ch);
      }
      if (path === "/api/mistakes" && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const original = String(body.original || "").trim().slice(0, 500);
        if (!original) return errResp("bad_request", "Original sentence required.", 400, ch);
        const items = await kvGetArray(env, `mk:${uid}`);
        const item = {
          id: Date.now(),
          original,
          corrected: String(body.corrected || "").trim().slice(0, 500),
          explanation: String(body.explanation || "").trim().slice(0, 600),
          category: String(body.category || "grammar").slice(0, 40),
          status: "open",
          created: nowSec(),
        };
        items.unshift(item);
        await kvPutJson(env, `mk:${uid}`, items.slice(0, 150));
        return jsonResp({ ok: true, item }, 200, ch);
      }
      if (path === "/api/mistakes/resolve" && req.method === "POST") {
        const { id } = await req.json().catch(() => ({}));
        const items = await kvGetArray(env, `mk:${uid}`);
        const target = items.find((m) => m.id === Number(id));
        if (target) target.status = "improved";
        await kvPutJson(env, `mk:${uid}`, items);
        return jsonResp({ ok: true }, 200, ch);
      }

      // --- Spaced Repetition Vocabulary (KV) ---
      if (path === "/api/vocab" && req.method === "GET") {
        const items = await kvGetArray(env, `vb:${uid}`);
        items.sort((a, b) => (a.next_review || 0) - (b.next_review || 0));
        return jsonResp({ items }, 200, ch);
      }
      if (path === "/api/vocab" && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const word = String(body.word || "").trim().slice(0, 120);
        if (!word) return errResp("bad_request", "Word required.", 400, ch);
        const items = await kvGetArray(env, `vb:${uid}`);
        const now = nowSec();
        const item = {
          id: Date.now(),
          word,
          meaning: String(body.meaning || "").trim().slice(0, 300),
          bn: String(body.bn || "").trim().slice(0, 300),
          example: String(body.example || "").trim().slice(0, 400),
          interval_days: 1,
          next_review: now,
          created: now,
        };
        items.unshift(item);
        await kvPutJson(env, `vb:${uid}`, items.slice(0, 300));
        return jsonResp({ ok: true, item }, 200, ch);
      }
      if (path === "/api/vocab/review" && req.method === "POST") {
        const { id, quality } = await req.json().catch(() => ({}));
        const items = await kvGetArray(env, `vb:${uid}`);
        const cur = items.find((w) => w.id === Number(id));
        if (!cur) return errResp("not_found", "Vocab item not found.", 404, ch);
        let days = 1;
        if (quality === "good") days = Math.min(90, Math.max(2, Math.round((cur.interval_days || 1) * 2)));
        else if (quality === "easy") days = Math.min(180, Math.max(4, Math.round((cur.interval_days || 1) * 3)));
        cur.interval_days = days;
        cur.next_review = nowSec() + days * 86400;
        await kvPutJson(env, `vb:${uid}`, items);
        return jsonResp({ ok: true, interval_days: days }, 200, ch);
      }

      // --- Academic Portfolio (KV) ---
      if (path === "/api/portfolio" && req.method === "GET") {
        return jsonResp({ items: await kvGetArray(env, `pf:${uid}`) }, 200, ch);
      }
      if (path === "/api/portfolio" && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const title = String(body.title || "").trim().slice(0, 160);
        const content = String(body.content || "").trim().slice(0, 10000);
        if (!title || !content) return errResp("bad_request", "Title and content required.", 400, ch);
        const items = await kvGetArray(env, `pf:${uid}`);
        const item = { id: Date.now(), kind: String(body.kind || "writing").slice(0, 40), title, content, created: nowSec() };
        items.unshift(item);
        await kvPutJson(env, `pf:${uid}`, items.slice(0, 100));
        return jsonResp({ ok: true, item }, 200, ch);
      }
      if (path === "/api/portfolio/delete" && req.method === "POST") {
        const { id } = await req.json().catch(() => ({}));
        const items = (await kvGetArray(env, `pf:${uid}`)).filter((it) => it.id !== Number(id));
        await kvPutJson(env, `pf:${uid}`, items);
        return jsonResp({ ok: true }, 200, ch);
      }

      // --- Voice Pro (KV History) ---
      if (path === "/api/pro/voice" && req.method === "GET") {
        return jsonResp({ levels: VOICE_PRO_DATA.LEVELS, cats: VOICE_PRO_DATA.CATS, history: await kvGetArray(env, `vh:${uid}`) }, 200, ch);
      }
      if (path === "/api/pro/voice/turn" && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const reply = await groqChat(env, [
          { role: "system", content: COACH_IDENTITY[body.course || "communication"] || COACH_IDENTITY.communication },
          ...(Array.isArray(body.history) ? body.history.slice(-10) : []),
          { role: "user", content: String(body.text || "").slice(0, 4000) },
        ]);
        return jsonResp({ reply }, 200, ch);
      }
      if (path === "/api/pro/voice/assess" && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const feedback = await groqChat(env, [
          { role: "system", content: "Evaluate this English speaking transcript honestly (transcript-only; cannot measure audio pronunciation directly). Give grammar fixes, vocabulary upgrades, and Bengali summary." },
          { role: "user", content: String(body.transcript || "").slice(0, 8000) },
        ]);
        const hist = await kvGetArray(env, `vh:${uid}`);
        hist.unshift({ id: Date.now(), course: body.course || "communication", scenario: body.scenario || "", level: body.level || "", feedback, created: nowSec() });
        await kvPutJson(env, `vh:${uid}`, hist.slice(0, 20));
        return jsonResp({ feedback }, 200, ch);
      }

      // --- Capstone (KV) ---
      if (path === "/api/capstone" && req.method === "GET") {
        return jsonResp({ pass_threshold: CAPSTONE_DATA.PASS, steps: CAPSTONE_DATA.STEPS, projects: await kvGetArray(env, `cp:${uid}`) }, 200, ch);
      }
      if (path === "/api/capstone/project" && req.method === "POST") {
        const projs = await kvGetArray(env, `cp:${uid}`);
        if (projs.length >= MAX_CAPSTONE_PROJECTS) return errResp("limit_reached", "Maximum 10 capstone projects per user.", 400, ch);
        const body = await req.json().catch(() => ({}));
        const company = String(body.company || "").trim().slice(0, 120);
        if (!company) return errResp("bad_request", "Company name required.", 400, ch);
        const p = { id: Date.now(), company, industry: String(body.industry || "").trim().slice(0, 120), chat: [], created: nowSec() };
        projs.unshift(p);
        await kvPutJson(env, `cp:${uid}`, projs);
        return jsonResp({ ok: true, id: p.id }, 200, ch);
      }

      // --- Core AI (Groq REST) ---
      if (path === "/api/ai/chat" && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const nl = req.headers.get("X-NL") || "bn";
        const level = body.level || "A2";
        const persona = body.persona || body.mode || body.course || "coach";
        const isCall = Boolean(body.call);
        const sys = [
          COACH_IDENTITY[persona] || "You are Coach Maya, a warm, fast, adaptive AI English teacher for Bengali-speaking learners.",
          `Learner CEFR level: ${level}.`,
          isCall ? "Keep reply short (1-2 natural spoken sentences) for fast live voice conversation." : "Be concise, natural, and helpful.",
          body.scenario ? `Roleplay scenario: ${String(body.scenario).slice(0, 200)}.` : "",
          body.mission ? `Active mission: ${String(body.mission).slice(0, 200)}.` : "",
          `Always respond strictly as a JSON object with keys: {"reply": "natural English reply", "fix": "short grammar correction of the learner's last message or empty string if correct", "bn": "${nl === "en" ? "short helpful tip in English" : "short natural Bengali translation/explanation of the reply or fix"}"}.`,
        ].filter(Boolean).join(" ");

        let convo = [];
        if (Array.isArray(body.messages) && body.messages.length) {
          convo = body.messages
            .filter((m) => m && typeof m.content === "string" && m.content.trim())
            .slice(-12)
            .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content.slice(0, 4000) }));
        } else {
          if (Array.isArray(body.history)) {
            convo = body.history
              .filter((m) => m && typeof m.content === "string" && m.content.trim())
              .slice(-12)
              .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content.slice(0, 4000) }));
          }
          const last = String(body.message || body.text || "").trim().slice(0, 4000);
          if (last) convo.push({ role: "user", content: last });
        }
        if (!convo.length) return errResp("bad_request", "Message cannot be empty.", 400, ch);

        const raw = await groqChat(env, [{ role: "system", content: sys }, ...convo], {
          maxTokens: isCall ? 700 : 900,
          temperature: 0.5,
          jsonMode: true,
        });
        let parsed;
        try { parsed = JSON.parse(raw); }
        catch { throw new AIProviderError("provider_invalid_response", "Coach Maya returned an invalid structured answer. Please try again.", 502); }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || typeof parsed.reply !== "string" || !parsed.reply.trim()) {
          throw new AIProviderError("provider_invalid_response", "Coach Maya returned an incomplete answer. Please try again.", 502);
        }
        return jsonResp({
          reply: parsed.reply.trim(),
          fix: typeof parsed.fix === "string" ? parsed.fix : "",
          bn: typeof parsed.bn === "string" ? parsed.bn : "",
        }, 200, ch);
      }
      if (["/api/ai/grammar", "/api/ai/report", "/api/ai/pitch", "/api/ai/gen"].includes(path) && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const reply = await groqChat(env, [
          { role: "system", content: "You are Coach Maya, an expert English teacher giving structured, accurate feedback with Bengali explanations when helpful." },
          { role: "user", content: String(body.text || body.prompt || body.message || "").slice(0, 12000) },
        ]);
        return jsonResp({ reply, result: reply }, 200, ch);
      }


      // --- Photo / OCR Vision Analysis (Groq Vision) ---
      if (path === "/api/ai/vision" && req.method === "POST") {
        if (!env.GROQ_API_KEY) return errResp("misconfigured", "GROQ_API_KEY is not configured.", 503, ch);
        const body = await req.json().catch(() => ({}));
        const image = String(body.image || "").trim();
        const prompt = String(body.prompt || "Extract all visible text from this image, fix any English grammar errors, and explain clearly in natural Bengali.").slice(0, 1200);
        if (!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(image)) {
          return errResp("bad_request", "Provide a base64 JPEG, PNG, or WebP image.", 400, ch);
        }
        if (image.length > 4_800_000) return errResp("payload_too_large", "Image is too large; use an image under approximately 3.5 MB.", 413, ch);
        const model = env.VISION_MODEL || "meta-llama/llama-4-scout-17b-16e-instruct";
        const r = await providerFetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            max_tokens: 900,
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: prompt },
                  { type: "image_url", image_url: { url: image } },
                ],
              },
            ],
          }),
        });
        if (!r.ok) return errResp("vision_failed", `Vision analysis failed (${r.status}).`, 502, ch);
        const out = await providerJson(r, "Vision provider");
        const reply = out?.choices?.[0]?.message?.content;
        if (typeof reply !== "string" || !reply.trim()) throw new AIProviderError("provider_empty_response", "Vision provider returned no analysis.", 502);
        return jsonResp({ reply, result: reply, model }, 200, ch);
      }

      // --- Voice Transcription (Groq Whisper REST) ---
      if (path === "/api/ai/transcribe" && req.method === "POST") {
        if (!env.GROQ_API_KEY) return errResp("misconfigured", "GROQ_API_KEY is not configured.", 503, ch);
        const form = await req.formData();
        const file = form.get("file") || form.get("audio");
        if (!(file instanceof File)) return errResp("bad_request", "Audio file required.", 400, ch);
        if (file.size < 1 || file.size > 9 * 1024 * 1024) return errResp("payload_too_large", "Audio must be between 1 byte and 9 MB.", 413, ch);
        if (!/^audio\/(?:webm|ogg|mpeg|mp4|wav|x-wav|mp3|m4a|aac)(?:;.*)?$/.test(file.type || "")) {
          return errResp("bad_request", "Unsupported audio format.", 400, ch);
        }
        const gf = new FormData();
        gf.append("file", file);
        gf.append("model", env.STT_MODEL || "whisper-large-v3-turbo");
        const r = await providerFetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` }, body: gf });
        if (!r.ok) return errResp("stt_failed", `Transcription failed (${r.status}).`, 502, ch);
        const out = await providerJson(r, "Transcription provider");
        if (typeof out.text !== "string") throw new AIProviderError("provider_invalid_response", "Transcription provider returned invalid text.", 502);
        return jsonResp({ text: out.text }, 200, ch);
      }

      // --- TTS (Optional REST API, else browser speechSynthesis fallback) ---
      if (path === "/api/tts" && req.method === "POST") {
        const ttsBody = await req.clone().json().catch(() => ({}));
        if (typeof ttsBody.text !== "string" || !ttsBody.text.trim()) return errResp("bad_request", "Text required.", 400, ch);
        if (ttsBody.text.length > 1500) return errResp("payload_too_large", "TTS text must be at most 1500 characters.", 413, ch);
        if (env.AI) {
          const text = ttsBody.text;
          const a = await env.AI.run("@cf/deepgram/aura-1", { text: String(text).slice(0, 600), speaker: "asteria", encoding: "mp3" }, { returnRawResponse: true });
          if (a.ok) return new Response(a.body, { status: 200, headers: { "Content-Type": "audio/mpeg", ...ch } });
          return errResp("tts_failed", `Voice generation failed (${a.status}).`, 502, ch);
        }
        if (env.TTS_API_URL && env.TTS_API_KEY) {
          const body = ttsBody;
          const r = await providerFetch(env.TTS_API_URL, {
            method: "POST",
            headers: { Authorization: `Bearer ${env.TTS_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model: env.TTS_MODEL || "tts-1", voice: env.TTS_VOICE || "alloy", input: String(body.text || "").slice(0, 1500) }),
          });
          if (r.ok) return new Response(r.body, { status: 200, headers: { "Content-Type": r.headers.get("Content-Type") || "audio/mpeg", ...ch } });
        }
        return jsonResp({ fallback: "browser_speech_synthesis", detail: "Use browser speechSynthesis or configure TTS_API_URL + TTS_API_KEY." }, 501, ch);
      }

      return errResp("not_found", `Unknown route: ${path}`, 404, ch);
    } catch (e) {
      if (e instanceof AIProviderError) {
        return errResp(e.code, e.message, e.status, ch);
      }
      if (e instanceof KVStorageUnavailableError) {
        return errResp("storage_unavailable", "Storage is temporarily unavailable. Please retry shortly.", 503, ch);
      }
      if (e instanceof KVDataIntegrityError) {
        return errResp("storage_data_invalid", "Stored data could not be safely read. No replacement data was written.", 500, ch);
      }
      return errResp("internal_error", "Unexpected server error.", 500, ch);
    }
  },
};

```
