# V5.3.0 — Mobile & Telegram Mini App Compatibility

## Changes
- Added dynamic viewport (`100dvh`) fallbacks while retaining `100vh`.
- Extended safe-area padding to top, bottom, left and right edges.
- Added touch interaction tuning and visible keyboard focus styles.
- Improved live-call scrolling and compact landscape layout.
- Preserved Telegram WebApp `ready()` / `expand()` initialization.
- Added source-level compatibility audit: `npm run test:mobile`.

## Scope and limitations
This is a static/source-level audit only. It does not emulate Android Chrome or Telegram WebView and does not grant microphone permissions. Real device checks are still required for microphone permission prompts, audio capture/playback, browser speech recognition availability, Telegram safe areas, and orientation changes. No deployment was performed.
