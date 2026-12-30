import fs from "node:fs";

const curr = JSON.parse(fs.readFileSync("academy_curriculum.json", "utf8"));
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

const hasBn = (s) => /[\u0980-\u09FF]/.test(String(s || ""));

console.log("SIR ENGLISH AI — V8 CURRICULUM QUALITY AUDIT");

// 1. Existing curriculum intact
check("Existing 3 Academy tracks preserved", Object.keys(curr.COURSES || {}).length === 3);
check("Existing 36 Academy modules preserved", Object.values(curr.CONTENT || {}).reduce((n, v) => n + Object.keys(v || {}).length, 0) === 36);

// 2. CEFR B1–C2 Progression Framework
const levels = (mastery.cefr_levels || []).map((l) => l.level);
check("CEFR framework defines B1, B2, C1, C2", ["B1", "B2", "C1", "C2"].every((lv) => levels.includes(lv)));
check("Every CEFR level defines measurable outcomes & mastery_gate", (mastery.cefr_levels || []).every((l) => Array.isArray(l.outcomes) && l.outcomes.length >= 3 && Boolean(l.mastery_gate)));
check("Honest CEFR disclaimer present (no fake XP certification)", /does NOT certify/i.test(mastery.cefr_disclaimer || ""));

// 3. Mastery units completeness, uniqueness, bilingual quality
const units = mastery.units || [];
check("16 V8 mastery units present", units.length === 16);
const ids = units.map((u) => u.id);
check("Zero duplicate mastery unit IDs", new Set(ids).size === ids.length);
check("All mastery units have bilingual title, learn_en/bn, examples, vocab, common_mistakes, practice, maya_prompt",
  units.every((u) =>
    u.title && hasBn(u.title_bn) && u.objective &&
    u.learn_en && u.learn_en.length >= 120 && hasBn(u.learn_bn) &&
    Array.isArray(u.examples) && u.examples.length >= 2 &&
    Array.isArray(u.vocab) && u.vocab.length >= 2 &&
    Array.isArray(u.common_mistakes) && u.common_mistakes.length >= 1 &&
    u.practice && u.maya_prompt
  )
);

// 4. All previously missing curriculum areas covered
const corpus = JSON.stringify(units).toLowerCase();
const requiredTopics = [
  "conditional", "passive", "reported speech", "relative clause",
  "gerund", "infinitive", "modal", "compound", "complex sentence",
  "collocation", "phrasal verb", "synonym", "nuance",
  "word stress", "sentence stress", "intonation",
  "connected speech", "accent", "public speaking",
  "essay", "argumentative", "counter-argument"
];
const missing = requiredTopics.filter((t) => !corpus.includes(t));
check(`All 22 previously missing/light topics covered (${requiredTopics.length - missing.length}/${requiredTopics.length})`, missing.length === 0);

// 5. Mastery quiz quality & uniqueness
const allQ = units.flatMap((u) => u.quiz || []);
check("48 new bilingual mastery quiz questions present", allQ.length === 48);
const qTexts = allQ.map((q) => q.q.trim().toLowerCase());
check("Zero duplicate mastery quiz questions", new Set(qTexts).size === qTexts.length);
check("Every mastery quiz item has 4 options, valid answer 0..3, and bilingual explanation",
  allQ.every((q) => Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3 && q.explain && hasBn(q.explain_bn))
);

// 6. Adaptive map coverage
const mapKeys = Object.keys(mastery.adaptive_map || {});
check("Adaptive recommendation map covers grammar, vocab, listening, speaking, writing",
  ["grammar", "vocab", "listening", "speaking", "writing"].every((k) => mapKeys.includes(k))
);

// 7. Backend & Frontend wiring
check("GET /api/mastery strips quiz answer before sending", idx.includes('"/api/mastery"') && idx.includes("({ q, options }) => ({ q, options })"));
check("POST /api/mastery/quiz grades server-side", idx.includes('"/api/mastery/quiz"') && idx.includes("picked === item.answer"));
check("Frontend Academy integrates V8 Mastery Labs UI", html.includes('id="v8MasteryWrap"') && html.includes('id="v8MasteryGrid"') && html.includes('id="v8QuizForm"'));

console.log(`V8_CURRICULUM_QUALITY_AUDIT ${pass}/${pass + fail} PASS${fail ? ` (${fail} FAIL)` : ""}`);
if (fail > 0) process.exit(1);
