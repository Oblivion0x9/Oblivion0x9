/* 02 · Stack e registri: una chiamata di funzione in x86-64, passo per passo */
(function () {
  const cC = V.$('#stkC'), cA = V.$('#stkAsm'), regsEl = V.$('#regs'), cv = V.$('#stkCanvas'), tag = V.$('#stkTag');
  const C = `int add(int a, int b) {
  int sum = a + b;
  return sum;
}
int main() {
  int r = add(2, 3);
  return r;
}`;
  const ASM = `main:
  push rbp
  mov  rbp, rsp
  mov  edi, 2
  mov  esi, 3
  call add
  mov  [rbp-4], eax
add:
  push rbp
  mov  rbp, rsp
  mov  eax, edi
  add  eax, esi
  pop  rbp
  ret`;
  cC.innerHTML = V.hi(C, 'c'); cA.innerHTML = V.hi(ASM, 'asm');
  const REGS = ['RIP', 'RSP', 'RBP', 'RAX', 'RDI', 'RSI'];
  // ogni passo: riga asm, riga C, aggiornamenti registri, operazione sullo stack, nota
  // a = riga nel blocco ASM, c = riga nel blocco C (0-based), hit = evidenzia in rosso
  const S = [
    { a: 0, c: 4, note: 'Entriamo in main().' },
    { a: 1, c: 4, reg: { RSP: '…dff8' }, push: { label: 'rbp vecchio', kind: 'rbp' }, note: 'push rbp: salva il base pointer del chiamante. RSP scende di 8.' },
    { a: 2, c: 4, reg: { RBP: '…dff8' }, note: 'mov rbp, rsp: RBP segna l’inizio del frame di main.' },
    { a: 3, c: 5, reg: { RDI: '2' }, note: 'Primo argomento (a = 2) in RDI.' },
    { a: 4, c: 5, reg: { RSI: '3' }, note: 'Secondo argomento (b = 3) in RSI.' },
    { a: 5, c: 5, reg: { RSP: '…dff0', RIP: 'add' }, push: { label: '→ ritorno 0x113c', kind: 'ret' }, hit: 1, note: 'call add: salva sullo stack l’indirizzo di ritorno e salta ad add.' },
    { a: 8, c: 0, reg: { RSP: '…dfe8' }, push: { label: 'rbp di main', kind: 'rbp' }, note: 'add fa la stessa cosa: salva il vecchio RBP.' },
    { a: 9, c: 0, reg: { RBP: '…dfe8' }, note: 'Nuovo frame: quello di add.' },
    { a: 10, c: 1, reg: { RAX: '2' }, note: 'mov eax, edi: copia a in RAX.' },
    { a: 11, c: 1, reg: { RAX: '5' }, note: 'add eax, esi: RAX = 2 + 3 = 5. Il risultato viaggia in RAX.' },
    { a: 12, c: 2, reg: { RSP: '…dff0', RBP: '…dff8' }, pop: true, note: 'pop rbp: ripristina il base pointer di main.' },
    { a: 13, c: 2, reg: { RSP: '…dff8', RIP: '0x113c' }, pop: true, hit: 1, note: 'ret: estrae l’indirizzo di ritorno dallo stack e ci salta. È questo valore che un overflow punta a sovrascrivere.' },
    { a: 6, c: 5, reg: { RAX: '5' }, note: 'Tornati in main: RAX (= 5) viene salvato in r.' },
  ];
  let step = -1, stack = [], reg = {};
  function reset() {
    step = -1; stack = [];
    reg = { RIP: 'main', RSP: '…e000', RBP: '0', RAX: '0', RDI: '0', RSI: '0' };
    regsEl.innerHTML = REGS.map((r) => `<div class="reg${r === 'RIP' ? ' rip' : ''}" data-r="${r}"><span>${r}</span><b>${reg[r]}</b></div>`).join('');
    V.mark(cC, null); V.mark(cA, null); tag.textContent = 'pronto'; V.$('#stkStep').disabled = false; draw0();
  }
  function next() {
    if (step >= S.length - 1) return;
    step++; const st = S[step];
    V.$$('.reg', regsEl).forEach((el) => el.classList.remove('changed'));
    if (st.reg) for (const k in st.reg) { reg[k] = st.reg[k]; const el = V.$(`.reg[data-r="${k}"]`, regsEl); if (el) { el.querySelector('b').textContent = reg[k]; el.classList.add('changed'); } }
    if (st.push) stack.push({ ...st.push, t: 0 });
    if (st.pop) stack.pop();
    V.mark(cA, st.a, st.hit ? 'hit' : 'on');
    V.mark(cC, st.c, 'on');
    tag.textContent = `passo ${step + 1}/${S.length}`;
    noteEl.textContent = st.note;
    V.$('#stkStep').disabled = step >= S.length - 1;
  }
  const noteEl = document.createElement('p'); noteEl.className = 'view-note'; noteEl.id = 'stkNote';
  cv.after(noteEl);
  V.$('#stkStep').addEventListener('click', next);
  V.$('#stkReset').addEventListener('click', reset);

  function draw0() {}
  function draw(dt) {
    const { ctx, w, h } = V.fit2D(cv, 2);
    ctx.clearRect(0, 0, w, h);
    const pad = 14, cw = Math.min(w - pad * 2, 320), x = (w - cw) / 2, ch = 34, top = pad + 18;
    ctx.font = '11px "JetBrains Mono",monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(136,147,160,.9)'; ctx.fillText('STACK — cresce verso il basso', x, pad + 6);
    ctx.fillStyle = 'rgba(75,86,99,.8)'; ctx.textAlign = 'right'; ctx.fillText('0x7fff…e000', x + cw, pad + 6);
    for (let i = 0; i < stack.length; i++) {
      const cell = stack[i]; cell.t = Math.min(1, (cell.t || 0) + dt * 5);
      const y = top + i * (ch + 5);
      const amber = cell.kind === 'ret', isTop = i === stack.length - 1;
      ctx.globalAlpha = cell.t;
      ctx.fillStyle = amber ? 'rgba(255,179,71,.12)' : 'rgba(64,255,158,.06)';
      ctx.strokeStyle = amber ? 'rgba(255,179,71,.6)' : 'rgba(120,140,150,.3)';
      roundRect(ctx, x + (1 - cell.t) * 20, y, cw, ch, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = amber ? '#ffb347' : '#aeb8c2'; ctx.textAlign = 'left'; ctx.font = '12px "JetBrains Mono",monospace';
      ctx.fillText(cell.label, x + 12, y + ch / 2 + 4);
      ctx.fillStyle = 'rgba(75,86,99,.8)'; ctx.textAlign = 'right'; ctx.font = '10px "JetBrains Mono",monospace';
      ctx.fillText('0x7fff…' + (0xe000 - (i + 1) * 8).toString(16).slice(-4), x + cw - 10, y + ch / 2 + 4);
      ctx.globalAlpha = 1;
      if (isTop) { ctx.fillStyle = '#ff4d5e'; ctx.textAlign = 'left'; ctx.font = '700 11px "JetBrains Mono",monospace'; ctx.fillText('← RSP', x + cw + 8 > w - 40 ? x + 4 : x + cw + 8, y + ch / 2 + 4); }
    }
    if (!stack.length) { ctx.fillStyle = 'rgba(75,86,99,.7)'; ctx.textAlign = 'center'; ctx.font = '12px "JetBrains Mono",monospace'; ctx.fillText('lo stack è vuoto — premi «esegui istruzione»', w / 2, top + 40); }
    ctx.textAlign = 'left';
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  V.register({ el: V.$('#stack'), init: reset, update: draw });
})();
