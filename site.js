const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* top bar, and everything that follows the scroll */
const top_ = $('.top'), grow = $('.grow'), words = $('.words'); let lastY = scrollY;
if (words) words.innerHTML = words.textContent.trim().split(/\s+/).map((w) => `<span>${w}</span>`).join(' ');
const spans = words ? $$('span', words) : [];
const onScroll = () => {
  const y = scrollY; top_.classList.toggle('solid', y > 40); if (Math.abs(y - lastY) > 6) { top_.classList.toggle('away', y > lastY && y > 300); lastY = y; }
  if (grow && !calm) { const r = grow.getBoundingClientRect(), k = clamp(-r.top / (r.height - innerHeight) * 1.5), q = 1 - k; grow.style.setProperty('--x', `${q * (innerWidth > 760 ? 27 : 7)}%`); grow.style.setProperty('--y', `${q * 20}%`); grow.style.setProperty('--r', `${q * 28}px`); grow.style.setProperty('--o', clamp(k * 3 - 1.7)); }
  if (words && !calm) { const r = words.getBoundingClientRect(), k = clamp((innerHeight * .82 - r.top) / (r.height + innerHeight * .3)); spans.forEach((s, i) => s.classList.toggle('on', i / spans.length < k)); }
};
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in2'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); $$('.up').forEach((e) => seen.observe(e));

/* film: only plays while it can be seen, and can be stopped */
$$('video').forEach((v) => { let off = calm; const b = v.parentElement.querySelector('.stop'), sync = () => { if (b) b.textContent = v.paused ? 'להפעיל וידאו' : 'לעצור וידאו'; }; v.addEventListener('play', sync); v.addEventListener('pause', sync); sync(); b?.addEventListener('click', () => { off = !v.paused; if (off) v.pause(); else v.play().catch(() => {}); }); new IntersectionObserver(([e]) => { if (e.isIntersecting && !off) v.play().catch(() => {}); else v.pause(); }, { threshold: .1 }).observe(v); });

/* the tour: the picture belongs to whichever paragraph is in the middle */
const steps = $$('.steps > div'), pics = $$('.stick img'); if (steps.length) { let now = -1; const show = (i) => { if (i === now) return; pics.forEach((p, j) => { p.classList.toggle('was', j === now); p.classList.toggle('on', j === i); p.style.zIndex = j === i ? 2 : j === now ? 1 : 0; }); steps.forEach((s, j) => s.classList.toggle('on', j === i)); now = i; }; show(0); const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) show(steps.indexOf(e.target)); }), { rootMargin: '-49% 0px -49% 0px' }); steps.forEach((s) => io.observe(s)); }

/* the big name in the footer leans away from the mouse */
const big = $('footer .big'); if (big && !calm) { const L = $$('span', big); big.addEventListener('pointermove', (e) => L.forEach((s) => { const r = s.getBoundingClientRect(), d = (e.clientX - r.left - r.width / 2) / innerWidth, k = Math.max(0, 1 - Math.abs(d) * 6); s.style.transform = `translateY(${-k * 22}%) rotate(${-Math.sign(d) * k * 12}deg)`; })); big.addEventListener('pointerleave', () => L.forEach((s) => { s.style.transform = ''; })); }

