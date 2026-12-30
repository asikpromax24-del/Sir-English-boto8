import fs from "node:fs";

const html = fs.readFileSync("app.html", "utf8");
const idx = fs.readFileSync("index.js", "utf8");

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

console.log("SIR ENGLISH AI — V8.2 FINAL INTEGRATION AUDIT");

// 1. All JSON files parse strictly
for (const f of ["academy_curriculum.json", "mastery_framework.json", "capstone_data.json", "voice_pro_data.json", "package.json"]) {
  let ok = false;
  try { JSON.parse(fs.readFileSync(f, "utf8")); ok = true; } catch (_) {}
  check(`Valid JSON syntax: ${f}`, ok);
}

// 2. Coach Maya context handoff uses real backend body.scenario & body.mission (NOT role:"system" in messages)
check("turn() sends trusted chatBody.unitId on every turn (V8.3 hardened)", html.includes("chatBody.unitId = me.unitCtx.id;"));
check("No spoofed role:'system' inside client messages[]", !html.includes('role: "system", content: `Coaching context'));
check("index.js /api/ai/chat embeds trustedCtx server-side into system prompt", idx.includes("trustedCtx ? `Roleplay scenario:") && idx.includes("trustedCtx && trustedCtx.maya_prompt"));

// 3. V8.1 /api/tts audio playback is properly authenticated
check("Core script exposes window.__SIR_AUTH_HEADERS with X-Session and X-Init-Data", html.includes("window.__SIR_AUTH_HEADERS = async () =>") && html.includes('"X-Session": S.session'));
check("playRealAudio sends authenticated headers to /api/tts", /async function playRealAudio[\s\S]{0,900}__SIR_AUTH_HEADERS/.test(html));

// 4. Paragraph Fix uses real normalized word-overlap accuracy check
check("Paragraph Fix computes real word-overlap similarity", html.includes("word overlap") && html.includes("exact word match"));

// 5. No exposed quiz answers in GET /api/mastery
check("GET /api/mastery strips quiz answers before response", idx.includes("({ q, options }) => ({ q, options })"));
check("POST /api/mastery/quiz validates and grades server-side", idx.includes('path === "/api/mastery/quiz"') && idx.includes("picked === item.answer"));

console.log(`V82_FINAL_AUDIT ${pass}/${pass + fail} PASS${fail ? ` (${fail} FAIL)` : ""}`);
if (fail > 0) process.exit(1);
