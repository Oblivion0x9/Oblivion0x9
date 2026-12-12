/* 0 · Dump di memoria guidato dallo scroll: scorre pulito, poi un input lo sfonda → Segmentation fault */
(function () {
  const sec = V.$('#dump'), cv = V.$('#dumpCanvas'), say = V.$('#dumpSay'), seg = V.$('#segfault'), cue = V.$('#cue');
  const ROWS = 26, COLS = 16;
  // memoria base: byte pseudo-casuali ma stabili, con una zona "buffer" e una "indirizzo di ritorno"
  const base = [];
  let rng = 1337; const rnd = () => (rng = (rng * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < ROWS * COLS + 400; i++) base.push(Math.floor(rnd() * 256));
  const bufRow = 14, retRow = 17;                 // righe speciali al centro
  for (let c = 0; c < COLS; c++) base[bufRow * COLS + c] = 0;          // buffer vuoto
  const RET = [0x00, 0x00, 0x55, 0x48, 0x8b, 0x05, 0xef, 0xbe];        // "indirizzo di ritorno"
  RET.forEach((b, i) => (base[retRow * COLS + 2 + i] = b));
  const SAY = [
    [0.06, 0.24, 'Questa è la memoria di un programma.'],
    [0.30, 0.48, 'Ogni byte ha il suo posto esatto.'],
    [0.56, 0.74, 'Finché qualcuno ne scrive uno di troppo.'],
  ];
  const NAME = 'OBLIVION0x9';
  let prog = 0, sayIdx = -1, glitch = 0;

  function speak(txt) {
    say.innerHTML = ''; say.style.opacity = 1;
    txt.split(' ').forEach((w, wi, arr) => {
      const sp = document.createElement('span'); sp.style.opacity = 0; sp.style.transition = `opacity .5s ease ${wi * 0.05}s`; sp.textContent = w;
      say.appendChild(sp); requestAnimationFrame(() => requestAnimationFrame(() => (sp.style.opacity = 1)));
      if (wi < arr.length - 1) say.appendChild(document.createTextNode(' '));
    });
  }
  const hex = (b) => b.toString(16).padStart(2, '0');
  const ascii = (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.');

  function update(dt) {
    const r = sec.getBoundingClientRect(); prog = V.clamp(-r.top / (r.height - innerHeight), 0, 1);
    cue.style.opacity = (1 - V.smooth(0.02, 0.08, prog)).toFixed(3);
    // overflow: quanti byte 'A' (0x41) sono stati scritti nel buffer e oltre
    const flood = V.clamp((prog - 0.4) / 0.42, 0, 1);
    const written = Math.floor(flood * (COLS * 6));          // sfonda il buffer e le righe sotto
    const corrupt = prog > 0.76;
    glitch = corrupt ? Math.min(1, glitch + dt * 3) : Math.max(0, glitch - dt * 2);
    const nameOn = prog > 0.88;

    // frasi
    let idx = -1; SAY.forEach((q, i) => { if (prog >= q[0] && prog < q[1]) idx = i; });
    if (idx !== sayIdx) { sayIdx = idx; if (idx >= 0) speak(SAY[idx][2]); else say.innerHTML = ''; }
    if (idx >= 0) { const q = SAY[idx], k = (prog - q[0]) / (q[1] - q[0]); say.style.opacity = Math.min(1, k * 5, (1 - k) * 5).toFixed(3); }
    seg.style.opacity = corrupt ? (V.smooth(0.76, 0.82, prog) * (1 - V.smooth(0.86, 0.9, prog))).toFixed(3) : 0;

    const { ctx, w, h } = V.fit2D(cv, 2);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    const small = w < 620;
    const fs = small ? Math.max(9, w / 44) : Math.min(16, w / 56);
    ctx.font = `${fs}px "JetBrains Mono",monospace`; ctx.textBaseline = 'middle';
    const lh = fs * 1.6, x0 = small ? 8 : w * 0.08;
    const scroll = prog * ROWS * 0.4;
    const addrW = ctx.measureText('0x00000000 ').width;
    const byteW = ctx.measureText('00 ').width * (small ? 1 : 1.05);
    const totalH = ROWS * lh, top = (h - totalH) / 2;

    for (let row = 0; row < ROWS; row++) {
      const my = row + Math.floor(scroll);
      const y = top + row * lh - (scroll % 1) * lh;
      if (y < -lh || y > h + lh) continue;
      const addr = 0x7ffd0000 + my * COLS;
      const dim = Math.max(0, 1 - Math.abs(y - h / 2) / (h * 0.62));
      // indirizzo
      ctx.fillStyle = `rgba(75,86,99,${(0.5 + dim * 0.5).toFixed(2)})`;
      ctx.fillText('0x' + (addr >>> 0).toString(16).padStart(8, '0'), x0, y);
      const baseIdx = ((my % (ROWS + 25)) + (ROWS + 25)) % (ROWS + 25) * COLS;
      let asciiStr = '';
      for (let c = 0; c < COLS; c++) {
        const gi = baseIdx + c;
        let b = base[gi] || 0, cls = 'n';
        // zona sfondata: dal buffer in giù, riempita di 0x41
        const floodIdx = (my - bufRow) * COLS + c;
        const isBuf = my === bufRow, isRet = my === retRow;
        if (floodIdx >= 0 && floodIdx < written) { b = 0x41; cls = floodIdx >= (retRow - bufRow) * COLS ? 'r' : 'f'; }
        else if (isBuf) { b = 0; cls = 'buf'; }
        else if (isRet) { b = RET[c - 2] != null ? RET[c - 2] : base[gi]; cls = 'ret'; }
        if (glitch > 0 && Math.random() < glitch * 0.14) { b = Math.floor(Math.random() * 256); cls = 'r'; }
        const col = cls === 'r' ? `rgba(255,77,94,${0.6 + dim * 0.4})`
          : cls === 'f' ? `rgba(255,138,147,${0.5 + dim * 0.4})`
          : cls === 'ret' ? `rgba(255,179,71,${0.55 + dim * 0.45})`
          : cls === 'buf' ? `rgba(64,255,158,${0.3 + dim * 0.3})`
          : `rgba(130,160,150,${(0.25 + dim * 0.6).toFixed(2)})`;
        ctx.fillStyle = col;
        const gx = x0 + addrW + c * byteW + (c >= 8 ? byteW * 0.4 : 0);
        if (!small || c < COLS) ctx.fillText(hex(b), gx, y);
        asciiStr += ascii(b);
      }
      if (!small) {
        ctx.fillStyle = `rgba(100,120,110,${(0.2 + dim * 0.5).toFixed(2)})`;
        ctx.fillText(asciiStr, x0 + addrW + COLS * byteW + byteW, y);
      }
      // etichette
      if (my === bufRow && flood < 0.1) { ctx.fillStyle = 'rgba(64,255,158,.8)'; ctx.textAlign = 'left'; if (!small) ctx.fillText('← char buf[16]', x0 + addrW + COLS * byteW + byteW * 7, y); }
      if (my === retRow && flood < 0.5) { ctx.fillStyle = 'rgba(255,179,71,.85)'; if (!small) ctx.fillText('← indirizzo di ritorno', x0 + addrW + COLS * byteW + byteW * 7, y); }
    }
    // nome che emerge dal glitch, dopo che il segfault svanisce
    if (nameOn) {
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.min(90, w * 0.12)}px "Space Grotesk",sans-serif`;
      const a = V.smooth(0.88, 0.96, prog);
      ctx.fillStyle = `rgba(0,0,0,${a * 0.5})`; ctx.fillRect(0, h / 2 - 70, w, 140);
      ctx.fillStyle = `rgba(238,243,245,${a})`;
      const jx = (Math.random() - 0.5) * (1 - a) * 20;
      ctx.fillText(NAME, w / 2 + jx, h / 2);
      ctx.textAlign = 'left';
    }
    ctx.textBaseline = 'alphabetic';
  }
  V.register({ el: sec, init() {}, update });
})();
