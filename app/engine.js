/* Engine: routing, the nine-step loop, MCQ feedback, mistake notebook. Content lives in data*.js and registers into GT. */
const GT = { chapters: [], lessons: {} };
const STEPS = ['Select', 'Decode', 'Build', 'Return', 'Proof', 'Branch', 'Rebuild', 'Apply', 'Connect'];
const STEP_LONG = [
  'Select the theorem', 'Decode the language', 'Build the concepts', 'Return to the theorem', 'Understand the proof',
  'Branch when stuck', 'Reconstruct the proof', 'Apply the theorem', 'Connect with reality'
];
const STEP_COACH = [
  'First, the target. Read it slowly and find what is assumed and what is claimed.',
  'Every word here is doing work. Tap a card to check your guess.',
  'Now small examples. One idea at a time, and a counterexample whenever we can.',
  'Back to the theorem. Now it should read like plain speech.',
  'Here is the proof, cut into steps. Notice which assumption each step uses.',
  'Stuck on a piece? These side trips teach the missing tool. Then we return to the exact spot.',
  'Close the book. Can you rebuild the proof from its logic, not from memory?',
  'Use it on a real game. Predict before you check.',
  'Where does this show up outside the page? Numbers, code, markets.'
];

const S = { prog: {}, wrong: {}, slips: [], view: 'home', ch: null, step: 1, back: null };
const $app = () => document.getElementById('app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');

/* ---------- persistence ---------- */
const KEY = 'gt-loop-v1';
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ prog: S.prog, wrong: S.wrong, slips: S.slips.slice(-80) })); } catch (e) { /* storage may be missing */ }
}
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) { S.prog = d.prog || {}; S.wrong = d.wrong || {}; S.slips = d.slips || []; } } catch (e) { /* ignore */ }
}
function snap() { return { prog: S.prog, wrong: S.wrong, slips: S.slips.slice(-80), hash: location.hash }; }

