// ---------- the menu: change names, prices or jokes here ----------
const MENU = [
  { id: 'belay',     name: 'A climbing belay', says: '1 climbing belay',  cost: 1,   line: 'You climb. I hold the rope.' },
  { id: 'dandelion', name: 'A dandelion',      says: '1 dandelion',       cost: 3,   line: 'Comes with one wish.' },
  { id: 'hug',       name: 'A hug',            says: '1 hug',             cost: 10,  line: 'Full squeeze.' },
  { id: 'brownie',   name: 'A brownie',        says: '1 brownie',         cost: 10,  line: 'The edible kind.' },
  { id: 'hat',       name: 'Cowboy hat',       says: '1 cowboy hat',      cost: 40,  line: 'Yeehaw included.' },
  { id: 'gloves',    name: 'Belay gloves',     says: 'belay gloves',      cost: 90,  line: 'For catching falls in style.' },
  { id: 'tickets',   name: 'Concert tickets',  says: 'tickets to a local concert', cost: 150, line: 'A local show, live and loud.' }
];
// Kept in pieces so simple number-collecting bots don't find it.
const TEXT_TO = ['+1', '505', '331', '9781'];

// ---------- state ----------
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'brownie-points';
let given = 8;                                  // replaced by points.json
let saved = { spent: [], base: null, goal: 'hug' };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
const find = id => MENU.find(m => m.id === id);
// Redemptions sent since the last time points.json changed are held back here.
const held = () => saved.spent.filter(s => s.open).reduce((n, s) => n + find(s.id).cost, 0);
const balance = () => Math.max(0, given - held());
const pts = n => `${n} point${n === 1 ? '' : 's'}`;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const pic = id => el('img', { src: `assets/${id}.webp`, alt: '', width: 440, height: 440 });

// ---------- drag-to-spin gold objects ----------
function spinner(canvas, drift) {
  const g = canvas.getContext('2d'), N = 36, S = 440;
  let img = null, at = 0, v = 0, last = 0, x = null, raf = 0, shown = -1;
  const draw = () => {
    if (!img) return;
    const k = ((Math.round(at) % N) + N) % N;
    if (k === shown) return;
    shown = k;
    g.clearRect(0, 0, S, S);
    img.spin ? g.drawImage(img, k % 6 * S, Math.floor(k / 6) * S, S, S, 0, 0, S, S) : g.drawImage(img, 0, 0, S, S);
  };
  const tick = t => {
    const dt = Math.min(50, t - last || 16); last = t;
    if (x === null) { const rest = calm ? 0 : drift; v += (rest - v) * Math.min(1, dt / 500); at += v * dt; }
    draw();
    raf = requestAnimationFrame(tick);
  };
  canvas.addEventListener('pointerdown', e => { x = e.clientX; v = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (x === null) return;
    const d = (e.clientX - x) * .11; x = e.clientX; at += d; v = Math.max(-.06, Math.min(.06, d / 16));
  });
  const up = () => { x = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let want;
  return {
    show(id) {
      want = id; at = 0; v = calm ? 0 : .045; shown = -1; img = null; g.clearRect(0, 0, S, S);
      const still = new Image(); still.onload = () => { if (want === id && !img) { img = still; shown = -1; } }; still.src = `assets/${id}.webp`;
      const all = new Image(); all.spin = true;
      all.onload = () => { if (want === id) { img = all; shown = -1; } }; all.src = `assets/${id}-spin.webp`;
      cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(tick);
    },
    stop() { cancelAnimationFrame(raf); }
  };
}
const hero = spinner($('heroSpin'), .006), turntable = spinner($('itemSpin'), .009);

// ---------- gold crumbs ----------
function crumbs(n = 90) {
  if (calm) return;
  const c = $('crumbs'), g = c.getContext('2d'), d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  // A dialog sits above everything else, so the crumbs have to live inside it.
  $('sheet').append(c);
  c.width = W * d; c.height = H * d; g.scale(d, d);
  const tones = ['#fff0bd', '#e3bd66', '#b27d30', '#6b3a1c', '#f2d68d'];
  const P = Array.from({ length: n }, () => ({
    x: W / 2, y: H * .56, a: Math.random() * 6.3, s: 4 + Math.random() * 9, w: (Math.random() - .5) * .3,
    vx: (Math.random() - .5) * 13, vy: -6 - Math.random() * 12, c: tones[Math.random() * tones.length | 0], f: Math.random() * 6
  }));
  const t0 = performance.now();
  (function go(t) {
    g.clearRect(0, 0, W, H);
    for (const p of P) {
      p.vy += .42; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.a += p.w; p.f += .2;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.abs(Math.cos(p.f)) * .8 + .2);
      g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); g.restore();
    }
    if (t - t0 < 2600) requestAnimationFrame(go); else g.clearRect(0, 0, W, H);
  })(t0);
}

