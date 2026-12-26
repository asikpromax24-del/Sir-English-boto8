# V5.2.3 — User Data Validation

## Changes
- `/api/user/save` now rejects malformed/non-object JSON payloads.
- `data` must be a plain JSON object and is limited to 16 KB.
- `name` must be a string of at most 80 characters.
- `cefr` must be one of A1, A2, B1, B2, C1, or C2.
- `minutes` must be finite and between 0 and 1,000,000.
- Existing frontend sync payload (`cefr`, `minutes`, `data.doneTopics`) remains compatible.

## Validation
Run:
```sh
npm run test:integrity
node --check index.js
node --check live-smoke-test.mjs
```

## Known storage limitation
Cloudflare Workers KV is eventually consistent and does not provide atomic read-modify-write transactions.
Concurrent writes to the same user key or shared leaderboard/statistics keys can overwrite one another.
This update adds input validation but does not claim transactional consistency. A durable transactional store would be required if strict concurrent-write guarantees become a product requirement.

No production deployment or live Cloudflare test was performed.
