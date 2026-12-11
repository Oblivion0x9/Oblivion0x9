/* L3 · BB84: distribuzione quantistica della chiave, con o senza intercettazione */
(function () {
  const cv = V.$('#bbCanvas'), tag = V.$('#bbTag'), nS = V.$('#bbN'), nO = V.$('#bbNOut');
  const siftO = V.$('#bbSift'), qO = V.$('#bbQ'), keyO = V.$('#bbKey'), out = V.$('#bbOut');
  let eve = false, run = null, rows = [], flying = [], tSend = 0;
  const rnd = () => (Math.random() < 0.5 ? 0 : 1);
  // base 0 = + (0°, 90°), base 1 = × (45°, 135°); bit 0/1
  const angle = (bit, base) => (base ? (bit ? 135 : 45) : (bit ? 90 : 0));
  const measure = (bit, sendBase, measBase) => (sendBase === measBase ? bit : rnd());
  V.$$('#bbEve button').forEach((b) => b.addEventListener('click', () => { V.$$('#bbEve button').forEach((x) => x.classList.toggle('on', x === b)); eve = b.dataset.e === '1'; tag.textContent = eve ? 'canale quantistico · Eve in ascolto' : 'canale quantistico'; }));
  nS.addEventListener('input', () => (nO.textContent = nS.value));
  V.$('#bbSend').addEventListener('click', () => {
    const n = +nS.value; rows = [];
    for (let i = 0; i < n; i++) {
      const a = rnd(), ab = rnd(); let bit = a, base = ab, eb = -1, ebit = -1;
      if (eve) { eb = rnd(); ebit = measure(bit, base, eb); bit = ebit; base = eb; }   // Eve misura e rimanda
      const bb = rnd(), bbit = measure(bit, base, bb);
      rows.push({ a, ab, eb, ebit, bb, bbit, same: ab === bb, err: ab === bb && a !== bbit });
    }
    const sift = rows.filter((r) => r.same), errs = sift.filter((r) => r.err).length, q = sift.length ? errs / sift.length : 0;
    run = { sift: sift.length, errs, q, key: sift.map((r) => r.a).join(''), n }; tSend = 0;
    flying = rows.slice(0, 40).map((r, i) => ({ r, t: -i * 0.09 }));
    siftO.textContent = '…'; qO.textContent = '…'; keyO.textContent = '…'; keyO.className = ''; qO.className = '';
    out.textContent = 'Fotoni in viaggio…';
  });
  function finishRun() {
    const r = run; run.done = true;
    siftO.textContent = `${r.sift} / ${r.n}`;
    qO.textContent = V.fmt(r.q * 100, 1) + '%'; qO.className = r.q > 0.11 ? 'bad' : 'good';
    const ok = r.q <= 0.11;
    keyO.textContent = ok ? 'sicura' : 'scartata'; keyO.className = ok ? 'good' : 'bad';
    out.innerHTML = ok
      ? `Basi uguali in ${r.sift} casi su ${r.n}, nessun errore: nessuno ha toccato i fotoni. Chiave condivisa (inizio): <b>${r.key.slice(0, 24).replace(/(.{8})/g, '$1 ')}…</b>`
      : `Errori al <b>${V.fmt(r.q * 100, 1)}%</b>: qualcuno ha misurato i fotoni prima di Bob. Alice e Bob se ne accorgono e <b>buttano la chiave</b>. Eve non ha ottenuto nulla di utilizzabile.`;
  }
  function arrow(ctx, x, y, deg, len, col) {
    const a = -deg * Math.PI / 180, dx = Math.cos(a) * len, dy = Math.sin(a) * len;
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy); ctx.stroke(); ctx.lineWidth = 1;
  }
  function draw(dt) {
    const { ctx, w, h } = V.fit2D(cv, 2);
    ctx.clearRect(0, 0, w, h);
    const chY = h * 0.17, xA = 46, xB = w - 46, xE = w / 2;
    // stazioni
    ctx.font = '12px "IBM Plex Mono",monospace'; ctx.textAlign = 'center';
    [[xA, 'ALICE', '#b9cdff'], [xB, 'BOB', '#b9cdff']].concat(eve ? [[xE, 'EVE', '#ff6b8a']] : []).forEach(([x, l, c]) => {
      ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, chY, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = c; ctx.fillText(l, x, chY + 34);
    });
    ctx.strokeStyle = 'rgba(185,205,255,.15)'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(xA + 20, chY); ctx.lineTo(xB - 20, chY); ctx.stroke(); ctx.setLineDash([]);
    if (run && !run.done) {
      tSend += dt;
      let alive = 0;
      for (const f of flying) {
        f.t += dt; if (f.t < 0) { alive++; continue; }
        const k = f.t / 1.4; if (k > 1) continue; alive++;
        const x = xA + 20 + (xB - xA - 40) * k, r = f.r;
        // dopo Eve il fotone porta la sua polarizzazione rimandata
        const ang = eve && x > xE ? angle(r.ebit, r.eb) : angle(r.a, r.ab);
        arrow(ctx, x, chY, ang, 9, eve && x > xE ? '#ff9db0' : '#e6ecff');
      }
      if (!alive && tSend > 1) finishRun();
    }
    // tabella delle prime righe
    const rowsShown = rows.slice(0, 14), top = h * 0.3, lh = Math.min(26, (h - top - 20) / 15);
    const cols = eve ? ['bit A', 'base A', 'base E', 'base B', 'bit B', ''] : ['bit A', 'base A', 'base B', 'bit B', ''];
    const cw = (w - 24) / cols.length;
    ctx.font = '10.5px "IBM Plex Mono",monospace'; ctx.fillStyle = 'rgba(154,161,176,.8)';
    cols.forEach((c, i) => ctx.fillText(c, 12 + cw * (i + 0.5), top));
    const B = (b) => (b ? '×' : '+');
    ctx.font = '13px "IBM Plex Mono",monospace';
    rowsShown.forEach((r, j) => {
      const y = top + (j + 1) * lh, done = run && run.done;
      if (done && r.same) { ctx.fillStyle = r.err ? 'rgba(255,59,71,.14)' : 'rgba(61,255,138,.07)'; ctx.fillRect(10, y - lh * 0.68, w - 20, lh * 0.9); }
      const vals = eve ? [r.a, B(r.ab), B(r.eb), B(r.bb), r.bbit, ''] : [r.a, B(r.ab), B(r.bb), r.bbit, ''];
      vals.forEach((v, i) => { ctx.fillStyle = !done ? 'rgba(230,233,240,.35)' : r.same ? '#e6e9f0' : 'rgba(230,233,240,.28)'; ctx.fillText(String(v), 12 + cw * (i + 0.5), y); });
      if (done) { ctx.fillStyle = !r.same ? 'rgba(154,161,176,.5)' : r.err ? '#ff3b47' : '#3dff8a'; ctx.fillText(!r.same ? 'scarto' : r.err ? 'errore' : 'chiave', 12 + cw * (cols.length - 0.5), y); }
    });
    if (!rows.length) { ctx.fillStyle = 'rgba(154,161,176,.6)'; ctx.fillText('le prime righe dello scambio appariranno qui', w / 2, top + lh * 3); }
    ctx.textAlign = 'left';
  }
  V.register({ el: cv, init() {}, update: draw });
})();
