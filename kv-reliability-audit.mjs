#!/usr/bin/env node
/**
 * Offline KV reliability audit. This is a structural audit, not a live Cloudflare test.
 * It deliberately does not claim that KV read-modify-write operations are atomic.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.join(root, 'index.js'), 'utf8');
const failures = [];
const warnings = [];
const checks = [
  ['KV JSON reads use the configured BOT_KV binding', /env\.BOT_KV\s*\?\s*await\s+env\.BOT_KV\.get\(key\)/],
  ['KV JSON writes use the configured BOT_KV binding', /await\s+env\.BOT_KV\.put\(key,\s*raw/],
  ['user profile updates use per-user keys', /`u:\$\{uid\}`/],
  ['course progress updates use per-user, per-course keys', /`p:\$\{uid\}:\$\{course\}`/],
  ['XP writes are centralized in addXp', /async function addXp\(env, uid, amount\)/],
  ['lesson completion checks prior completion before awarding XP', /if\s*\(!prog\.lessons\.includes\(key\)\)[\s\S]*?xpAwarded\s*=\s*5/],
  ['quiz XP is awarded only on first pass in the observed progress snapshot', /if\s*\(passed\s*&&\s*!prev\.passed\)[\s\S]*?xpAwarded\s*=\s*20/],
  ['rate-limit counters have a bounded TTL', /expirationTtl:\s*RATE_WINDOW_SEC\s*\*\s*2/],
];
for (const [label, pattern] of checks) {
  if (!pattern.test(source)) failures.push(`Missing expected storage guard/structure: ${label}`);
}

const riskChecks = [
  ['shared user statistics are updated with read-modify-write', /const stats = await kvGetJson\(env, "meta:stats"[\s\S]*?await kvPutJson\(env, "meta:stats", stats\)/],
  ['leaderboard is updated with read-modify-write', /const board = await kvGetJson\(env, "meta:leaderboard"[\s\S]*?await kvPutJson\(env, "meta:leaderboard", board\.slice\(0, 50\)\)/],
  ['rate-limit counter is read then written separately', /const cur = parseInt\([\s\S]*?await env\.BOT_KV\.put\(key, String\(cur \+ 1\)/],
  ['XP profile is read then written separately', /u\.xp = \(u\.xp \|\| 0\) \+ amount;[\s\S]*?await kvPutJson\(env, `u:\$\{uid\}`, u\)/],
  ['lesson progress is read then saved separately', /const prog = await getProgress\(env, uid, course\);[\s\S]*?await saveProgress\(env, course, prog\)/],
];
for (const [label, pattern] of riskChecks) {
  if (pattern.test(source)) warnings.push(label);
}

if (!/eventually consistent/i.test(fs.readFileSync(path.join(root, 'KV-RELIABILITY-NOTES.md'), 'utf8'))) {
  failures.push('KV reliability notes must explicitly document eventual consistency.');
}
if (!/not atomic|non-atomic/i.test(fs.readFileSync(path.join(root, 'KV-RELIABILITY-NOTES.md'), 'utf8'))) {
  failures.push('KV reliability notes must explicitly document non-atomic writes.');
}

console.log('SIR ENGLISH AI — KV RELIABILITY STRUCTURAL AUDIT');
console.log(`Structural checks: ${checks.length}`);
console.log(`Known concurrency risk patterns: ${warnings.length}`);
for (const item of warnings) console.log(`KNOWN LIMITATION: ${item}`);
if (failures.length) {
  console.error(`FAIL: ${failures.length} issue(s)`);
  failures.forEach((item) => console.error(` - ${item}`));
  process.exitCode = 1;
} else {
  console.log('PASS: expected KV structure and documented limitations are present.');
  console.log('NOTE: This does not prove production consistency or simulate Cloudflare edge concurrency.');
}
