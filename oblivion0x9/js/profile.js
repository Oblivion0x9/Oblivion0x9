/* Stato lavorativo, progetti, link e costellazione delle competenze */
(function () {
  const C = window.CONFIG;
  const COL = { rosso: '#ff3b47', verde: '#3dff8a', arancio: '#ff9a2e' };

  /* ---------- stato ---------- */
  const key = COL[C.stato] ? C.stato : 'rosso';
  const box = V.$('#statoBox'), nav = V.$('#navStato');
  [box, nav].forEach((el) => el.style.setProperty('--c', COL[key]));
  V.$('#statoTxt').textContent = C.testiStato[key];
  V.$('#statoNota').textContent = C.notaStato || '';
  nav.querySelector('b').textContent = C.testiStato[key];
  nav.title = C.testiStato[key];

  /* ---------- progetti ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const btn = (url, label, cls) => url && url !== '#'
    ? `<a class="btn ${cls}" href="${esc(url)}" target="_blank" rel="noopener">${label}</a>`
    : `<span class="btn ${cls} off">${label} · in arrivo</span>`;
  V.$('#projects').innerHTML = C.progetti.map((p, i) => `
    <article class="proj reveal">
      <div class="proj-img"><span class="proj-n">0${i + 1}</span><img src="${esc(p.immagine)}" alt="Pagina iniziale di ${esc(p.titolo)}" loading="lazy"></div>
      <div class="proj-body">
        <h3>${esc(p.titolo)}</h3><p class="st">${esc(p.sottotitolo)}</p>
        <p>${esc(p.descrizione)}</p>
        <div class="tags">${p.tag.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        <div class="proj-btns">${btn(p.sito, 'Visita il sito ↗', '')}${btn(p.codice, 'Codice', 'ghost')}</div>
      </div>
    </article>`).join('');

  /* ---------- link ---------- */
  const GH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>';
  V.$('#lnkLinkedin').href = C.linkedin;
  const ghHtml = C.github.map((g) => `<a class="btn ghost" href="${esc(g.url)}" target="_blank" rel="noopener">${GH}${esc(g.nome)}</a>`).join('');
  V.$('#ghLinks').innerHTML = ghHtml;
  V.$('#footLinks').innerHTML = `<a class="btn ghost" href="${esc(C.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>` + ghHtml;

  /* ---------- costellazione delle competenze ---------- */
  const G = {
    low: { c: '#b9cdff', n: 'basso livello' }, web: { c: '#c6a6ff', n: 'web' },
    sec: { c: '#8fe6d6', n: 'sicurezza' }, q: { c: '#ffd59a', n: 'quantistica' },
  };
  const S = [
    ['C', 'low', 'Il linguaggio del corso: puntatori, memoria, algoritmi.'],
    ['C++', 'low', 'Classi, STL e progetti personali su GitHub.'],
    ['Assembly', 'low', 'Leggere quello che la CPU esegue davvero.'],
    ['PHP', 'web', 'Il lato server: pagine dinamiche e logica.'],
    ['JavaScript', 'web', 'L’anima interattiva dei miei siti.'],
    ['HTML · CSS', 'web', 'Struttura e stile, mobile prima di tutto.'],
    ['Database', 'web', 'SQL, tabelle, relazioni, query.'],
    ['WebGL · GLSL', 'web', 'Shader che calcolano buchi neri in tempo reale.'],
    ['Reti', 'sec', 'TCP/IP, porte, protocolli: dove viaggiano i dati.'],
    ['Nmap', 'sec', 'Scoprire cosa ascolta su una macchina.'],
    ['Pentesting', 'sec', 'Attaccare un sistema (autorizzato) per difenderlo.'],
    ['Hack The Box', 'sec', 'Macchine vulnerabili su cui allenarsi.'],
    ['Vulnerabilità', 'sec', 'Capire perché una falla esiste e come si chiude.'],
    ['Crittografia', 'sec', 'RSA, hash, chiavi: la matematica che protegge.'],
    ['Qubit', 'q', 'Sovrapposizione, interferenza, misura.'],
    ['Crittografia quantistica', 'q', 'Chiavi protette dalle leggi della fisica (BB84).'],
    ['Algoritmi quantistici', 'q', 'Grover, Shor: cosa cambia per la sicurezza.'],
  ];
  const cv = V.$('#skillCanvas'), read = V.$('#skillRead');
  const N = S.length, nodes = S.map((s, i) => {
    const y = 1 - (i + 0.5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    return { name: s[0], g: s[1], note: s[2], p: [Math.cos(a) * r, y, Math.sin(a) * r], sx: 0, sy: 0, z: 0 };
  });
  const edges = [];
  nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i && a.g === b.g) { const d = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]); if (d < 1.25) edges.push([i, j]); } }));
  let yaw = 0.4, pitch = 0.25, vy = 0.12, drag = null, sel = -1, stars = null;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false }; });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
    yaw = drag.yaw + dx * 0.008; pitch = V.clamp(drag.pitch + dy * 0.006, -1.2, 1.2); vy = 0;
  });
  addEventListener('pointerup', (e) => {
    if (!drag) return;
    if (!drag.moved) {
      const p = V.local(e, cv); let best = -1, bd = 40;
      nodes.forEach((n, i) => { const d = Math.hypot(n.sx - p.x, n.sy - p.y); if (d < bd && n.z > -0.2) { bd = d; best = i; } });
      sel = best;
      if (best >= 0) { const n = nodes[best]; read.innerHTML = `<b style="color:${G[n.g].c}">${n.name}</b><span>${G[n.g].n} · ${n.note}</span>`; }
    }
    drag = null; vy = 0.12;
  });
  function draw(dt, t) {
    const { ctx, w, h } = V.fit2D(cv, 2);
    if (!stars) stars = Array.from({ length: 90 }, () => [Math.random(), Math.random(), Math.random()]);
    ctx.clearRect(0, 0, w, h);
    stars.forEach((s) => { ctx.fillStyle = `rgba(200,214,255,${0.1 + s[2] * 0.25})`; ctx.fillRect(s[0] * w, s[1] * h, 1, 1); });
    yaw += vy * dt;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const R = Math.min(w, h) * 0.36, cx = w / 2, cyy = h * 0.46;
    for (const n of nodes) {
      let [x, y, z] = n.p;
      [x, z] = [x * cy - z * sy, x * sy + z * cy];
      [y, z] = [y * cp - z * sp, y * sp + z * cp];
      const k = 2.6 / (2.6 - z);
      n.sx = cx + x * R * k; n.sy = cyy + y * R * k; n.z = z; n.k = k;
    }
    for (const [i, j] of edges) {
      const a = nodes[i], b = nodes[j], al = 0.05 + 0.13 * ((a.z + b.z) / 2 + 1) / 2;
      ctx.strokeStyle = `rgba(185,205,255,${al})`; ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    }
    const order = nodes.map((n, i) => i).sort((a, b) => nodes[a].z - nodes[b].z);
    for (const i of order) {
      const n = nodes[i], f = (n.z + 1) / 2, c = G[n.g].c, on = i === sel;
      const tw = 0.85 + 0.15 * Math.sin(t * 2 + i);
      ctx.globalAlpha = 0.3 + 0.7 * f;
      const rr = (2 + 3 * f) * (on ? 1.8 : 1) * tw;
      const gr = ctx.createRadialGradient(n.sx, n.sy, 0, n.sx, n.sy, rr * 5);
      gr.addColorStop(0, c); gr.addColorStop(0.25, c + '55'); gr.addColorStop(1, c + '00');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(n.sx, n.sy, rr * 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(n.sx, n.sy, rr * 0.45, 0, Math.PI * 2); ctx.fill();
      if (f > 0.42 || on) { ctx.font = `${on ? 600 : 400} ${11 + 2 * f}px "IBM Plex Mono",monospace`; ctx.fillStyle = on ? c : `rgba(230,233,240,${0.25 + 0.7 * f})`; ctx.fillText(n.name, n.sx + 9, n.sy + 4); }
    }
    ctx.globalAlpha = 1;
  }
  V.register({ el: cv, init() {}, update: draw });
})();
