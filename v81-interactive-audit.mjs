import fs from "node:fs";

const mastery = JSON.parse(fs.readFileSync("mastery_framework.json", "utf8"));
const idx = fs.readFileSync("index.js", "utf8");
const html = fs.readFileSync("app.html", "utf8");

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

console.log("SIR ENGLISH AI — V8.1 INTERACTIVE LEARNING AUDIT");

const units = mastery.units || [];
check("All 16 Mastery Units have interactive activities", units.length === 16 && units.every((u) => u.interactive && u.interactive.sentence_build && u.interactive.dialogue_fill && u.interactive.paragraph_fix));
check("Every sentence_build has prompt, starter, keywords, model, tip_bn", units.every((u) => u.interactive.sentence_build.prompt && u.interactive.sentence_build.starter && Array.isArray(u.interactive.sentence_build.keywords) && u.interactive.sentence_build.model && u.interactive.sentence_build.tip_bn));
check("Every dialogue_fill has context, turns, model", units.every((u) => u.interactive.dialogue_fill.context && Array.isArray(u.interactive.dialogue_fill.turns) && u.interactive.dialogue_fill.turns.length >= 2 && u.interactive.dialogue_fill.model));
check("Every paragraph_fix has flawed, corrected, why_bn", units.every((u) => u.interactive.paragraph_fix.flawed && u.interactive.paragraph_fix.corrected && u.interactive.paragraph_fix.why_bn));

const scenarios = mastery.scenarios || [];
check("6 Real-World Scenario Challenges present", scenarios.length === 6);
check("Zero duplicate scenario IDs", new Set(scenarios.map((s) => s.id)).size === scenarios.length);
check("All scenarios have rubric, model, keywords, maya_prompt", scenarios.every((s) => Array.isArray(s.rubric) && s.rubric.length >= 3 && s.model && Array.isArray(s.keywords) && s.maya_prompt));

check("GET /api/mastery returns scenarios", idx.includes("scenarios: MASTERY.scenarios"));
check("Coach Maya live call accepts active unit context and clears on endCall", html.includes("window.__SIR_ACTIVE_UNIT") && html.includes("window.__SIR_ACTIVE_UNIT = null;"));
check("Real audio playback uses /api/tts with speechSynthesis fallback", html.includes("async function playRealAudio") && html.includes("/api/tts") && html.includes("window.speechSynthesis"));
check("Real-World Scenario Challenges UI grid integrated", html.includes('id="v81ScenarioGrid"') && html.includes("function openScenarioModal"));
check("Interactive modal includes Sentence Builder, Dialogue Fill, and Paragraph Fix", html.includes("v81SbCheck") && html.includes("v81DfCheck") && html.includes("v81PfCheck"));

console.log(`V81_INTERACTIVE_AUDIT ${pass}/${pass + fail} PASS${fail ? ` (${fail} FAIL)` : ""}`);
if (fail > 0) process.exit(1);
