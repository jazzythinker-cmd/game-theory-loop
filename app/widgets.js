/* Interactive widgets used in the Apply and Connect steps. Each returns a DOM element and calls done() once the task is solved. */
const W = {};
const escW = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r2 = x => Math.round(x * 100) / 100;

/* ---------- payoff matrix: underline best replies, find Nash equilibria ---------- */
W.matrix = function (s, done) {
  const el = document.createElement('div'); el.className = 'widget';
  const R = s.rows.length, C = s.cols.length, on = new Set();
  const key = (i, j, p) => i + ',' + j + ',' + p;
  let h = `<p>${escW(s.prompt || 'Underline each player\'s best reply, then press Check. A cell with every payoff underlined is a Nash equilibrium.')}</p><table class="mx"><tr><th></th>${s.cols.map(c => `<th>${escW(c)}</th>`).join('')}</tr>`;
  for (let i = 0; i < R; i++) {
    h += `<tr><th>${escW(s.rows[i])}</th>`;
    for (let j = 0; j < C; j++) {
      const [a, b] = s.pay[i][j];
      h += `<td class="cell" data-i="${i}" data-j="${j}"><span class="p p1" data-k="${key(i, j, 0)}" role="button" tabindex="0">${a}</span>,<span class="p p2" data-k="${key(i, j, 1)}" role="button" tabindex="0">${b}</span></td>`;
    }
    h += '</tr>';
  }
  h += `</table><p class="muted" style="font-size:.9rem">Rows are Player 1 (blue underline), columns are Player 2 (red underline). Click a number to underline it.</p><div class="row"><button class="btn go small chk">Check</button><button class="btn small clr">Clear</button></div><div class="res"></div>`;
  el.innerHTML = h;
  const res = el.querySelector('.res');
  el.addEventListener('click', e => {
    const p = e.target.closest('.p');
    if (p) { const k = p.dataset.k; on.has(k) ? on.delete(k) : on.add(k); p.classList.toggle('on'); res.className = 'res'; }
  });
  el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('p')) { e.preventDefault(); e.target.click(); } });
  el.querySelector('.clr').onclick = () => { on.clear(); el.querySelectorAll('.p.on').forEach(x => x.classList.remove('on')); res.className = 'res'; el.querySelectorAll('td.ne').forEach(x => x.classList.remove('ne')); };
  el.querySelector('.chk').onclick = () => {
    const want = new Set(), why = {};
    for (let j = 0; j < C; j++) { const m = Math.max(...s.pay.map(r => r[j][0])); for (let i = 0; i < R; i++) if (s.pay[i][j][0] === m) { want.add(key(i, j, 0)); why[key(i, j, 0)] = `Player 1's best reply to ${s.cols[j]} is ${s.rows[i]} (payoff ${m}).`; } }
    for (let i = 0; i < R; i++) { const m = Math.max(...s.pay[i].map(c => c[1])); for (let j = 0; j < C; j++) if (s.pay[i][j][1] === m) { want.add(key(i, j, 1)); why[key(i, j, 1)] = `Player 2's best reply to ${s.rows[i]} is ${s.cols[j]} (payoff ${m}).`; } }
    const missing = [...want].filter(k => !on.has(k)), extra = [...on].filter(k => !want.has(k));
    if (!missing.length && !extra.length) {
      const ne = [];
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (want.has(key(i, j, 0)) && want.has(key(i, j, 1))) { ne.push(`(${s.rows[i]},${s.cols[j]})`); el.querySelector(`td[data-i="${i}"][data-j="${j}"]`).classList.add('ne'); }
      res.className = 'res ok';
      res.textContent = ne.length ? `Right. Every payoff in ${ne.join(' and ')} is underlined, so ${ne.length > 1 ? 'those are the Nash equilibria' : 'that is the Nash equilibrium'}. No player can gain by deviating alone there.` : 'Right. No cell has both payoffs underlined, so this game has no pure-strategy Nash equilibrium.';
      done && done();
    } else {
      const lines = [];
      if (missing.length) lines.push('Not underlined yet: ' + missing.slice(0, 2).map(k => why[k]).join(' '));
      if (extra.length) { const [i, j, p] = extra[0].split(',').map(Number); lines.push(`Underlined too much: the ${s.pay[i][j][p]} in (${s.rows[i]},${s.cols[j]}) is not a best reply for Player ${p + 1}. Compare it with the other ${p ? 'cells in its row' : 'cells in its column'}.`); }
      res.className = 'res bad'; res.textContent = 'Not quite. ' + lines.join('\n');
      W.slip && W.slip('Matrix underlining: ' + lines[0]);
    }
  };
  return el;
};

