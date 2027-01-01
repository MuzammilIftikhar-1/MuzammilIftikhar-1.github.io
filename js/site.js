{
  // Videos load only when someone presses play.
  for (const b of document.querySelectorAll('.play')) b.addEventListener('click', () => {
    const v = document.createElement('video');
    Object.assign(v, { src: b.dataset.video, controls: true, loop: true, muted: true, playsInline: true, className: 'vid' });
    v.setAttribute('aria-label', b.getAttribute('aria-label').replace('Play video: ', ''));
    b.replaceWith(v); v.focus(); v.play().catch(() => {});
  });

  // Project filter
  const grid = document.querySelector('.grid');
  for (const b of document.querySelectorAll('.filter button')) b.addEventListener('click', () => {
    for (const o of document.querySelectorAll('.filter button')) o.setAttribute('aria-pressed', o === b);
    const f = b.dataset.f;
    grid.classList.toggle('few', f !== 'all');
    for (const a of grid.children) a.hidden = f !== 'all' && a.dataset.c !== f;
  });

  // Hero demo: one enemy, one behaviour tree.
  const cv = document.querySelector('.demo canvas'), g = cv.getContext('2d');
  const W = 640, H = 376, nodes = [...document.querySelectorAll('.tree li')], say = document.querySelector('.tree p');
  const pillars = [[190, 120, 30], [420, 105, 34], [300, 255, 36], [505, 275, 28], [110, 285, 24]];
  const beat = [[70, 60], [310, 60], [580, 60], [585, 190], [400, 200], [200, 200], [60, 200]];
  const tour = [[560, 335], [400, 330], [215, 325], [60, 335], [45, 215], [195, 190], [300, 185], [390, 185], [580, 195]];
  const en = { x: 70, y: 60, a: 0, i: 1 }, pl = { x: 560, y: 335, i: 1 };
  let state = 3, seen = null, lost = 0, held = false, last = 0, t = 0, shown = -1, on = true;
  const lines = ['In range. The enemy attacks.', 'Player in sight. The enemy gives chase.', 'Lost sight. It checks the last known position.', 'Nothing in sight. The enemy follows its patrol route.'];
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clear = (a, b) => pillars.every(([x, y, r]) => {
    const dx = b.x - a.x, dy = b.y - a.y, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(a.x + dx * k - x, a.y + dy * k - y) > r;
  });
  const keep = o => {
    for (const [x, y, r] of pillars) { const d = Math.hypot(o.x - x, o.y - y) || 1, m = r + 13; if (d < m) { const s = (o.y - y) * .25, c = (o.x - x) * .25; o.x = x + (o.x - x - s) / d * m; o.y = y + (o.y - y + c) / d * m; } }
    o.x = Math.max(18, Math.min(W - 18, o.x)); o.y = Math.max(18, Math.min(H - 18, o.y));
  };
  const walk = (o, x, y, v) => { const d = Math.hypot(x - o.x, y - o.y); if (d > 2) { const k = Math.min(v, d) / d; o.x += (x - o.x) * k; o.y += (y - o.y) * k; } keep(o); return d; };
  const turn = (x, y, dt) => { let d = Math.atan2(y - en.y, x - en.x) - en.a; d = Math.atan2(Math.sin(d), Math.cos(d)); en.a += d * Math.min(1, dt * 7); };
  const sees = () => { const d = far(en, pl); if (d > 170) return false; let q = Math.atan2(pl.y - en.y, pl.x - en.x) - en.a; q = Math.atan2(Math.sin(q), Math.cos(q)); return (Math.abs(q) < .62 || d < 42) && clear(en, pl); };
  const step = dt => {
    t += dt;
    if (!held) { const p = tour[pl.i]; if (walk(pl, p[0], p[1], 92 * dt) < 8) pl.i = (pl.i + 1) % tour.length; }
    if (sees()) { seen = { x: pl.x, y: pl.y }; lost = 0; state = far(en, pl) < 48 ? 0 : 1; }
    else if (seen && (lost += dt) < 3.5) state = 2; else { seen = null; state = 3; }
    if (state === 0) turn(pl.x, pl.y, dt);
    else if (state < 3) { turn(seen.x, seen.y, dt); if (walk(en, seen.x, seen.y, (state === 1 ? 66 : 54) * dt) < 10 && state === 2) en.a += dt * 2.6; }
    else { const p = beat[en.i]; turn(p[0], p[1], dt); if (walk(en, p[0], p[1], 52 * dt) < 10) en.i = (en.i + 1) % beat.length; }
  };
  const draw = () => {
    const k = cv.width / W; g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = '#14504b'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 47) for (let x = (y / 47 % 2) * 40 - 40; x < W; x += 80) { g.fillStyle = (x * 7 + y * 3) % 5 < 2 ? '#195a54' : '#16554f'; g.fillRect(x + 1, y + 1, 78, 45); }
    g.strokeStyle = '#4b8c84'; g.lineWidth = 2; g.setLineDash([3, 9]); g.beginPath(); beat.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(en.x, en.y);
    for (let i = -90; i <= 90; i++) { const a = en.a + i / 90 * .62; let r = 170; for (const [x, y, q] of pillars) { const dx = x - en.x, dy = y - en.y, p = dx * Math.cos(a) + dy * Math.sin(a), s = dx * dx + dy * dy - p * p; if (p > 0 && s < q * q) r = Math.min(r, p - Math.sqrt(q * q - s)); } g.lineTo(en.x + Math.cos(a) * r, en.y + Math.sin(a) * r); }
    g.closePath(); g.fillStyle = state < 2 ? 'rgba(255,138,92,.42)' : 'rgba(207,234,221,.26)'; g.fill();
    for (const [x, y, r] of pillars) { g.fillStyle = 'rgba(3,24,22,.5)'; g.beginPath(); g.ellipse(x + 9, y + 12, r, r, 0, 0, 7); g.fill(); g.fillStyle = '#7fa89f'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#a8cbc2'; g.beginPath(); g.arc(x - 3, y - 4, r * .74, 0, 7); g.fill(); g.strokeStyle = '#6a948b'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - r * .5, y - 3); g.lineTo(x - 2, y + r * .2); g.lineTo(x + r * .2, y + r * .55); g.stroke(); }
    if (state === 2 && seen) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(seen.x - 7, seen.y - 7); g.lineTo(seen.x + 7, seen.y + 7); g.moveTo(seen.x + 7, seen.y - 7); g.lineTo(seen.x - 7, seen.y + 7); g.stroke(); }
    for (const o of [pl, en]) { g.fillStyle = 'rgba(3,24,22,.5)'; g.beginPath(); g.ellipse(o.x + 4, o.y + 6, 14, 13, 0, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(pl.x, pl.y, 11, 0, 7); g.fill(); g.fillStyle = '#0a2e2c'; g.beginPath(); g.arc(pl.x, pl.y, 5, 0, 7); g.fill();
    g.save(); g.translate(en.x, en.y); g.rotate(en.a); g.fillStyle = '#ff8a5c'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); g.fillStyle = '#fff0e9'; g.beginPath(); g.moveTo(3, -11); g.lineTo(17, -7); g.lineTo(6, -2); g.moveTo(3, 11); g.lineTo(17, 7); g.lineTo(6, 2); g.fill(); g.restore();
    if (state === 0) { const p = t * 2.4 % 1; g.strokeStyle = `rgba(255,255,255,${1 - p})`; g.lineWidth = 4; g.beginPath(); g.arc(en.x, en.y, 16 + p * 34, en.a - .9, en.a + .9); g.stroke(); }
    g.font = '700 15px Archivo,Arial'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(held ? 'You' : 'Player', pl.x, pl.y - 18);
    if (shown !== state) { shown = state; nodes.forEach((n, i) => n.classList.toggle('on', i === state)); say.textContent = lines[state]; }
  };
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d); draw(); };
  const move = e => { const r = cv.getBoundingClientRect(); held = true; pl.x = (e.clientX - r.left) / r.width * W; pl.y = (e.clientY - r.top) / r.height * H; keep(pl); if (still) { step(.05); draw(); } };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move);
  cv.addEventListener('pointerleave', () => { held = false; });
  cv.addEventListener('blur', () => { held = false; });
  cv.addEventListener('keydown', e => { const m = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]; if (!m) return; e.preventDefault(); held = true; pl.x += m[0]; pl.y += m[1]; keep(pl); if (still) { step(.1); draw(); } });
  for (let i = 0; i < 90; i++) step(.03);
  const ro = new ResizeObserver(size); ro.observe(cv);
  const io = new IntersectionObserver(e => { on = e[0].isIntersecting; }); io.observe(cv);
  const loop = now => { const dt = Math.min(.04, (now - last) / 1000); last = now; if (on) { step(dt); draw(); } requestAnimationFrame(loop); };
  if (!still) requestAnimationFrame(loop);
}
