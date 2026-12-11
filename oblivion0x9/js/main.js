/* Avvio: scroll bloccato durante la caduta, poi il portfolio */
(function () {
  const body = document.body;
  let started = false, hasGsap = true;
  try { V.initCore(); } catch (e) {
    console.error(e); hasGsap = false; V.lenis = null;
    body.classList.add('no-anim');
    V.$$('[data-go]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); V.$(a.dataset.go).scrollIntoView({ behavior: 'smooth' }); }));
  }
  if (V.lenis) V.lenis.stop();
  // le scene canvas partono anche senza GSAP
  if (!hasGsap && V.initLate) { try { V.initLate(); } catch (e) { /* già gestito sotto */ } }

  function unlock() {
    body.classList.remove('locked'); body.classList.add('in');
    if (V.lenis) V.lenis.start();
    if (!started) {
      started = true;
      try { if (hasGsap) V.initLate(); } catch (e) { console.error(e); body.classList.add('no-anim'); }
      try { V.eqbg.init(); } catch (e) { console.error(e); }
    }
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  V.intro.onDone(unlock);

  V.$('#againBtn').addEventListener('click', () => {
    if (V.lenis) V.lenis.scrollTo(0, { immediate: true }); else scrollTo(0, 0);
    if (V.lenis) V.lenis.stop();
    body.classList.add('locked'); body.classList.remove('in');
    V.intro.again();
  });
})();
