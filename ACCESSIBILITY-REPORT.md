# SIR ENGLISH AI V5.3.1 — Accessibility Report

**Audit Script:** `accessibility-audit.mjs` (`npm run test:a11y`)  
**Result:** `ACCESSIBILITY_AUDIT_PASS 31/31` (source-level static audit)

## Issues Discovered in V5.3.0 & Fixed in V5.3.1

| Area | Issue Found | Fix Applied |
| --- | --- | --- |
| HTML Validity | 3 `<style>` blocks were placed after `</body></html>` | Moved cleanly inside `<head>` before `</head>` |
| Typography | `Source Serif 4` and `Noto Serif Bengali` were referenced in CSS but not loaded in Google Fonts `<link>` | Added `Source Serif 4`, `Noto Serif Bengali`, and `Noto Sans Bengali` to `<link>` + `line-height: 1.75` for Bengali |
| Landmarks | Missing skip link and main landmark target | Added `.skip-link` to `#mainContent` with `tabindex="-1"` |
| Form Labels | 14 static form controls (`chatInput`, `anInput`, `anFile`, `vpCourse`, `vpLevel`, `vpScenario`, `vpText`, `cpCompany`, `cpIndustry`, `pfTitle`, `pfContent`, `exMockInput`, `seLanguage`, `seTheme`) lacked `aria-label` | Added descriptive `aria-label` attributes to all 14 controls |
| Buttons | 2 hidden compatibility buttons (`navVocab`, `navMoreBtn`) and `#modalClose` lacked accessible names | Added `aria-label` to all three |
| Dialogs & Keyboard | `#modal` lacked `role="dialog"`, `aria-modal`, `aria-labelledby`; no `Escape` close, no focus trap, no focus return | Added full dialog ARIA attributes, global `Escape` + `Tab`/`Shift+Tab` focus trap, and `lastFocusedEl` restoration |
| Navigation State | Active screen/tab buttons did not update `aria-current="page"` | Updated `showScreen()` and five-tab controller to manage `aria-current="page"` and `aria-hidden` |
| Color Contrast (Light Theme) | `#acSummary`, `#accSentence` hardcoded `color:#fff`; `#acAdaptive` hardcoded `#94a3b8`; mock prompt & Academy quiz labels hardcoded `#cbd5e1`; Live Call `.fix`/`.bn`/`.err` hardcoded pastel dark-mode colors on light background | Replaced with theme-aware CSS variables and high-contrast light/dark overrides (`#12643F`, `#4C1D95`, `#991B1B`, `#3730A3`) |
| Coach Maya Captions | No speaker prefix, no `role="log"`, no `aria-modal`, Mute button lacked `aria-pressed` | Added `CALL_SPEAKER` prefix labels, `role="log" aria-live="polite" aria-relevant="additions"`, `aria-modal="true"`, `aria-labelledby="lcTitle"`, and `aria-pressed` state updates |
| Live Announcements | `#toast` lacked `aria-live` and `aria-atomic` | Added `aria-live="polite" aria-atomic="true"` |

## Testing Scope Note
This report reflects **automated source-level checks only** (`accessibility-audit.mjs` + `mobile-telegram-compat-audit.mjs`). Automated checks cannot replace physical screen reader testing (Android TalkBack, NVDA, VoiceOver) or visual verification under dynamic OS font scaling. See `REAL-DEVICE-TESTING-GUIDE.md` for manual verification steps.
