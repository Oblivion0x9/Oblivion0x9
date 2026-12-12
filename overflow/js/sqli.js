/* 06 · SQL injection: login finto, query in diretta, database simulato, prepared statement */
(function () {
  const uIn = V.$('#sqlUser'), pIn = V.$('#sqlPass'), qEl = V.$('#sqlQuery'), verdict = V.$('#sqlVerdict');
  const dbEl = V.$('#sqlDb'), codeEl = V.$('#sqlCode'), codeName = V.$('#sqlCodeName'), chips = V.$('#sqlChips');
  const USERS = [
    { id: 1, user: 'admin', pass: 'hunter2', hash: '8 be3c943…', role: 'admin' },
    { id: 2, user: 'vince', pass: 'napoli90', hash: 'a1d0c6e8…', role: 'user' },
    { id: 3, user: 'guest', pass: 'guest', hash: '084e0343…', role: 'user' },
  ];
  const CHIPS = ["' OR '1'='1", "' OR 1=1 --", "' UNION SELECT 1,user,password,role FROM users --", "admin' --"];
  chips.innerHTML = CHIPS.map((c) => `<button data-c="${c.replace(/"/g, '&quot;')}">${c.length > 22 ? "' UNION SELECT …" : c}</button>`).join('');
  V.$$('#sqlChips button').forEach((b) => b.addEventListener('click', () => { pIn.value = b.dataset.c; if (b.dataset.c.startsWith("admin'")) { uIn.value = "admin' --"; pIn.value = ''; } run(); }));
  let mode = 'vuln';
  V.$$('#sqlMode button').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.m; V.$$('#sqlMode button').forEach((x) => x.classList.toggle('on', x === b)); render(); }));
  const CODE = {
    vuln: `$user = $_POST['user'];
$pass = $_POST['pass'];
// input incollato direttamente nella query:
$sql = "SELECT * FROM users
        WHERE user='$user' AND password='$pass'";
$res = $db->query($sql);`,
    safe: `$user = $_POST['user'];
$pass = $_POST['pass'];
// segnaposto: i dati non entrano nel testo SQL
$sql = "SELECT * FROM users
        WHERE user=? AND password=?";
$stmt = $db->prepare($sql);
$stmt->execute([$user, $pass]);`,
  };

  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function analyze(u, p) {
    const inj = (u + ' ' + p);
    const union = /union\s+select/i.test(inj);
    const comment = /'\s*(--|#)/.test(u) || /'\s*(--|#)/.test(p);
    const tautology = /'\s*or\s*'?1'?\s*=\s*'?1|'\s*or\s*1\s*=\s*1/i.test(inj);
    return { union, comment, tautology, any: union || comment || tautology };
  }
  function render() {
    const u = uIn.value, p = pIn.value;
    codeName.textContent = mode === 'vuln' ? 'auth.php — vulnerabile' : 'auth.php — sicuro';
    codeEl.innerHTML = V.hi(CODE[mode], 'php');
    // query mostrata
    if (mode === 'vuln') {
      const a = analyze(u, p);
      const h0 = `<span class="t-kw">SELECT</span> * <span class="t-kw">FROM</span> users\n<span class="t-kw">WHERE</span> user=<span class="t-str">'${esc(u)}'</span> <span class="t-kw">AND</span> password=<span class="t-str">'${esc(p)}'</span>`;
      // evidenzia in rosso i pezzi che "rompono" la stringa
      let shown = h0;
      if (a.any) shown = shown.replace(new RegExp(esc(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), `<span style="color:#ff4d5e">${esc(p)}</span>`).replace(new RegExp(esc(u).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), (m) => a.comment && /'/.test(u) ? `<span style="color:#ff4d5e">${esc(u)}</span>` : m);
      qEl.innerHTML = shown;
    } else {
      qEl.innerHTML = `<span class="t-kw">SELECT</span> * <span class="t-kw">FROM</span> users\n<span class="t-kw">WHERE</span> user=<span class="t-num">?</span> <span class="t-kw">AND</span> password=<span class="t-num">?</span>\n<span class="t-cm">-- ? = ${esc(u)}\n-- ? = ${esc(p)}</span>`;
    }
    evaluate(u, p);
  }
  function evaluate(u, p) {
    const a = analyze(u, p);
    let leak = [], msg = '', cls = '';
    const legit = USERS.find((r) => r.user === u && r.pass === p);
    if (mode === 'safe') {
      if (legit) { msg = `Accesso consentito: credenziali corrette per ${legit.user}.`; cls = 'ok'; leak = [legit.id]; }
      else if (a.any) { msg = `L’input è un segnaposto: resta testo letterale. Nessuna password con quel valore esiste → Accesso negato. L’iniezione non ha effetto.`; cls = 'ok'; }
      else { msg = 'Accesso negato: credenziali errate.'; cls = ''; }
    } else {
      if (a.union) { msg = 'UNION riuscita: la query restituisce anche righe che non dovresti vedere. Tutta la tabella users è esfiltrata, hash delle password compresi.'; cls = 'bad'; leak = USERS.map((r) => r.id); }
      else if (a.comment && /admin/i.test(u)) { msg = `admin'-- commenta via il controllo della password. Entri come admin senza conoscerla.`; cls = 'bad'; leak = [1]; }
      else if (a.tautology) { msg = `La condizione diventa sempre vera ('1'='1'). La query restituisce la prima riga: entri come admin.`; cls = 'bad'; leak = [1]; }
      else if (legit) { msg = `Accesso consentito: credenziali corrette per ${legit.user}.`; cls = 'ok'; leak = [legit.id]; }
      else { msg = 'Accesso negato: credenziali errate.'; cls = ''; }
    }
    verdict.textContent = msg; verdict.className = 'verdict ' + cls;
    drawDb(leak, cls === 'bad');
  }
  function drawDb(leak, bad) {
    const rows = USERS.map((r) => `<tr class="${leak.includes(r.id) ? 'leak' : ''}"><td>${r.id}</td><td>${r.user}</td><td>${leak.includes(r.id) && bad ? r.hash : '••••••••'}</td><td>${r.role}</td></tr>`).join('');
    dbEl.innerHTML = `<table><thead><tr><th>id</th><th>user</th><th>password</th><th>role</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  function run() { render(); }
  [uIn, pIn].forEach((e) => e.addEventListener('input', render));
  V.$('#sqlGo').addEventListener('click', run);
  // init una volta (non serve canvas/raf)
  render();
})();
