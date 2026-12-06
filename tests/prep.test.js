const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/js/questions.js');
const X = require('../assets/js/prep.js');

test('question bank is well formed', () => {
  assert.ok(P.QUESTIONS.length >= 100);
  const ids = new Set(P.QUESTIONS.map((q) => q.id));
  assert.equal(ids.size, P.QUESTIONS.length);
  P.QUESTIONS.forEach((q) => {
    assert.ok(P.CATS.some((c) => c.id === q.cat), q.q);
    assert.ok(q.q.length > 8 && q.tip.length > 15, q.q);
    if (q.cat === 'role') assert.ok(P.ROLES.some((r) => r.id === q.role), q.q);
  });
  P.ROLES.forEach((r) => assert.ok(P.QUESTIONS.filter((q) => q.role === r.id).length >= 5, r.name));
  assert.ok(P.QUESTIONS.filter((q) => q.cat === 'ask').length >= 10);
});

test('STAR text joins the parts into one story', () => {
  assert.equal(X.starText({ s: 'We were short-staffed', t: 'I had to cover', a: 'I reorganized shifts.', r: 'Wait times dropped 30%' }), 'We were short-staffed. I had to cover. I reorganized shifts. Wait times dropped 30%.');
  assert.equal(X.answerText({ text: 'Free answer' }), 'Free answer');
  assert.equal(X.answerText(undefined), '');
});

test('speaking time at a relaxed pace', () => {
  const t = X.speakTime(Array(140).fill('word').join(' '));
  assert.equal(t.secs, 60);
  assert.equal(t.label, '1 min 00 sec');
  assert.equal(X.speakTime('').label, '');
});

test('STAR hints', () => {
  const tips = X.starCheck({ s: 'x', t: 'y', a: 'The team fixed it', r: '' });
  assert.ok(tips.some((t) => /you did/.test(t)));
  assert.ok(tips.some((t) => /result/i.test(t)));
  assert.deepEqual(X.starCheck({ s: 'At work.', t: 'Fix it.', a: 'I rebuilt the schedule.', r: 'We saved 5 hours a week.' }), []);
});

test('filters by category, role, status and search', () => {
  const state = { answers: { q1: { text: 'hi' } }, starred: ['q2'] };
  assert.equal(X.filterQuestions(P.QUESTIONS, { cat: 'ask' }, state).length, P.QUESTIONS.filter((q) => q.cat === 'ask').length);
  assert.ok(X.filterQuestions(P.QUESTIONS, { cat: 'role', role: 'health' }, state).every((q) => q.role === 'health'));
  assert.deepEqual(X.filterQuestions(P.QUESTIONS, { only: 'starred' }, state).map((q) => q.id), ['q2']);
  assert.deepEqual(X.filterQuestions(P.QUESTIONS, { only: 'answered' }, state).map((q) => q.id), ['q1']);
  assert.ok(X.filterQuestions(P.QUESTIONS, { search: 'deadline' }, state).length >= 2);
});

test('shuffle keeps every card', () => {
  const ids = P.QUESTIONS.map((q) => q.id);
  const s = X.shuffle(ids);
  assert.equal(s.length, ids.length);
  assert.deepEqual([...s].sort(), [...ids].sort());
});

test('markdown export and backup validation', () => {
  const state = { answers: { q14: { s: 'A', t: 'B', a: 'I did C', r: 'Saved 2 hours', confidence: 3 } } };
  const md = X.toMarkdown(P.QUESTIONS, state, P.CATS);
  assert.match(md, /## Behavioral/);
  assert.match(md, /\*\*Action:\*\* I did C/);
  assert.match(md, /nailed it/);
  assert.throws(() => X.validateBackup({ hello: 1 }));
  const v = X.validateBackup({ app: 'interview-prep-cards', answers: { q1: { text: 'x', confidence: 9 }, '<bad>': { text: 'y' } }, starred: ['q1', 5], custom: [{ id: 'cabc', q: 'Mine?', cat: 'nope' }] });
  assert.deepEqual(Object.keys(v.answers), ['q1']);
  assert.equal(v.answers.q1.confidence, 0);
  assert.deepEqual(v.starred, ['q1']);
  assert.equal(v.custom[0].cat, 'behavioral');
});
