#!/usr/bin/env node
/** Offline structural audit for KV read/write failure handling. */
import fs from 'node:fs';
const source = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const failures = [];
const checks = [
  ['missing keys alone use defaults', /raw === null \|\| raw === undefined\) return fallback/],
  ['malformed JSON raises an integrity error', /catch \{\s*throw new KVDataIntegrityError\(\);\s*\}/],
  ['KV read errors are not silently swallowed', /catch \{\s*throw new KVStorageUnavailableError\(\);\s*\}/],
  ['KV write errors are surfaced', /await env\.BOT_KV\.put\(key, raw[\s\S]*?catch \{\s*throw new KVStorageUnavailableError\(\);/],
  ['rate limiter fails closed on storage failure', /async function isRateLimited[\s\S]*?catch \{ throw new KVStorageUnavailableError\(\); \}/],
  ['rate-limit counter rejects invalid values', /!Number\.isSafeInteger\(cur\) \|\| cur < 0/],
  ['user records validate identity and XP', /user\.uid !== uid \|\| !Number\.isFinite\(user\.xp\)/],
  ['course progress shape is validated', /!Array\.isArray\(p\.lessons\) \|\| !isPlainObject\(p\.quizzes\)/],
  ['array records validate their stored type', /async function kvGetArray[\s\S]*?if \(!Array\.isArray\(value\)\) throw new KVDataIntegrityError/],
  ['storage errors map to a 503 response', /storage_unavailable[\s\S]*?503/],
  ['integrity errors do not overwrite corrupt values', /storage_data_invalid[\s\S]*?No replacement data was written/],
];
for (const [label, pattern] of checks) if (!pattern.test(source)) failures.push(label);
console.log('SIR ENGLISH AI — STORAGE RECOVERY AUDIT');
console.log(`Checks: ${checks.length}`);
if (failures.length) { console.error(`FAIL: ${failures.length}`); failures.forEach(x => console.error(` - ${x}`)); process.exitCode = 1; }
else console.log('PASS: storage errors and malformed records are surfaced without silent defaults.');
