/* L2 · Algoritmo di Grover: ampiezze reali, oracolo e diffusione calcolati davvero */
(function () {
  const cv = V.$('#groverCanvas'), tag = V.$('#groverTag'), nS = V.$('#grN'), nO = V.$('#grNOut');
  const itO = V.$('#grIt'), optO = V.$('#grOpt'), pO = V.$('#grP'), out = V.$('#grOut');
  let n = 5, N = 32, amp = [], shown = [], secret = 0, it = 0, phase = '', measured = -1, flash = 0;
  const opt = () => Math.floor(Math.PI / 4 * Math.sqrt(N));
  function reset(keepSecret) {
    n = +nS.value; N = 1 << n; amp = new Array(N).fill(1 / Math.sqrt(N)); shown = amp.slice();
    if (!keepSecret || secret >= N) secret = Math.floor(Math.random() * N);
    it = 0; phase = ''; measured = -1;
    nO.textContent = `${n} qubit · N = ${N}`;
    out.innerHTML = `Il segreto è nascosto tra ${N} elementi. Una ricerca classica servirebbe in media <b>${N / 2}</b> tentativi. Tocca una barra per sceglierlo tu.`;
    ui();
  }
  function ui() {
    itO.textContent = it; optO.textContent = opt();
    const p = amp[secret] ** 2; pO.textContent = V.fmt(p * 100, 1) + '%';
    pO.className = p > 0.9 ? 'good' : '';
    tag.textContent = phase === 'oracle' ? 'oracolo: segno invertito' : phase === 'diff' ? 'diffusione: riflessione attorno alla media' : it ? `dopo ${it} iterazioni` : 'sovrapposizione uniforme';
  }
  function oracle() { measured = -1; amp[secret] = -amp[secret]; phase = 'oracle'; ui(); }
  function diffuse() {
    measured = -1;
    const m = amp.reduce((a, b) => a + b, 0) / N; amp = amp.map((a) => 2 * m - a);
    if (phase === 'oracle') it++;
    phase = 'diff'; ui();
    if (it === opt()) out.innerHTML = `Numero ottimo di iterazioni: <b>${it}</b>. Probabilità di trovare il segreto: <b>${V.fmt(amp[secret] ** 2 * 100, 1)}%</b>. Una ricerca classica avrebbe richiesto in media ${N / 2} tentativi.`;
    else if (it > opt()) out.innerHTML = `Troppe iterazioni: l’ampiezza ha superato il massimo e ora <b>scende</b>. Grover è una rotazione: se giri troppo, oltrepassi il bersaglio.`;
  }
  V.$('#grOracle').addEventListener('click', oracle);
  V.$('#grDiff').addEventListener('click', diffuse);
  V.$('#grStep').addEventListener('click', () => { if (phase === 'oracle') diffuse(); else { oracle(); setTimeout(diffuse, 420); } });
  V.$('#grReset').addEventListener('click', () => reset(true));
  nS.addEventListener('input', () => reset(false));
  V.$('#grMeasure').addEventListener('click', () => {
    let r = Math.random(), k = 0; for (; k < N - 1; k++) { r -= amp[k] ** 2; if (r <= 0) break; }
    measured = k; flash = 1;
    const ok = k === secret, b = k.toString(2).padStart(n, '0');
    out.innerHTML = `Misura: <b>|${b}⟩ = ${k}</b> ${ok ? '— è il segreto ✓' : `— sbagliato (il segreto era ${secret})`}. ${it ? '' : 'Senza iterazioni è una lotteria: 1 su ' + N + '.'}`;
    amp = amp.map((_, i) => (i === k ? 1 : 0)); phase = ''; ui();
  });
  cv.addEventListener('click', (e) => {
    const p = V.local(e, cv), w = cv.clientWidth, pad = 18, bw = (w - pad * 2) / N;
    const k = V.clamp(Math.floor((p.x - pad) / bw), 0, N - 1);
    secret = k; amp = new Array(N).fill(1 / Math.sqrt(N)); it = 0; phase = ''; measured = -1;
    out.innerHTML = `Segreto: <b>${k}</b> (|${k.toString(2).padStart(n, '0')}⟩). Ora l’oracolo lo «riconosce» senza rivelarlo. Premi Oracolo.`;
    ui();
  });

  function draw(dt) {
    const { ctx, w, h } = V.fit2D(cv, 2);
    ctx.clearRect(0, 0, w, h);
    const k = 1 - Math.pow(0.0005, dt);
    for (let i = 0; i < N; i++) shown[i] += (amp[i] - shown[i]) * k;
    flash = Math.max(0, flash - dt);
    const pad = 18, top = 40, bot = h - 34, mid = (top + bot) / 2, H = (bot - top) / 2;
    const scale = H / Math.max(0.5, ...shown.map(Math.abs));
    ctx.strokeStyle = 'rgba(185,205,255,.18)'; ctx.beginPath(); ctx.moveTo(pad, mid); ctx.lineTo(w - pad, mid); ctx.stroke();
    const bw = (w - pad * 2) / N, gap = N > 64 ? 0.5 : 1.5;
    for (let i = 0; i < N; i++) {
      const a = shown[i], x = pad + i * bw, y = a > 0 ? mid - a * scale : mid, hh = Math.abs(a) * scale;
      const isS = i === secret, isM = i === measured;
      ctx.fillStyle = isM ? `rgba(61,255,138,${0.7 + flash * 0.3})` : isS ? (a < 0 ? '#ff6b8a' : '#e6ecff') : a < 0 ? 'rgba(180,140,255,.8)' : 'rgba(127,155,255,.55)';
      ctx.fillRect(x + gap / 2, y, Math.max(1, bw - gap), Math.max(1, hh));
      if (isS && N <= 64) { ctx.fillStyle = 'rgba(230,233,240,.8)'; ctx.font = '10px "IBM Plex Mono",monospace'; ctx.fillText('★', x + bw / 2 - 4, a >= 0 ? y - 6 : y + hh + 12); }
    }
    const m = shown.reduce((a, b) => a + b, 0) / N;
    ctx.strokeStyle = 'rgba(255,213,154,.75)'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(pad, mid - m * scale); ctx.lineTo(w - pad, mid - m * scale); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,213,154,.85)'; ctx.font = '11px "IBM Plex Mono",monospace'; ctx.fillText('media', w - pad - 40, mid - m * scale - 6);
    ctx.fillStyle = 'rgba(154,161,176,.8)'; ctx.fillText('ampiezza', pad, top - 14);
    ctx.fillText(`|${'0'.repeat(n)}⟩`, pad, h - 12); const lt = `|${'1'.repeat(n)}⟩`; ctx.fillText(lt, w - pad - ctx.measureText(lt).width, h - 12);
  }
  V.register({ el: cv, init() { reset(false); }, update: draw });
})();
