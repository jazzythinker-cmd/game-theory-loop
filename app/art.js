/* Hand-drawn art: all inline SVG, ink strokes use currentColor so they follow the theme. */
const ART = {};

ART.mascot = function (mood) {
  const mouth = {
    idle: 'M44 40 Q50 45 56 40',
    ok: 'M42 38 Q50 50 58 38',
    bad: 'M43 44 Q50 38 57 44',
    think: 'M45 42 L55 42'
  }[mood] || 'M44 40 Q50 45 56 40';
  const arms = {
    idle: 'M50 62 L28 78 M50 62 L72 78',
    ok: 'M50 62 L26 46 M50 62 L74 46',
    bad: 'M50 62 L34 52 M50 62 L66 80',
    think: 'M50 62 L30 80 M50 62 L58 44'
  }[mood] || 'M50 62 L28 78 M50 62 L72 78';
  const extra = mood === 'ok' ? '<path d="M14 24 l6 6 m0-6 l-6 6 M80 18 l6 6 m0-6 l-6 6" stroke="var(--mustard)" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : mood === 'bad' ? '<path d="M70 14 q6-8 12 0 q-6 2 -6 8" stroke="var(--brick)" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="76" cy="27" r="1.8" fill="var(--brick)"/>'
    : mood === 'think' ? '<circle cx="76" cy="20" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="84" cy="10" r="5" fill="none" stroke="currentColor" stroke-width="2"/>' : '';
  return `<svg viewBox="0 0 100 120" role="img" aria-label="Study buddy, mood ${mood}" style="color:var(--ink)">
  <g filter="url(#rough2)" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="50" cy="30" r="20" fill="var(--paper)"/>
    <path d="M30 20 q4-14 20-14 q16 0 20 14" stroke="var(--brick)"/>
    <circle cx="43" cy="27" r="2" fill="currentColor"/><circle cx="57" cy="27" r="2" fill="currentColor"/>
    <path d="${mouth}"/>
    <path d="M50 50 L50 90 M50 90 L36 115 M50 90 L64 115"/>
    <path d="${arms}"/>
  </g>${extra}</svg>`;
};

ART.stepIcons = {
  1: '<path d="M8 22 L22 8 M22 8 L22 18 M22 8 L12 8" /><circle cx="10" cy="24" r="2"/>',
  2: '<circle cx="14" cy="14" r="7"/><path d="M19 19 L26 26"/>',
  3: '<rect x="5" y="16" width="9" height="8"/><rect x="14" y="16" width="9" height="8"/><rect x="9" y="8" width="9" height="8"/>',
  4: '<path d="M6 16 a9 9 0 1 1 4 7.5 M6 16 l-2 -6 m2 6 l6 -1"/>',
  5: '<path d="M9 4 L9 27 M21 4 L21 27 M9 9 L21 9 M9 15 L21 15 M9 21 L21 21"/>',
  6: '<path d="M16 27 L16 15 M16 15 L8 6 M16 15 L24 6 M16 15 L16 5"/>',
  7: '<path d="M6 6 h18 v20 h-18 z M11 6 v20 M15 12 h6"/>',
  8: '<path d="M6 25 L8 19 L21 6 L26 11 L13 24 Z M18 9 L23 14"/>',
  9: '<circle cx="16" cy="16" r="11"/><path d="M5 16 h22 M16 5 q-8 11 0 22 M16 5 q8 11 0 22"/>'
};
ART.stepIcon = function (n, size) {
  return `<svg viewBox="0 0 32 32" width="${size || 28}" height="${size || 28}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART.stepIcons[n]}</svg>`;
};

