#!/usr/bin/env node
/** Read-only production smoke test for SIR ENGLISH AI.
 * Creates one temporary anonymous session, then performs GET-only checks.
 * It does not modify an existing learner's profile, lessons, quizzes or vocabulary.
 */
const BASE = (process.env.SIR_ENGLISH_URL || 'https://sir-english-boto8.somadhan-hub.workers.dev').replace(/\/$/, '');
const checks = [];
function record(name, ok, detail='') { checks.push({name, ok, detail}); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`); }
async function request(path, {method='GET', session, body, origin}={}) {
  const headers = {};
  if (session) headers['X-Session'] = session;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (origin) headers.Origin = origin;
  const res = await fetch(`${BASE}${path}`, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
  let data = null;
  const raw = await res.text();
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw.slice(0,160); }
  return {res, data};
}
try {
  const h = await request('/api/health');
  record('Health endpoint', h.res.ok && h.data?.ok === true, `HTTP ${h.res.status}; storage=${h.data?.storage || 'unknown'}; Groq configured=${Boolean(h.data?.groq)}`);
  if (!h.res.ok) throw new Error('Health endpoint unavailable; stopping authenticated checks.');

  const s = await request('/api/session', {method:'POST', body:{}});
  const token = s.data?.session;
  record('Anonymous test session', s.res.ok && typeof token === 'string' && token.length > 20, `HTTP ${s.res.status}`);
  if (!token) throw new Error('Could not create test session; stopping.');

  const authFail = await request('/api/user/load');
  record('Protected route rejects missing session', authFail.res.status === 401, `HTTP ${authFail.res.status}`);

  const endpoints = [
    ['/api/user/load', d => d && typeof d === 'object'],
    ['/api/pro/overview', d => d?.courses && ['communication','networking','industry'].every(k => Array.isArray(d.courses[k]?.modules) && d.courses[k].modules.length === 12)],
    ['/api/pro/adaptive', d => d?.adaptive && typeof d.adaptive === 'object'],
    ['/api/placement', d => Array.isArray(d?.questions) && d.questions.length > 0],
    ['/api/plan', d => d?.plan && typeof d.plan === 'object'],
    ['/api/mistakes', d => Array.isArray(d?.items)],
    ['/api/vocab', d => Array.isArray(d?.items)],
    ['/api/portfolio', d => Array.isArray(d?.items)],
    ['/api/capstone', d => d && typeof d === 'object'],
    ['/api/pro/voice', d => d && typeof d === 'object'],
  ];
  for (const [path, validate] of endpoints) {
    try { const r = await request(path,{session:token}); record(path, r.res.ok && validate(r.data), `HTTP ${r.res.status}`); }
    catch (e) { record(path,false,e.message); }
  }

  for (const course of ['communication','networking','industry']) {
    try {
      const r = await request(`/api/pro/module?course=${course}&module=1`,{session:token});
      record(`Module 1 payload: ${course}`, r.res.ok && r.data && typeof r.data === 'object', `HTTP ${r.res.status}`);
    } catch(e) { record(`Module 1 payload: ${course}`,false,e.message); }
  }

  const cors = await request('/api/health',{origin:BASE});
  record('CORS allows configured app origin', cors.res.headers.get('access-control-allow-origin') === BASE, `HTTP ${cors.res.status}`);
} catch (e) {
  console.error(`\nSTOPPED: ${e.message}`);
}
const passed = checks.filter(x=>x.ok).length;
console.log(`\nRESULT: ${passed}/${checks.length} passed`);
console.log('Note: This test creates one anonymous test user/session in KV. All remaining checks are GET-only.');
if (passed !== checks.length) process.exitCode = 1;