/* ---------- game tree: choose the backward-induction action at every decision node ---------- */
W.tree = function (s, done) {
  const el = document.createElement('div'); el.className = 'widget';
  const nodes = [], edges = [];
  let leaf = 0;
  (function walk(n, depth) {
    n.id = nodes.length; nodes.push(n); n.depth = depth;
    if (n.pay) { n.x = leaf++; return; }
    n.kids.forEach(k => { k.from = n; edges.push(k); walk(k.n, depth + 1); });
    n.x = (n.kids[0].n.x + n.kids[n.kids.length - 1].n.x) / 2;
  })(s.root, 0);
  const maxD = Math.max(...nodes.map(n => n.depth)), L = leaf;
  const W_ = 120 * L + 40, H = 90 * (maxD + 1) + 40;
  const px = n => 40 + n.x * 120 + (L === 1 ? 0 : 0), py = n => 30 + n.depth * 90;
  const val = n => { if (n.pay) return n.pay; let best = null, bi = 0; n.kids.forEach((k, i) => { const v = val(k.n); if (!best || v[n.p - 1] > best[n.p - 1]) { best = v; bi = i; } }); n.bi = bi; return best; };
  val(s.root);
  const pick = {};
  let svg = `<svg class="tree" viewBox="0 0 ${W_} ${H}" width="100%" style="max-width:${W_}px" role="group" aria-label="Game tree">`;
  edges.forEach((e, idx) => {
    const a = e.from, b = e.n;
    svg += `<g><path class="edge" data-e="${idx}" d="M${px(a)} ${py(a)} L${px(b)} ${py(b)}" tabindex="0" role="button" aria-label="Player ${a.p} chooses ${escW(e.a)}"/><text x="${(px(a) + px(b)) / 2 + (px(b) < px(a) ? -14 : px(b) > px(a) ? 14 : 12)}" y="${(py(a) + py(b)) / 2}" text-anchor="middle">${escW(e.a)}</text></g>`;
  });
  nodes.forEach(n => {
    if (n.pay) svg += `<text x="${px(n)}" y="${py(n) + 22}" text-anchor="middle" style="font-weight:700">(${n.pay.join(', ')})</text>`;
    else svg += `<circle class="nodec" cx="${px(n)}" cy="${py(n)}" r="14"/><text x="${px(n)}" y="${py(n) + 5}" text-anchor="middle" style="font-weight:700">${n.p}</text>`;
  });
  svg += '</svg>';
  el.innerHTML = `<p>${escW(s.prompt || 'Work backwards. At every decision node (circled player number), click the edge that player would choose. Then press Check.')}</p>${svg}<div class="row"><button class="btn go small chk">Check</button><button class="btn small clr">Clear</button></div><div class="res"></div>`;
  const res = el.querySelector('.res');
  el.addEventListener('click', e => {
    const p = e.target.closest('.edge'); if (!p) return;
    const idx = +p.dataset.e, ed = edges[idx];
    ed.from.kids.forEach(k => { const j = edges.indexOf(k); el.querySelector(`.edge[data-e="${j}"]`).classList.remove('pick', 'wrong'); });
    pick[ed.from.id] = ed.from.kids.indexOf(ed); p.classList.add('pick'); res.className = 'res';
  });
  el.querySelector('.clr').onclick = () => { for (const k in pick) delete pick[k]; el.querySelectorAll('.edge').forEach(x => x.classList.remove('pick', 'wrong')); res.className = 'res'; };
  el.querySelector('.chk').onclick = () => {
    const dn = nodes.filter(n => !n.pay), lines = []; let bad = 0;
    dn.forEach(n => {
      const e = edges.indexOf(n.kids[pick[n.id] ?? -1]);
      if (pick[n.id] === undefined) { lines.push(`Player ${n.p}'s node has no choice yet.`); bad++; return; }
      if (pick[n.id] !== n.bi) {
        bad++; el.querySelector(`.edge[data-e="${e}"]`).classList.replace('pick', 'wrong');
        const mine = val(n.kids[pick[n.id]].n), best = val(n.kids[n.bi].n);
        lines.push(`Player ${n.p} would not pick ${n.kids[pick[n.id]].a}: it leads to ${mine[n.p - 1]} for them, while ${n.kids[n.bi].a} leads to ${best[n.p - 1]}. Remember to solve the later nodes first.`);
      }
    });
    if (!bad) { res.className = 'res ok'; const v = val(s.root); res.textContent = `Right. Backward induction gives payoffs (${v.join(', ')}). Each player picks the best edge given what happens after it.`; done && done(); }
    else { res.className = 'res bad'; res.textContent = 'Not quite. ' + lines.slice(0, 2).join('\n'); W.slip && W.slip('Backward induction: ' + lines[0]); }
  };
  return el;
};

