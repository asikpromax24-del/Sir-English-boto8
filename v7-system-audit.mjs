import fs from "node:fs";

const html = fs.readFileSync("app.html", "utf8");
const idx = fs.readFileSync("index.js", "utf8");
const curr = JSON.parse(fs.readFileSync("academy_curriculum.json", "utf8"));

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) {
    console.log(`PASS ${name}`);
    pass += 1;
  } else {
    console.log(`FAIL ${name}`);
    fail += 1;
  }
}

console.log("SIR ENGLISH AI — V7 SYSTEM & VOICE AUDIT");

// 1. Coach Maya Live Call Lifecycle & Safety Guards
check("startCall function preserved", /async function startCall\s*\(/.test(html));
check("listen function preserved", /function listen\s*\(/.test(html));
check("turn function preserved", /async function turn\s*\(/.test(html));
check("endCall function preserved", /function endCall\s*\(/.test(html));
check("showCallReport preserved", /function showCallReport\s*\(/.test(html));
check("VAD interval tracked on call state and cleared on endCall", html.includes("me.vad = setInterval(") && /if\s*\(me\.vad\)\s*\{\s*clearInterval\(me\.vad\)/.test(html));
check("rec.start wrapped in try/catch with text fallback", /try\s*\{\s*rec\.start\(\);/.test(html) && html.includes('callState("type")'));
check("Silent-window counter warns user instead of silent infinite loop", html.includes("me.silentCount") && html.includes("কোনো কথা শোনা যায়নি"));
check("AudioContext close rejects safely in endCall", /me\.ctx\?\.close\?\.\(\)\?\.catch/.test(html));
check("fail() switches UI to type state while waiting for retry", /function fail\(me, e\)[\s\S]{0,160}callState\("type"\)/.test(html));
check("Real .call-btn binds to startCall", html.includes("b.onclick = startCall;"));
check("Home Coach Maya card button triggers real .call-btn", html.includes('id="homeMayaCallBtn"') && html.includes('document.querySelector("#scr-home .call-btn")'));

// 2. Voice & AI Backend Contracts
for (const ep of ["/api/ai/transcribe", "/api/ai/chat", "/api/tts", "/api/pro/voice/turn", "/api/pro/voice/assess"]) {
  check(`Backend voice/AI route registered: ${ep}`, idx.includes(`"${ep}"`));
}

// 3. v6/v7 UI Navigation & Action Wiring
check("Sidebar Go Premium button wired to #proBtn", html.includes('id="sbProBtn"') && html.includes('topPro.click()'));
check("All 3 Academy course cards wired with data-open-course",
  html.includes('data-open-course="communication"') &&
  html.includes('data-open-course="networking"') &&
  html.includes('data-open-course="industry"')
);
check("Academy tabs use matching data-course attribute", html.includes('data-course="${esc(c)}"'));

for (const nav of ["home", "path", "coach", "studio", "academy", "grammar", "accent", "voice", "capstone", "exams", "tools"]) {
  check(`Sidebar destination exists: ${nav}`, html.includes(`data-nav="${nav}"`));
}

// 4. Curriculum Totals Preserved
check("Curriculum has 3 courses", Object.keys(curr.COURSES || {}).length === 3);
check("Curriculum has 36 content modules", Object.values(curr.CONTENT || {}).reduce((n, v) => n + Object.keys(v || {}).length, 0) === 36);

// 5. Payment Lifecycle & Security Guards
check("Webhook verifies X-Telegram-Bot-Api-Secret-Token", idx.includes("X-Telegram-Bot-Api-Secret-Token"));
check("Webhook deduplicates successful_payment via processedChargeIds", idx.includes("telegram_payment_charge_id") && idx.includes("processedChargeIds"));
check("Telegram createInvoiceLink uses bounded AbortController timeout", idx.includes("createInvoiceLink") && idx.includes("new AbortController()") && idx.includes("signal: ac.signal"));
check("No hardcoded API keys in app.html", !/(gsk_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,})/.test(html));

// 6. KV Known Risk Visibility
check("KV stats read-modify-write remains documented", fs.readFileSync("kv-reliability-audit.mjs", "utf8").includes("KNOWN LIMITATION"));

console.log(`V7_SYSTEM_AUDIT ${pass}/${pass + fail} PASS${fail ? ` (${fail} FAIL)` : ""}`);
if (fail > 0) process.exit(1);
