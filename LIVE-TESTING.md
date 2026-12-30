# SIR ENGLISH AI — Backend integrity and live testing

## 1. Offline integrity audit (no network, no Worker/KV changes)

Run this first after extracting the ZIP:

```bash
node --version
npm run test:integrity
```

This validates the complete curriculum structure (3 courses, 36 modules, 144 weeks, 288 lessons and 720 quiz questions), answer indexes, and the server-side progression guards in the backend.

## 2. Live Cloudflare Worker smoke test

```bash
npm run test:live
```

Optional custom Worker URL:

```bash
SIR_ENGLISH_URL="https://YOUR-WORKER.workers.dev" npm run test:live
```

The live script checks health, anonymous session creation, authentication rejection, user load, all three 12-module course overviews, adaptive data, placement, plan, mistakes, vocabulary, portfolio, capstone, Voice Pro, first-module payloads and CORS.

**Data impact:** the live script creates one anonymous test user/session in KV. Other checks use GET requests only; it does not change an existing learner's progress or submit quizzes. It does not call Groq, record microphone audio, or test Telegram's in-app browser.

Do not paste API keys, session tokens, Telegram tokens, or other secrets into chat or terminal screenshots. A successful result confirms HTTP/API availability only, not full microphone or AI voice quality.
