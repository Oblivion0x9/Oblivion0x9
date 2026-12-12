/* 01 · Puntatori: esegui riga per riga e guarda la memoria */
(function () {
  const pre = V.$('#ptrCode'), cv = V.$('#ptrCanvas'), note = V.$('#ptrNote'), tag = V.$('#ptrTag');
  const CODE = `int main() {
  int x = 42;
  int *p = &x;
  *p = 99;
  int arr[3] = {10, 20, 30};
  int *q = arr;
  q = q + 2;
  return *q;    // ritorna 30
}`;
  pre.innerHTML = V.hi(CODE, 'c');
  // indirizzi finti ma coerenti (4 byte per int)
  const AX = 0x6ff0, AP = 0x6fe8, AARR = 0x6fd0, AQ = 0x6fc8;
  // ogni step: riga evidenziata, stato delle celle, freccia, nota
  const S = [
    { l: 1, note: 'Inizio di main().', cells: [] },
    { l: 2, note: 'x occupa 4 byte e vale 42.', cells: [c('x', AX, 42)] },
    { l: 3, note: 'p contiene l’indirizzo di x. "&x" significa: dammi dove abita x.', cells: [c('x', AX, 42), c('p', AP, AX, 'ptr')], arrow: [AP, AX] },
    { l: 4, note: '"*p = 99" non cambia p: scrive dove p punta. Quindi cambia x.', cells: [c('x', AX, 99, 'hit'), c('p', AP, AX, 'ptr')], arrow: [AP, AX] },
    { l: 5, note: 'Un array è una fila di celle consecutive in memoria.', cells: [c('x', AX, 99), c('p', AP, AX, 'ptr'), c('arr[0]', AARR, 10), c('arr[1]', AARR + 4, 20), c('arr[2]', AARR + 8, 30)], arrow: [AP, AX] },
    { l: 6, note: 'Il nome di un array è l’indirizzo del primo elemento: q punta ad arr[0].', cells: [c('arr[0]', AARR, 10), c('arr[1]', AARR + 4, 20), c('arr[2]', AARR + 8, 30), c('q', AQ, AARR, 'ptr')], arrow: [AQ, AARR] },
    { l: 7, note: 'Aritmetica dei puntatori: "+2" su un int* salta 2 × 4 = 8 byte, fino ad arr[2].', cells: [c('arr[0]', AARR, 10), c('arr[1]', AARR + 4, 20), c('arr[2]', AARR + 8, 30), c('q', AQ, AARR + 8, 'ptr')], arrow: [AQ, AARR + 8] },
    { l: 8, note: '"*q" legge dove punta q: arr[2], cioè 30.', cells: [c('arr[0]', AARR, 10), c('arr[1]', AARR + 4, 20), c('arr[2]', AARR + 8, 30, 'read'), c('q', AQ, AARR + 8, 'ptr')], arrow: [AQ, AARR + 8] },
  ];
  function c(name, addr, val, kind) { return { name, addr, val, kind }; }
  let step = 0, anim = {};

  function render() {
    const st = S[step];
    V.mark(pre, st.l, 'on');
    note.textContent = st.note;
    tag.textContent = `riga ${st.l} di 8`;
    V.$('#ptrStep').disabled = step >= S.length - 1;
  }
  V.$('#ptrStep').addEventListener('click', () => { if (step < S.length - 1) { step++; render(); } });
  V.$('#ptrReset').addEventListener('click', () => { step = 0; render(); });

  function draw(dt) {
    const { ctx, w, h } = V.fit2D(cv, 2);
    ctx.clearRect(0, 0, w, h);
    const st = S[step], cells = st.cells;
    const pad = 16, cw = Math.min(w - pad * 2, 300), x = (w - cw) / 2 + (w > 520 ? 40 : 0);
    const ch = Math.min(46, (h - pad * 2) / Math.max(7, cells.length + 1));
    const pos = {};
    ctx.font = '12px "JetBrains Mono",monospace';
    cells.forEach((cell, i) => {
      const y = pad + i * (ch + 6);
      pos[cell.addr] = { x, y, w: cw, h: ch, cy: y + ch / 2 };
      const t = (anim[cell.name] = anim[cell.name] || { v: cell.kind === 'hit' ? 0 : 1 });
      t.v += ((cell.kind === 'hit' || cell.kind === 'read' ? 1 : 1) - t.v) * Math.min(1, dt * 6);
      const isPtr = cell.kind === 'ptr', isHit = cell.kind === 'hit', isRead = cell.kind === 'read';
      ctx.fillStyle = isHit ? 'rgba(255,77,94,.12)' : isRead ? 'rgba(64,255,158,.1)' : isPtr ? 'rgba(82,184,255,.08)' : 'rgba(120,140,150,.05)';
      ctx.strokeStyle = isHit ? 'rgba(255,77,94,.6)' : isRead ? 'rgba(64,255,158,.5)' : isPtr ? 'rgba(82,184,255,.5)' : 'var(--line)';
      ctx.strokeStyle = isHit ? 'rgba(255,77,94,.6)' : isRead ? 'rgba(64,255,158,.5)' : isPtr ? 'rgba(82,184,255,.5)' : 'rgba(120,140,150,.3)';
      roundRect(ctx, x, y, cw, ch, 7); ctx.fill(); ctx.stroke();
      // indirizzo
      ctx.fillStyle = 'rgba(75,86,99,.9)'; ctx.textAlign = 'left';
      ctx.fillText('0x' + cell.addr.toString(16), x + 10, y + ch / 2 + 4);
      // nome
      ctx.fillStyle = isPtr ? '#52b8ff' : '#8893a0'; ctx.textAlign = 'center';
      ctx.fillText(cell.name, x + cw * 0.46, y + ch / 2 + 4);
      // valore
      ctx.fillStyle = isPtr ? '#a8dcff' : isHit ? '#ff8a93' : isRead ? '#40ff9e' : '#d6e0e4';
      ctx.font = '700 13px "JetBrains Mono",monospace'; ctx.textAlign = 'right';
      ctx.fillText(isPtr ? '0x' + cell.val.toString(16) : String(cell.val), x + cw - 12, y + ch / 2 + 4);
      ctx.font = '12px "JetBrains Mono",monospace';
    });
    // freccia del puntatore
    if (st.arrow && pos[st.arrow[0]] && pos[st.arrow[1]]) {
      const a = pos[st.arrow[0]], b = pos[st.arrow[1]];
      const ax = a.x + 6, ay = a.cy, bx = b.x + 6, by = b.cy;
      const mx = a.x - 22 - Math.abs(ay - by) * 0.12;
      ctx.strokeStyle = '#52b8ff'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(ax, ay); ctx.bezierCurveTo(mx, ay, mx, by, bx, by); ctx.stroke();
      // punta
      ctx.fillStyle = '#52b8ff'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 8, by - 4); ctx.lineTo(bx - 8, by + 4); ctx.fill();
      ctx.beginPath(); ctx.arc(ax, ay, 3, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 1;
    }
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  V.register({ el: V.$('#pointers'), init: render, update: draw });
})();
