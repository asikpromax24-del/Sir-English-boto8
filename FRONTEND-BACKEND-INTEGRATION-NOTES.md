# Frontend–Backend Integration Audit (V5.2.9)

## Scope
Static contract audit of the bundled frontend and Cloudflare Worker. It checks the API method/path pairs used by the UI, backend route registration, the three-course/36-module curriculum shape, session retry behavior, backend error detail handling, and the TTS fallback timeout.

## Change
The frontend's server-first TTS fetch now has a 12-second AbortController timeout. If the Worker/TTS provider stalls or returns an error, the existing browser `speechSynthesis` fallback remains available. This prevents a voice playback request from hanging indefinitely.

## Important limits
This is a source-level integration audit, not a live end-to-end test. It does not call the deployed Worker, Groq, Cloudflare KV, Telegram WebView, microphone, or browser audio device. Those require the user's later live test.

## Run
```bash
npm run test:integration
npm run test:all
```
