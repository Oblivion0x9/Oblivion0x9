/* 04 · Payload: iniezione classica vs ROP (con NX) */
(function () {
  const cv = V.$('#ropCanvas'), code = V.$('#ropCode'), note = V.$('#ropNote');
  const MODES = {
    inject: {
      note: 'Iniezione classica: riempi fino all’indirizzo di ritorno, lo fai puntare allo stack, e lì dentro metti il tuo codice (shellcode). Funziona solo se lo stack è eseguibile — cioè senza NX.',
      blocks: [['A × 24', 'pad', 'riempimento: buffer + RBP salvato'], ['0x…e100', 'ret', 'nuovo indirizzo di ritorno → punta allo stack'], ['NOP × 32', 'nop', 'NOP sled: una rampa che scivola fino allo shellcode'], ['shellcode', 'sh', 'il codice da eseguire']],
      code: `from pwn import *
# esempio didattico — indirizzi inventati
payload  = b"A" * 24            # buffer[16] + RBP salvato
payload += p64(0x7fffffffe100)  # ret → dentro lo stack
payload += b"\\x90" * 32         # NOP sled
payload += shellcode            # codice da eseguire
io.sendline(payload)`,
    },
    rop: {
      note: 'Con NX lo stack non è eseguibile: il tuo shellcode non parte. La ROP aggira il problema: non inietti codice nuovo, incateni pezzetti di codice già presenti (i "gadget"), ognuno che finisce con ret, fino a chiamare una funzione utile come system("/bin/sh").',
      blocks: [['A × 24', 'pad', 'riempimento fino all’indirizzo di ritorno'], ['pop rdi; ret', 'g1', 'gadget 1: mette il prossimo valore in RDI'], ['&"/bin/sh"', 'val', 'l’argomento della funzione'], ['&system', 'g2', 'salta a system() con RDI già pronto']],
      code: `from pwn import *
# ROP — riusa codice che c'è già nel binario
POP_RDI = 0x401256   # gadget: pop rdi; ret
BINSH   = 0x402008   # indirizzo di "/bin/sh"
SYSTEM  = 0x4010a0   # plt di system()
payload  = b"A" * 24
payload += p64(POP_RDI)
payload += p64(BINSH)
payload += p64(SYSTEM)
io.sendline(payload)`,
    },
  };
  let mode = 'inject', flow = 0;
  function set(m) { mode = m; V.$$('#ropMode button').forEach((b) => b.classList.toggle('on', b.dataset.m === m)); note.textContent = MODES[m].note; code.innerHTML = V.hi(MODES[m].code, 'py'); flow = 0; }
  V.$$('#ropMode button').forEach((b) => b.addEventListener('click', () => set(b.dataset.m)));
  const COL = { pad: [120, 140, 150], ret: [255, 179, 71], nop: [82, 184, 255], sh: [255, 77, 94], g1: [255, 77, 94], val: [120, 140, 150], g2: [255, 77, 94] };

  function roundRect(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function draw(dt) {
    const { ctx, w, h } = V.fit2D(cv, 2);
    ctx.clearRect(0, 0, w, h);
    flow = Math.min(1, flow + dt * 0.5);
    const blocks = MODES[mode].blocks, pad = 16, vert = w < 560;
    ctx.font = '12px "JetBrains Mono",monospace';
    if (vert) {
      const bh = Math.min(52, (h - pad * 2 - (blocks.length - 1) * 8) / blocks.length), x = pad, cw = w - pad * 2;
      blocks.forEach((b, i) => {
        const y = pad + i * (bh + 8), app = V.clamp((flow - i * 0.12) / 0.3, 0, 1); if (app <= 0) return;
        const col = COL[b[1]]; ctx.globalAlpha = app;
        ctx.fillStyle = `rgba(${col},.14)`; ctx.strokeStyle = `rgba(${col},.6)`;
        roundRect(ctx, x + (1 - app) * 16, y, cw, bh, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgb(${col})`; ctx.textAlign = 'left'; ctx.font = '700 13px "JetBrains Mono",monospace'; ctx.fillText(b[0], x + 12, y + bh / 2 - 3);
        ctx.fillStyle = 'rgba(136,147,160,.9)'; ctx.font = '10.5px "JetBrains Mono",monospace'; ctx.fillText(b[2], x + 12, y + bh / 2 + 13);
        ctx.globalAlpha = 1;
      });
    } else {
      const bw = (w - pad * 2) / blocks.length, y = h * 0.28, bh = h * 0.3;
      blocks.forEach((b, i) => {
        const x = pad + i * bw, app = V.clamp((flow - i * 0.12) / 0.3, 0, 1); if (app <= 0) return;
        const col = COL[b[1]]; ctx.globalAlpha = app;
        ctx.fillStyle = `rgba(${col},.14)`; ctx.strokeStyle = `rgba(${col},.6)`;
        roundRect(ctx, x + 3, y - (1 - app) * 14, bw - 6, bh, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgb(${col})`; ctx.textAlign = 'center'; ctx.font = '700 13px "JetBrains Mono",monospace'; ctx.fillText(b[0], x + bw / 2, y + bh / 2 + 4);
        ctx.fillStyle = 'rgba(136,147,160,.9)'; ctx.font = '10px "JetBrains Mono",monospace';
        wrap(ctx, b[2], x + bw / 2, y + bh + 16, bw - 10, 12);
        if (i < blocks.length - 1) { ctx.strokeStyle = 'rgba(136,147,160,.4)'; ctx.beginPath(); ctx.moveTo(x + bw - 3, y + bh / 2); ctx.lineTo(x + bw + 3, y + bh / 2); ctx.stroke(); }
        ctx.globalAlpha = 1;
      });
      ctx.fillStyle = 'rgba(75,86,99,.8)'; ctx.textAlign = 'left'; ctx.font = '10.5px "JetBrains Mono",monospace';
      ctx.fillText('byte inviati →', pad, h - 8);
    }
    ctx.textAlign = 'left';
  }
  function wrap(ctx, text, x, y, maxW, lh) {
    const words = text.split(' '); let line = '', yy = y;
    for (const wd of words) { const t = line + wd + ' '; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line.trim(), x, yy); line = wd + ' '; yy += lh; } else line = t; }
    ctx.fillText(line.trim(), x, yy);
  }
  V.register({ el: V.$('#payload'), init() { set('inject'); }, update: draw });
})();