/* ---------- helpers ---------- */
const mkQ = (t, ok, ...bad) => ({ t, ok: { x: ok[0], why: ok[1] }, bad: bad.map(b => ({ x: b[0], why: b[1] })), pat: null });
function rng(seed) { let h = 2166136261; for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
function shuffled(arr, seed) { const r = rng(seed), a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
const pad = n => String(n).padStart(2, '0');
const chById = id => GT.chapters.find(c => c.id === id);

/* tasks of a step: every Q and every widget must be solved */
function tasks(ch, step) {
  const L = GT.lessons[ch]; if (!L) return [];
  const out = [];
  const addQ = (q, tag) => q && out.push({ kind: 'q', q, tag });
  if (step === 1) { addQ(L.theorem.q, 'sel'); }
  if (step === 2) { (L.termQs || []).forEach((q, i) => addQ(q, 'dec' + i)); }
  if (step === 3) { (L.concepts || []).forEach((c, i) => { if (c.widget) out.push({ kind: 'w', spec: c.widget, tag: 'cw' + i }); addQ(c.q, 'con' + i); }); }
  if (step === 4) { addQ(L.ret && L.ret.q, 'ret'); (L.ret && L.ret.more || []).forEach((q, i) => addQ(q, 'ret' + (i + 1))); }
  if (step === 5) { (L.proof.qs || []).forEach((q, i) => addQ(q, 'prf' + i)); }
  if (step === 6) { (L.branches || []).forEach((b, i) => addQ(b.q, 'br' + i)); }
  if (step === 7) { (L.recon || []).forEach((q, i) => addQ(q, 'rec' + i)); }
  if (step === 8) { (L.apply || []).forEach((a, i) => a.type ? out.push({ kind: 'w', spec: a, tag: 'ap' + i }) : addQ(a.q, 'ap' + i)); }
  if (step === 9) { (L.reality || []).forEach((r, i) => addQ(r.q, 'rw' + i)); }
  out.forEach(t => t.key = ch + ':' + step + ':' + t.tag);
  return out;
}
function stepDone(ch, step) { const t = tasks(ch, step); return t.length > 0 && t.every(x => S.prog[x.key]); }
function chProgress(ch) { let n = 0; for (let s = 1; s <= 9; s++) if (stepDone(ch, s)) n++; return n / 9; }
function overall() { const cs = GT.chapters.filter(c => GT.lessons[c.id]); return cs.length ? cs.reduce((a, c) => a + chProgress(c.id), 0) / cs.length : 0; }

/* ---------- mood of the study buddy ---------- */
let mood = 'idle', line = '';
function say(m, t) {
  mood = m; line = t;
  const c = document.querySelector('.coach'); if (!c) return;
  c.querySelector('.mascot').innerHTML = ART.mascot(m);
  const b = c.querySelector('.bubble'); b.textContent = t; b.className = 'bubble ' + (m === 'ok' ? 'ok' : m === 'bad' ? 'bad' : '');
}
const CHEER = ['Nice. That is exactly the right reading.', 'Clean. You kept the direction of the implication straight.', 'Yes. Keep that habit.', 'Right, and for the right reason.'];
const OOPS = ['Not that one. Read the explanation, then try again.', 'Close, but no. The explanation shows the trap.', 'Hm. Check what the hypothesis really gives you.'];

/* ---------- renderers ---------- */
function topbar() {
  const o = Math.round(overall() * 100);
  return `<header class="bar"><a class="brand" href="#home">${ART.mascot('idle').replace('<svg', '<svg width="34" height="40"')}<span>Game theory, the loop</span></a><nav><a class="btn small" href="#home">Map</a><a class="btn small" href="#notebook">Mistake notebook${S.slips.length ? ' (' + S.slips.length + ')' : ''}</a><button class="btn small" data-act="theme" aria-label="Toggle dark mode">Dark / light</button></nav></header>`;
}
function renderHome() {
  const parts = {};
  GT.chapters.forEach(c => (parts[c.part] = parts[c.part] || []).push(c));
  const pct = Math.round(overall() * 100);
  const nextCh = GT.chapters.find(c => GT.lessons[c.id] && chProgress(c.id) < 1) || GT.chapters[0];
  let h = `<div class="wrap">
  <section class="hero"><div><h1>Master game theory, one theorem at a time.</h1>
  <p class="stmt">Pick any chapter. A study buddy walks you through the same nine steps every time: select a theorem, decode it, build the concepts, return, follow the proof, branch when stuck, rebuild it, apply it, and connect it to the world. Every wrong answer gets a reason.</p>
  <div class="row"><a class="btn go" href="#ch-${nextCh.id}">${pct ? 'Continue' : 'Start'} at Chapter ${nextCh.id}</a><span class="muted">Content comes from the Game Theory textbook (16 chapters, 5 parts).</span></div>
  <div class="stats"><div class="stat">${pct}%<small>of the course</small></div><div class="stat">${Object.keys(S.prog).length}<small>tasks solved</small></div><div class="stat">${S.slips.length}<small>slips in notebook</small></div></div></div>
  <div class="card tint" style="margin:0"><div class="mascot" style="max-width:180px;margin:0 auto">${ART.mascot('idle')}</div><div class="bubble" style="text-align:center">Ready when you are. Wrong answers are how we find the real gaps.</div></div></section>
  <section class="card" aria-label="The nine step loop"><h2>The loop</h2><div class="loop">${ART.loop(0, {}, STEPS)}</div><p class="muted" style="margin:0">Same nine steps in every chapter. Jump to any step whenever you want; the picture fills in as you finish steps.</p></section>
  <section class="parts">`;
  const names = { I: 'Part I. Games with ordinal payoffs', II: 'Part II. Games with cardinal payoffs', III: 'Part III. Interactive epistemology', IV: 'Part IV. Refinements of subgame perfection', V: 'Part V. Incomplete information' };
  for (const p of ['I', 'II', 'III', 'IV', 'V']) {
    h += `<div class="card part"><h3>${ART.partIcon(p)}${names[p]}</h3><div class="chips">`;
    (parts[p] || []).forEach(c => {
      h += `<a class="chip" href="#ch-${c.id}" style="text-decoration:none;color:inherit">${ART.ring(chProgress(c.id))}<span class="n">${c.id}</span><span class="t">${esc(c.title)}</span></a>`;
    });
    h += '</div></div>';
  }
  h += `</section><p class="foot">Built from the Game Theory textbook through NotebookLM. Where the book does not prove something, the lesson says so.</p></div>`;
  return h;
}

function renderChapter(id) {
  const c = chById(id), L = GT.lessons[id];
  if (!c) return '<div class="wrap"><p>No such chapter.</p></div>';
  const done = {}; for (let s = 1; s <= 9; s++) done[s] = stepDone(id, s);
  let h = `<div class="wrap"><p class="crumbs"><a href="#home">Map</a> / Part ${c.part} / Chapter ${c.id}</p>
  <div class="thm"><div class="meta"><span class="tag teal">Part ${c.part}</span><h1>${c.id}. ${esc(c.title)}</h1><p class="stmt">${esc(c.blurb)}</p></div><div style="min-width:220px"><div class="bar-track"><div class="bar-fill" style="width:${Math.round(chProgress(id) * 100)}%"></div></div><small class="muted">${Math.round(chProgress(id) * 9)} of 9 steps done</small></div></div>`;
  if (L) {
    h += `<section class="card"><h3>Chapter theorem: ${esc(L.theorem.label)}</h3><p class="stmt">${md(L.theorem.statement)}</p><div class="row"><a class="btn go" href="#ch-${id}-s1">Start the loop</a>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => `<a class="btn small" href="#ch-${id}-s${s}">${s}. ${STEPS[s - 1]}${done[s] ? ' ✓' : ''}</a>`).join('')}</div></section>`;
  } else h += '<section class="card note"><p>This chapter lesson is not loaded.</p></section>';
  h += `<section class="card tint"><h3>Sections in the book</h3><ul class="clean">${c.sections.map(s => `<li>${esc(s)}</li>`).join('')}</ul></section></div>`;
  return h;
}

function renderStep(id, step) {
  const c = chById(id), L = GT.lessons[id];
  const done = {}; for (let s = 1; s <= 9; s++) done[s] = stepDone(id, s);
  let h = `<div class="wrap"><p class="crumbs"><a href="#home">Map</a> / <a href="#ch-${id}">Chapter ${id}: ${esc(c.title)}</a> / Step ${step}</p>
  <section class="card"><div class="loop">${ART.loop(step, done, STEPS)}</div></section>
  <div class="stage"><aside class="coach"><div class="mascot">${ART.mascot(mood)}</div><div class="bubble">${esc(line || STEP_COACH[step - 1])}</div></aside><main id="stepbody"><h2>${ART.stepIcon(step, 30)} Step ${step}. ${STEP_LONG[step - 1]}</h2>`;
  h += stepBody(id, step, L) + '</main></div></div>';
  return h;
}

function stepBody(id, step, L) {
  const T = tasks(id, step);
  let h = '';
  const slot = (i) => `<div data-slot="${i}"></div>`;
  let ti = 0;
  const nextSlot = () => slot(ti++);
  if (step === 1) {
    h += `<div class="card note"><div class="stmt"><span class="lead">${esc(L.theorem.label)}</span><br>${md(L.theorem.statement)}</div></div>`;
    h += `<div class="card tint"><b>Where it comes from.</b> ${md(L.theorem.src || '')}</div>`;
    h += `<p class="stmt">Before anything else: split it into <span class="hl">what is assumed</span> and <span class="hl">what is claimed</span>.</p>` + nextSlot();
  }
  if (step === 2) {
    h += `<p class="stmt">Tap each card to flip it. Then check yourself.</p><div class="flip">${L.terms.map(t => `<button class="fc" aria-expanded="false"><b>${esc(t.t)}</b><span class="hint">tap to flip</span><span class="m">${md(t.d)}</span></button>`).join('')}</div>`;
    (L.termQs || []).forEach(() => h += nextSlot());
  }
  if (step === 3) {
    (L.concepts || []).forEach((cn, i) => {
      h += `<div class="card"><h3>${i + 1}. ${esc(cn.title)}</h3><p class="stmt">${md(cn.body)}</p>`;
      if (cn.widget) h += nextSlot();
      h += nextSlot() + '</div>';
    });
  }
  if (step === 4) {
    h += `<div class="card note"><div class="lead stmt"><span class="lead">In plain speech</span><br>${md(L.ret.plain || L.theorem.plain || '')}</div></div>`;
    if (L.ret.note) h += `<div class="card tint">${md(L.ret.note)}</div>`;
    h += nextSlot();
    (L.ret.more || []).forEach(() => h += nextSlot());
  }
  if (step === 5) {
    h += `<p class="stmt">${md(L.proof.intro || '')}</p><ol class="ladder">${L.proof.steps.map((s, i) => `<li id="ps-${i}">${md(s.s)}${s.uses ? `<span class="uses">uses: <b>${esc(s.uses)}</b></span>` : ''}${s.branch != null ? `<button class="btn small br" data-act="branch" data-b="${s.branch}" data-from="${i}">Stuck here? Branch to a side trip</button>` : ''}</li>`).join('')}</ol>`;
    if (L.proof.omitted) h += `<div class="card note">${md(L.proof.omitted)}</div>`;
    (L.proof.qs || []).forEach(() => h += nextSlot());
  }
  if (step === 6) {
    if (S.back) h += `<div class="card note"><b>Side trip from the proof, step ${S.back.from + 1}.</b> Finish the question below, then <button class="btn small go" data-act="return">Return to proof step ${S.back.from + 1}</button></div>`;
    (L.branches || []).forEach((b, i) => { h += `<div class="branch" id="br-${i}"><h4>${esc(b.title)}</h4><p>${md(b.body)}</p>${nextSlot()}</div>`; });
  }
  if (step === 7) {
    h += `<p class="stmt">Rebuild the proof from its logic. No peeking: each question asks what must come next.</p>`;
    (L.recon || []).forEach(() => h += nextSlot());
  }
  if (step === 8) {
    h += `<p class="stmt">${md(L.applyIntro || 'Predict first, then check.')}</p>`;
    (L.apply || []).forEach(() => h += nextSlot());
  }
  if (step === 9) {
    (L.reality || []).forEach((r) => { h += `<div class="card"><h3>${esc(r.title)}</h3><p class="stmt">${md(r.body)}</p>${nextSlot()}</div>`; });
  }
  const prev = step > 1 ? `<a class="btn" href="#ch-${id}-s${step - 1}">Back: ${STEPS[step - 2]}</a>` : `<a class="btn" href="#ch-${id}">Chapter page</a>`;
  const nxt = step < 9 ? `<a class="btn go" id="nextbtn" href="#ch-${id}-s${step + 1}" ${stepDone(id, step) ? '' : 'aria-disabled="true" style="opacity:.5"'}>Next: ${STEPS[step]}</a>` : `<a class="btn go" id="nextbtn" href="#ch-${id}">Finish chapter</a>`;
  h += `<div class="nav">${prev}${nxt}</div>`;
  return h;
}

/* ---------- Q rendering ---------- */
function mountTasks(id, step) {
  const T = tasks(id, step);
  document.querySelectorAll('[data-slot]').forEach(sl => {
    const t = T[+sl.dataset.slot]; if (!t) return;
    if (t.kind === 'q') sl.appendChild(renderQ(t));
    else {
      const wrap = document.createElement('div');
      const w = W.make(t.spec, () => solve(t.key, true));
      wrap.appendChild(w); sl.appendChild(wrap);
      if (S.prog[t.key]) { const r = w.querySelector('.res'); if (r) { r.className = 'res ok'; r.textContent = 'Solved earlier. Play with it again if you like.'; } }
    }
  });
}
function renderQ(t) {
  const q = t.q, solved = !!S.prog[t.key];
  const opts = shuffled([{ ...q.ok, good: true }, ...q.bad.map(b => ({ ...b, good: false }))], t.key);
  const el = document.createElement('div'); el.className = 'q' + (solved ? ' solved' : ''); el.dataset.key = t.key;
  el.innerHTML = `<div class="qt">${md(q.t)}</div>${q.fig ? `<div class="qfig">${q.fig}</div>` : ''}<div class="opts">${opts.map((o, i) => `<button class="opt ${solved && o.good ? 'good' : ''}" data-l="${'ABCDEF'[i]}" data-i="${i}" ${solved ? 'disabled' : ''}>${md(o.x)}</button>`).join('')}</div><div class="fb ${solved ? 'ok' : ''}" role="status" aria-live="polite">${solved ? `<b>Yes.</b> ${md(q.ok.why)}` : ''}</div>`;
  el._opts = opts;
  el.addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b || b.disabled) return;
    const o = opts[+b.dataset.i], fb = el.querySelector('.fb');
    if (o.good) {
      el.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (opts[+x.dataset.i].good) x.classList.add('good'); });
      const first = !(S.wrong[t.key]);
      fb.className = 'fb ok'; fb.innerHTML = `<b>Yes.</b> ${md(q.ok.why)}${first ? '' : '<br><small>Good. You found it after the correction.</small>'}`;
      el.classList.add('solved'); solve(t.key, false);
      say('ok', CHEER[Math.floor(Math.random() * CHEER.length)]);
    } else {
      b.classList.add('bad'); b.disabled = true;
      S.wrong[t.key] = (S.wrong[t.key] || 0) + 1;
      S.slips.push({ ch: t.key.split(':')[0], step: +t.key.split(':')[1], q: q.t, picked: o.x, why: o.why, right: q.ok.x, pat: q.pat || '' });
      save();
      fb.className = 'fb bad'; fb.innerHTML = `<b>Not quite.</b> ${md(o.why)}${q.pat ? `<br><small>Pattern to watch: ${esc(q.pat)}.</small>` : ''}<br><small>Pick again.</small>`;
      say('bad', OOPS[Math.floor(Math.random() * OOPS.length)]);
    }
  });
  return el;
}
function solve(key, widget) {
  S.prog[key] = true; save();
  const [ch, step] = key.split(':'); const st = +step;
  const ok = stepDone(ch, st);
  const nb = document.getElementById('nextbtn');
  if (nb && ok) { nb.removeAttribute('aria-disabled'); nb.style.opacity = ''; }
  const loop = document.querySelector('.loop');
  if (loop) { const done = {}; for (let s = 1; s <= 9; s++) done[s] = stepDone(ch, s); loop.innerHTML = ART.loop(st, done, STEPS); }
  if (ok) say('ok', st === 9 ? 'Chapter loop complete. Pick another chapter, or review the notebook.' : 'Step done. Next up: ' + STEP_LONG[st] + '.');
  if (widget) say('ok', 'You solved it by hand. That sticks better than reading.');
}