/* ---------- mixed strategy: slide the opponent's probability until the row payoffs cross ---------- */
W.mixed = function (s, done) {
  const el = document.createElement('div'); el.className = 'widget';
  const [[a, b], [c, d]] = s.A, den = a - b - c + d, qs = (d - b) / den;
  el.innerHTML = `<p>${escW(s.prompt || 'Slide q, the probability that Player 2 plays the first column. Find the q where Player 1 is indifferent between her two rows.')}</p>
  <svg viewBox="0 0 320 190" width="100%" style="max-width:420px" role="img" aria-label="Expected payoff of each row against q"><g filter="url(#rough2)" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M30 10 V160 H300"/></g><g class="ln"></g><text x="165" y="184" text-anchor="middle" style="font-size:14px;fill:var(--ink2)">q (probability of ${escW(s.colNames[0])})</text><text x="30" y="176" text-anchor="middle" style="font-size:12px;fill:var(--ink2)">0</text><text x="300" y="176" text-anchor="middle" style="font-size:12px;fill:var(--ink2)">1</text></svg>
  <input class="sl" type="range" min="0" max="100" value="10" aria-label="q"><div class="row"><span>q = <b class="qv">0.10</b></span><span style="color:var(--blue)">${escW(s.rowNames[0])}: <b class="e1"></b></span><span style="color:var(--brick)">${escW(s.rowNames[1])}: <b class="e2"></b></span></div><div class="res"></div>`;
  const all = [a, b, c, d], lo = Math.min(0, ...all), hi = Math.max(...all);
  const X = q => 30 + q * 270, Y = v => 160 - (v - lo) / (hi - lo || 1) * 140;
  const g = el.querySelector('.ln');
  g.innerHTML = `<path d="M${X(0)} ${Y(b)} L${X(1)} ${Y(a)}" stroke="var(--blue)" stroke-width="3" fill="none"/><path d="M${X(0)} ${Y(d)} L${X(1)} ${Y(c)}" stroke="var(--brick)" stroke-width="3" fill="none"/><circle class="mk" r="6" fill="var(--mustard)" stroke="var(--ink)" stroke-width="2"/>`;
  const sl = el.querySelector('.sl'), res = el.querySelector('.res'); let solved = false;
  const upd = () => {
    const q = sl.value / 100, e1 = a * q + b * (1 - q), e2 = c * q + d * (1 - q);
    el.querySelector('.qv').textContent = q.toFixed(2); el.querySelector('.e1').textContent = r2(e1); el.querySelector('.e2').textContent = r2(e2);
    el.querySelector('.mk').setAttribute('cx', X(q)); el.querySelector('.mk').setAttribute('cy', Y((e1 + e2) / 2));
    if (Math.abs(q - qs) < 0.02 && !solved) { solved = true; res.className = 'res ok'; res.textContent = `Right. At q = ${r2(qs)} both rows pay ${r2(a * qs + b * (1 - qs))}. That is the Indifference Principle: Player 2 mixes so that Player 1 has no reason to prefer one row.`; done && done(); }
    else if (!solved) { res.className = 'res bad'; res.textContent = e1 > e2 ? `${s.rowNames[0]} pays more here, so Player 1 would not mix. Move q toward where the lines cross.` : e2 > e1 ? `${s.rowNames[1]} pays more here, so Player 1 would not mix. Move q toward where the lines cross.` : ''; if (!res.textContent) res.className = 'res'; }
  };
  sl.oninput = upd; upd();
  return el;
};

