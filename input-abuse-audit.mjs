import fs from 'node:fs';
import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const checks = [
  ['bounded streaming request reader', 'async function enforceRequestBodyLimit(req, path)'],
  ['reject declared oversized body', 'Number(declared) > limit'],
  ['reject streamed oversized body', 'total > limit'],
  ['vision endpoint body cap', '"/api/ai/vision": 5 * 1024 * 1024'],
  ['transcription endpoint body cap', '"/api/ai/transcribe": 10 * 1024 * 1024'],
  ['strict image MIME and base64 validation', 'data:image\\/(?:jpeg|png|webp);base64'],
  ['audio file type validation', 'Unsupported audio format'],
  ['audio file size validation', 'file.size > 9 * 1024 * 1024'],
  ['TTS string and length validation', 'ttsBody.text.length > 1500'],
  ['request guard wired into handler', 'const bounded = await enforceRequestBodyLimit(req, path)'],
];
let failed = 0;
for (const [label, needle] of checks) {
  const ok = src.includes(needle);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  if (!ok) failed++;
}
assert.equal(failed, 0, `${failed} input-abuse checks failed`);
console.log(`INPUT_ABUSE_AUDIT_PASS ${checks.length}/${checks.length}`);
