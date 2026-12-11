/* L4 · Attrattore di Lorenz: due traiettorie quasi identiche che si separano (RK4) */
(function () {
  const cv = V.$('#lzCanvas'), plot = V.$('#lzPlot'), tag = V.$('#lzTag');
  const rS = V.$('#lzR'), sS = V.$('#lzS'), rO = V.$('#lzROut'), sO = V.$('#lzSOut'), epsB = V.$('#lzEps');
  const BETA = 8 / 3, EPS = [1e-3, 1e-6, 1e-9, 1e-12];
  let ei = 2, A, B, tA, tB, t, log, yaw = 0.5, pitch = -0.3, drag = null;
  const f = (p, s, r) => [s * (p[1] - p[0]), p[0] * (r - p[2]) - p[1], p[0] * p[1] - BETA * p[2]];
  function rk4(p, h, s, r) {
    const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
    const k1 = f(p, s, r), k2 = f(add(p, k1, h / 2), s, r), k3 = f(add(p, k2, h / 2), s, r), k4 = f(add(p, k3, h), s, r);
    return [p[0] + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), p[1] + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]), p[2] + h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2])];
  }
  function reset() {
    A = [1, 1, 20]; B = [1 + EPS[ei], 1, 20]; tA = []; tB = []; t = 0; log = [];
    epsB.textContent = 'Distanza iniziale: ' + EPS[ei].toExponential(0).replace('e', 'e');
  }
  rS.addEventListener('input', () => (rO.textContent = (+rS.value).toFixed(1).replace('.', ',')));
  sS.addEventListener('input', () => (sO.textContent = (+sS.value).toFixed(1).replace('.', ',')));
  V.$('#lzReset').addEventListener('click', reset);
  epsB.addEventListener('click', () => { ei = (ei + 1) % EPS.length; reset(); });
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag) { yaw = drag.yaw + (e.clientX - drag.x) * 0.01; pitch = V.clamp(drag.pitch + (e.clientY - drag.y) * 0.008, -1.4, 1.4); } });
  cv.addEventListener('pointerup', () => (drag = null));

  function draw(dt) {
    const s = +sS.value, r = +rS.value, h = 0.004;
    const steps = Math.round(Math.min(dt, 0.04) / 0.016 * 4) + 1;
    for (let i = 0; i < steps; i++) {
      A = rk4(A, h, s, r); B = rk4(B, h, s, r); t += h;
      if (i % 2 === 0) { tA.push(A); tB.push(B); if (tA.length > 1600) { tA.shift(); tB.shift(); } }
    }
    const d = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
    if (!log.length || t - log[log.length - 1][0] > 0.05) { log.push([t, Math.log10(Math.max(d, 1e-16))]); if (log.length > 600) log.shift(); }
    tag.textContent = `t = ${t.toFixed(1)} · distanza: ${d < 1e-3 ? d.toExponential(1) : d.toFixed(2)}`;
    if (!drag) yaw += dt * 0.08;
    const { ctx, w, h: H } = V.fit2D(cv, 2);
    ctx.fillStyle = 'rgba(2,3,5,1)'; ctx.fillRect(0, 0, w, H);
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const S = Math.min(w, H) / 62, cx = w / 2, cy = H / 2;
    const P = (p) => { const x = p[0], y = p[1], z = p[2] - 25; const X = x * cyw - y * syw, Y = x * syw + y * cyw; const Z2 = Y * sp + z * cp; return [cx + X * S, cy - Z2 * S]; };
    const line = (tr, col) => {
      ctx.lineWidth = 1.2;
      for (let i = 1; i < tr.length; i++) {
        if (i % 40 === 1) { if (i > 1) ctx.stroke(); ctx.strokeStyle = col.replace('A', (0.08 + 0.85 * i / tr.length).toFixed(2)); ctx.beginPath(); const q = P(tr[i - 1]); ctx.moveTo(q[0], q[1]); }
        const q = P(tr[i]); ctx.lineTo(q[0], q[1]);
      }
      ctx.stroke();
    };
    ctx.globalCompositeOperation = 'lighter';
    line(tA, 'rgba(185,205,255,A)'); line(tB, 'rgba(200,140,255,A)');
    ctx.globalCompositeOperation = 'source-over';
    [[A, '#e6ecff'], [B, '#d6b4ff']].forEach(([p, c]) => { const q = P(p); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(q[0], q[1], 4, 0, Math.PI * 2); ctx.fill(); });
    // grafico log10(distanza)
    const pl = V.fit2D(plot, 2), c2 = pl.ctx; c2.clearRect(0, 0, pl.w, pl.h);
    const t0 = Math.max(0, t - 30), y = (v) => pl.h - 12 - (v + 13) / 15 * (pl.h - 22);
    c2.strokeStyle = 'rgba(185,205,255,.08)'; c2.font = '9px "IBM Plex Mono",monospace'; c2.fillStyle = 'rgba(154,161,176,.6)';
    [-12, -8, -4, 0].forEach((v) => { c2.beginPath(); c2.moveTo(30, y(v)); c2.lineTo(pl.w, y(v)); c2.stroke(); c2.fillText('1e' + v, 2, y(v) + 3); });
    c2.strokeStyle = '#ffd59a'; c2.lineWidth = 1.5; c2.beginPath();
    log.forEach(([tt, v], i) => { if (tt < t0) return; const x = 30 + (tt - t0) / 30 * (pl.w - 34); i && log[i - 1][0] >= t0 ? c2.lineTo(x, y(v)) : c2.moveTo(x, y(v)); });
    c2.stroke(); c2.lineWidth = 1;
    c2.fillStyle = 'rgba(154,161,176,.7)'; c2.fillText('distanza tra le traiettorie (scala log) →  tempo', 34, 10);
  }
  V.register({ el: cv, init() { reset(); }, update: draw });
})();
