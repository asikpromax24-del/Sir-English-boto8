import fs from 'node:fs';
import assert from 'node:assert/strict';
const html = fs.readFileSync(new URL('./app.html', import.meta.url), 'utf8');
const nav = html.match(/<nav class="bottom-nav"[\s\S]*?<\/nav>/)?.[0] || '';
const checks = [
  ['viewport-fit=cover', /viewport-fit=cover/.test(html)],
  ['Telegram ready and expand', /Telegram\.WebApp\.ready\(\)/.test(html) && /Telegram\.WebApp\.expand\(\)/.test(html)],
  ['safe-area bottom inset', /safe-area-inset-bottom/.test(html)],
  ['safe-area top inset', /safe-area-inset-top/.test(html)],
  ['dynamic viewport sizing', /100dvh/.test(html)],
  ['mobile breakpoint coverage', /@media\s*\(max-width:\s*\d+px\)/.test(html)],
  ['landscape compact viewport', /orientation:\s*landscape/.test(html)],
  ['reduced motion support', /prefers-reduced-motion/.test(html)],
  ['microphone permission flow exists', /getUserMedia\(/.test(html)],
  ['audio recorder support exists', /MediaRecorder/.test(html)],
  ['speech synthesis fallback exists', /speechSynthesis/.test(html)],
  ['speech recognition capability check exists', /SpeechRecognition/.test(html)],
  ['keyboard focus visibility', /focus-visible/.test(html)],
  ['touch interaction tuning', /touch-action:\s*manipulation/.test(html)],
  ['live call scroll containment', /#liveCall[^}]*overscroll-behavior:\s*contain/s.test(html)],
  ['five bilingual SVG navigation tabs', (nav.match(/data-main-tab=/g) || []).length === 5 && (nav.match(/<svg\b/g) || []).length === 5 && ['Today','আজ','Course','কোর্স','Coach','কোচ','Practice','অনুশীলন','Profile','প্রোফাইল'].every(label => nav.includes(label))],
  ['legacy navigation symbols removed', !['a' + 'b' + 'c', String.fromCodePoint(9679), String.fromCodePoint(8962), String.fromCodePoint(9636)].some(token => nav.includes(token))],
  ['navigation tap targets at least 48px', /\.bottom-nav \.nav-item\{[^}]*min-width:48px;min-height:64px/.test(html)],
  ['navigation tabs map to functional screens', /tabMap=\{today:"home",course:"path",coach:"coach",practice:"studio",profile:"me"\}/.test(html)],
  ['V5.4.0 visible in profile', /Sir English AI · v5\.4\.0/.test(html)],
];
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
assert.ok(checks.every(([, ok]) => ok), 'Mobile/Telegram compatibility source audit failed');
console.log(`\nMOBILE_TELEGRAM_SOURCE_AUDIT_PASS ${checks.length}/${checks.length}`);