ART.partIcons = {
  I: '<path d="M6 6 h32 v32 h-32 z M6 17 h32 M6 28 h32 M17 6 v32 M28 6 v32"/>',
  II: '<rect x="6" y="8" width="18" height="18" rx="3"/><circle cx="11" cy="13" r="1.6" fill="currentColor"/><circle cx="19" cy="21" r="1.6" fill="currentColor"/><circle cx="15" cy="17" r="1.6" fill="currentColor"/><rect x="24" y="20" width="15" height="15" rx="3"/><circle cx="29" cy="25" r="1.4" fill="currentColor"/><circle cx="34" cy="30" r="1.4" fill="currentColor"/>',
  III: '<path d="M10 28 q-6 0 -6 -7 q0 -7 8 -7 q3 -7 12 -5 q8 0 8 8 q6 1 5 8 q-1 6 -9 5 z"/><circle cx="12" cy="36" r="2"/><circle cx="7" cy="41" r="1.4"/>',
  IV: '<path d="M22 40 L22 22 M22 22 L10 10 M22 22 L34 10 M22 22 L22 6"/><circle cx="10" cy="10" r="3"/><circle cx="34" cy="10" r="3"/><circle cx="22" cy="6" r="3"/>',
  V: '<path d="M8 12 q14 -10 28 0 q2 14 -14 24 q-16 -10 -14 -24 z"/><path d="M15 18 q3 -3 6 0 M26 18 q3 -3 6 0"/><path d="M22 14 q-4 -6 4 -8"/><circle cx="23" cy="27" r="1.5" fill="currentColor"/>'
};
ART.partIcon = function (p) {
  return `<svg class="part-ico" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="filter:url(#rough2)">${ART.partIcons[p]}</svg>`;
};

ART.ring = function (pct) {
  const r = 15, c = 2 * Math.PI * r, off = c * (1 - pct);
  return `<svg class="ring" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="${r}" fill="none" stroke="var(--paper2)" stroke-width="5"/><circle cx="19" cy="19" r="${r}" fill="none" stroke="var(--teal)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 19 19)"/></svg>`;
};

/* the nine-step loop: nodes in a row, a curved arrow back to 1, and a small branch loop from 6 to 5 */
ART.loop = function (cur, done, names) {
  const xs = [], W = 940, step = (W - 90) / 8;
  for (let i = 0; i < 9; i++) xs.push(45 + i * step);
  let path = '';
  for (let i = 0; i < 8; i++) {
    const a = xs[i] + 24, b = xs[i + 1] - 24, m = (a + b) / 2, d = i % 2 ? 7 : -7;
    path += `<path d="M${a} 52 Q${m} ${52 + d} ${b} 52" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/><path d="M${b - 7} ${47 + d / 3} L${b} 52 L${b - 7} ${57 + d / 3}" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  const back = `<path d="M${xs[8]} 112 Q${(xs[0] + xs[8]) / 2} 160 ${xs[0]} 112" fill="none" stroke="var(--brick)" stroke-width="2.4" stroke-dasharray="7 6" stroke-linecap="round"/><path d="M${xs[0] - 6} 122 L${xs[0]} 112 L${xs[0] + 9} 119" fill="none" stroke="var(--brick)" stroke-width="2.4" stroke-linecap="round"/><text x="${(xs[0] + xs[8]) / 2}" y="152" text-anchor="middle" style="font-family:var(--font-hand);font-size:19px;fill:var(--brick)">next theorem, same loop</text>`;
  const br = `<path d="M${xs[5] - 6} 22 Q${(xs[4] + xs[5]) / 2} -6 ${xs[4] + 6} 22" fill="none" stroke="var(--blue)" stroke-width="2.2" stroke-dasharray="5 5"/><text x="${(xs[4] + xs[5]) / 2}" y="9" text-anchor="middle" style="font-family:var(--font-hand);font-size:17px;fill:var(--blue)">branch and return</text>`;
  const nodes = xs.map((x, i) => {
    const n = i + 1, cls = (n === cur ? 'cur ' : '') + (done[n] ? 'done' : '');
    return `<g class="node ${cls}" data-step="${n}" tabindex="0" role="button" aria-label="Step ${n}: ${names[i]}${done[n] ? ', done' : ''}" transform="translate(${x} 52)"><circle r="24" filter="url(#rough2)"/><text text-anchor="middle" y="8">${done[n] ? '✓' : n}</text><text class="lbl" text-anchor="middle" y="44">${names[i]}</text></g>`;
  }).join('');
  return `<svg viewBox="0 -12 ${W} 172" role="group" aria-label="The nine step learning loop">${path}${back}${br}${nodes}</svg>`;
};
