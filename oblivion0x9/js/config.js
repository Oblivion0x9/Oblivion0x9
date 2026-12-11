/* =====================================================================
   CONFIGURAZIONE — è l'unico file che ti serve toccare.
   ===================================================================== */
window.CONFIG = {

  /* ---------- STATO LAVORATIVO ----------
     Cambia solo la parola tra virgolette:
       'rosso'   → occupato / non in cerca
       'verde'   → disponibile
       'arancio' → in cerca
     Il testo di ogni colore lo puoi riscrivere qui sotto. */
  stato: 'rosso',
  testiStato: {
    rosso:   'Non in cerca di occupazione',
    verde:   'Disponibile per collaborazioni e progetti',
    arancio: 'In cerca di opportunità',
  },
  // riga piccola sotto lo stato (lascia '' per non mostrarla)
  notaStato: 'Al momento mi dedico allo studio a tempo pieno.',

  /* ---------- LINK ---------- */
  linkedin: 'https://www.linkedin.com/in/vincenzo-cotugno-b666a7455/',
  github: [
    { nome: 'Oblivion0x9', url: 'https://github.com/Oblivion0x9' },
    { nome: 'http-vincel', url: 'https://github.com/http-vincel' },
  ],

  /* ---------- PROGETTI ----------
     Metti i link al posto di '#'. Se un link resta '#', il bottone
     appare spento con scritto "in arrivo". */
  progetti: [
    {
      titolo: 'ORIZZONTE',
      sottotitolo: 'Un viaggio di sola andata dentro un buco nero',
      immagine: 'img/orizzonte.webp',
      descrizione: 'Sito interattivo di relatività generale. Scorrendo si cade in un buco nero; poi si gioca con la lente gravitazionale, la dilatazione del tempo, l’effetto Doppler del disco e un buco nero calcolato in tempo reale nel browser con il ray tracing delle geodetiche.',
      tag: ['WebGL', 'GLSL', 'Three.js', 'GSAP', 'Relatività'],
      sito: '#',
      codice: '#',
    },
    {
      titolo: 'VUOTO',
      sottotitolo: 'Laboratorio dello spaziotempo',
      immagine: 'img/vuoto.webp',
      descrizione: 'Sette laboratori interattivi: l’equazione del razzo, le fionde gravitazionali con Keplero, la fusione di due buchi neri con il suono delle onde gravitazionali, la doppia fenditura, RSA e l’effetto valanga di SHA-256, il frattale di Mandelbrot e gli epicicli di Fourier.',
      tag: ['WebGL', 'Canvas', 'Crittografia', 'Fisica', 'Matematica'],
      sito: '#',
      codice: '#',
    },
    {
      titolo: 'SINGOLARITÀ',
      sottotitolo: 'Una caduta, una sfida di hacking, la materia che vibra',
      immagine: 'img/singolarita.webp',
      descrizione: 'Ingresso cupo con caduta automatica nel buco nero, equazioni giganti e audio generato dal vivo. Poi una sfida di hacking simulata contro un satellite (nmap, telemetria, base64, telnet), il moto della Terra nello spazio, la nave di Galileo, il vuoto quantistico e cosa c’è oltre l’universo osservabile.',
      tag: ['WebGL', 'Web Audio', 'Cybersecurity', 'Cosmologia'],
      sito: '#',
      codice: '#',
    },
  ],
};
