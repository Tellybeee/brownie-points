// ---------- the menu: change names, prices or jokes here ----------
const MENU = [
  { id: 'dandelion',  name: 'A dandelion',              says: '1 dandelion',                cost: 1,   line: 'Comes with one wish.' },
  { id: 'beta',       name: 'Beta on demand',           says: 'beta on demand',             cost: 2,   line: 'Unsolicited beta is still free.' },
  { id: 'belay',      name: 'A full belay session',     says: 'a full belay session',       cost: 3,   line: 'You climb. I hold the rope.' },
  { id: 'compliment', name: 'One shameless compliment', says: 'one shameless compliment',   cost: 5,   line: 'Probably about your grip strength.' },
  { id: 'hug',        name: 'A hug',                    says: '1 hug',                      cost: 10,  line: 'Full squeeze.' },
  { id: 'tacos',      name: 'Post-climb tacos',         says: 'post-climb tacos',           cost: 25,  line: 'Chalky hands welcome.' },
  { id: 'massage',    name: 'Forearm massage',          says: '1 forearm massage',          cost: 30,  line: 'For pump relief. Obviously.' },
  { id: 'hat',        name: 'Cowboy hat',               says: '1 cowboy hat',               cost: 40,  line: 'Yeehaw included.' },
  { id: 'mystery',    name: '???',                      says: 'the ??? box',                cost: 69,  line: 'Nice.' },
  { id: 'gloves',     name: 'Belay gloves',             says: 'belay gloves',               cost: 90,  line: 'For catching falls in style.' },
  { id: 'ticket',     name: 'A concert ticket',         says: '1 ticket to a local concert', cost: 150, line: 'A local show, live and loud.' }
];
// Kept in pieces so simple number-collecting bots don't find it.
const TEXT_TO = ['+1', '505', '331', '9781'];

// ---------- state ----------
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'brownie-points';
let given = 8;                                  // replaced by points.json
let saved = { spent: [], base: null, pick: null };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
saved.spent = saved.spent.filter(s => MENU.some(m => m.id === s.id));
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
const find = id => MENU.find(m => m.id === id);
// Redemptions sent since the last time points.json changed are held back here.
const held = () => saved.spent.filter(s => s.open).reduce((n, s) => n + find(s.id).cost, 0);
const balance = () => Math.max(0, given - held());
const pts = n => `${n} point${n === 1 ? '' : 's'}`;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const pic = id => el('img', { src: `assets/${id}.webp`, alt: '', width: 440, height: 440 });

// ---------- live 3D gold objects ----------
const gold = import('./assets/gold.js');
function spinner(canvas, secondsPerTurn) {
  const drift = calm ? 0 : Math.PI * 2 / secondsPerTurn;     // radians per second
  let stage = null, want = null, ready = false, on = false, seen = true, raf = 0, last = 0, at = 0, v = drift, x = null, grip = 0;
  const tick = t => {
    raf = 0;
    if (!on || !seen) return;
    const dt = Math.min(.05, last ? (t - last) / 1000 : .016); last = t;
    if (x === null) { v += (drift - v) * (1 - Math.exp(-dt / .7)); at += v * dt; }
    else v *= Math.exp(-dt / .12);                          // holding still, then letting go, doesn't fling it
    if (ready) { stage.draw(at); canvas.style.backgroundImage = ''; }
    raf = requestAnimationFrame(tick);
  };
  const run = () => { if (on && seen && !raf) { last = 0; raf = requestAnimationFrame(tick); } };
  canvas.addEventListener('pointerdown', e => { x = e.clientX; grip = e.timeStamp; v = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (x === null) return;
    const d = (e.clientX - x) * .0115, dt = Math.max(.004, (e.timeStamp - grip) / 1000);
    x = e.clientX; grip = e.timeStamp; at += d; v = Math.max(-9, Math.min(9, v * .5 + d / dt * .5));
  });
  const up = () => { x = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(canvas);
  return {
    async show(id) {
      on = true;
      if (want === id && ready) { run(); return; }
      want = id; ready = false; at = 0; v = drift;
      if (stage) stage.r.clear();
      canvas.style.backgroundImage = `url(assets/${id}.webp)`;   // still picture until the 3D one is ready
      try {
        const { Stage } = await gold;
        stage ??= new Stage(canvas);
        stage.size(Math.round(Math.min(2, devicePixelRatio || 1) * (canvas.clientWidth || 300)));
        await stage.load(id);
        if (want === id) { at = 0; ready = true; run(); }
      } catch (e) { console.warn('Showing a still picture instead of 3D.', e); }
    },
    stop() { on = false; }
  };
}
const hero = spinner($('heroSpin'), 24), turntable = spinner($('itemSpin'), 16);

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

  const goal = find(saved.pick);
  $('goalCard').hidden = !goal;
  if (goal) {
    const left = goal.cost - have;
    const bar = el('i'); bar.style.width = `${Math.min(100, have / goal.cost * 100)}%`;
    const card = el('button', { onclick: () => open(goal) },
      el('div', { className: 'row' },
        el('div', {}, el('p', { className: 'why', textContent: left > 0 ? 'Saving up for' : 'You did it. Ready to redeem' }), el('p', { className: 'what', textContent: goal.name })),
        pic(goal.id)),
      el('div', { className: 'bar' }, bar),
      el('p', { className: 'ends' }, el('span', { textContent: pts(have) }), el('span', { textContent: left > 0 ? `${left} to go` : `Costs ${goal.cost}` })));
    $('goalCard').replaceChildren(card);
  }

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
  $('haveNow').textContent = pts(have); $('costNow').textContent = pts(m.cost);
  $('sheetMath').textContent = can ? `You’ll keep ${pts(have - m.cost)}` : `${left} to go`;
  const fill = $('sheetBar');
  fill.style.transition = 'none'; fill.style.width = '0%'; void fill.offsetWidth; fill.style.transition = '';
  $('redeem').hidden = !can; $('redeem').textContent = `Redeem for ${pts(m.cost)}`;
  const pinned = saved.pick === m.id;
  $('pin').hidden = can; $('pin').className = 'btn quiet solid';
  $('pin').textContent = pinned ? 'Stop saving for this' : 'Save up for this';
  $('sheet').showModal(); requestAnimationFrame(() => { fill.style.width = `${Math.min(100, have / m.cost * 100)}%`; }); document.body.classList.add('locked'); hero.stop(); turntable.show(m.id);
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
$('pin').onclick = () => { saved.pick = saved.pick === current.id ? null : current.id; keep(); close(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); };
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
