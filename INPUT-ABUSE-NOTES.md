# V5.2.7 — API Input Validation & Abuse Protection

## Changes
- All POST request bodies are read through a bounded streaming reader before route processing. This enforces limits even when `Content-Length` is absent or inaccurate.
- Default POST limit: 64 KB. Special limits: vision 5 MB, transcription 10 MB, webhook 64 KB, AI chat 48 KB, user save 20 KB, quiz 24 KB, TTS 8 KB.
- Oversized requests return HTTP 413 before JSON/form parsing or upstream AI calls.
- Vision accepts only base64 JPEG, PNG, and WebP data URLs, with an additional image-string cap.
- Transcription requires a File, 1 byte–9 MB, and an accepted audio MIME type.
- TTS requires non-empty text and caps it at 1,500 characters.

## Compatibility notes
- Existing route names and the KV-only architecture are unchanged.
- Coach Maya chat, vision, transcription, and TTS remain available within the new limits.
- Browser speechSynthesis fallback remains unchanged.
- Some Android/browser audio MIME types may vary. If a legitimate recording is rejected, inspect its actual `File.type` before widening the allowlist.

## Limitations
- Request-size limits do not make Cloudflare KV atomic and do not replace upstream provider quotas.
- Rate-limit counters still have KV concurrency limitations documented in `KV-RELIABILITY-NOTES.md`.
- Live Cloudflare, Groq, Telegram, Android microphone, and image-upload tests have not been run in this environment.
