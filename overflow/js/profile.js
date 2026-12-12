/* Stato lavorativo, schede progetti, link */
(function () {
  const C = window.CONFIG, COL = { rosso: '#ff4d5e', verde: '#40ff9e', arancio: '#ffb347' };
  const key = COL[C.stato] ? C.stato : 'rosso';
  const box = V.$('#statoBox'), nav = V.$('#navStato');
  [box, nav].forEach((el) => el.style.setProperty('--c', COL[key]));
  V.$('#statoTxt').textContent = C.testiStato[key];
  V.$('#statoNota').textContent = C.notaStato || '';
  nav.querySelector('b').textContent = C.testiStato[key];

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const btn = (url, label, cls) => url && url !== '#'
    ? `<a class="btn ${cls}" href="${esc(url)}" target="_blank" rel="noopener">${label}</a>`
    : `<span class="btn ${cls}" style="opacity:.4;pointer-events:none">${label} · in arrivo</span>`;
  V.$('#projects').innerHTML = C.progetti.map((p, i) => `
    <article class="proj reveal">
      <div class="proj-img"><span class="proj-n">0${i + 1}</span><img src="${esc(p.immagine)}" alt="${esc(p.titolo)}" loading="lazy"></div>
      <div class="proj-body">
        <h3>${esc(p.titolo)}</h3><p class="st">${esc(p.sottotitolo)}</p>
        <p>${esc(p.descrizione)}</p>
        <div class="tags">${p.tag.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        <div class="proj-btns">${btn(p.sito, 'Visita ↗', '')}${btn(p.codice, 'Codice', 'ghost')}</div>
      </div>
    </article>`).join('');

  const GH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>';
  V.$('#lnkLinkedin').href = C.linkedin;
  V.$('#ghLinks').innerHTML = C.github.map((g) => `<a class="btn ghost" href="${esc(g.url)}" target="_blank" rel="noopener">${GH}${esc(g.nome)}</a>`).join('');
})();
