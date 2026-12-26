import fs from "node:fs";
const src = fs.readFileSync(new URL("./index.js", import.meta.url), "utf8");
const checks = [
  ["bounded provider timeout", /function providerFetch[\s\S]*?setTimeout\(\(\) => controller\.abort/.test(src)],
  ["timeout maps to 504", /provider_timeout[\s\S]*?504/.test(src)],
  ["network failure maps to 503", /provider_unavailable[\s\S]*?503/.test(src)],
  ["provider JSON shape validation", /async function providerJson[\s\S]*?Array\.isArray\(data\)/.test(src)],
  ["Groq requests use bounded helper", /providerFetch\("https:\/\/api\.groq\.com\/openai\/v1\/chat\/completions"/.test(src)],
  ["Whisper requests use bounded helper", /providerFetch\("https:\/\/api\.groq\.com\/openai\/v1\/audio\/transcriptions"/.test(src)],
  ["Vision responses validated", /providerJson\(r, "Vision provider"\)/.test(src)],
  ["Transcription responses validated", /providerJson\(r, "Transcription provider"\)/.test(src)],
  ["TTS external request bounded", /providerFetch\(env\.TTS_API_URL/.test(src)],
  ["No blind automatic provider retry", /Do not retry rate limits, auth failures, server errors, or timeouts/.test(src)],
  ["Model fallback restricted to model rejection", /!\[400, 404, 422\]\.includes\(r\.status\)/.test(src)],
  ["Chat JSON response strictly validated", /Coach Maya returned an invalid structured answer/.test(src) && /typeof parsed\.reply !== "string"/.test(src)],
  ["Provider errors mapped to safe API response", /if \(e instanceof AIProviderError\)[\s\S]*?errResp\(e\.code, e\.message, e\.status/.test(src)],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); if (!ok) failed++; }
console.log(`AI provider reliability audit: ${checks.length - failed}/${checks.length} PASS`);
if (failed) process.exit(1);
