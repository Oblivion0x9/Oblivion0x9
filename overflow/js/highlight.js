/* Evidenziatore di sintassi minimale per C/C++, PHP, Python, SQL, ASM.
   Produce righe <span class="ln" data-l="i"> così le scene possono accenderle. */
(function () {
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const KW = {
    c: /\b(int|char|void|return|if|else|for|while|struct|sizeof|const|unsigned|long|short|static|new|delete|nullptr|class|public|private|NULL|break|continue|do|switch|case)\b/,
    py: /\b(import|from|def|return|if|else|elif|for|while|in|with|as|print|len|range|True|False|None)\b/,
    php: /\b(function|return|if|else|echo|new|public|private|class|foreach|as|true|false|null)\b/,
    sql: /\b(SELECT|FROM|WHERE|AND|OR|INSERT|INTO|VALUES|UPDATE|SET|DELETE|UNION|JOIN|ON|LIMIT|ORDER|BY|LIKE)\b/i,
  };
  const TYPE = /\b(int|char|void|unsigned|long|short|size_t|FILE|struct|sockaddr_in|socklen_t|bool|std|string|uint\d+_t)\b/;
  function hiLine(line, lang) {
    // commento intero
    let m = line.match(/^(\s*)(\/\/.*|#.*|--.*)$/);
    if (m && (lang !== 'py' || m[2][0] === '#')) return m[1] + `<span class="t-cm">${esc(m[2])}</span>`;
    const out = []; let i = 0; const s = line;
    const push = (cls, txt) => out.push(cls ? `<span class="${cls}">${esc(txt)}</span>` : esc(txt));
    const kw = KW[lang] || KW.c;
    while (i < s.length) {
      const rest = s.slice(i);
      let mm;
      if ((mm = rest.match(/^\/\/.*|^#.*(?=$)/)) && lang !== 'py') { push('t-cm', mm[0]); break; }
      if ((mm = rest.match(/^"(\\.|[^"\\])*"|^'(\\.|[^'\\])*'/))) { push('t-str', mm[0]); i += mm[0].length; continue; }
      if (lang === 'c' && (mm = rest.match(/^#\s*\w+/))) { push('t-pp', mm[0]); i += mm[0].length; continue; }
      if ((mm = rest.match(/^0x[0-9a-fA-F]+|^\d+\.?\d*/))) { push('t-num', mm[0]); i += mm[0].length; continue; }
      if ((mm = rest.match(/^[A-Za-z_]\w*/))) {
        const w = mm[0];
        if (kw.test(w) && new RegExp('^(' + kw.source.slice(2, -2) + ')$', kw.flags).test(w)) push('t-kw', w);
        else if (lang !== 'sql' && TYPE.test(w) && TYPE.test(w) && new RegExp('^' + TYPE.source.slice(2, -2) + '$').test(w)) push('t-ty', w);
        else if (s[i + w.length] === '(') push('t-fn', w);
        else push('', w);
        i += w.length; continue;
      }
      if ((mm = rest.match(/^[=+\-*/%<>!&|^~?:]+/))) { push('t-op', mm[0]); i += mm[0].length; continue; }
      push('', s[i]); i++;
    }
    return out.join('');
  }
  // lang asm: registri e mnemonici
  function hiAsm(line) {
    return esc(line)
      .replace(/^(\s*)([a-z]+)\b/, (a, sp, op) => `${sp}<span class="t-kw">${op}</span>`)
      .replace(/\b(r[a-ds]x|r[bs]p|rip|rdi|rsi|r\d+|eax|ebp|esp)\b/g, '<span class="t-ty">$1</span>')
      .replace(/\b(0x[0-9a-f]+|\d+)\b/g, '<span class="t-num">$1</span>')
      .replace(/(;.*)$/, '<span class="t-cm">$1</span>');
  }
  V.hi = (code, lang) => code.split('\n').map((l, i) =>
    `<span class="ln" data-l="${i}">${(lang === 'asm' ? hiAsm(l) : hiLine(l, lang)) || '&nbsp;'}</span>`).join('\n');
  V.hiInline = (code, lang) => hiLine(code, lang);
  // accende una riga (0-based) in un <pre> già riempito con V.hi
  V.mark = (pre, idx, cls) => {
    V.$$('.ln', pre).forEach((el) => el.classList.remove('on', 'hit'));
    if (idx == null) return;
    const el = V.$(`.ln[data-l="${idx}"]`, pre); if (el) el.classList.add(cls || 'on');
  };
})();
