#!/usr/bin/env node
/** Offline structural audit for the Sir English AI KV backend + full curriculum. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const curriculum = JSON.parse(read('academy_curriculum.json'));
const backend = read('index.js');
const failures = [];
const stats = { courses: 0, modules: 0, weeks: 0, lessons: 0, questions: 0 };

for (const [course, modules] of Object.entries(curriculum.CONTENT || {})) {
  stats.courses++;
  for (const [moduleNo, weeks] of Object.entries(modules || {})) {
    stats.modules++;
    for (let weekNo = 1; weekNo <= 4; weekNo++) {
      const week = weeks?.[String(weekNo)];
      if (!week) { failures.push(`${course}/${moduleNo}: missing week ${weekNo}`); continue; }
      stats.weeks++;
      const lessons = Array.isArray(week.lessons) ? week.lessons : [];
      const quiz = Array.isArray(week.quiz) ? week.quiz : [];
      stats.lessons += lessons.length;
      stats.questions += quiz.length;
      if (lessons.length !== 2) failures.push(`${course}/${moduleNo}/week${weekNo}: expected 2 lessons, found ${lessons.length}`);
      if (quiz.length !== 5) failures.push(`${course}/${moduleNo}/week${weekNo}: expected 5 quiz questions, found ${quiz.length}`);
      quiz.forEach((q, i) => {
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.options || []).length) {
          failures.push(`${course}/${moduleNo}/week${weekNo}/question${i + 1}: invalid answer index`);
        }
      });
    }
  }
}

if (stats.courses !== 3) failures.push(`expected 3 courses, found ${stats.courses}`);
if (stats.modules !== 36) failures.push(`expected 36 modules, found ${stats.modules}`);
if (stats.weeks !== 144) failures.push(`expected 144 weeks, found ${stats.weeks}`);
if (stats.lessons !== 288) failures.push(`expected 288 lessons, found ${stats.lessons}`);
if (stats.questions !== 720) failures.push(`expected 720 quiz questions, found ${stats.questions}`);

const requiredGuards = [
  ['server-side week gate helper', /function isWeekUnlocked\s*\(/],
  ['lesson route enforces week gate', /isWeekUnlocked\(prog,\s*modNum,\s*week\).*?Pass the previous week's quiz/s],
  ['quiz route enforces week gate', /isWeekUnlocked\(prog,\s*modNum,\s*week\).*?Pass the previous week's quiz/s],
  ['quiz option indexes are range-checked', /a\s*<\s*0\s*\|\|\s*a\s*>=\s*\(qDef\[i\]\.options\s*\|\|\s*\[\]\)\.length/],
  ['empty quizzes fail closed', /qDef\.length\s*===\s*0.*?503/s],
  ['user payload must be plain object', /if \(!isPlainObject\(body\)\).*?400/s],
  ['user data must be plain object', /!isPlainObject\(body\.data\).*?400/s],
  ['user data size capped at 16 KB', /USER_DATA_MAX_BYTES\s*=\s*16\s*\*\s*1024/],
  ['CEFR values are allowlisted', /CEFR_LEVELS\.has\(body\.cefr\)/],
  ['study minutes are finite and bounded', /!Number\.isFinite\(body\.minutes\).*?1000000/s],
];
for (const [label, pattern] of requiredGuards) if (!pattern.test(backend)) failures.push(`missing backend guard: ${label}`);

console.log('SIR ENGLISH AI — OFFLINE BACKEND INTEGRITY AUDIT');
console.log(`Courses: ${stats.courses} | Modules: ${stats.modules} | Weeks: ${stats.weeks}`);
console.log(`Lessons: ${stats.lessons} | Quiz questions: ${stats.questions}`);
console.log(`Backend progression guards: ${requiredGuards.length}`);
if (failures.length) {
  console.error(`FAIL: ${failures.length} issue(s)`);
  failures.forEach((item) => console.error(` - ${item}`));
  process.exitCode = 1;
} else {
  console.log('PASS: curriculum totals, answer indexes, and server-side progression guards are valid.');
}
