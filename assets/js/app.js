/* Interview Prep Cards UI */
'use strict';
(function () {
  const P = window.PREP, X = window.PrepLib;
  const $ = (id) => document.getElementById(id);
  const KEY = 'interview-prep-cards:v1';
  const el = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => { if (v == null || v === false) return; if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v); });
    kids.flat().forEach((k) => k != null && n.append(k));
    return n;
  };
  const catName = (id) => (P.CATS.find((c) => c.id === id) || { name: id }).name;
  const roleName = (id) => (P.ROLES.find((r) => r.id === id) || { name: '' }).name;

  /* ---------- state ---------- */
  let S = { answers: {}, starred: [], custom: [], settings: { timer: 90, shuffle: false } };
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) { /* fresh start */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save (storage is full or blocked).'); } };
  const all = () => P.QUESTIONS.concat(S.custom);
  const byId = (id) => all().find((q) => q.id === id);
  const filter = { cat: 'all', role: 'all', only: 'all', search: '' };
  let order = null; // shuffled id order for the deck, or null
  let practice = { ids: [], i: 0 };

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1900);
  }

  function visible() {
    let list = X.filterQuestions(all(), filter, S);
    if (order) { const pos = new Map(order.map((id, i) => [id, i])); list = list.slice().sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9)); }
    return list;
  }

  /* ---------- deck ---------- */
  function renderChips() {
    const box = $('catChips'); box.textContent = '';
    [{ id: 'all', name: 'All' }].concat(P.CATS).forEach((c) => {
      const n = c.id === 'all' ? all().length : all().filter((q) => q.cat === c.id).length;
      box.append(el('button', { type: 'button', class: 'chip cat', 'aria-pressed': String(filter.cat === c.id), onclick: () => { filter.cat = c.id; renderChips(); renderGrid(); } }, c.name + ' ', el('span', { class: 'hint', text: String(n) })));
    });
  }

  function dots(conf) { return el('span', { class: 'dots', title: ['Not rated', 'Needs work', 'Getting there', 'Nailed it'][conf || 0] }, [1, 2, 3].map((i) => el('i', { class: i <= (conf || 0) ? 'on' : '' }))); }

  function renderGrid() {
    const list = visible();
    const grid = $('grid'); grid.textContent = '';
    if (!list.length) grid.append(el('div', { class: 'emptygrid', text: 'No cards match. Try another category or clear the search.' }));
    list.forEach((q) => {
      const a = S.answers[q.id];
      const has = !!X.answerText(a);
      const starred = S.starred.includes(q.id);
      const card = el('article', { class: 'card qcard', tabindex: '0', role: 'button', 'aria-label': 'Open: ' + q.q, 'data-id': q.id },
        el('div', { class: 'head' }, el('span', { class: 'tag ' + q.cat, text: q.cat === 'role' ? roleName(q.role) || 'Role-specific' : catName(q.cat) }), q.star ? el('span', { class: 'star-badge', text: 'STAR' }) : null, q.custom ? el('span', { class: 'hint', text: 'yours' }) : null),
        el('h3', { text: q.q }),
        el('p', { text: q.tip }),
        el('div', { class: 'foot' }, has ? el('span', { class: 'done', text: '✓ Answered' }) : el('span', { text: 'Not answered yet' }), el('span', { class: 'spacer', style: 'flex:1' }), has ? dots(a.confidence) : null));
      const sb = el('button', { type: 'button', class: 'starbtn', 'aria-pressed': String(starred), 'aria-label': starred ? 'Unstar' : 'Star', title: starred ? 'Unstar' : 'Star for later', text: starred ? '★' : '☆' });
      sb.addEventListener('click', (e) => { e.stopPropagation(); toggleStar(q.id); });
      card.append(sb);
      card.addEventListener('click', () => openEditor(q.id));
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEditor(q.id); } });
      grid.append(card);
    });
    renderProgress();
  }

  function renderProgress() {
    const total = all().length;
    const done = all().filter((q) => X.answerText(S.answers[q.id])).length;
    $('progBar').style.width = (total ? (done / total) * 100 : 0) + '%';
    $('progText').textContent = done + ' of ' + total + ' answered' + (visible().length !== total ? ' · showing ' + visible().length : '');
    $('answeredCount').textContent = done;
  }

  function toggleStar(id) {
    S.starred = S.starred.includes(id) ? S.starred.filter((x) => x !== id) : S.starred.concat(id);
    persist(); renderGrid();
  }

  /* ---------- editor ---------- */
  let editing = null;
  function openEditor(id) {
    const q = byId(id); if (!q) return;
    editing = q;
    const a = S.answers[id] || {};
    $('edTag').className = 'tag ' + q.cat;
    $('edTag').textContent = q.cat === 'role' ? roleName(q.role) || 'Role-specific' : catName(q.cat);
    $('edQ').textContent = q.q;
    $('edTip').textContent = q.tip;
    $('fS').value = a.s || ''; $('fT').value = a.t || ''; $('fA').value = a.a || ''; $('fR').value = a.r || ''; $('fText').value = a.text || '';
    const mode = a.text && !X.starText(a) ? 'free' : (X.starText(a) || q.star) ? 'star' : 'free';
    document.querySelector(`input[name="mode"][value="${mode}"]`).checked = true;
    $('edDelete').hidden = !q.custom;
    applyMode(); updatePreview();
    $('edSaved').textContent = a.updated ? 'Saved ' + new Date(a.updated).toLocaleString() : 'Saves as you type';
    $('editor').showModal();
  }

  function applyMode() {
    const star = document.querySelector('input[name="mode"]:checked').value === 'star';
    $('starFields').hidden = !star; $('freeField').hidden = star;
  }

  function currentDraft() {
    const star = document.querySelector('input[name="mode"]:checked').value === 'star';
    const prev = S.answers[editing.id] || {};
    return star ? { s: $('fS').value, t: $('fT').value, a: $('fA').value, r: $('fR').value, text: '', confidence: prev.confidence || 0 } : { s: '', t: '', a: '', r: '', text: $('fText').value, confidence: prev.confidence || 0 };
  }

  function updatePreview() {
    const d = currentDraft();
    const text = X.answerText(d);
    const t = X.speakTime(text);
    $('edPreview').textContent = text || 'Start typing to see your answer as one story.';
    $('edPreview').className = text ? '' : 'hint';
    $('edTime').textContent = text ? t.words + ' words · about ' + t.label + ' out loud' : '';
    const tips = document.querySelector('input[name="mode"]:checked').value === 'star' ? X.starCheck(d) : (t.secs > 150 ? ['This would take over 2½ minutes to say. Try trimming it.'] : []);
    $('edTips').replaceChildren(...tips.map((x) => el('li', { text: x })));
  }

  let saveT;
  function saveDraft() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      const d = currentDraft();
      if (X.answerText(d)) { d.updated = new Date().toISOString(); S.answers[editing.id] = d; }
      else delete S.answers[editing.id];
      persist();
      $('edSaved').textContent = 'Saved';
      renderGrid(); renderAnswers();
    }, 250);
  }

  /* ---------- practice ---------- */
  let timer = { left: 90, total: 90, running: false, h: null };
  function startPractice(ids, startId) {
    practice.ids = ids.length ? ids : visible().map((q) => q.id);
    if (S.settings.shuffle) practice.ids = X.shuffle(practice.ids);
    practice.i = Math.max(0, startId ? practice.ids.indexOf(startId) : 0);
    showView('practice');
    renderPractice();
  }

  function renderPractice() {
    if (!practice.ids.length) practice.ids = visible().map((q) => q.id);
    const q = byId(practice.ids[practice.i]);
    if (!q) return;
    $('pCounter').textContent = 'Card ' + (practice.i + 1) + ' of ' + practice.ids.length;
    $('pTag').className = 'tag ' + q.cat;
    $('pTag').textContent = q.cat === 'role' ? roleName(q.role) || 'Role-specific' : catName(q.cat);
    $('pStar').hidden = !q.star;
    $('pQuestion').textContent = q.q;
    $('pTip').textContent = q.tip;
    const a = S.answers[q.id];
    const text = X.answerText(a);
    $('reveal').open = false;
    $('pAnswer').textContent = text || 'No answer saved yet. Use “Edit answer” to write one, or practice it out loud anyway.';
    document.querySelectorAll('.rate .btn').forEach((b) => b.setAttribute('aria-pressed', String(!!a && a.confidence === Number(b.dataset.rate))));
    $('pPrev').disabled = practice.i === 0;
    $('pNext').textContent = practice.i === practice.ids.length - 1 ? 'Start over ↺' : 'Next →';
    resetTimer();
  }

  function fmt(s) { const neg = s < 0; s = Math.abs(s); return (neg ? '+' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function drawTimer() {
    $('timeLeft').textContent = fmt(timer.left);
    const frac = Math.max(0, timer.left) / timer.total;
    $('ring').style.strokeDashoffset = String(326.7 * (1 - frac));
    const box = document.querySelector('.timer');
    box.classList.toggle('low', timer.left <= 15 && timer.left > 0);
    box.classList.toggle('over', timer.left <= 0);
    $('tStart').textContent = timer.running ? 'Pause' : timer.left < timer.total ? 'Resume' : 'Start timer';
  }
  function resetTimer() {
    clearInterval(timer.h);
    timer.total = Number(S.settings.timer) || 90; timer.left = timer.total; timer.running = false;
    drawTimer();
  }
  function toggleTimer() {
    if (timer.running) { clearInterval(timer.h); timer.running = false; }
    else {
      timer.running = true;
      timer.h = setInterval(() => {
        timer.left -= 1;
        if (timer.left === 0) toast('Time! Wrap up with your result.');
        if (timer.left < -599) { clearInterval(timer.h); timer.running = false; }
        drawTimer();
      }, 1000);
    }
    drawTimer();
  }
  function step(d) {
    if (d > 0 && practice.i === practice.ids.length - 1) { practice.i = 0; if (S.settings.shuffle) practice.ids = X.shuffle(practice.ids); }
    else practice.i = Math.min(practice.ids.length - 1, Math.max(0, practice.i + d));
    renderPractice();
  }
  function rate(n) {
    const id = practice.ids[practice.i];
    const a = S.answers[id] || { s: '', t: '', a: '', r: '', text: '' };
    a.confidence = n; a.practiced = new Date().toISOString();
    S.answers[id] = a;
    persist(); renderGrid(); renderAnswers();
    setTimeout(() => step(1), 250);
  }

  /* ---------- answers ---------- */
  function renderAnswers() {
    const list = all().filter((q) => X.answerText(S.answers[q.id]));
    const box = $('answerList'); box.textContent = '';
    const totalSecs = list.reduce((s, q) => s + X.speakTime(X.answerText(S.answers[q.id])).secs, 0);
    $('ansSummary').textContent = list.length ? list.length + ' answer' + (list.length === 1 ? '' : 's') + ' saved · about ' + Math.round(totalSecs / 60) + ' min to say them all' : 'No answers yet';
    if (!list.length) box.append(el('div', { class: 'card emptygrid', text: 'Open any card in the deck to write an answer. They will show up here.' }));
    list.forEach((q) => {
      const a = S.answers[q.id];
      const t = X.speakTime(X.answerText(a));
      box.append(el('article', { class: 'card ans' },
        el('span', { class: 'tag ' + q.cat, text: q.cat === 'role' ? roleName(q.role) || 'Role-specific' : catName(q.cat) }),
        el('h3', { text: q.q }),
        el('p', { text: X.answerText(a) }),
        el('div', { class: 'meta' }, el('span', { text: t.words + ' words · ' + t.label }), dots(a.confidence),
          el('button', { type: 'button', class: 'btn sm', text: 'Edit', onclick: () => openEditor(q.id) }),
          el('button', { type: 'button', class: 'btn sm', text: 'Practice', onclick: () => startPractice(list.map((x) => x.id), q.id) }))));
    });
    renderPrint();
  }

  function renderPrint() {
    const list = all().filter((q) => X.answerText(S.answers[q.id]));
    const src = list.length ? list : visible();
    $('printArea').replaceChildren(el('h1', { text: list.length ? 'My interview answers' : 'Interview practice questions' }),
      el('small', { text: 'Interview Prep Cards · bigo47025.github.io/interview-prep-cards' }),
      ...src.map((q) => el('div', { class: 'pq' }, el('small', { text: catName(q.cat) + (q.role ? ' · ' + roleName(q.role) : '') }), el('h3', { text: q.q }), el('p', { text: X.answerText(S.answers[q.id]) || q.tip }))));
  }

  function download(name, text, type) {
    const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------- views ---------- */
  function showView(name) {
    ['deck', 'practice', 'answers'].forEach((v) => {
      $('view-' + v).hidden = v !== name;
      $('tab-' + v).setAttribute('aria-selected', String(v === name));
    });
    if (name !== 'practice') { clearInterval(timer.h); timer.running = false; }
    if (name === 'practice' && !practice.ids.length) startPractice(visible().map((q) => q.id));
    window.scrollTo(0, 0);
  }

  /* ---------- wiring ---------- */
  $('roleSel').append(el('option', { value: 'all', text: 'All roles' }), ...P.ROLES.map((r) => el('option', { value: r.id, text: r.name })));
  $('addCat').append(...P.CATS.filter((c) => c.id !== 'role').map((c) => el('option', { value: c.id, text: c.name })));
  $('roleSel').addEventListener('change', () => { filter.role = $('roleSel').value; if (filter.role !== 'all' && filter.cat !== 'role' && filter.cat !== 'all') filter.cat = 'all'; renderChips(); renderGrid(); });
  $('onlySel').addEventListener('change', () => { filter.only = $('onlySel').value; renderGrid(); });
  let st; $('search').addEventListener('input', () => { clearTimeout(st); st = setTimeout(() => { filter.search = $('search').value; renderGrid(); }, 150); });
  $('shuffleBtn').addEventListener('click', () => { order = X.shuffle(all().map((q) => q.id)); renderGrid(); toast('Deck shuffled'); });
  $('practiceBtn').addEventListener('click', () => { const ids = visible().map((q) => q.id); if (!ids.length) return toast('No cards to practice with these filters.'); startPractice(ids); });
  ['deck', 'practice', 'answers'].forEach((v) => $('tab-' + v).addEventListener('click', () => showView(v)));
  document.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener('change', () => { applyMode(); updatePreview(); saveDraft(); }));
  ['fS', 'fT', 'fA', 'fR', 'fText'].forEach((id) => $(id).addEventListener('input', () => { updatePreview(); saveDraft(); }));
  $('editor').addEventListener('close', () => { if (!$('view-practice').hidden) renderPractice(); });
  $('edPractice').addEventListener('click', () => { const id = editing.id; $('editor').close(); startPractice(visible().map((q) => q.id).includes(id) ? visible().map((q) => q.id) : [id], id); });
  $('edDelete').addEventListener('click', () => {
    if (!confirm('Delete this question and its answer?')) return;
    S.custom = S.custom.filter((q) => q.id !== editing.id); delete S.answers[editing.id]; S.starred = S.starred.filter((x) => x !== editing.id);
    persist(); $('editor').close(); renderChips(); renderGrid(); renderAnswers();
  });
  $('addBtn').addEventListener('click', () => { $('addQ').value = ''; $('addDlg').showModal(); $('addQ').focus(); });
  $('addDlg').addEventListener('close', () => {
    if ($('addDlg').returnValue !== 'ok' || !$('addQ').value.trim()) return;
    const q = { id: 'c' + Date.now().toString(36), cat: $('addCat').value, role: '', q: $('addQ').value.trim().slice(0, 300), tip: 'Your own question.', star: $('addStar').checked, custom: true };
    S.custom.push(q); persist(); renderChips(); renderGrid(); toast('Card added'); openEditor(q.id);
  });
  $('timerLen').value = String(S.settings.timer || 90);
  $('timerLen').addEventListener('change', () => { S.settings.timer = Number($('timerLen').value); persist(); resetTimer(); });
  $('pShuffle').checked = !!S.settings.shuffle;
  $('pShuffle').addEventListener('change', () => { S.settings.shuffle = $('pShuffle').checked; persist(); if (S.settings.shuffle) { practice.ids = X.shuffle(practice.ids); practice.i = 0; renderPractice(); } });
  $('tStart').addEventListener('click', toggleTimer);
  $('tReset').addEventListener('click', resetTimer);
  $('pPrev').addEventListener('click', () => step(-1));
  $('pNext').addEventListener('click', () => step(1));
  $('pEdit').addEventListener('click', () => openEditor(practice.ids[practice.i]));
  document.querySelectorAll('.rate .btn').forEach((b) => b.addEventListener('click', () => rate(Number(b.dataset.rate))));
  document.addEventListener('keydown', (e) => {
    if ($('view-practice').hidden || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === ' ') { e.preventDefault(); toggleTimer(); }
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key.toLowerCase() === 'a') $('reveal').open = !$('reveal').open;
  });
  $('dlMd').addEventListener('click', () => download('interview-answers.md', X.toMarkdown(all(), S, P.CATS), 'text/markdown'));
  $('dlJson').addEventListener('click', () => download('interview-prep-backup.json', JSON.stringify({ app: 'interview-prep-cards', version: 1, exported: new Date().toISOString(), answers: S.answers, starred: S.starred, custom: S.custom }, null, 2), 'application/json'));
  $('restore').addEventListener('change', async () => {
    const f = $('restore').files[0]; if (!f) return;
    try {
      const data = X.validateBackup(JSON.parse(await f.text()));
      if (!confirm('Replace your current answers with this backup (' + Object.keys(data.answers).length + ' answers)?')) return;
      Object.assign(S, data); persist(); renderChips(); renderGrid(); renderAnswers(); toast('Backup restored');
    } catch (e) { toast(e.message || 'Could not read that file.'); }
    $('restore').value = '';
  });
  $('printBtn').addEventListener('click', () => { renderPrint(); window.print(); });
  $('clearAll').addEventListener('click', () => {
    if (!Object.keys(S.answers).length || !confirm('Delete all saved answers? This cannot be undone.')) return;
    S.answers = {}; persist(); renderGrid(); renderAnswers(); toast('All answers cleared');
  });

  renderChips(); renderGrid(); renderAnswers(); resetTimer();
  document.documentElement.dataset.ready = '1';
})();
