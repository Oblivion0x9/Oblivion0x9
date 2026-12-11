/* Equazioni giganti che riaffiorano sullo sfondo mentre scorri */
(function () {
  const box = V.$('#eqBg');
  const LIST = [
    String.raw`|\psi\rangle=\cos\frac{\theta}{2}|0\rangle+e^{i\varphi}\sin\frac{\theta}{2}|1\rangle`,
    String.raw`H=\frac{1}{\sqrt2}\begin{pmatrix}1&1\\1&-1\end{pmatrix}`,
    String.raw`c\equiv m^e \pmod n\qquad m\equiv c^d \pmod n`,
    String.raw`\hat U_s=2|s\rangle\langle s|-\mathbb 1`,
    String.raw`H(X)=-\sum_x p(x)\log_2 p(x)`,
    String.raw`\dot x=\sigma(y-x),\;\dot y=x(\rho-z)-y,\;\dot z=xy-\beta z`,
    String.raw`R_{\mu\nu}-\tfrac12 R\,g_{\mu\nu}=\frac{8\pi G}{c^4}T_{\mu\nu}`,
    String.raw`\mathrm{QFT}\,|x\rangle=\frac{1}{\sqrt N}\sum_{k=0}^{N-1}e^{2\pi i xk/N}|k\rangle`,
    String.raw`x^4+y^4+z^4+w^4\;\;\text{in}\;\mathbb R^4`,
    String.raw`i\hbar\frac{\partial}{\partial t}\Psi=\hat H\Psi`,
  ];
  let els = [];
  function build() {
    box.innerHTML = '';
    els = LIST.map((tex, i) => {
      const d = document.createElement('div'); d.className = 'bg-eq';
      if (window.katex) katex.render(tex, d, { displayMode: false, throwOnError: false }); else d.textContent = tex;
      d.style.fontSize = (V.isTouch ? 34 : 56) + 'px';
      box.appendChild(d);
      return { d, i, x: (i % 3) * 0.3 - 0.15, y: ((i * 37) % 100) / 100 };
    });
  }
  function update() {
    const sc = scrollY, H = document.documentElement.scrollHeight - innerHeight;
    if (H <= 0) return;
    const p = sc / H, n = els.length;
    for (const e of els) {
      const c = (e.i + 0.5) / n, k = (p - c) * n;          // -1..1 nella sua finestra
      const o = Math.max(0, 1 - Math.abs(k) * 1.1) * 0.07;
      e.d.style.opacity = o.toFixed(3);
      if (o > 0) {
        const tx = innerWidth * (0.5 + e.x) - (k * innerWidth * 0.25), ty = innerHeight * (0.15 + e.y * 0.7) - k * 120;
        e.d.style.transform = `translate(${tx.toFixed(0)}px,${ty.toFixed(0)}px) translate(-50%,-50%) rotate(${(e.i % 2 ? -3 : 2)}deg)`;
      }
    }
  }
  V.eqbg = { init() { build(); addEventListener('scroll', update, { passive: true }); update(); } };
})();
