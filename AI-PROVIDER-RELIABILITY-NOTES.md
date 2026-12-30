# AI Provider Reliability — V5.2.8

## Changes
- Added a bounded timeout wrapper for outbound Groq chat, vision, Whisper transcription, and configured external TTS requests.
- Provider network failures and timeouts now produce controlled API errors (503/504) rather than generic internal errors.
- Provider JSON responses are shape-checked before their fields are used.
- Coach Maya chat now rejects malformed/incomplete JSON output rather than reporting raw malformed output as a successful answer.
- Model fallback is limited to explicit model/parameter rejection statuses (400/404/422).
- No blind automatic retries are performed for POST generation calls: a timeout can occur after the provider has processed the request, and retrying could duplicate usage/cost. Rate limits, authentication failures, and provider server errors are returned clearly.

## Preserved
- KV-only storage; no D1/SQL added.
- Existing API routes, full 36-module curriculum, Coach Maya, voice calling, and browser speech synthesis fallback remain in place.

## Validation
Run `npm run test:all`. The AI provider audit is static/offline; it does not contact Groq or verify account quota, model availability, live audio, microphone behavior, or Cloudflare deployment.
