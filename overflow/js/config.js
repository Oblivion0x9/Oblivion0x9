/* =====================================================================
   CONFIGURAZIONE — è l'unico file che ti serve toccare.
   ===================================================================== */
window.CONFIG = {

  /* ---------- STATO LAVORATIVO ----------
     Cambia solo la parola tra virgolette:
       'rosso'   → occupato / non in cerca
       'verde'   → disponibile
       'arancio' → in cerca
     Il testo di ogni stato lo puoi riscrivere qui sotto. */
  stato: 'rosso',
  testiStato: {
    rosso:   'Non in cerca di occupazione',
    verde:   'Disponibile per collaborazioni e progetti',
    arancio: 'In cerca di opportunità',
  },
  notaStato: 'Al momento studio a tempo pieno.',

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
      descrizione: 'Sito interattivo di relatività generale: si cade in un buco nero calcolato in tempo reale nel browser con il ray tracing delle geodetiche, poi lente gravitazionale, dilatazione del tempo ed effetto Doppler del disco.',
      tag: ['WebGL', 'GLSL', 'Three.js', 'Relatività'],
      sito: '#', codice: '#',
    },
    {
      titolo: 'VUOTO',
      sottotitolo: 'Laboratorio dello spaziotempo',
      immagine: 'img/vuoto.webp',
      descrizione: 'Sette laboratori: equazione del razzo, fionde gravitazionali, fusione di buchi neri con onde gravitazionali, doppia fenditura, RSA ed effetto valanga di SHA-256, Mandelbrot ed epicicli di Fourier.',
      tag: ['WebGL', 'Canvas', 'Crittografia', 'Fisica'],
      sito: '#', codice: '#',
    },
    {
      titolo: 'SINGOLARITÀ',
      sottotitolo: 'Caduta, hacking di un satellite, materia che vibra',
      immagine: 'img/singolarita.webp',
      descrizione: 'Caduta cupa nel buco nero con audio dal vivo, una sfida di hacking simulata contro un satellite (nmap, telemetria, base64, telnet), il moto della Terra, il vuoto quantistico e cosa c’è oltre l’universo osservabile.',
      tag: ['WebGL', 'Web Audio', 'Cybersecurity'],
      sito: '#', codice: '#',
    },
    {
      titolo: 'ABISSO',
      sottotitolo: 'Le leggi che nemmeno la luce può infrangere',
      immagine: 'img/abisso.webp',
      descrizione: 'Dalla luce di Maxwell al buco nero: sette leggi della fisica con esperimenti interattivi e matematica vera, da Michelson-Morley a Bertozzi, dalla dilatazione del tempo al pianeta di Miller.',
      tag: ['WebGL', 'Web Audio', 'Relatività'],
      sito: '#', codice: '#',
    },
  ],
};
