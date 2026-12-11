/* Ingresso: caduta lenta in un buco nero senza disco. Solo ombra e lente gravitazionale.
   Il giroscopio (o il mouse) ti fa guardare attorno mentre cadi. */
(function () {
  const intro = V.$('#intro'), cv = V.$('#bhCanvas');
  const eqBox = V.$('#introEqs'), say = V.$('#introSay'), hudR = V.$('#ihR'), hudO = V.$('#ihO'), hud = V.$('#introHud');
  const gate = V.$('#gate'), skip = V.$('#skipBtn'), mute = V.$('#muteBtn');
  const endBox = V.$('#cursorEnd'), endTxt = V.$('#endTxt');
  const TOUCH = V.isTouch;
  const T_CROSS = 36.2, T_END = 40;

  /* ---------------- WebGL ---------------- */
  let gl, U = {}, scale = TOUCH ? 0.5 : 0.75, running = false, t = 0, last = 0, tOut = 0, raf = 0, slowAcc = 0, slowN = 0;
  function initGL() {
    gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }'));
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, window.BH_FRAG.replace('__STEPS__', TOUCH ? '110' : '170')));
    gl.linkProgram(prog); gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uView', 'uRes', 'uT', 'uCam', 'uFwd', 'uRight', 'uUp', 'uFov', 'uStepK', 'uDark', 'uSky', 'uRing'].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
    gl.uniform1f(U.uStepK, TOUCH ? 0.06 : 0.045);
    size(); return true;
  }
  function size() {
    if (!gl) return;
    const w = innerWidth, h = innerHeight;
    cv.width = Math.max(2, Math.round(w * scale)); cv.height = Math.max(2, Math.round(h * scale));
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.uView, cv.width, cv.height); gl.uniform2f(U.uRes, w, h);
    gl.uniform1f(U.uFov, w < h ? 2.2 : 1.6);
  }
  addEventListener('resize', size);

  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * V.clamp(x, 0, 1));
  // distanza dal centro in raggi di Schwarzschild
  function dist(t) {
    if (t < 33) return Math.exp(Math.log(34) + (Math.log(1.7) - Math.log(34)) * ease(t / 33));
    return 1.7 + (0.45 - 1.7) * ease((t - 33) / 6);
  }
  // ruota il vettore v attorno all'asse k di un angolo a (Rodrigues)
  function rot(v, k, a) {
    const c = Math.cos(a), s = Math.sin(a), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
    return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d * (1 - c), v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d * (1 - c), v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d * (1 - c)];
  }
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // raggio angolare dell'ombra visto dalla camera: stessa integrazione dello shader, ricerca binaria
  const shadowCache = new Map();
  function hits(r, a) {
    let p = [0, 0, r], v = [Math.sin(a), 0, -Math.cos(a)];
    const h2 = (r * Math.sin(a)) ** 2, K = TOUCH ? 0.06 : 0.045;
    for (let i = 0; i < 400; i++) {
      const r2 = p[0] * p[0] + p[2] * p[2]; if (r2 < 1) return true;
      const rr = Math.sqrt(r2), dt = Math.min(2.5, Math.max(0.015, K * rr)), k = -1.5 * h2 / (r2 * r2 * rr) * dt;
      v[0] += p[0] * k; v[2] += p[2] * k; p[0] += v[0] * dt; p[2] += v[2] * dt;
      if (r2 > 2500 && p[0] * v[0] + p[2] * v[2] > 0) return false;
    }
    return false;
  }
  function shadowAngle(r) {
    const key = Math.round(r * 50); if (shadowCache.has(key)) return shadowCache.get(key);
    let lo = 0, hi = Math.PI * 0.98;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (hits(r, m)) lo = m; else hi = m; }
    shadowCache.set(key, lo); return lo;
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    t += dt;
    slowAcc += dt; slowN++;
    if (slowN >= 40) { const avg = slowAcc / slowN; slowAcc = 0; slowN = 0; if (avg > 1 / 40 && scale > 0.3) { scale *= 0.85; size(); } else if (avg < 1 / 57 && scale < (TOUCH ? 0.65 : 1)) { scale *= 1.06; size(); } }
    const r = dist(t);
    // posizione: caduta radiale, con una lentissima deriva angolare
    const az = 0.6 + t * 0.012, inc = 0.16;
    const P = [Math.cos(inc) * Math.sin(az) * r, Math.sin(inc) * r, Math.cos(inc) * Math.cos(az) * r];
    let f = norm([-P[0], -P[1], -P[2]]);
    let R = norm(cross(f, [0, 1, 0])), Up = cross(R, f);
    // lo sguardo scivola verso il bordo dell'ombra, dove la luce delle stelle si piega
    const alpha = shadowAngle(Math.max(r, 1.02));                                  // raggio angolare dell'ombra
    const off = Math.max(0, alpha - (TOUCH ? 0.2 : 0.18)) * V.smooth(4, 14, t);
    f = norm(rot(f, R, off)); Up = cross(R, f);
    // guardarsi attorno: giroscopio o mouse
    const look = TOUCH ? 0.75 : 0.32;
    f = norm(rot(f, Up, -V.tilt.x * look)); R = norm(cross(f, Up));
    f = norm(rot(f, R, -V.tilt.y * look * 0.8)); Up = cross(R, f);
    // un rollio lento e innaturale
    const roll = Math.sin(t * 0.11) * 0.06 + V.smooth(28, T_CROSS, t) * 0.5;
    R = rot(R, f, roll); Up = rot(Up, f, roll);
    gl.uniform3f(U.uCam, P[0], P[1], P[2]); gl.uniform3fv(U.uFwd, f); gl.uniform3fv(U.uRight, R); gl.uniform3fv(U.uUp, Up);
    gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uFov, (innerWidth < innerHeight ? 2.2 : 1.6) * (1 - 0.35 * V.smooth(8, 30, t)));
    gl.uniform1f(U.uSky, 0.9 + 0.7 * V.smooth(2, 30, t));               // gli occhi si abituano al buio
    gl.uniform1f(U.uRing, V.smooth(14, 30, t));
    gl.uniform1f(U.uDark, V.smooth(T_CROSS - 0.8, T_CROSS + 1.6, t));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    cv.style.opacity = Math.min(1, t / 6).toFixed(3);
    const k = r > 1 ? Math.sqrt(1 - 1 / r) : 0;
    tOut = k > 0 && isFinite(tOut) ? tOut + dt / k : Infinity;
    hudR.textContent = (r > 1 ? r.toFixed(2) : r.toFixed(3)) + ' rₛ';
    hudO.textContent = isFinite(tOut) ? (tOut < 1000 ? tOut.toFixed(1) + ' s' : '≫') : '∞';
    hudR.classList.toggle('warn', r < 1.5); hudO.classList.toggle('warn', !isFinite(tOut) || tOut > 200);
    hud.hidden = t < 5;
    timeline(t);
    audioUpdate(t);
    if (t >= T_END) return finish();
    raf = requestAnimationFrame(frame);
  }

  /* ---------------- equazioni e frasi ---------------- */
  const EQS = [
    [4, String.raw`ds^2=-\Big(1-\frac{r_s}{r}\Big)c^2dt^2+\Big(1-\frac{r_s}{r}\Big)^{-1}dr^2+r^2d\Omega^2`],
    [11, String.raw`\hat\alpha=\frac{4GM}{c^2 b}\qquad \theta_E=\sqrt{\frac{4GM}{c^2}\frac{D_{LS}}{D_L D_S}}`],
    [18, String.raw`\frac{d^2u}{d\varphi^2}+u=\frac{3GM}{c^2}u^2,\qquad u=\frac1r`],
    [25, String.raw`r_{ph}=\frac{3}{2}r_s\qquad b_c=\frac{3\sqrt3}{2}r_s`],
    [31, String.raw`\tau=\int_{r_s}^{0}\frac{dr}{\sqrt{r_s/r}\,c}=\frac{2r_s}{3c}`],
  ];
  const SAY = [
    [2.5, 'Non c’è niente da vedere.'],
    [8.5, 'Solo un’ombra, dove le stelle non arrivano.'],
    [14.5, 'Quella luce attorno non è sua: è la luce delle stelle, piegata.'],
    [20.5, 'Ogni sistema ha un punto di non ritorno.'],
    [26.5, 'Il mio lavoro è trovarlo.'],
    [32, 'Chiudi gli occhi.'],
  ];
  let eqEls = [], sayIdx = -1;
  function buildEqs() {
    eqBox.innerHTML = '';
    eqEls = EQS.map(([t0, tex], i) => {
      const d = document.createElement('div'); d.className = 'ie';
      if (window.katex) katex.render(tex, d, { displayMode: false, throwOnError: false }); else d.textContent = tex;
      eqBox.appendChild(d);
      return { d, t0, i };
    });
    requestAnimationFrame(() => eqEls.forEach((e) => {
      const w = e.d.getBoundingClientRect().width || 400;
      e.fs = V.clamp(innerWidth * (innerWidth < innerHeight ? 1.6 : 1.05) / w * 16, 18, 150);
      e.d.style.fontSize = e.fs + 'px';
      e.y = (e.i % 2 ? -1 : 1) * (0.14 + 0.08 * (e.i % 3)) * innerHeight;
    }));
  }
  function timeline(t) {
    for (const e of eqEls) {
      const k = (t - e.t0) / 9;
      if (k < 0 || k > 1) { e.d.style.opacity = 0; continue; }
      const o = Math.sin(Math.PI * k) * 0.22;
      const sc = 0.95 + k * 0.2, x = (0.5 - k) * innerWidth * 0.3 * (e.i % 2 ? -1 : 1);
      e.d.style.opacity = o.toFixed(3);
      e.d.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${(e.y || 0).toFixed(1)}px) scale(${sc.toFixed(3)})`;
      e.d.style.filter = `blur(${((1 - Math.sin(Math.PI * k)) * 7).toFixed(1)}px)`;
    }
    let idx = -1; for (let i = 0; i < SAY.length; i++) if (t >= SAY[i][0]) idx = i;
    if (idx !== sayIdx) { sayIdx = idx; if (idx >= 0) speak(SAY[idx][1]); }
    const cur = SAY[idx]; if (cur && t - cur[0] > 4.6) say.style.opacity = Math.max(0, 1 - (t - cur[0] - 4.6) / 0.8); else say.style.opacity = 1;
  }
  function speak(txt) {
    say.innerHTML = '';
    txt.split(' ').forEach((word, wi, arr) => {
      const w = document.createElement('span'); w.className = 'w';
      [...word].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch; w.appendChild(s); s.style.transition = `opacity 1.1s ease ${(wi * 6 + i) * 0.035}s`; requestAnimationFrame(() => (s.style.opacity = 1)); });
      say.appendChild(w); if (wi < arr.length - 1) say.appendChild(document.createTextNode(' '));
    });
  }

  /* ---------------- audio: drone freddo + battito ---------------- */
  let A = null, muted = false;
  function startAudio() {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 120; lp.Q.value = 6; lp.connect(master);
      const dg = ac.createGain(); dg.gain.value = 0.3; dg.connect(lp);
      const oscs = [32.7, 32.9, 49.0].map((f, i) => { const o = ac.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'sine'; o.frequency.value = f; o.connect(dg); o.start(); return o; });
      const lfo = ac.createOscillator(); lfo.frequency.value = 0.05; const lg = ac.createGain(); lg.gain.value = 35; lfo.connect(lg).connect(lp.frequency); lfo.start();
      const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 260; bp.Q.value = 0.9;
      const ng = ac.createGain(); ng.gain.value = 0.04; ns.connect(bp).connect(ng).connect(master); ns.start();
      // un tono alto e sottile, quasi impercettibile, che sale (acufene)
      const hi = ac.createOscillator(); hi.type = 'sine'; hi.frequency.value = 3800; const hig = ac.createGain(); hig.gain.value = 0; hi.connect(hig).connect(master); hi.start();
      const hg = ac.createGain(); hg.gain.value = 0.9; hg.connect(master);
      A = { ac, master, oscs, bp, ng, hi, hig, hg, nextBeat: ac.currentTime + 2, phase: 'in' };
      master.gain.linearRampToValueAtTime(0.85, ac.currentTime + 6);
      mute.hidden = false;
    } catch (e) { A = null; }
  }
  function thump(when, amp) {
    const ac = A.ac, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(64, when); o.frequency.exponentialRampToValueAtTime(34, when + 0.2);
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(amp, when + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.38);
    o.connect(g).connect(A.hg); o.start(when); o.stop(when + 0.42);
  }
  function audioUpdate(t) {
    if (!A || A.phase !== 'in') return;
    const now = A.ac.currentTime, k = V.smooth(4, T_CROSS, t);
    const gap = 1.45 - 0.7 * k;
    while (A.nextBeat < now + 0.1 && t < T_CROSS - 0.4) { thump(A.nextBeat, 0.45 + 0.4 * k); thump(A.nextBeat + 0.24, 0.3 + 0.25 * k); A.nextBeat += gap; }
    A.oscs[0].frequency.setTargetAtTime(32.7 * (1 - 0.3 * k), now, 0.6);
    A.oscs[1].frequency.setTargetAtTime(32.9 * (1 - 0.32 * k), now, 0.6);
    A.bp.frequency.setTargetAtTime(260 + 1800 * k * k, now, 0.4);
    A.ng.gain.setTargetAtTime(0.03 + 0.1 * k * k, now, 0.4);
    A.hig.gain.setTargetAtTime(0.012 * V.smooth(18, T_CROSS, t), now, 0.5);
    A.hi.frequency.setTargetAtTime(3800 + 2200 * k, now, 0.5);
    if (t >= T_CROSS - 0.2) { A.phase = 'silence'; A.master.gain.cancelScheduledValues(now); A.master.gain.setTargetAtTime(0, now, 0.06); }
  }
  function ambient() {
    if (!A) return;
    A.phase = 'end';
    const now = A.ac.currentTime;
    A.hig.gain.setTargetAtTime(0, now, 0.1);
    A.oscs[0].frequency.setTargetAtTime(32.7, now, 1); A.oscs[1].frequency.setTargetAtTime(32.85, now, 1);
    A.ng.gain.setTargetAtTime(0.015, now, 1); A.bp.frequency.setTargetAtTime(200, now, 1);
    A.master.gain.cancelScheduledValues(now); A.master.gain.setTargetAtTime(muted ? 0 : 0.18, now + 1.5, 2);
  }
  mute.addEventListener('click', () => {
    if (!A) return; muted = !muted; mute.classList.toggle('off', muted);
    const target = muted ? 0 : (A.phase === 'end' ? 0.18 : A.phase === 'silence' ? 0 : 0.85);
    A.master.gain.cancelScheduledValues(A.ac.currentTime); A.master.gain.setTargetAtTime(target, A.ac.currentTime, 0.2);
  });

  /* ---------------- flusso ---------------- */
  let onDone = () => {};
  function begin(withAudio) {
    if (TOUCH && V.enableGyro) V.enableGyro();            // su iPhone il permesso va chiesto qui, dentro il tocco
    if (V.recenter) V.recenter();
    if (withAudio && !A) startAudio();
    else if (A) { A.phase = 'in'; A.nextBeat = A.ac.currentTime + 1.5; A.master.gain.cancelScheduledValues(A.ac.currentTime); A.master.gain.setTargetAtTime(muted ? 0 : 0.85, A.ac.currentTime, 1.5); }
    gate.classList.add('off');
    if (!gl && !initGL()) { finish(); return; }
    buildEqs(); t = 0; tOut = 0; sayIdx = -1; running = true; last = performance.now();
    skip.hidden = false; endBox.style.opacity = 0;
    raf = requestAnimationFrame(frame);
  }
  function finish(fast) {
    running = false; cancelAnimationFrame(raf); skip.hidden = true; hud.hidden = true; say.innerHTML = '';
    eqEls.forEach((e) => (e.d.style.opacity = 0));
    cv.style.opacity = 0; gate.classList.add('off');
    if (fast) { ambient(); intro.classList.add('gone'); onDone(); return; }
    endBox.style.transition = 'opacity .6s'; endBox.style.opacity = 1; endTxt.textContent = '';
    const msg = 'oblivion0x9'; let i = 0;
    const typer = setInterval(() => { endTxt.textContent = msg.slice(0, ++i); if (i >= msg.length) clearInterval(typer); }, 110);
    setTimeout(() => { ambient(); intro.classList.add('gone'); onDone(); }, 2500);
  }
  skip.addEventListener('click', () => { if (A && A.phase === 'in') { A.phase = 'silence'; A.master.gain.setTargetAtTime(0, A.ac.currentTime, 0.1); } finish(); });
  V.$('#enterBtn').addEventListener('click', () => begin(true));
  V.$('#enterSilent').addEventListener('click', () => begin(false));
  V.$('#directBtn').addEventListener('click', () => finish(true));

  V.intro = {
    onDone(fn) { onDone = fn; },
    again() { intro.classList.remove('gone'); begin(!!A); },
  };
})();
