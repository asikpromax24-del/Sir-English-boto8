import fs from "node:fs";

const html = fs.readFileSync("app.html", "utf8");
const checks = [];
const check = (name, ok, detail = "") => checks.push({ name, ok: Boolean(ok), detail });

// Strip scripts and styles for static DOM inspection
const dom = html
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");

// 1. Document validity & structure
const htmlCloseIdx = html.lastIndexOf("</html>");
const trailingStyles = htmlCloseIdx >= 0 ? /<style\b/i.test(html.slice(htmlCloseIdx)) : true;
check("No <style> blocks placed after </html>", !trailingStyles);
check("Document has lang attribute", /<html[^>]+lang=["'](bn|en)["']/i.test(html));
check("Document has viewport-fit=cover", /viewport-fit=cover/i.test(html));

// 2. Duplicate static IDs
const ids = [...dom.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]);
const seen = new Set();
const dups = [];
for (const id of ids) {
  if (seen.has(id)) dups.push(id);
  seen.add(id);
}
check("No duplicate static DOM IDs", dups.length === 0, dups.join(", "));

// 3. Skip link & landmarks
check("Skip to main content link present", /class="skip-link"[^>]*href="#mainContent"/.test(dom));
check("Main landmark has id=mainContent and tabindex=-1", /<main[^>]+id="mainContent"[^>]+tabindex="-1"/.test(dom));
check("Single <header>, <nav>, <main> landmarks", (dom.match(/<header\b/gi) || []).length === 1 && (dom.match(/<nav\b/gi) || []).length === 1 && (dom.match(/<main\b/gi) || []).length === 1);

// 4. Bengali & English typography
check("Google Fonts loads Source Serif 4 and Noto Serif Bengali", /Source\+Serif\+4/.test(html) && /Noto\+Serif\+Bengali/.test(html));
check("Bengali fallback stack includes Hind Siliguri and Noto Sans Bengali", /Hind Siliguri.*Noto Sans Bengali/s.test(html));
check("Bengali line-height >= 1.65 prevents clipping", /\.bn[^{]*\{[^}]*line-height:\s*1\.75/s.test(html));
check("Horizontal overflow guarded on html/body", /html,\s*body\s*\{\s*overflow-x:\s*hidden/i.test(html));

// 5. Accessible names for form controls and buttons
const controls = [...dom.matchAll(/<(input|select|textarea)\b[^>]*>/gi)].map((m) => m[0]);
const unlabeledControls = controls.filter((tag) => {
  if (/aria-label\s*=/.test(tag) || /aria-labelledby\s*=/.test(tag)) return false;
  const idMatch = tag.match(/\bid\s*=\s*["']([^"']+)["']/);
  if (idMatch && new RegExp(`<label[^>]+for=["']${idMatch[1]}["']`).test(dom)) return false;
  return true;
});
check("All static form controls have accessible names", unlabeledControls.length === 0, `${unlabeledControls.length} unlabeled`);

const buttons = [...dom.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)];
const unnamedButtons = buttons.filter(([, attrs, inner]) => {
  const txt = inner.replace(/<[^>]+>/g, "").trim();
  return !txt && !/aria-label\s*=/.test(attrs) && !/title\s*=/.test(attrs);
});
check("All static buttons have visible text or aria-label", unnamedButtons.length === 0, `${unnamedButtons.length} unnamed`);

// 6. Image alternative text
const imgs = [...dom.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
const missingAlt = imgs.filter((im) => !/\balt\s*=/.test(im));
check("All static <img> tags have alt attribute", missingAlt.length === 0, `${missingAlt.length} missing`);

// 7. Dialog & keyboard navigation
check("Primary modal has role=dialog, aria-modal, aria-labelledby", /id="modal"[^>]*role="dialog"[^>]*aria-modal="true"[^>]*aria-labelledby="modalTitle"/.test(dom));
check("Modal close button has aria-label", /id="modalClose"[^>]*aria-label="Close dialog"/.test(dom));
check("Keyboard Escape handler closes modal or live call", /e\.key\s*===\s*"Escape"/.test(html) && /endCall\(\)/.test(html) && /closeModal\(\)/.test(html));
check("Keyboard Tab focus trap wired for dialogs", /e\.key\s*===\s*"Tab"/.test(html) && /getFocusable/.test(html));
check("Focus restored to trigger element on closeModal/endCall", /lastFocusedEl\.focus/.test(html));
check("High-contrast :focus-visible outline defined", /:focus-visible\s*\{[^}]*outline:\s*3px solid/.test(html));

// 8. Live announcements & navigation current state
check("Toast region has role=status, aria-live=polite, aria-atomic=true", /id="toast"[^>]*role="status"[^>]*aria-live="polite"[^>]*aria-atomic="true"/.test(dom));
check("Navigation updates aria-current=page", /setAttribute\(["']aria-current["'],\s*["']page["']\)/.test(html));

// 9. Coach Maya live call captions
check("Live call dialog has aria-modal and aria-labelledby", /el\.setAttribute\("aria-modal",\s*"true"\)/.test(html) && /el\.setAttribute\("aria-labelledby",\s*"lcTitle"\)/.test(html));
check("Live call caption log uses role=log and aria-live=polite", /class="lc-log"\s+role="log"\s+aria-live="polite"/.test(html));
check("Coach Maya captions identify speaker (Maya/You/Correction/বাংলা/Notice)", /CALL_SPEAKER/.test(html) && /lc-speaker/.test(html));
check("Mute button updates aria-pressed state", /aria-pressed/.test(html) && /btn\.setAttribute\("aria-pressed",\s*String\(me\.muted\)\)/.test(html));

// 10. Light-theme contrast safety (no white text on light static headings)
check("#acSummary uses theme variable instead of hardcoded #fff", !/color:#fff[^>]*id="acSummary"/.test(html));
check("#accSentence uses theme variable instead of hardcoded #fff", !/color:#fff[^>]*id="accSentence"/.test(html));
check("Academy quiz labels do not hardcode #cbd5e1", !/color:#cbd5e1;margin:2px 0/.test(html));
check("Live call caption .fix/.bn/.err have light-theme overrides", /#liveCall \.lc-log \.fix\s*\{\s*color:\s*#12643F/s.test(html) && /#liveCall \.lc-log \.bn\s*\{\s*color:\s*#4C1D95/s.test(html) && /#liveCall \.lc-log \.err\s*\{\s*color:\s*#991B1B/s.test(html));
check("Reduced motion media query present", /prefers-reduced-motion:\s*reduce/i.test(html));

let failed = 0;
for (const c of checks) {
  console.log(`${c.ok ? "PASS" : "FAIL"} ${c.name}${c.detail && !c.ok ? ` (${c.detail})` : ""}`);
  if (!c.ok) failed++;
}
console.log(`\nACCESSIBILITY_AUDIT_${failed === 0 ? "PASS" : "FAIL"} ${checks.length - failed}/${checks.length}`);
if (failed > 0) process.exit(1);