/* ---------- Bayes rule explorer ---------- */
W.bayes = function (s, done) {
  const el = document.createElement('div'); el.className = 'widget';
  el.innerHTML = `<p>${escW(s.prompt)}</p>
  <label>Prior P(${escW(s.h)}): <b class="a"></b><input class="sl" type="range" min="1" max="99" value="${Math.round(s.prior * 100)}" data-k="a"></label>
  <label>P(${escW(s.e)} | ${escW(s.h)}): <b class="b"></b><input class="sl" type="range" min="1" max="99" value="${Math.round(s.tp * 100)}" data-k="b"></label>
  <label>P(${escW(s.e)} | not ${escW(s.h)}): <b class="c"></b><input class="sl" type="range" min="1" max="99" value="${Math.round(s.fp * 100)}" data-k="c"></label>
  <div class="card tint" style="margin:10px 0 0"><div>Of 1000 cases: <b class="n1"></b> are ${escW(s.h)} and show ${escW(s.e)}; <b class="n2"></b> are not ${escW(s.h)} but show ${escW(s.e)}.</div><div class="stmt">P(${escW(s.h)} | ${escW(s.e)}) = <span class="hl"><b class="post"></b></span></div></div><div class="res"></div>`;
  const q = k => el.querySelector('input[data-k="' + k + '"]'); let solved = false;
  const upd = () => {
    const pr = q('a').value / 100, tp = q('b').value / 100, fp = q('c').value / 100;
    el.querySelector('.a').textContent = pr.toFixed(2); el.querySelector('.b').textContent = tp.toFixed(2); el.querySelector('.c').textContent = fp.toFixed(2);
    const n1 = 1000 * pr * tp, n2 = 1000 * (1 - pr) * fp, post = n1 / (n1 + n2);
    el.querySelector('.n1').textContent = r2(n1); el.querySelector('.n2').textContent = r2(n2); el.querySelector('.post').textContent = (post * 100).toFixed(1) + '%';
    if (s.goal && s.goal.test(post) && !solved) { solved = true; const r = el.querySelector('.res'); r.className = 'res ok'; r.textContent = s.goal.win; done && done(); }
  };
  el.querySelectorAll('input').forEach(i => i.oninput = upd); upd();
  const g = document.createElement('p'); g.className = 'muted'; g.textContent = s.goal ? 'Goal: ' + s.goal.text : ''; el.insertBefore(g, el.children[1]);
  return el;
};

/* ---------- knowledge partitions: pick an event, see who knows it ---------- */
W.partition = function (s, done) {
  const el = document.createElement('div'); el.className = 'widget';
  const idx = {}; s.states.forEach((x, i) => idx[x] = i);
  const par = s.states.map((_, i) => i), find = x => par[x] === x ? x : (par[x] = find(par[x]));
  [s.p1, s.p2].forEach(P => P.forEach(cell => cell.forEach(x => par[find(idx[x])] = find(idx[cell[0]]))));
  const meet = {}; s.states.forEach(x => { const r = find(idx[x]); (meet[r] = meet[r] || []).push(x); });
  const meetCells = Object.values(meet);
  const E = new Set();
  const know = (P, ev) => P.filter(c => c.every(x => ev.has(x))).flat();
  const show = a => '{' + s.states.filter(x => a.includes(x) || (a instanceof Set && a.has(x))).join(', ') + '}';
  el.innerHTML = `<p>${escW(s.prompt)}</p>
  <p class="muted" style="font-size:.95rem">Individual 1 cannot tell apart: ${s.p1.map(c => '{' + c.join(',') + '}').join(' ')}. Individual 2 cannot tell apart: ${s.p2.map(c => '{' + c.join(',') + '}').join(' ')}.</p>
  <div class="states">${s.states.map(x => `<button class="st" data-s="${x}" aria-pressed="false">${x}</button>`).join('')}</div>
  <div class="card tint" style="margin:8px 0"><div>Event E = <b class="e"></b></div><div>Individual 1 knows E at: <b class="k1"></b></div><div>Individual 2 knows E at: <b class="k2"></b></div><div>E is common knowledge at: <b class="ck"></b></div></div><p class="muted" style="font-size:.9rem">Common knowledge cells (the finest sets both can agree on): ${meetCells.map(c => '{' + c.join(',') + '}').join(' ')}</p><div class="res"></div>`;
  let solved = false;
  const upd = () => {
    const k1 = know(s.p1, E), k2 = know(s.p2, E), ck = know(meetCells, E);
    el.querySelector('.e').textContent = '{' + s.states.filter(x => E.has(x)).join(', ') + '}';
    el.querySelector('.k1').textContent = '{' + s.states.filter(x => k1.includes(x)).join(', ') + '}';
    el.querySelector('.k2').textContent = '{' + s.states.filter(x => k2.includes(x)).join(', ') + '}';
    el.querySelector('.ck').textContent = '{' + s.states.filter(x => ck.includes(x)).join(', ') + '}';
    if (s.goal && s.goal.test(E, k1, k2, ck) && !solved) { solved = true; const r = el.querySelector('.res'); r.className = 'res ok'; r.textContent = s.goal.win; done && done(); }
  };
  el.querySelectorAll('.st').forEach(b => b.onclick = () => { const x = b.dataset.s; E.has(x) ? E.delete(x) : E.add(x); b.classList.toggle('in'); b.setAttribute('aria-pressed', E.has(x)); upd(); });
  const g = document.createElement('p'); g.className = 'muted'; g.textContent = s.goal ? 'Goal: ' + s.goal.text : ''; el.insertBefore(g, el.children[1]);
  upd(); return el;
};

W.make = function (spec, done) { return (W[spec.type] || (() => document.createElement('div')))(spec, done); };
