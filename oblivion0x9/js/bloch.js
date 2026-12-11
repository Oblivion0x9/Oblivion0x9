/* L1 · Sfera di Bloch: un qubit vero (ampiezze complesse) e le porte H X Y Z S T */
(function () {
  const cv = V.$('#blochCanvas'), tag = V.$('#blochTag'), eqEl = V.$('#blochEq'), out = V.$('#blochOut');
  const p0 = V.$('#p0'), p1 = V.$('#p1'), b0 = V.$('#p0bar'), b1 = V.$('#p1bar');
  // numeri complessi [re, im]
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const ca = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const r2 = Math.SQRT1_2;
  const GATES = {
    H: { m: [[[r2, 0], [r2, 0]], [[r2, 0], [-r2, 0]]], ax: [r2, 0, r2], ang: Math.PI },
    X: { m: [[[0, 0], [1, 0]], [[1, 0], [0, 0]]], ax: [1, 0, 0], ang: Math.PI },
    Y: { m: [[[0, 0], [0, -1]], [[0, 1], [0, 0]]], ax: [0, 1, 0], ang: Math.PI },
    Z: { m: [[[1, 0], [0, 0]], [[0, 0], [-1, 0]]], ax: [0, 0, 1], ang: Math.PI },
    S: { m: [[[1, 0], [0, 0]], [[0, 0], [0, 1]]], ax: [0, 0, 1], ang: Math.PI / 2 },
    T: { m: [[[1, 0], [0, 0]], [[0, 0], [r2, r2]]], ax: [0, 0, 1], ang: Math.PI / 4 },
  };
  let st = [[1, 0], [0, 0]], anim = null, trail = [], yaw = -0.6, pitch = 0.32, drag = null, hist = [];
  const bloch = (s) => {
    const [a, b] = s, ab = cm([a[0], -a[1]], b);
    return [2 * ab[0], 2 * ab[1], a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]];
  };
  function rotv(v, k, a) {
    const c = Math.cos(a), s = Math.sin(a), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
    return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d * (1 - c), v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d * (1 - c), v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d * (1 - c)];
  }
  // fase globale tolta: α reale e ≥ 0
  function canon(s) {
    const ph = Math.atan2(s[0][1], s[0][0]), m = Math.hypot(s[0][0], s[0][1]);
    const rot = [Math.cos(-ph), Math.sin(-ph)];
    return m < 1e-9 ? [[0, 0], cm(s[1], [Math.cos(-Math.atan2(s[1][1], s[1][0])), Math.sin(-Math.atan2(s[1][1], s[1][0]))])] : [cm(s[0], rot), cm(s[1], rot)];
  }
  const num = (z) => {
    const r = Math.abs(z[0]) < 5e-4 ? 0 : z[0], i = Math.abs(z[1]) < 5e-4 ? 0 : z[1];
    const f = (x) => (Math.abs(Math.abs(x) - r2) < 1e-3 ? (x < 0 ? '-' : '') + '\\tfrac{1}{\\sqrt2}' : x.toFixed(3).replace(/\.?0+$/, ''));
    const fi = f(i), im = fi === '1' ? 'i' : fi === '-1' ? '-i' : fi + 'i';
    if (!i) return f(r); if (!r) return im;
    return `(${f(r)}${i > 0 ? '+' : ''}${im})`;
  };
  function ui() {
    const s = canon(st), P0 = s[0][0] ** 2 + s[0][1] ** 2, P1 = 1 - P0;
    const a = num(s[0]), b = num(s[1]);
    let tex = '|\\psi\\rangle=';
    const t0 = a === '0' ? '' : (a === '1' ? '' : a) + '|0\\rangle';
    const t1 = b === '0' ? '' : (b === '1' ? '' : b === '-1' ? '-' : b) + '|1\\rangle';
    tex += t0 && t1 ? t0 + (t1.startsWith('-') ? '' : '+') + t1 : t0 || t1;
    if (window.katex) V.tex(eqEl, tex); else eqEl.textContent = tex;
    p0.textContent = Math.round(P0 * 100) + '%'; p1.textContent = Math.round(P1 * 100) + '%';
    b0.style.width = P0 * 100 + '%'; b1.style.width = P1 * 100 + '%';
    const v = bloch(st);
    const name = [[0, 0, 1, '|0⟩'], [0, 0, -1, '|1⟩'], [1, 0, 0, '|+⟩'], [-1, 0, 0, '|−⟩'], [0, 1, 0, '|+i⟩'], [0, -1, 0, '|−i⟩']].find((q) => Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) < 1e-3);
    tag.textContent = name ? name[3] : `θ = ${Math.round(Math.acos(V.clamp(v[2], -1, 1)) * 180 / Math.PI)}°, φ = ${Math.round(((Math.atan2(v[1], v[0]) * 180 / Math.PI) + 360) % 360)}°`;
  }
  function apply(g) {
    if (anim) { st = anim.to; anim = null; }
    const G = GATES[g], m = G.m;
    const to = [ca(cm(m[0][0], st[0]), cm(m[0][1], st[1])), ca(cm(m[1][0], st[0]), cm(m[1][1], st[1]))];
    anim = { from: bloch(st), ax: G.ax, ang: G.ang, k: 0, to };
    hist.push(g); if (hist.length > 8) hist.shift();
    out.innerHTML = `Porte applicate: <b>${hist.join(' → ')}</b>`;
  }
  V.$$('#gates button').forEach((b) => b.addEventListener('click', () => apply(b.dataset.g)));
  V.$('#blochReset').addEventListener('click', () => { anim = null; st = [[1, 0], [0, 0]]; trail = []; hist = []; out.textContent = 'Stato riportato a |0⟩.'; ui(); });
  V.$('#blochMeasure').addEventListener('click', () => {
    if (anim) { st = anim.to; anim = null; }
    const s = canon(st), P0 = s[0][0] ** 2 + s[0][1] ** 2;
    let n0 = 0; for (let i = 0; i < 100; i++) if (Math.random() < P0) n0++;
    const last = Math.random() < P0 ? 0 : 1;
    out.innerHTML = `100 copie dello stato, 100 misure: <b>0 → ${n0}</b> · <b>1 → ${100 - n0}</b>. La misura distrugge la sovrapposizione: ora il qubit è <b>|${last}⟩</b>.`;
    st = last ? [[0, 0], [1, 0]] : [[1, 0], [0, 0]]; trail = []; hist = []; ui();
  });
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag) { yaw = drag.yaw + (e.clientX - drag.x) * 0.01; pitch = V.clamp(drag.pitch + (e.clientY - drag.y) * 0.008, -1.3, 1.3); } });
  cv.addEventListener('pointerup', () => (drag = null));

  function draw(dt) {
    const { ctx, w, h } = V.fit2D(cv, 2);
    ctx.clearRect(0, 0, w, h);
    let v;
    if (anim) {
      anim.k = Math.min(1, anim.k + dt / 0.7);
      const e = anim.k < 0.5 ? 2 * anim.k * anim.k : 1 - Math.pow(-2 * anim.k + 2, 2) / 2;
      v = rotv(anim.from, anim.ax, anim.ang * e);
      if (anim.k >= 1) { st = anim.to; anim = null; ui(); }
    } else v = bloch(st);
    trail.push(v); if (trail.length > 160) trail.shift();
    const R = Math.min(w, h) * 0.36, cx = w / 2, cy = h / 2;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // fisica: x, y orizzontali, z in alto → schermo
    const P = (p) => { let X = p[0] * cyw - p[1] * syw, Y = p[0] * syw + p[1] * cyw, Z = p[2]; const Y2 = Y * cp - Z * sp, Z2 = Y * sp + Z * cp; return [cx + X * R, cy - Z2 * R, Y2]; };
    const circle = (f, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, q = P(f(a)); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke(); };
    const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R * 1.05);
    g.addColorStop(0, 'rgba(120,150,255,.10)'); g.addColorStop(1, 'rgba(120,150,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(185,205,255,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    for (let k = -2; k <= 2; k++) { const z = k / 3, rr = Math.sqrt(1 - z * z); circle((a) => [Math.cos(a) * rr, Math.sin(a) * rr, z], k ? 'rgba(185,205,255,.07)' : 'rgba(185,205,255,.22)', 1); }
    for (let k = 0; k < 4; k++) { const b = k * Math.PI / 4; circle((a) => [Math.cos(b) * Math.sin(a), Math.sin(b) * Math.sin(a), Math.cos(a)], 'rgba(185,205,255,.07)', 1); }
    const AX = [[[0, 0, 1], '|0⟩'], [[0, 0, -1], '|1⟩'], [[1, 0, 0], '|+⟩'], [[-1, 0, 0], '|−⟩'], [[0, 1, 0], '|+i⟩'], [[0, -1, 0], '|−i⟩']];
    ctx.font = '13px "IBM Plex Mono",monospace';
    AX.forEach(([p, l]) => { const q = P(p), o = P([0, 0, 0]); ctx.strokeStyle = 'rgba(185,205,255,.14)'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.setLineDash([]); const q2 = P([p[0] * 1.17, p[1] * 1.17, p[2] * 1.17]); ctx.fillStyle = `rgba(230,233,240,${0.4 + 0.5 * (q[2] < 0 ? 1 : 0.5)})`; ctx.fillText(l, q2[0] - 12, q2[1] + 4); });
    // scia
    ctx.strokeStyle = 'rgba(180,140,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); trail.forEach((p, i) => { const q = P(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke();
    // vettore di stato
    const o = P([0, 0, 0]), q = P(v);
    ctx.strokeStyle = '#e6ecff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    const gl = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 22); gl.addColorStop(0, 'rgba(185,205,255,.9)'); gl.addColorStop(1, 'rgba(185,205,255,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(q[0], q[1], 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, Math.PI * 2); ctx.fill();
    // proiezione sull'asse z (= probabilità)
    const zq = P([0, 0, v[2]]); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(zq[0], zq[1]); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = 1;
  }
  V.register({ el: cv, init() { ui(); }, update: draw });
})();
