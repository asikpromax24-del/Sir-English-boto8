# SIR ENGLISH AI V5.3.1 — Real Device Testing Guide

> **Important Status Notice:** All physical device tests below are currently **PENDING — HUMAN DEVICE VERIFICATION**. No physical Android device or Telegram Android WebView was accessible during V5.3.1 source-level verification.

## Distinction of Test Types
| Test Layer | Status | Scope |
| --- | --- | --- |
| Source-code & contract audits (`npm run test:all`) | **PASS** | Curriculum, auth, input guards, AI provider guards, KV structure, integration contracts, mobile CSS, accessibility, learning workflow |
| Automated browser / simulated mobile tests | **PENDING** | Optional headless Chromium checks against a deployed Worker URL |
| Physical Android Chrome / Telegram Mini App / TalkBack | **PENDING** | Real touch, safe areas, microphone permissions, WebView audio, TalkBack announcements, virtual keyboard |
| Production integration (`npm run test:live`) | **PENDING** | Live Cloudflare Worker HTTP/KV/CORS smoke test (creates 1 anonymous test user in KV) |

---

## Test A — Android Chrome (Portrait & Landscape)
1. **Initial Load & Session:** Open deployed Worker URL in Android Chrome. Confirm no console errors, no horizontal scrollbar, and `/api/health` returns `"ok": true` and `"version": "5.3.1"`.
2. **Bengali Typography:** Inspect Home greeting, Course Path subtitles, lesson Bengali explanations, and Toast messages. Confirm matras/descenders are not clipped and mixed Bengali–English lines wrap cleanly.
3. **Navigation & Dashboard:** Tap each bottom tab (`Today`, `Learn`, `Speak`, `Words`, `Me`). Verify active state highlight and smooth scroll to top.
4. **Course & Lesson Flow:** Open 36-Module Academy, switch tracks, search modules, open Module 1 → Week 1 → Read Lesson → Complete Lesson. Verify button shows `"Saving…"` and prevents double-taps.
5. **Quiz Flow:** Attempt submitting with an unanswered question (must prompt to answer all questions). Complete all questions and submit (verify `"Submitting…"`, clear pass/fail banner, and contrast in both Light and Dark themes).
6. **Coach Maya Live Call:**
   - Tap **Live call with Maya**. Confirm microphone permission prompt appears.
   - Verify portrait displays, timer ticks, and captions show `Maya:`, `You:`, `Correction:`, `বাংলা:` prefixes clearly.
   - Test **Mute / Unmute** (button label changes and status updates to `Mic বন্ধ আছে`).
   - Test **Done speaking** and **End call**.
   - Test denying microphone permission and verify text input fallback remains usable above the virtual keyboard.
7. **Landscape Rotation:** Rotate to landscape during Live Call and while reading a lesson. Confirm captions remain scrollable/visible and controls are reachable.
8. **Network Interruption:** Toggle Airplane Mode briefly, trigger a module load or quiz submit, verify clear error message + **Retry** button, reconnect, and retry.

## Test B — Telegram Android Mini App
1. Open the Mini App from the Telegram bot button.
2. Confirm `Telegram.WebApp.ready()` and `expand()` expand the sheet cleanly.
3. Verify top/bottom/left/right safe-area insets do not clip the header or 5-tab bottom navigation bar.
4. Verify authenticated session loads without leaking or losing user progress.
5. Test opening a lesson, submitting a quiz, and checking Vocabulary Notebook persistence.
6. Test **Live call with Maya**: check microphone permission behavior inside Telegram WebView (if WebView restricts `MediaRecorder`, confirm the Bengali notice appears and text fallback works).
7. Test audio playback (`/api/tts` with `speechSynthesis` fallback).
8. Minimize Telegram, wait 10 seconds, resume the app, and confirm state/session recovery (and that Live Call cleanly stops when hidden).

## Test C — Accessibility (TalkBack & Keyboard)
1. Enable **Android TalkBack**:
   - Swipe through Home, bottom tabs (`Today`–`Me`), Academy search, quiz options, and Coach Maya controls.
   - Confirm active tab announces as selected/current page.
   - Confirm every form field and button announces a meaningful label.
   - Confirm quiz result updates and Live Call status/captions announce automatically (`aria-live`).
   - Confirm Bengali passages read cleanly without skipped text.
2. **External Keyboard / Chrome Keyboard Navigation:**
   - Press `Tab` from top of page; confirm **Skip to main content** link becomes visible and jumps to `<main>`.
   - Open a lesson or quiz modal; confirm focus moves inside modal, `Tab`/`Shift+Tab` stays trapped inside, `Escape` closes modal, and focus returns to the opening button.
   - Confirm visible blue focus ring in light mode and `#93C5FD` focus ring in dark mode.
3. **OS Large Text & Reduced Motion:** Increase Android font size to 130%+ and enable *Remove animations*. Confirm no overlapping text and transitions respect `prefers-reduced-motion`.

## Test D — Desktop Browser
1. Open in Chrome/Edge/Firefox on desktop (`>= 1024px`).
2. Confirm sidebar navigation displays, bottom nav is hidden, and switching screens updates `aria-current="page"`.
3. Complete full keyboard-only pass across Home, Academy, Lesson Modal, Quiz Modal, Vocab Notebook, and Live Call.
4. Inspect DevTools Lighthouse Accessibility & Console panels for zero runtime errors.