/* the mess: real falling letters you can grab and throw, and a button that puts them back in order */
const box = $('.letters'); if (box && window.Matter) (async () => {
  await document.fonts.load('900 100px Rubik', 'BALGNMES'); const TEXT = [...'BALAGAN', ...'GAMES'], COL = ['#ffffff', '#ffffff', '#8d9196', '#ffffff', '#6f7379', '#ffffff', '#c6c8cb', '#54585d', '#ffffff', '#6f7379', '#ffffff', '#a2a5aa'];
  const btn = $('.tidy'), c = document.createElement('canvas').getContext('2d'); let W, H, items = [], engine, walls, neat = calm, grab = null, raf = 0, visible = true, size = 0;
  const M = window.Matter;
  const build = () => { W = box.clientWidth; H = box.clientHeight; size = Math.min(W * (W < 760 ? .25 : .155), H * .29); box.replaceChildren(); engine = M.Engine.create({ gravity: { y: 1.5 } }); c.font = `900 ${size}px Rubik`;
    items = TEXT.map((t, i) => { const m = c.measureText(t), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, el = document.createElement('b'); el.innerHTML = `<i style="left:${(m.width / 2 + m.actualBoundingBoxLeft - w / 2).toFixed(1)}px;top:${(size / 2 - ((size - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent + h / 2)).toFixed(1)}px">${t}</i>`; el.style.cssText = `--c:${COL[i]};width:${w}px;height:${h}px;font-size:${size}px`; box.append(el);
      const b = M.Bodies.rectangle(W * (.12 + .76 * ((i * 5) % 12) / 11), -size * (.6 + i * .55), w * .96, h * .97, { restitution: .28, friction: .55, density: .002, angle: (i % 2 ? 1 : -1) * (.3 + (i % 5) * .22), chamfer: { radius: size * .04 } }); return { el, b, w, h, x: 0, y: 0, a: 0 }; });
    // two neat lines, for when somebody finally tidies up
    const line = (from, to, y) => { const L = items.slice(from, to), g = size * .05, all = L.reduce((s, q) => s + q.w + g, -g); let x = (W - all) / 2; for (const q of L) { q.tx = x + q.w / 2; q.ty = y; x += q.w + g; } }; line(0, 7, H - size * 1.2); line(7, 12, H - size * .42);
    const k = Math.max(...[[0, 7], [7, 12]].map(([a, b]) => items.slice(a, b).reduce((s, q) => s + q.w + size * .05, 0))) / (W * .92); if (k > 1) for (const q of items) q.tx = W / 2 + (q.tx - W / 2) / k; for (const q of items) q.s = k > 1 ? 1 / k : 1;
    const o = { isStatic: true, friction: .8 }; walls = [M.Bodies.rectangle(W / 2, H + 60, W * 3, 120, o), M.Bodies.rectangle(-60, H / 2 - H * 2, 120, H * 6, o), M.Bodies.rectangle(W + 60, H / 2 - H * 2, 120, H * 6, o)]; M.Composite.add(engine.world, [...walls, ...items.map((q) => q.b)]); if (neat) items.forEach((q) => { q.x = q.tx; q.y = q.ty; q.a = 0; q.k = q.s; }); place(); };
  const place = () => { for (const q of items) q.el.style.transform = `translate(${q.x - q.w / 2}px, ${q.y - q.h / 2}px) rotate(${q.a}rad) scale(${q.k ?? 1})`; };
  let last = performance.now(); const tick = (t) => { raf = requestAnimationFrame(tick); if (!visible) { last = t; return; } const dt = Math.min(32, t - last); last = t;
    if (neat) { const e = 1 - Math.exp(-dt * .008); for (const q of items) { q.x += (q.tx - q.x) * e; q.y += (q.ty - q.y) * e; q.a += (0 - q.a) * e; q.k = (q.k ?? 1) + (q.s - (q.k ?? 1)) * e; } }
    else { M.Engine.update(engine, dt / 2); M.Engine.update(engine, dt / 2); for (const q of items) { if (q.b.position.y > H + 300) M.Body.setPosition(q.b, { x: W / 2, y: -size }); q.x = q.b.position.x; q.y = q.b.position.y; q.a = q.b.angle; q.k = (q.k ?? 1) + (1 - (q.k ?? 1)) * .15; } } place(); };
  const at = (e) => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  box.addEventListener('pointerdown', (e) => { if (neat) mess(true); const i = [...box.children].indexOf(e.target.closest('b')); if (i < 0) return; const p = at(e), b = items[i].b; grab = M.Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, stiffness: .12, damping: .1, length: 0 }); M.Composite.add(engine.world, grab); box.classList.add('held'); if (e.pointerType === 'mouse') box.setPointerCapture(e.pointerId); });
  let prev = null; box.addEventListener('pointermove', (e) => { const p = at(e); if (grab) grab.pointA = p; else if (!neat && prev && e.pointerType === 'mouse') { const vx = p.x - prev.x, vy = p.y - prev.y, v = Math.hypot(vx, vy); if (v > 5) for (const q of items) if (M.Bounds.contains(q.b.bounds, p)) M.Body.setVelocity(q.b, { x: q.b.velocity.x + clamp(vx * .16, -9, 9), y: q.b.velocity.y + clamp(vy * .16, -11, 6) }); } prev = p; });
  const drop = () => { if (grab) { M.Composite.remove(engine.world, grab); grab = null; } box.classList.remove('held'); }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, drop);
  const label = () => { btn.textContent = neat ? 'לעשות בלגן' : 'לעשות סדר'; }; const mess = (kick) => { neat = false; label(); for (const q of items) { M.Body.setPosition(q.b, { x: q.x, y: q.y }); M.Body.setAngle(q.b, q.a); M.Body.setVelocity(q.b, kick ? { x: (Math.random() - .5) * 22, y: -8 - Math.random() * 14 } : { x: 0, y: 0 }); M.Body.setAngularVelocity(q.b, (Math.random() - .5) * .3); } };
  btn.addEventListener('click', () => { if (neat) mess(true); else { drop(); neat = true; label(); } }); label(); build(); requestAnimationFrame(tick); new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(box); let r = 0; addEventListener('resize', () => { clearTimeout(r); r = setTimeout(() => { if (Math.abs(box.clientWidth - W) > 2 || Math.abs(box.clientHeight - H) > 120) build(); }, 200); });
})();
