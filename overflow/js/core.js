/* OBLIVION0x9 — core: utilità, giroscopio, scene manager, scroll */
window.V = (function () {
  const V = {};
  V.$ = (s, r = document) => r.querySelector(s);
  V.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  V.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  V.lerp = (a, b, t) => a + (b - a) * t;
  V.smooth = (a, b, x) => { const t = V.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  V.isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
  V.fmt = (v, d = 2) => Number(v).toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });

  V.fit2D = (canvas, cap = 2) => {
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    const w = Math.max(1, Math.round(canvas.clientWidth)), h = Math.max(1, Math.round(canvas.clientHeight));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, dpr };
  };

  /* coordinate di un puntatore relative a un elemento */
  V.local = (e, el) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  /* ---------- giroscopio + mouse → V.tilt ---------- */
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 }; V.tilt = tilt; V.gyroOn = false;
  let base = null;
  function onOrient(e) {
    if (e.beta == null) return;
    if (!base) base = { b: e.beta, g: e.gamma || 0 };
    tilt.tx = V.clamp(((e.gamma || 0) - base.g) / 25, -1, 1);
    tilt.ty = V.clamp((e.beta - base.b) / 25, -1, 1);
    base.b += (e.beta - base.b) * 0.004; base.g += ((e.gamma || 0) - base.g) * 0.004;
  }
  function enableGyro() {
    const D = window.DeviceOrientationEvent;
    const go = () => { if (V.gyroOn) return; addEventListener('deviceorientation', onOrient, true); V.gyroOn = true; base = null; V.$$('.gyro-btn').forEach((b) => { b.classList.add('on'); b.textContent = '◉ giroscopio attivo'; }); };
    if (D && typeof D.requestPermission === 'function') D.requestPermission().then((s) => s === 'granted' && go()).catch(() => {});
    else go();
  }
  V.enableGyro = enableGyro; V.recenter = () => { base = null; };
  addEventListener('pointermove', (e) => {
    if (V.gyroOn || e.pointerType === 'touch') return;
    tilt.tx = e.clientX / innerWidth * 2 - 1; tilt.ty = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });

  /* ---------- scene: girano solo quando visibili ---------- */
  const scenes = [];
  V.register = (s) => { s.visible = false; s.ready = false; scenes.push(s); return s; };
  let last = performance.now(); V.time = 0;
  function tick() {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; V.time += dt;
    const k = 1 - Math.pow(0.002, dt);
    tilt.x += (tilt.tx - tilt.x) * k; tilt.y += (tilt.ty - tilt.y) * k;
    for (const s of scenes) if (s.visible && s.ready && s.update) {
      try { s.update(dt, V.time); } catch (err) { console.error(err); s.update = null; }
    }
  }
  function observe() {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      const s = scenes.find((x) => x.el === en.target); if (!s) return;
      s.visible = en.isIntersecting;
      if (s.visible && !s.ready) { s.ready = true; try { s.init && s.init(); } catch (err) { console.error(err); } }
    }), { rootMargin: '150px 0px' });
    scenes.forEach((s) => io.observe(s.el));
  }
  let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => scenes.forEach((s) => s.ready && s.resize && s.resize()), 150); });

  /* ---------- KaTeX, slider, reveal ---------- */
  V.tex = (el, src) => { try { katex.render(src, el, { displayMode: el.tagName === 'DIV', throwOnError: false }); } catch (e) { el.textContent = src; } };
  V.paint = (inp) => inp.style.setProperty('--p', ((inp.value - inp.min) / (inp.max - inp.min) * 100) + '%');

  V.initCore = () => {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    if (window.katex) V.$$('[data-tex]').forEach((el) => V.tex(el, el.dataset.tex));
    V.$$('input[type=range]').forEach((i) => { V.paint(i); i.addEventListener('input', () => V.paint(i)); });
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true, syncTouch: false });
    V.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => { lenis.raf(t * 1000); tick(); });
    gsap.ticker.lagSmoothing(0);
    V.$$('[data-go], #dots a').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault(); lenis.scrollTo(a.dataset.go || a.getAttribute('href'), { duration: 2 });
    }));
    if (V.isTouch && 'DeviceOrientationEvent' in window) {
      V.$$('.gyro-btn').forEach((gb) => {
        gb.hidden = false;
        gb.addEventListener('click', () => { if (!V.gyroOn) enableGyro(); else base = null; });
      });
      if (typeof DeviceOrientationEvent.requestPermission !== 'function') enableGyro();
    }
  };
  V.initLate = () => {
    V.$$('.reveal').forEach((el) => gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
    const links = V.$$('#dots a');
    links.forEach((a) => {
      const sec = V.$(a.getAttribute('href')); if (!sec) return;
      ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (st) => { if (st.isActive) { links.forEach((l) => l.classList.remove('on')); a.classList.add('on'); } } });
    });
    observe();
  };
  return V;
})();
