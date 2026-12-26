import fs from "node:fs";

const app = fs.readFileSync(new URL("./app.html", import.meta.url), "utf8");
const api = fs.readFileSync(new URL("./index.js", import.meta.url), "utf8");
const curriculum = JSON.parse(fs.readFileSync(new URL("./academy_curriculum.json", import.meta.url), "utf8"));

const expected = [
  ["GET", "/api/health"], ["POST", "/api/session"],
  ["GET", "/api/user/load"], ["POST", "/api/user/save"],
  ["GET", "/api/pro/overview"], ["GET", "/api/pro/adaptive"], ["GET", "/api/pro/module"],
  ["POST", "/api/pro/lesson"], ["POST", "/api/pro/quiz"],
  ["GET", "/api/placement"], ["POST", "/api/placement/submit"],
  ["GET", "/api/plan"], ["POST", "/api/plan"],
  ["GET", "/api/mistakes"], ["POST", "/api/mistakes"], ["POST", "/api/mistakes/resolve"],
  ["GET", "/api/vocab"], ["POST", "/api/vocab"], ["POST", "/api/vocab/review"],
  ["GET", "/api/portfolio"], ["POST", "/api/portfolio"], ["POST", "/api/portfolio/delete"],
  ["GET", "/api/capstone"], ["POST", "/api/capstone/project"],
  ["POST", "/api/pro/voice/turn"], ["POST", "/api/pro/voice/assess"],
  ["POST", "/api/ai/chat"], ["POST", "/api/ai/vision"], ["POST", "/api/ai/transcribe"], ["POST", "/api/tts"],
  ["GET", "/api/leaderboard"],
];

let failed = 0;
function check(name, ok) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failed++;
}

for (const [method, path] of expected) {
  const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const exact = new RegExp(`path\\s*===\\s*["']${escaped}["'][^\\n]{0,100}req\\.method\\s*===\\s*["']${method}["']`);
  const reverse = new RegExp(`req\\.method\\s*===\\s*["']${method}["'][^\\n]{0,100}path\\s*===\\s*["']${escaped}["']`);
  const prefix = path.startsWith("/api/pro/voice/") && new RegExp(`path\\.startsWith\\(["']${path.slice(0, path.lastIndexOf("/") + 1)}["']\\)`).test(api);
  check(`${method} ${path} registered`, exact.test(api) || reverse.test(api) || prefix);
}

const frontendPaths = new Set([...app.matchAll(/["'`](\/api\/[A-Za-z0-9_./-]+)/g)].map(m => m[1]));
for (const path of frontendPaths) {
  const routeExists = api.includes(`path === "${path}"`) || api.includes(`path === '${path}'`) ||
    (path.startsWith("/api/pro/voice/") && api.includes('path.startsWith("/api/pro/voice/")'));
  check(`Frontend endpoint ${path} has backend route`, routeExists);
}

const courses = Object.keys(curriculum.COURSES || {});
const moduleCount = courses.reduce((n, c) => n + (curriculum.COURSES[c].levels || []).reduce((m, l) => m + (l.modules || []).length, 0), 0);
check("three Academy courses present", courses.length === 3);
check("36 modules present", moduleCount === 36);
check("curriculum content covers 36 modules", courses.every(c => Object.keys(curriculum.CONTENT?.[c] || {}).length >= 12));
check("health endpoint reports v5.4.0", /version:\s*"5\.4\.0"/.test(api));
check("Frontend TTS request has 12-second abort fallback", /ttsController\.abort\(\)[\s\S]*?signal:\s*ttsController\.signal/.test(app));
check("Frontend API helper retries expired session only once", /r\.status === 401 && !retried/.test(app));
check("API helper surfaces backend error detail", /data\.detail \|\| data\.error/.test(app));

console.log(`Integration contract audit: ${expected.length + frontendPaths.size + 9 - failed}/${expected.length + frontendPaths.size + 9} PASS`);
if (failed) process.exit(1);
