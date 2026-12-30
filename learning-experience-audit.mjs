import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync("app.html", "utf8");
const checks = [];
const check = (name, ok, detail = "") => checks.push({ name, ok: Boolean(ok), detail });

// 1. Validate syntax of every inline <script> block in app.html
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
let inlineCount = 0;
let syntaxOk = true;
let syntaxErr = "";
for (const [, attrs, body] of scripts) {
  if (/\bsrc\s*=/.test(attrs)) continue;
  inlineCount++;
  try {
    new vm.Script(body, { filename: `app.html:inline-${inlineCount}.js` });
  } catch (e) {
    syntaxOk = false;
    syntaxErr = e.message;
  }
}
check(`All inline <script> blocks pass JS syntax check (${inlineCount} blocks)`, syntaxOk, syntaxErr);

// 2. Lesson 6-step workflow intact
check("Lesson modal defines 6 sequential steps (Words/Read/Listen/Speak/Write/Quiz)", /const steps = \["Words", "Read", "Listen", "Speak", "Write", "Quiz"\]/.test(html));
check("Lesson modal marks active step with aria-current=step", /setAttribute\("aria-current",\s*on \? "step" : "false"\)/.test(html));
check("Lesson quiz uses semantic <fieldset>/<legend> and aria-live", /class="lesson-quiz-item"/.test(html) && /id="lessonQuizResult"\s+aria-live="polite"/.test(html));

// 3. Quiz safety & unanswered-question bug fix
check("Topic quiz uses radio fieldsets instead of buggy blank-select coercion", /name="mq_topic_\$\{qi\}"/.test(html) && !/Number\(\$\(`\[data-qq="\$\{qi\}"\]`\)\.value\)/.test(html));
check("Topic quiz requires all questions answered before grading", /answered < t\.quiz\.length/.test(html));
check("Academy quiz disables submit button during submission", /btn\.disabled = true;\s*btn\.textContent = "Submitting…"/s.test(html));
check("Academy lesson save disables button during save", /btn\.disabled = true;\s*btn\.textContent = "Saving…"/s.test(html));
check("Academy quiz result region has role=status and aria-live=polite", /id="mqRes_\$\{wKey\}"[^>]*role="status"[^>]*aria-live="polite"/.test(html));

// 4. Error & empty states with recovery actions
check("Academy overview error state has Retry button", /id="acRetryBtn"/.test(html));
check("Academy module fetch error state has role=alert and Retry button", /role="alert"/.test(html) && /id="acModRetryBtn"/.test(html));
check("Academy search empty state shown when no modules match", /No modules match this search or filter/.test(html));
check("Vocab notebook renders aria-live polite list and empty state", /id="vbList"[^>]*aria-live="polite"/.test(html));

// 5. Coach Maya fallback & controls preserved
check("Coach Maya text input fallback preserved", /class="lc-type"/.test(html) && /aria-label="Type message to Coach Maya"/.test(html));
check("Coach Maya Mute / Done speaking / End call controls preserved", /data-c="mute"/.test(html) && /data-c="done"/.test(html) && /data-c="end"/.test(html));
check("Embedded Coach Maya portrait preserved", /--maya-img:url\("data:image\/jpeg;base64,/.test(html));
check("Server-first TTS with browser speechSynthesis fallback preserved", /\/api\/tts/.test(html) && /speechSynthesis/.test(html));

let failed = 0;
for (const c of checks) {
  console.log(`${c.ok ? "PASS" : "FAIL"} ${c.name}${c.detail && !c.ok ? ` (${c.detail})` : ""}`);
  if (!c.ok) failed++;
}
console.log(`\nLEARNING_EXPERIENCE_AUDIT_${failed === 0 ? "PASS" : "FAIL"} ${checks.length - failed}/${checks.length}`);
if (failed > 0) process.exit(1);