/* ---------- notebook ---------- */
function renderNotebook() {
  const pats = {}; S.slips.forEach(s => { const p = s.pat || 'other'; pats[p] = (pats[p] || 0) + 1; });
  const top = Object.entries(pats).sort((a, b) => b[1] - a[1]);
  let h = `<div class="wrap"><p class="crumbs"><a href="#home">Map</a> / Mistake notebook</p><h1>Mistake notebook</h1>`;
  if (!S.slips.length) h += `<div class="card note"><p class="stmt">Nothing here yet. Wrong answers land here with the reason, so you can spot your own pattern.</p></div>`;
  else {
    h += `<section class="card tint"><h3>Your patterns</h3><ul class="clean">${top.map(([p, n]) => `<li><b>${esc(p)}</b>: ${n} slip${n > 1 ? 's' : ''}</li>`).join('')}</ul></section>`;
    h += S.slips.slice().reverse().slice(0, 40).map(s => `<div class="slip"><small>Chapter ${esc(s.ch)}, step ${s.step}${s.pat ? ' · ' + esc(s.pat) : ''} · <a href="#ch-${esc(s.ch)}-s${s.step}">revisit</a></small><div>${md(s.q)}</div><div><b>You picked:</b> ${md(s.picked)}</div><div><b>Why not:</b> ${md(s.why)}</div><div><b>Right answer:</b> ${md(s.right)}</div></div>`).join('');
    h += `<button class="btn" data-act="clear">Clear notebook</button>`;
  }
  return h + '</div>';
}

