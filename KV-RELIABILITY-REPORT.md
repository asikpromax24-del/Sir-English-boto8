# SIR ENGLISH AI V5.3.1 — KV Reliability Report

**Audit Script:** `kv-reliability-audit.mjs` (`npm run test:kv`)  
**Storage Architecture:** Cloudflare Workers KV only (`BOT_KV`) — intentionally preserved without D1, SQL, or Durable Objects.

## Key Findings (Verified Against `index.js`)
Cloudflare Workers KV is **eventually consistent** and does not provide atomic compare-and-swap (CAS) or multi-key transactions. Read-modify-write patterns remain best-effort under concurrent requests:

1. **`ensureUser` & `meta:stats` (`index.js:325–349`):** Concurrent first requests for the same new user can both observe a missing `u:<uid>` key and initialize it. Shared `meta:stats` user count is read, incremented, and written back non-atomically.
2. **`addXp` & `meta:leaderboard` (`index.js:351–365`):** User XP (`u:<uid>`) and the top-50 leaderboard snapshot (`meta:leaderboard`) are updated via read-modify-write without locking. Simultaneous XP awards can overwrite each other or drop an update.
3. **Course Progress (`p:<uid>:<course>`):** Simultaneous lesson/quiz submissions can read the same progress snapshot and overwrite each other. Duplicate XP prevention based on a read snapshot is not an exactly-once guarantee under concurrent requests.
4. **Rate Limiting (`rl:<window>:<ip>:<path>`, `index.js:300–314`):** Counter increments are non-atomic and fail-open on KV errors; treat rate limiting as best-effort protection.

## Safe Mitigations Active in V5.3.1
- **Frontend duplicate-submission guards:** Academy lesson save (`[data-ml]`), Academy week quiz submit (`[data-mquiz]`), and topic quiz submit (`#mSubmitQuiz`) disable immediately on click until the request finishes, greatly reducing accidental double read-modify-write races from user taps.
- **Strict JSON shape validation & recovery:** `storage-recovery-audit.mjs` (`11/11 PASS`) verifies malformed KV records surface `KVDataIntegrityError` instead of silently resetting learner data to defaults.
- **Backward compatibility:** Zero storage key changes; all existing `u:*`, `p:*`, `meta:*`, and `rl:*` records remain 100% compatible.

## Honest Limitation & Future Architecture Option
This release does **not** claim atomic KV transactions. If strict exactly-once XP awards, strict rate limiting, or atomic leaderboards become mandatory at scale, migrating per-user state mutations to a **Durable Object** per user or a transactional database (e.g., D1) would be required as a separately approved architecture change.