// ---------- page ----------
let counted = 0;
function countTo(n) {
  const b = $('balance'); b.classList.toggle('long', n > 99);
  if (calm) { b.textContent = counted = n; return; }
  const from = counted, t0 = performance.now(); counted = n;
  (function go(t) {
    const k = Math.max(0, Math.min(1, (t - t0) / 700)), v = Math.round(from + (n - from) * (1 - (1 - k) ** 3));
    b.textContent = v; if (k < 1 && counted === n) requestAnimationFrame(go);
  })(t0);
}
function paint() {
  const have = balance();
  countTo(have);

  const goal = find(saved.goal) || find('hug'), left = goal.cost - have;
  const bar = el('i'); bar.style.width = `${Math.min(100, have / goal.cost * 100)}%`;
  const card = el('button', { onclick: () => open(goal) },
    el('div', { className: 'row' },
      el('div', {}, el('p', { className: 'why', textContent: left > 0 ? 'Saving up for' : 'You did it. Ready to redeem' }), el('p', { className: 'what', textContent: goal.name })),
      pic(goal.id)),
    el('div', { className: 'bar' }, bar),
    el('p', { className: 'ends' }, el('span', { textContent: pts(have) }), el('span', { textContent: left > 0 ? `${left} to go` : `Costs ${goal.cost}` })));
  $('goalCard').replaceChildren(card);

  $('menu').replaceChildren(...MENU.map((m, i) => {
    const can = have >= m.cost, wide = i === MENU.length - 1;
    const name = el('span', { className: 'name', textContent: m.name });
    const cost = el('span', { className: 'cost' }, el('b', { textContent: pts(m.cost) }));
    if (!can) cost.append(el('em', { textContent: `${m.cost - have} to go` }));
    const b = el('button', { className: `item${can ? ' can' : ''}${wide ? ' wide' : ''}`, onclick: () => open(m) }, pic(m.id));
    wide ? b.append(el('span', {}, name, cost)) : b.append(name, cost);
    return b;
  }));

  $('history').hidden = !saved.spent.length;
  $('historyList').replaceChildren(...saved.spent.slice().reverse().map(s => {
    const m = find(s.id);
    const li = el('li', {}, pic(m.id), el('div', { textContent: m.name }, ''));
    li.children[1].append(el('small', { textContent: `${s.on}, ${pts(m.cost)}` }));
    if (s.open) li.append(el('button', { textContent: 'Undo', onclick: () => { saved.spent = saved.spent.filter(z => z !== s); keep(); paint(); } }));
    return li;
  }));
}

// ---------- redeem ----------
let current = null;
function open(m) {
  current = m;
  const have = balance(), left = m.cost - have, can = left <= 0;
  $('stepPick').hidden = false; $('stepVoucher').hidden = true;
  $('itemSpin').setAttribute('aria-label', `${m.name}, in gold. Drag to spin.`);
  $('sheetName').textContent = m.name; $('sheetLine').textContent = m.line;
  const b = n => el('b', { textContent: n });
  $('sheetMath').replaceChildren(...(can ? ['You have ', b(have), ', you’ll keep ', b(have - m.cost)] : [b(left), ` more ${left === 1 ? 'point' : 'points'} to go`]));
  $('redeem').hidden = !can; $('redeem').textContent = `Redeem for ${pts(m.cost)}`;
  const pinned = saved.goal === m.id;
  $('pin').hidden = can; $('pin').className = 'btn quiet solid';
  $('pin').textContent = pinned ? 'You’re saving for this' : 'Save up for this';
  $('sheet').showModal(); document.body.classList.add('locked'); hero.stop(); turntable.show(m.id);
}
$('redeem').onclick = () => {
  const m = current;
  $('vName').textContent = m.name; $('vImg').src = `assets/${m.id}.webp`;
  $('vMeta').textContent = `Tellybee, ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;
  $('stepPick').hidden = true; $('stepVoucher').hidden = false; turntable.stop();
  const v = $('voucher'); v.classList.remove('pop'); void v.offsetWidth; v.classList.add('pop');
  navigator.vibrate?.([18, 40, 30]); crumbs(); $('send').focus({ preventScroll: true });
};
$('send').onclick = () => {
  const m = current, rest = balance() - m.cost;
  if (rest < 0) return close();
  saved.base = given;
  saved.spent.push({ id: m.id, on: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), open: true });
  keep();
  const msg = `I'm redeeming ${pts(m.cost)} for ${m.says}! That leaves me with ${rest}.`;
  location.href = `sms:${TEXT_TO.join('')}?&body=${encodeURIComponent(msg)}`;
  close();
};
const close = () => $('sheet').close();
$('cancel').onclick = close; $('closeSheet').onclick = close;
$('pin').onclick = () => { saved.goal = current.id; keep(); close(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); };
$('sheet').addEventListener('click', e => { if (e.target === $('sheet') && e.clientY < $('sheet').getBoundingClientRect().top) close(); });
$('sheet').addEventListener('close', () => { document.body.classList.remove('locked'); turntable.stop(); hero.show('brownie'); paint(); });

// ---------- start ----------
async function load() {
  try {
    const r = await fetch(`points.json?${Date.now()}`, { cache: 'no-store' }), n = Number((await r.json()).points);
    if (Number.isFinite(n)) given = Math.max(0, Math.round(n));
  } catch {}
  // points.json changed, so its number already accounts for what she sent.
  if (saved.base !== null && saved.base !== given) { saved.spent.forEach(s => s.open = false); saved.base = null; keep(); }
  paint();
}
hero.show('brownie');
load();
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('sheet').open) load(); });
