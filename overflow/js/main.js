/* Avvio */
(function () {
  const body = document.body;
  let hasGsap = true;
  try { V.initCore(); } catch (e) {
    console.error(e); hasGsap = false; body.classList.add('no-anim');
    V.$$('[data-go]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); V.$(a.getAttribute('href')).scrollIntoView({ behavior: 'smooth' }); }));
  }
  if (V.lenis) V.lenis.stop();

  function enter() {
    V.$('#gate').classList.add('off');
    body.classList.remove('locked'); body.classList.add('in');
    if (V.lenis) V.lenis.start();
    try { if (hasGsap) V.initLate(); } catch (e) { console.error(e); body.classList.add('no-anim'); }
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  V.$('#enterBtn').addEventListener('click', enter);
  V.$('#topBtn').addEventListener('click', () => { if (V.lenis) V.lenis.scrollTo(0, { duration: 2.5 }); else scrollTo({ top: 0, behavior: 'smooth' }); });

  // nav opaca dopo l'hero
  const nav = V.$('#nav');
  addEventListener('scroll', () => { nav.classList.toggle('solid', scrollY > innerHeight * 0.9); }, { passive: true });

  // regole di difesa: entrano con un "timbro"
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('stamp'); io.unobserve(e.target); } }), { threshold: 0.55 });
  V.$$('.rule').forEach((r) => io.observe(r));
})();
