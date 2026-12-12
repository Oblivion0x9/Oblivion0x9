/* 03 · Buffer overflow: riempi char buf[16] e guarda cosa sovrascrivi */
(function () {
  const pre = V.$('#bofCode'), inp = V.$('#bofInput'), bytesEl = V.$('#bofBytes'), cv = V.$('#bofCanvas'), verdict = V.$('#bofVerdict');
  const cCanary = V.$('#defCanary'), cNX = V.$('#defNX'), cASLR = V.$('#defASLR');
  const CODE = `void vuln(char *input) {
  char buf[16];
  strcpy(buf, input);  // copia senza controllare!
  // ...poi ritorna...
}`;
  pre.innerHTML = V.hi(CODE, 'c');
  const BUF = 16;
  let state = {};

  function layout() {
    const canary = cCanary.checked ? 8 : 0;
    return { canary, rbpAt: BUF + canary, retAt: BUF + canary + 8, total: BUF + canary + 16 };
  }
  function compute() {
    const L = inp.value.length, lo = layout();
    // regioni toccate
    const hitRbp = L > lo.rbpAt, hitRet = L > lo.retAt, hitCanary = lo.canary && L > BUF;
    let v = '', cls = '';
    if (L <= BUF) { v = `L’input (${L} byte) sta dentro buf[16]. Tutto regolare, nessun danno.`; cls = ''; }
    else if (hitCanary && !hitRet) { v = '*** stack smashing detected ***\nI byte oltre il buffer hanno toccato il canary. Il programma se ne accorge e si ferma: attacco bloccato.'; cls = 'ok'; }
    else if (hitCanary && hitRet) { v = '*** stack smashing detected ***\nPrima ancora di usare l’indirizzo di ritorno, il canary è cambiato. Il programma aborta. Attacco bloccato.'; cls = 'ok'; }
    else if (hitRet) {
      if (cASLR.checked && cNX.checked) { v = `RIP è stato sovrascritto, ma NX impedisce di eseguire codice sullo stack e ASLR sposta gli indirizzi a ogni avvio: non sai dove saltare. Attacco molto più difficile.`; cls = 'ok'; }
      else if (cNX.checked) { v = `Hai dirottato RIP, ma con NX lo stack non è eseguibile: il tuo shellcode non parte. Serve riusare codice esistente → ROP (sezione dopo).`; cls = 'ok'; }
      else if (cASLR.checked) { v = `RIP sovrascritto, ma con ASLR l’indirizzo giusto cambia a ogni esecuzione: salti nel vuoto e il programma crasha.`; cls = 'ok'; }
      else { v = `RIP ora vale 0x41414141… ("AAAA"). Al ritorno la CPU salta dove dici tu. Controllo preso.`; cls = 'bad'; }
    } else if (hitRbp) { v = `Hai superato il buffer e sovrascritto l’RBP salvato. Il frame è rotto: al ritorno il programma quasi sicuramente crasha.`; cls = 'bad'; }
    else { v = `${L} byte: hai riempito il buffer fin quasi all’orlo. Ancora un po’ e inizi a sconfinare.`; cls = ''; }
    verdict.textContent = v; verdict.className = 'verdict ' + cls;
    state = { L, lo, hitRbp, hitRet, hitCanary };
    renderBytes();
  }
  function renderBytes() {
    const { L, lo } = state; const n = lo.total;
    let html = '';
    for (let i = 0; i < n; i++) {
      const filled = i < L;
      let cls = '';
      if (i < BUF) cls = filled ? 'fill' : '';
      else { cls = filled ? 'over' : ''; }
      if (lo.canary && i >= BUF && i < BUF + 8) cls += filled ? ' ret' : '';          // canary bordo
      if (i >= lo.retAt) cls += ' ret';
      html += `<b class="${cls}">${filled ? '41' : '00'}</b>`;
    }
    bytesEl.innerHTML = html;
  }
  [inp].forEach((e) => e.addEventListener('input', compute));
  [cCanary, cNX, cASLR].forEach((e) => e.addEventListener('change', compute));

  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function draw() {
    const { ctx, w, h } = V.fit2D(cv, 2);
    ctx.clearRect(0, 0, w, h);
    const lo = state.lo || layout(), L = state.L || 0;
    // regioni dal basso (indirizzi alti) verso l'alto: ret, rbp, [canary], buffer
    const regions = [];
    regions.push({ name: 'indirizzo di ritorno', from: lo.retAt, size: 8, kind: 'ret' });
    regions.push({ name: 'RBP salvato', from: lo.rbpAt, size: 8, kind: 'rbp' });
    if (lo.canary) regions.push({ name: 'canary', from: BUF, size: 8, kind: 'canary' });
    regions.push({ name: 'char buf[16]', from: 0, size: BUF, kind: 'buf' });
    const pad = 14, x = pad, cw = w - pad * 2, gap = 6;
    const ch = Math.min(52, (h - pad * 2 - gap * (regions.length - 1)) / regions.length);
    ctx.font = '12px "JetBrains Mono",monospace';
    regions.forEach((rg, i) => {
      const y = pad + i * (ch + gap);
      const over = L > rg.from;                                   // scritto in questa regione
      const fullOver = L >= rg.from + rg.size;
      const base = rg.kind === 'ret' ? [255, 179, 71] : rg.kind === 'buf' ? [64, 255, 158] : [120, 140, 150];
      ctx.strokeStyle = over ? 'rgba(255,77,94,.7)' : `rgba(${base},.4)`;
      ctx.fillStyle = over ? 'rgba(255,77,94,.10)' : `rgba(${base},.05)`;
      roundRect(ctx, x, y, cw, ch, 7); ctx.fill(); ctx.stroke();
      // barra di riempimento
      if (over) {
        const frac = V.clamp((L - rg.from) / rg.size, 0, 1);
        ctx.fillStyle = 'rgba(255,77,94,.22)'; roundRect(ctx, x, y, cw * frac, ch, 7); ctx.fill();
      } else if (rg.kind === 'buf' && L > 0) {
        const frac = V.clamp(L / BUF, 0, 1); ctx.fillStyle = 'rgba(64,255,158,.18)'; roundRect(ctx, x, y, cw * frac, ch, 7); ctx.fill();
      }
      ctx.fillStyle = over ? '#ff8a93' : rg.kind === 'ret' ? '#ffb347' : rg.kind === 'buf' ? '#40ff9e' : '#8893a0';
      ctx.textAlign = 'left'; ctx.fillText(rg.name, x + 12, y + ch / 2 + 4);
      ctx.fillStyle = 'rgba(75,86,99,.9)'; ctx.textAlign = 'right'; ctx.font = '10px "JetBrains Mono",monospace';
      ctx.fillText(`+${rg.from}`, x + cw - 10, y + ch / 2 + 4); ctx.font = '12px "JetBrains Mono",monospace';
    });
    // freccia RIP quando ret sovrascritto e nessuna difesa valida
    if (state.hitRet && !state.hitCanary && !cNX.checked && !cASLR.checked) {
      ctx.fillStyle = '#ff4d5e'; ctx.textAlign = 'center'; ctx.font = '700 12px "JetBrains Mono",monospace';
      ctx.fillText('RIP → 0x41414141  ✸ controllo preso', w / 2, h - 8);
    }
    ctx.textAlign = 'left';
  }
  V.register({ el: V.$('#overflow'), init: compute, update: draw });
})();
