/* 07 · Quarta dimensione: un ipercubo che ruota in 4D, proiettato in 3D, poi sullo schermo.
   Scorrendo ti avvicini e ci entri; poi giri attorno con dito, mouse o giroscopio. */
(function () {
  const sec = V.$('#quarta'), cv = V.$('#tesCanvas'), ui = V.$('#qUi'), hint = V.$('#qHint'), depth = V.$('#qDepth');
  const lines = V.$$('#qText .q-l');
  // 16 vertici (±1,±1,±1,±1) e 32 spigoli (differiscono in una sola coordinata)
  const VERT = [];
  for (let i = 0; i < 16; i++) VERT.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  const EDGE = [];
  for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) { const j = i ^ (1 << b); if (j > i) EDGE.push([i, j]); }
  const DUST = Array.from({ length: 420 }, () => { const r = 2.5 + Math.random() * 16, u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u); return [s * Math.cos(a) * r, u * r, s * Math.sin(a) * r, Math.random()]; });
  const PL = { xw: [0, 3], yw: [1, 3], zw: [2, 3], xy: [0, 1] };
  let plane = 'xw', ang = 0, ang2 = 0, yaw = 0.6, pitch = 0.35, drag = null, prog = 0, free = false, dCur = 20;

  V.$$('#qPlane button').forEach((b) => b.addEventListener('click', () => { V.$$('#qPlane button').forEach((x) => x.classList.toggle('on', x === b)); plane = b.dataset.p; }));
  cv.addEventListener('pointerdown', (e) => { if (!free) return; drag = { x: e.clientX, y: e.clientY, yaw, pitch }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag) { yaw = drag.yaw + (e.clientX - drag.x) * 0.006; pitch = V.clamp(drag.pitch + (e.clientY - drag.y) * 0.005, -1.45, 1.45); } });
  cv.addEventListener('pointerup', () => (drag = null)); cv.addEventListener('pointercancel', () => (drag = null));
  cv.addEventListener('wheel', (e) => { if (!free || !e.ctrlKey) return; e.preventDefault(); depth.value = V.clamp(+depth.value + e.deltaY * 0.002, 0, 1); V.paint(depth); }, { passive: false });
  // pizzico con due dita per entrare/uscire
  const touches = new Map(); let pinch0 = null;
  cv.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { pinch0 = { d: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY), v: +depth.value }; drag = null; } }, { passive: true });
  cv.addEventListener('touchmove', (e) => { if (pinch0 && e.touches.length === 2 && free) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); depth.value = V.clamp(pinch0.v - (d / pinch0.d - 1) * 0.5, 0, 1); V.paint(depth); } }, { passive: true });
  cv.addEventListener('touchend', () => (pinch0 = null)); void touches;

  function rot4(p, i, j, a) { const c = Math.cos(a), s = Math.sin(a), q = p.slice(); q[i] = p[i] * c - p[j] * s; q[j] = p[i] * s + p[j] * c; return q; }
  const ease = (x) => 1 - Math.pow(1 - V.clamp(x, 0, 1), 3);

  function update(dt, t) {
    // avanzamento dello scroll dentro la sezione
    const r = sec.getBoundingClientRect(), span = r.height - innerHeight;
    prog = V.clamp(-r.top / span, 0, 1);
    const wasFree = free; free = prog > 0.62;
    if (free !== wasFree) { ui.classList.toggle('on', free); cv.classList.toggle('free', free); }
    lines.forEach((l) => { const a = +l.dataset.a, b = +l.dataset.b, k = (prog - a) / (b - a); l.style.opacity = k < 0 || k > 1 ? 0 : Math.min(1, Math.sin(Math.PI * k) * 1.6).toFixed(3); l.style.transform = `translateY(${((0.5 - k) * 30).toFixed(1)}px)`; });
    const target = free ? 0.15 + (+depth.value) * 6 : 1.05 + (20 - 1.05) * (1 - V.smooth(0, 0.62, prog));
    dCur += (target - dCur) * (1 - Math.pow(0.02, dt));
    if (!free && !drag) yaw += dt * 0.12;
    if (free) hint.textContent = dCur < 0.72 ? 'sei nel cubo interno · trascina per guardarti attorno' : dCur < 1.5 ? 'sei dentro l’ipercubo · trascina per guardarti attorno' : 'trascina per girarti attorno · profondità per entrare';

    ang += dt * 0.42; ang2 += dt * 0.11;
    const [pi, pj] = PL[plane];
    const look = V.gyroOn ? 1.1 : 0.25;
    const Y = yaw + V.tilt.x * look, P = V.clamp(pitch + V.tilt.y * look * 0.7, -1.5, 1.5);
    const cyw = Math.cos(Y), syw = Math.sin(Y), cp = Math.cos(P), sp = Math.sin(P);
    // camera in orbita (o dentro) attorno all'origine
    const cam = [dCur * cp * Math.sin(Y), dCur * sp, dCur * cp * Math.cos(Y)];
    const fw = [-cp * Math.sin(Y), -sp, -cp * Math.cos(Y)], rt = [Math.cos(Y), 0, -Math.sin(Y)];
    const up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
    void cyw; void syw;
    const { ctx, w, h } = V.fit2D(cv, V.isTouch ? 1.75 : 2);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    const F = Math.min(w, h) * 0.9;
    const toCam = (p) => { const d = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]]; return [d[0] * rt[0] + d[1] * rt[1] + d[2] * rt[2], d[0] * up[0] + d[1] * up[1] + d[2] * up[2], d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2]]; };
    const scr = (c) => [w / 2 + c[0] / c[2] * F, h / 2 - c[1] / c[2] * F];
    // polvere: dà la parallasse quando sei dentro
    for (const d of DUST) { const c = toCam(d); if (c[2] < 0.1) continue; const s = scr(c); const a = Math.min(0.6, 1.6 / c[2]) * (0.4 + d[3] * 0.6); ctx.fillStyle = `rgba(200,214,255,${a.toFixed(3)})`; ctx.fillRect(s[0], s[1], 1.3, 1.3); }
    // vertici: rotazione 4D → proiezione prospettica 4D→3D
    const Dw = 3;
    const P3 = VERT.map((v) => {
      let q = rot4(v, pi, pj, ang); q = rot4(q, 1, 2, ang2 * 0.6);
      const k = Dw / (Dw - q[3]);
      return { c: toCam([q[0] * k, q[1] * k, q[2] * k]), w: q[3] };
    });
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    const near = 0.06;
    for (const [i, j] of EDGE) {
      let a = P3[i].c, b = P3[j].c;
      if (a[2] < near && b[2] < near) continue;
      if (a[2] < near || b[2] < near) { const tt = (near - a[2]) / (b[2] - a[2]); const m = [a[0] + (b[0] - a[0]) * tt, a[1] + (b[1] - a[1]) * tt, near]; if (a[2] < near) a = m; else b = m; }
      const s1 = scr(a), s2 = scr(b);
      const wm = (P3[i].w + P3[j].w) / 2, k = (wm + 1) / 2;                 // 0 = "dentro" in 4D, 1 = "fuori"
      const col = [Math.round(180 + 10 * k), Math.round(140 + 65 * k), 255];
      const dz = Math.max(0.3, (a[2] + b[2]) / 2), al = V.clamp(2.2 / dz, 0.25, 1);
      ctx.strokeStyle = `rgba(${col},${(0.12 * al).toFixed(3)})`; ctx.lineWidth = Math.min(10, 6 / dz + 2); ctx.beginPath(); ctx.moveTo(s1[0], s1[1]); ctx.lineTo(s2[0], s2[1]); ctx.stroke();
      ctx.strokeStyle = `rgba(${col},${(0.85 * al).toFixed(3)})`; ctx.lineWidth = Math.min(3, 1.4 / dz + 0.6); ctx.beginPath(); ctx.moveTo(s1[0], s1[1]); ctx.lineTo(s2[0], s2[1]); ctx.stroke();
    }
    for (const p of P3) { if (p.c[2] < near) continue; const s = scr(p.c), rr = V.clamp(5 / p.c[2], 1.5, 9); const g = ctx.createRadialGradient(s[0], s[1], 0, s[0], s[1], rr * 3); g.addColorStop(0, 'rgba(235,240,255,.95)'); g.addColorStop(1, 'rgba(185,205,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s[0], s[1], rr * 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
    // vignettatura
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.75)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    void t;
  }
  V.register({ el: sec, init() { V.paint(depth); }, update, resize() {} });
})();
