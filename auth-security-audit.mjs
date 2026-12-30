import fs from 'node:fs';
import assert from 'node:assert/strict';

const source = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const checks = [
  ['SESSION_SECRET is mandatory', /const raw = typeof env\.SESSION_SECRET === "string" \? env\.SESSION_SECRET : ""/.test(source) && /MISCONFIGURED: SESSION_SECRET is not set/.test(source)],
  ['BOT_TOKEN is not used as session-signing fallback', !/env\.SESSION_SECRET\s*\|\|\s*env\.BOT_TOKEN/.test(source)],
  ['Production weak secrets are rejected', /raw\.length < 32 && !\(isDev\(env\) && env\.ALLOW_WEAK_SESSION_SECRET === "1"\)/.test(source)],
  ['Session lifetime is capped at 30 days', /Math\.min\(30, Math\.max\(1, configuredTtl\)\)/.test(source)],
  ['Only expiring three-part session tokens are accepted', /if \(parts\.length !== 3\) return null/.test(source)],
  ['Session identity format is constrained', /\^\(\?:an\[a-f0-9\]\{16\}\|tg\[0-9\]\{1,20\}\)\$/.test(source)],
  ['Session expiry and signature formats are validated', source.includes('if (!/^\\d{10}$/.test(expStr) || !/^[a-f0-9]{32}$/.test(sig))')],
  ['Telegram initData size is bounded', /initData\.length > 8192/.test(source)],
  ['Telegram initData duplicate security fields are rejected', /hashValues\.length !== 1 \|\| authDates\.length !== 1 \|\| userValues\.length !== 1/.test(source)],
  ['Telegram auth_date rejects stale and future data', /age < -60 \|\| age > 86400/.test(source)],
  ['Anonymous session creation has a tighter rate limit', /path === "\/api\/session" \? 10/.test(source)],
];
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(ok, name);
}
console.log(`AUTH_SECURITY_AUDIT_PASS ${checks.length}/${checks.length}`);