/* ---------- routing ---------- */
function route() {
  const hash = location.hash.replace(/^#/, '') || 'home';
  let html, after = null;
  const m = hash.match(/^ch-(\d+)(?:-s(\d))?$/);
  if (m) {
    const id = +m[1], st = m[2] ? +m[2] : 0;
    if (st) { S.ch = id; S.step = st; mood = 'think'; line = STEP_COACH[st - 1]; html = renderStep(id, st); after = () => mountTasks(id, st); }
    else html = renderChapter(id);
  } else if (hash === 'notebook') html = renderNotebook();
  else html = renderHome();
  $app().innerHTML = topbar() + html;
  if (after) after();
  window.scrollTo(0, 0);
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],.fc,.node,#nextbtn');
  if (!t) return;
  if (t.matches('#nextbtn') && t.getAttribute('aria-disabled')) { e.preventDefault(); say('think', 'Finish every question on this step first. Wrong answers count as practice, just keep going.'); return; }
  if (t.classList.contains('fc')) { t.classList.toggle('open'); t.setAttribute('aria-expanded', t.classList.contains('open')); return; }
  if (t.classList.contains('node')) { if (S.ch) location.hash = `#ch-${S.ch}-s${t.dataset.step}`; return; }
  const a = t.dataset.act;
  if (a === 'theme') { const d = document.documentElement; const dark = getComputedStyle(d).getPropertyValue('--paper').trim() === '#23262b'; d.dataset.theme = dark ? 'light' : 'dark'; }
  if (a === 'clear') { S.slips = []; S.wrong = {}; save(); route(); }
  if (a === 'branch') { S.back = { from: +t.dataset.from }; location.hash = `#ch-${S.ch}-s6`; setTimeout(() => { const b = document.getElementById('br-' + t.dataset.b); b && b.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50); }
  if (a === 'return') { const f = S.back ? S.back.from : 0; S.back = null; location.hash = `#ch-${S.ch}-s5`; setTimeout(() => { const el = document.getElementById('ps-' + f); el && el.scrollIntoView({ block: 'center' }); }, 50); }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('node')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
window.addEventListener('hashchange', route);
W.slip = msg => { /* widget slips go to the notebook with their own pattern */ S.slips.push({ ch: S.ch, step: S.step, q: 'Hands-on task', picked: '(an attempt)', why: msg, right: 'See the explanation', pat: 'hands-on check' }); save(); };
