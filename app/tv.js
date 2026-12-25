{
const $ = s => document.querySelector(s), MAX = 12, WAIT = 300;
/* The TV decides everything. Phones only ask; they show whatever the TV last sent. */
const fresh = () => ({ code: Net.newCode(), players: [], q: 0, phase: 'wait', who: null, out: [], view: 'lobby', round: 1 });
let G = store.get('xq-tv', null); if (!G?.code || !Array.isArray(G.players)) G = fresh();
if (G.phase === 'open') G.phase = 'wait';
let net = null, up = false, v = 0, openAt = 0, buzzes = [], picking = null, undo = [], ac;
const save = () => store.set('xq-tv', G);
const find = pub => G.players.find(p => p.pub === pub);
const here = p => p.manual || Date.now() - (p.seen || 0) < 13000;

function push() {
  v = Math.max(v + 1, Date.now());
  net?.send({ t: 's', v, q: G.q, phase: G.phase, who: G.who, out: G.out, age: G.phase === 'open' ? Math.round(performance.now() - openAt) : 0,
    players: G.players.map(({ pub, name, score }) => ({ pub, name, score })) });
}
function update() { save(); push(); draw(); }

function hear(m) {
  if (typeof m.pub !== 'string' || typeof m.id !== 'string') return;
  let p = find(m.pub);
  if (m.t === 'hi') {
    if (!p) {
      if (G.players.length >= MAX) return push();
      p = { pub: m.pub.slice(0, 20), id: m.id, name: unique(m.name), score: 0 }; G.players.push(p); beep(660, .12);
    } else if (p.id !== m.id) return;
    p.seen = Date.now(); return update();
  }
  if (!p || p.id !== m.id) return push(); // unknown phone: the list tells it so
  const back = !here(p); p.seen = Date.now(); if (back) { push(); draw(); }
  if (m.t === 'buzz' && G.phase === 'open' && m.q === G.q && !G.out.includes(p.pub) && !buzzes.some(b => b.pub === p.pub)) take(p.pub, Number(m.el));
}
function unique(n) { n = String(n || 'Player').trim().slice(0, 16) || 'Player'; let k = n, i = 2; while (G.players.some(p => p.name.toLowerCase() === k.toLowerCase())) k = `${n} ${i++}`; return k; }

/* Wait a moment after the first buzz, then give it to whoever reacted fastest */
function take(pub, el) {
  buzzes.push({ pub, el: Number.isFinite(el) && el >= 0 ? el : Infinity });
  picking ??= setTimeout(() => { picking = null; if (G.phase !== 'open') return; buzzes.sort((a, b) => a.el - b.el); const w = buzzes.find(b => find(b.pub)); if (!w) return; G.who = w.pub; G.phase = 'buzzed'; beep(880, .3); update(); }, WAIT);
}
function open() { clearTimeout(picking); picking = null; buzzes = []; G.q++; G.phase = 'open'; G.who = null; openAt = performance.now(); update(); }
const score = (pub, d) => { const p = find(pub); if (!p) return; undo.push(G.players.map(x => [x.pub, x.score])); p.score = Math.max(0, p.score + d); };

const act = {
  play() { G.view = 'play'; update(); }, lobby() { G.view = G.view === 'lobby' ? 'play' : 'lobby'; update(); },
  open() { G.out = []; open(); },
  close() { clearTimeout(picking); picking = null; G.phase = 'done'; G.who = null; update(); },
  yes() { score(G.who, 1); G.phase = 'done'; beep(523, .15); setTimeout(() => beep(784, .3), 130); update(); },
  no() { G.out.push(G.who); beep(180, .4); if (G.players.every(p => G.out.includes(p.pub))) act.close(); else open(); },
  next() { G.phase = 'wait'; G.who = null; G.out = []; G.round++; G.q++; update(); },
  undo() { const u = undo.pop(); if (u) { u.forEach(([pub, s]) => { const p = find(pub); if (p) p.score = s; }); update(); } },
  add() { ask('Add someone without a phone', '<label>Name <input id="nm" maxlength="16" required></label>', 'Add', () => { const n = $('#nm').value; if (G.players.length < MAX && n.trim()) G.players.push({ pub: Net.randomId().slice(0, 10), id: Net.randomId(), name: unique(n), score: 0, manual: true }); update(); }); },
  zero() { undo.push(G.players.map(x => [x.pub, x.score])); G.players.forEach(p => p.score = 0); update(); },
  fresh() { ask('Start a new quiz?', '<p>This clears the players and scores, and makes a new room code. Everyone will need to join again.</p>', 'Start again', () => { const old = net; G.players = []; push(); G = fresh(); undo = []; setTimeout(() => old?.close(), 800); net = null; save(); connect(); draw(); }); },
  full() { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch(() => {}); },
};
function ask(title, body, ok, done) {
  const d = $('#dlg'); d.innerHTML = `<form method="dialog"><h2>${title}</h2>${body}<div class="row"><button class="go" value="ok">${ok}</button><button type="submit" value="no" formnovalidate>Cancel</button></div></form>`;
  d.onclose = () => { if (d.returnValue === 'ok') done(); d.returnValue = ''; }; d.showModal();
}

function draw() {
  $('#net').textContent = up ? (G.view === 'play' ? `Room ${G.code}` : '') : 'Reconnecting…';
  $('#undo').disabled = !undo.length; $('#toLobby').textContent = G.view === 'lobby' ? 'Back to buzzers' : 'Players';
  $('#toLobby').hidden = !G.players.length;
  const n = G.players.length;
  if (G.view === 'lobby') {
    const link = new URL('./#' + G.code, location.href.split('#')[0]).href, addr = new URL('./', location.href).href.replace(/^https?:\/\/|\/$/g, '');
    const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
    $('#main').innerHTML = `<div class="lobby"><div class="how"><h2>Scan to join</h2><div class="qr">${qr.createSvgTag({ scalable: true, margin: 2 })}</div><p>or go to <span class="addr">${esc(addr)}</span> and enter</p><p class="code">${G.code}</p></div>
<div class="who"><h2>${n ? `${n} ${n > 1 ? 'players' : 'player'} in` : 'Waiting for players…'}</h2><ul class="names">${G.players.map(p => `<li class="${here(p) ? '' : 'off'}">${esc(p.name)}${here(p) ? '' : ' (away)'}<button data-rm="${p.pub}" aria-label="Remove ${esc(p.name)}">✕</button></li>`).join('')}</ul>
<div class="row"><button data-a="add" ${n >= MAX ? 'disabled' : ''}>Add someone without a phone</button><button data-a="zero" ${n ? '' : 'disabled'}>Reset scores</button><button class="go" data-a="play" ${n ? '' : 'disabled'}>Start buzzers</button></div></div></div>`;
  } else {
    const w = find(G.who)?.name, ph = G.phase;
    const text = { wait: `Question ${G.round}`, open: 'Buzz now!', buzzed: esc(w || ''), done: w ? `Point to ${esc(w)}!` : 'No points this time' }[ph];
    const btn = (a, l, k, c = 'go') => `<button class="${c}" data-a="${a}">${l}<kbd>${k}</kbd></button>`;
    $('#main').innerHTML = `<div class="stage ${{ open: 'live', buzzed: 'buzzed', done: w ? 'buzzed' : '' }[ph] || ''}"><p>${text}</p></div><div class="row">${{ wait: btn('open', 'Open buzzers', 'Space'), open: btn('close', 'Nobody knows', 'Space', ''), buzzed: btn('yes', 'Right', 'Y', 'yes') + btn('no', 'Wrong', 'X', 'dim'), done: btn('next', 'Next question', 'Space') }[ph]}</div>`;
  }
  $('#foot').hidden = !n;
  $('#foot').innerHTML = G.players.map((p, i) => `<div class="pl ${G.out.includes(p.pub) || !here(p) ? 'out' : ''} ${G.who === p.pub ? 'who1' : ''}"><button class="nm" data-buzz="${p.pub}">${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}${esc(p.name)}</button><button data-pt="-1" data-p="${p.pub}" aria-label="Take a point from ${esc(p.name)}">−</button><output>${p.score}</output><button data-pt="1" data-p="${p.pub}" aria-label="Give ${esc(p.name)} a point">+</button></div>`).join('');
}
/* the host can buzz for anyone, which is how people without a phone play */
function hostBuzz(pub) { if (G.view !== 'play' || G.phase !== 'open' || G.out.includes(pub) || !find(pub)) return; clearTimeout(picking); picking = null; G.who = pub; G.phase = 'buzzed'; beep(880, .3); update(); }
function beep(f, d) { try { ac ??= new AudioContext(); ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d); } catch { /* sound is a bonus */ } }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.a) act[d.a](); else if (d.rm) { G.players = G.players.filter(p => p.pub !== d.rm); G.out = G.out.filter(x => x !== d.rm); if (G.who === d.rm) { G.who = null; if (G.phase === 'buzzed') G.phase = 'done'; } update(); }
  else if (d.buzz) hostBuzz(d.buzz); else if (d.pt) { score(d.p, +d.pt); update(); }
  if (d.a !== 'add') b.blur();
});
addEventListener('keydown', e => {
  if ($('#dlg').open || e.repeat || e.ctrlKey || e.metaKey || e.altKey || G.view !== 'play') return; const k = e.key.toLowerCase();
  if (/^[1-9]$/.test(k)) return G.players[k - 1] && hostBuzz(G.players[k - 1].pub);
  const a = { wait: { ' ': 'open' }, open: { ' ': 'close' }, buzzed: { y: 'yes', x: 'no' }, done: { ' ': 'next', n: 'next' } }[G.phase][k];
  if (a) { e.preventDefault(); act[a](); }
});
async function connect() { const c = G.code; up = false; const n = await Net.join(c, 'tv', m => { if (c === G.code) hear(m); }, s => { if (c !== G.code) return; const was = up; up = s; if (s) push(); if (was !== s) draw(); }); if (c !== G.code) return n.close(); net = n; push(); }
save(); draw();
connect().catch(() => { $('#net').textContent = 'This browser cannot host. Try Chrome or Edge.'; });
let away = '';
setInterval(() => { push(); const now = G.players.map(here).join(); if (now !== away) { away = now; if (!$('#dlg').open) draw(); } }, 4000);
}
