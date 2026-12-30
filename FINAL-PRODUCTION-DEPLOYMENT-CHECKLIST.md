# Sir English AI (v8.3 RC) — Final Production Deployment Checklist

**Status:** **READY FOR CONTROLLED PREVIEW / DRY-RUN — NOT YET DEPLOYED TO PRODUCTION**  
Do **not** deploy to production until the Wrangler dry-run, required secrets, and real-device smoke checks below are completed and explicitly approved.

---

## 1. Cloudflare Worker Bindings & Variables (`wrangler.jsonc`)

| Setting | Configured Value | Notes |
| :--- | :--- | :--- |
| Worker Name | `sir-english-boto8` | Verify matches target Cloudflare Worker |
| Entry Point | `index.js` | Imports `app.html` and JSON datasets |
| Compatibility Date | `2026-01-01` | Validated for Workers runtime |
| `APP_ENV` | `production` | Enforces strict secret & CORS checks |
| `FRONTEND_URL` | `https://sir-english-boto8.somadhan-hub.workers.dev` | Confirm custom domain if changed |
| `CORS_ORIGINS` | `https://sir-english-boto8.somadhan-hub.workers.dev` | No wildcard `*` allowed in production |
| `CHAT_MODEL` | `openai/gpt-oss-120b` | Primary Groq chat model |
| `STT_MODEL` | `whisper-large-v3-turbo` | Groq Whisper STT model |
| `VISION_MODEL` | `meta-llama/llama-4-scout-17b-16e-instruct` | Groq Vision model |
| `SESSION_TTL_DAYS` | `30` | Maximum allowed session lifetime |
| AI Binding | `AI` | Used for `@cf/deepgram/aura-1` TTS |
| KV Namespace Binding | `BOT_KV` (`a9bf1d3053b24e3982387d748cc279f1`) | Confirm target namespace ID before deploy |

## 2. Required Secrets (`npx wrangler secret put <NAME>`)

Never commit secret values to source control or paste them into logs/reports.

- **Mandatory:**
  - `SESSION_SECRET` — random string, **minimum 32 characters** (Worker rejects weak/missing secrets in production)
  - `BOT_TOKEN` — Telegram Bot token (for `initData` validation, `/webhook`, and Stars invoices)
  - `WEBHOOK_SECRET` — Telegram Bot API secret token (validated via `X-Telegram-Bot-Api-Secret-Token`)
  - `GROQ_API_KEY` — Groq API key for chat, Whisper STT, and Vision
- **Optional (set only if used):**
  - `ADMIN_TOKEN` (fail-closed access for `GET /api/admin/overview`)
  - `PRO_STARS_PRICE` (defaults to `250` Stars)
  - `TTS_API_URL`, `TTS_API_KEY`, `TTS_MODEL`, `TTS_VOICE` (optional fallback if `AI` binding is disabled)
  - `BILLING_WEBHOOK_SECRET`, `WEB_CHECKOUT_URL` (only if external web checkout is configured)
- **Must NOT be set in production:** `ALLOW_WEAK_SESSION_SECRET`

---

## 3. Pre-Deploy Commands (Run Locally With Wrangler Installed)

```bash
# 1. Confirm all 15 offline suites pass
npm run test:all && npm run test:v7 && npm run test:v8 && npm run test:v81 && npm run test:v82 && npm run test:v83

# 2. Authenticate Wrangler (if not already logged in)
npx wrangler login

# 3. Verify bundle & bindings WITHOUT deploying
npx wrangler deploy --dry-run

# 4. Verify secrets exist (lists names only, not values)
npx wrangler secret list
```

## 4. Controlled Production Deploy & Verification (Only After Approval)

```bash
# Deploy Worker
npx wrangler deploy

# Verify live endpoints
npm run test:live
```

## 5. Real-Device Test Checklist (Android Telegram Mini App + Browser)

Mark each item **PASS / FAIL** on a real device before announcing launch:

- [ ] **Telegram Mini App launch:** Opens inside Telegram on Android; `initData` validates cleanly; no blank screen; safe-area top/bottom padding holds.
- [ ] **Navigation & v6.0 UI:** All 11 sidebar destinations (desktop) and 5 bottom tabs (mobile) switch screens cleanly; Bengali text (`Hind Siliguri` / `Noto Sans Bengali`) renders without clipping; zero horizontal overflow.
- [ ] **Academy (36 modules / 720 quizzes):** Load overview, open a module, complete a lesson, submit a quiz, reload page and confirm progress persists in `BOT_KV`.
- [ ] **V8/V8.1 Mastery Labs & Scenarios:** Open `GET /api/mastery`, filter skill areas, test `Listen` & `Slow` buttons (confirm `POST /api/tts` returns `200 audio/mpeg`), test `Sentence Builder`, `Dialogue Fill`, `Paragraph Fix`, and `Real-World Scenario` feedback.
- [ ] **Mastery Quiz:** Submit incomplete quiz (blocked), submit complete quiz (`POST /api/mastery/quiz` grades server-side with bilingual explanations), confirm `GET /api/mastery` contains no `answer` field.
- [ ] **Coach Maya Live Voice Call:**
  - [ ] Start call from Home banner & from a Mastery Lab / Scenario card (confirm active topic/CEFR appears in `#liveCall` header).
  - [ ] Grant microphone permission → speak → confirm Whisper transcription (`POST /api/ai/transcribe`).
  - [ ] Confirm contextual Groq reply (`POST /api/ai/chat`) stays on-topic across **turns 1, 2, and 3+**.
  - [ ] Confirm AI voice plays cleanly via `/api/tts` (and `speechSynthesis` fallback if `/api/tts` fails).
  - [ ] Test **Mute / Unmute**, **Done speaking**, text fallback input, **permission denied** path, and **End call** (confirm Call Report Card appears and timers/mic stop).
- [ ] **Telegram Stars Payment Flow (Test/Authorized Only):** Trigger Pro upgrade modal → confirm `POST /api/billing/stars-intent` returns valid invoice link (or honest `503` if unconfigured) → confirm webhook `successful_payment` grants `plan: "pro"` and ignores duplicate `telegram_payment_charge_id` retries.

## 6. Instant Rollback Procedure

```bash
# Revert immediately to the previous deployed Worker version
npx wrangler rollback
```
Alternatively: **Cloudflare Dashboard → Workers & Pages → `sir-english-boto8` → Deployments → Rollback**.  
No KV schema or student data keys were altered in v6–v8.3, so rollback preserves 100% of existing student progress.
