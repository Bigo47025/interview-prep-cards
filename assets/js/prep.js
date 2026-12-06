/* Interview Prep Cards: pure helpers (answers, timing, export, import). */
(function (root) {
  'use strict';
  const WPM = 140; // typical relaxed speaking pace

  const words = (s) => (String(s || '').trim().match(/\S+/g) || []).length;

  function starText(a) {
    if (!a) return '';
    const parts = [a.s, a.t, a.a, a.r].map((x) => String(x || '').trim()).filter(Boolean);
    return parts.map((p) => (/[.!?]$/.test(p) ? p : p + '.')).join(' ');
  }

  function answerText(a) {
    if (!a) return '';
    const star = starText(a);
    return star || String(a.text || '').trim();
  }

  function speakTime(text) {
    const n = words(text);
    const secs = Math.round((n / WPM) * 60);
    return { words: n, secs, label: n ? (secs < 60 ? secs + ' sec' : Math.floor(secs / 60) + ' min ' + String(secs % 60).padStart(2, '0') + ' sec') : '' };
  }

  function starCheck(a) {
    // gentle hints, not grades
    const tips = [];
    if (!a) return tips;
    if (a.s && words(a.s) > 60) tips.push('Situation is long. One or two sentences of context is usually enough.');
    if (a.a && !/\b(I|my|me)\b/.test(a.a)) tips.push('Say what you did (“I…”), not only what the team did.');
    if (a.r && !/\d|percent|%|faster|saved|increased|reduced|improved|grew|cut|won|on time/i.test(a.r)) tips.push('Results land better with a number or a clear outcome.');
    if ((a.s || a.t || a.a) && !a.r) tips.push('Add the result: what changed because of what you did?');
    const total = words(starText(a));
    if (total > 330) tips.push('This would take over two minutes to say. Try trimming the situation.');
    return tips;
  }

  function shuffle(list, rand) {
    const r = rand || Math.random;
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function filterQuestions(qs, f, state) {
    const term = String(f.search || '').trim().toLowerCase();
    return qs.filter((q) => {
      if (f.cat && f.cat !== 'all' && q.cat !== f.cat) return false;
      if (f.role && f.role !== 'all' && q.cat === 'role' && q.role !== f.role) return false;
      if (f.role && f.role !== 'all' && f.cat === 'role' && q.role !== f.role) return false;
      if (f.only === 'starred' && !(state.starred || []).includes(q.id)) return false;
      if (f.only === 'unanswered' && answerText((state.answers || {})[q.id])) return false;
      if (f.only === 'answered' && !answerText((state.answers || {})[q.id])) return false;
      if (term && !(q.q + ' ' + q.tip).toLowerCase().includes(term)) return false;
      return true;
    });
  }

  function toMarkdown(qs, state, cats) {
    const answers = state.answers || {};
    const name = (id) => (cats.find((c) => c.id === id) || { name: id }).name;
    const lines = ['# My interview answers', '', '_Exported ' + new Date().toISOString().slice(0, 10) + ' from Interview Prep Cards._', ''];
    let cur = '';
    qs.filter((q) => answerText(answers[q.id])).forEach((q) => {
      if (q.cat !== cur) { cur = q.cat; lines.push('## ' + name(cur), ''); }
      const a = answers[q.id];
      lines.push('### ' + q.q, '');
      if (starText(a)) {
        [['Situation', a.s], ['Task', a.t], ['Action', a.a], ['Result', a.r]].forEach(([k, v]) => { if (String(v || '').trim()) lines.push('**' + k + ':** ' + String(v).trim(), ''); });
      } else lines.push(String(a.text).trim(), '');
      if (a.confidence) lines.push('_Confidence: ' + ['', 'needs work', 'getting there', 'nailed it'][a.confidence] + '_', '');
    });
    if (lines.length === 4) lines.push('No answers yet.');
    return lines.join('\n');
  }

  function validateBackup(obj) {
    if (!obj || typeof obj !== 'object' || obj.app !== 'interview-prep-cards') throw new Error('This file is not an Interview Prep Cards backup.');
    const out = { answers: {}, starred: [], custom: [] };
    const str = (v, n) => String(v == null ? '' : v).slice(0, n);
    Object.entries(obj.answers || {}).forEach(([id, a]) => {
      if (!/^[a-z0-9_-]{1,40}$/i.test(id) || !a || typeof a !== 'object') return;
      out.answers[id] = { s: str(a.s, 4000), t: str(a.t, 4000), a: str(a.a, 4000), r: str(a.r, 4000), text: str(a.text, 8000), confidence: [0, 1, 2, 3].includes(a.confidence) ? a.confidence : 0, updated: str(a.updated, 30) };
    });
    (obj.starred || []).forEach((id) => { if (typeof id === 'string' && id.length < 41) out.starred.push(id); });
    (obj.custom || []).forEach((q) => {
      if (q && typeof q.q === 'string' && /^c[a-z0-9]+$/i.test(q.id || '')) out.custom.push({ id: q.id, cat: ['openers', 'behavioral', 'situational', 'role', 'ask'].includes(q.cat) ? q.cat : 'behavioral', role: '', q: str(q.q, 300), tip: str(q.tip || 'Your own question.', 300), star: !!q.star, custom: true });
    });
    return out;
  }

  const api = { WPM, words, starText, answerText, speakTime, starCheck, shuffle, filterQuestions, toMarkdown, validateBackup };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PrepLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
