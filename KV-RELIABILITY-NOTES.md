# V5.2.4 — KV Storage Reliability Audit

## Scope
This release adds an offline structural audit and documents the concurrency boundaries of the existing KV-only backend. It does not change API behavior, user records, curriculum content, Coach Maya, or the voice experience.

## Confirmed KV constraints
Cloudflare Workers KV is eventually consistent and does not provide atomic compare-and-swap or multi-key transactions. Read-modify-write operations are non-atomic; a read followed by a write is not a lock. Concurrent requests may read the same old value and later overwrite one another.

## Identified risk areas
- `u:<uid>`: XP, profile, streak, and minutes updates can conflict when multiple requests update the same user.
- `p:<uid>:<course>`: simultaneous lesson or quiz requests can overwrite progress snapshots; duplicate XP prevention based on a read snapshot is not an exactly-once guarantee.
- `meta:stats`: concurrent first-time user creation can lose increments.
- `meta:leaderboard`: simultaneous XP updates can overwrite a newer leaderboard snapshot.
- `rl:*`: concurrent counter increments can undercount, and the current error path is fail-open. Rate limits therefore are best-effort, not a strict security boundary.
- `ensureUser`: simultaneous first requests for the same new user can both observe a missing key and both perform initialization.

## What this release does
- Adds `kv-reliability-audit.mjs`, an offline structural audit that checks the expected storage paths and verifies that limitations are explicitly documented.
- Adds a dedicated reliability note for future maintainers and deployment decisions.
- Keeps the KV-only architecture unchanged. No D1, SQL, Durable Objects, or new binding is introduced.

## What this release does NOT claim
- It does not make KV writes atomic.
- It does not guarantee exactly-once XP awards under simultaneous requests.
- It does not guarantee exact rate limiting under high concurrency.
- It does not run against the live Cloudflare account or prove production edge behavior.

## Recommended production direction if strict guarantees become necessary
Use a coordination/storage primitive that supports atomic transactions or serialized per-user operations (for example, a Durable Object per user, or a transactional database). This would be an architecture change and must be separately approved. For the current KV-only release, treat XP, leaderboard, aggregate statistics, and rate limits as best-effort under concurrent writes.

## Tests
Run `npm run test:all`. These are offline checks only.
