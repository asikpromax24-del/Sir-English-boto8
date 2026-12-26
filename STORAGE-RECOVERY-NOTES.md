# V5.2.5 — KV Data Recovery & Error Handling

## What changed
- Missing KV keys still receive their documented defaults.
- Empty or malformed stored JSON is treated as an integrity failure, not as a missing record.
- KV read/write failures are surfaced as storage-unavailable errors.
- API rate limiting no longer silently allows a request when its KV read/write fails; the request receives a temporary storage error instead.
- User identity/XP, course-progress shape, aggregate statistics, leaderboard entries, and array-backed notebooks receive basic shape checks.
- Corrupt records are not automatically replaced. This avoids turning a read problem into permanent data loss.

## API behavior
- `503 storage_unavailable`: KV could not be read or written; retry later.
- `500 storage_data_invalid`: stored data failed integrity validation. The handler does not overwrite it with a default.

## Compatibility and limitations
- Existing KV-only architecture and binding `BOT_KV` remain unchanged. No D1, SQL, Durable Object, or new binding was added.
- Missing keys retain prior defaults, preserving first-use behavior.
- This does not repair already-corrupted records; repair must be a separately reviewed, backed-up operation.
- It does not solve eventual consistency, non-atomic read-modify-write races, or guarantee exactly-once XP awards.
- Rate limiting is fail-closed when KV is unavailable, but concurrent increments remain best-effort due to KV's non-atomic semantics.

## Offline verification
Run `npm run test:all`. This is a source/curriculum audit, not a live Cloudflare test.
