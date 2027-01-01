(async () => {
const $ = s => document.querySelector(s), MAX = 12, WAIT = 300;
const GAMES = {
  film: { name: 'Movie munch', type: 'sheet', one: 'Dish', how: 'Every picture is food from a film. Name the film. Take your time: we’ll mark them all together at the end.', about: 'Real food from real films. Which film is each one from?' },
  telly: { name: 'Telly dinners', type: 'sheet', one: 'Dish', how: 'Same again, but this time it’s food from TV. Name the show. We’ll mark them all together at the end.', about: 'Food from the telly. Which show is each one from?' },
  fake: { name: 'Real or made up?', type: 'vote', one: 'Food', how: 'Is this food really in a film or TV show, or did we make it up? Vote on your phone.', about: 'Ridiculous foods from films and telly. Did they exist, or did we invent them?' },
  swap: { name: 'The swap', type: 'write', one: 'Question', how: 'Grown-ups get gaming and 2026. Captains get the 80s and 90s. Nobody else may help, but each team has one lifeline.', about: 'Grown-ups do 2026, captains do the olden days. One lifeline each.' },
  smash: { name: 'Answer Smash', type: 'buzz', one: 'Smash', how: 'Answer the question, name the picture, then smash them together. Mr Bean + Beanbag = Mr Beanbag. Fastest buzz goes first.', about: 'Smash two answers into one. Team against team, on the buzzer.' },
};
const WHO = { old: 'Grown-ups only!', young: 'Captains only!' };

/* ---------- saved state. The TV decides everything; phones only ask ---------- */
const blank = () => ({ code: Net.newCode(), players: [], q: 1, view: 'lobby', game: null, set: '', i: 0, phase: 'open', who: null, out: [], ans: {}, got: {}, worth: 0, played: {}, best: null, sheets: {}, life: {} });
let G = store.get('sq-tv2', null); if (!G?.code || !Array.isArray(G.players)) G = blank(); G.sheets ??= {}; G.life ??= {};
let P = { ...store.get('sq-prefs', {}) };
const save = () => store.set('sq-tv2', G), savePrefs = () => store.set('sq-prefs', P);
let net = null, up = false, v = 0, undo = [], openAt = 0, buzzes = [], picking = null;
/* things that only live while a question is on screen */
let zoom = -1;

/* ---------- your own pictures, kept in this browser ---------- */
let media = [], DB = null;
const tx = (mode, f) => { if (DB) try { const t = DB.transaction('m', mode); f(t.objectStore('m')); t.onerror = t.onabort = () => say('This browser could not save that file, so it will be gone after a refresh.'); } catch { /* memory only */ } };
await new Promise(done => { setTimeout(done, 2500); try { const q = indexedDB.open('sq-media', 1); q.onupgradeneeded = () => q.result.createObjectStore('m', { keyPath: 'id' }); q.onerror = done;
  q.onsuccess = () => { DB = q.result; tx('readonly', s => { s.getAll().onsuccess = e => { media = e.target.result.map(x => ({ ...x, src: x.blob ? URL.createObjectURL(x.blob) : '' })); done(); }; }); }; } catch { done(); } });
const put = m => tx('readwrite', s => s.put({ id: m.id, kind: m.kind, name: m.name, path: m.path, blob: m.blob }));
const mine = k => media.filter(m => m.kind === k).map(m => ({ a: m.name, src: m.path ? photoUrl(m.path) : m.src, whole: !m.path, id: m.id }));

/* ---------- questions ---------- */
const still = ([a, f, crop]) => ({ a, src: photoUrl(f), crop });
function sets(g) {
  if (g === 'film' || g === 'telly') return { [g === 'film' ? 'Films' : 'Telly']: (g === 'film' ? FILMS : TELLY).map(still), ...(mine(g).length ? { 'Your pictures': mine(g) } : {}) };
  if (g === 'fake') return { Foods: FOODS.map(([c, what, a, why]) => ({ c, what, a, why })) };
  if (g === 'swap') return { Swap: SWAP.map(([who, c, a]) => ({ who, c, a })) };
  return { Smashes: Object.entries(SMASH).flatMap(([cat, [tip, l]]) => l.map((x, n) => ({ cat, tip, n, of: l.length, q: x[0], one: x[1], two: x[2], both: x[3], src: photoUrl(x[4]), a: smashed(x) }))) };
}
const list = () => { const s = sets(G.game); return s[G.set] || s[G.set = Object.keys(s)[0]]; };
const item = () => { const l = list(); return l[G.i = Math.min(G.i, l.length - 1)]; };
const kind = () => GAMES[G.game]?.type;

/* ---------- players and scores ---------- */
const find = pub => G.players.find(p => p.pub === pub);
const here = p => p.manual || Date.now() - (p.seen || 0) < 13000;
const place = p => 1 + G.players.filter(x => x.score > p.score).length;
const ranked = () => [...G.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const pts = n => `${n} ${n === 1 ? 'point' : 'points'}`;
const and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
const snap = () => { undo.push(JSON.stringify([G.players.map(p => [p.pub, p.score, p.by]), G.got, G.q])); if (undo.length > 40) undo.shift(); };
function give(pub, d, key = G.view === 'game' ? G.game : 'extra') { const p = find(pub); if (!p) return; d = Math.max(-p.score, d); p.score += d; (p.by ??= {})[key] = (p.by[key] || 0) + d; }
const free = () => Object.keys(CAST).filter(a => !G.players.some(p => p.av === a));
function dress(p, want) { const f = free(); if (CAST[want] && (f.includes(want) || p.av === want)) p.av = want; else if (!CAST[p.av]) p.av = f[Math.random() * f.length | 0] || 'burger'; }
function unique(n) { n = String(n || 'Player').trim().slice(0, 20) || 'Player'; let k = n, i = 2; while (G.players.some(p => p.name.toLowerCase() === k.toLowerCase())) k = `${n} ${i++}`; return k; }

/* ---------- typed answers: forgiving about spelling, case and small words ---------- */
const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
  .replace(/^(the|a|an) /, '').replace(/ /g, '');
/* edits needed to turn a into b, counting two swapped letters as one slip */
function distance(a, b) {
  const D = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) D[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1);
  }
  return D[a.length][b.length];
}
const ALSO = {
  Ratatouille: ['Ratatoullie', 'Ratatouli', 'Ratatui', 'Ratatooie', 'Ratatuille', 'Rattatouie'],
  'Lady and the Tramp': ['Lady and Tramp'], 'A Minecraft Movie': ['Minecraft', 'Minecraft Movie', 'The Minecraft Movie'], 'Snow White and the Seven Dwarfs': ['Snow White', 'Snow White and the 7 Dwarfs'], 'Charlie and the Chocolate Factory': ['Willy Wonka', 'Wonka', 'Willy Wonka and the Chocolate Factory', 'Chocolate Factory'], 'Cloudy with a Chance of Meatballs': ['Cloudy with Meatballs', 'Cloudy'],
  'Paddington 2': ['Paddington'], Matilda: ['Matilda the Musical'], 'Jurassic Park': ['Jurassic World'], 'Wallace & Gromit': ['Curse of the Were-Rabbit', 'Wallace and Gromit the Curse of the Were-Rabbit', 'Were-Rabbit'], 'The Grand Budapest Hotel': ['Grand Budapest', 'Budapest Hotel'], 'Kung Fu Panda': ['Kungfu Panda 1'],
  'SpongeBob SquarePants': ['SpongeBob'], 'The Great British Bake Off': ['Bake Off', 'British Bake Off', 'GBBO', 'Great British Bakeoff'], 'Mr. Bean': ['Mister Bean'], 'Brooklyn Nine-Nine': ['Brooklyn 99', 'B99', 'Brooklyn'], iCarly: ['I Carly'],
  Cassette: ['Tape', 'Cassette tape', 'Tapes', 'Cassettes', 'Audio tape', 'Audio cassette'], 67: ['6 7', 'Six seven', 'Six and seven', '6 and 7', 'Sixty seven', '6-7'], Blockbuster: ['Blockbusters', 'Blockbuster Video'], 'The Battle Bus': ['Bus', 'A bus', 'Flying bus', 'Party bus'], Snake: ['Snakes'], Punch: ['Punch the monkey', 'Punch-kun'], 'The A-Team': ['A Team'],
  Mogging: ['Mog', 'Mogged', 'Mogs'], 'Spice Girls': ['The Spice Girls'], Walkman: ['Sony Walkman'], Charm: ['Charisma', 'Flirting', 'Flirting skills', 'Chat', 'Game', 'Good chat', 'Flirty', 'Sex appeal', 'Pulling power', 'Chat-up skills', 'Style'], Furby: ['Furbies', 'Ferby'], 'Rubik’s Cube': ['Rubix Cube', 'Rubiks', 'Rubix'],
};
function right(given, answer) {
  const g = plain(given); if (!g) return false;
  const ways = [answer, answer.replace(/\(.*?\)/g, ''), ...(answer.match(/\((.*?)\)/g) || []), answer.split(' – ')[0], ...(ALSO[answer] || [])].map(plain).filter(Boolean);
  return ways.some(w => distance(g, w) <= (w.length < 4 ? 0 : Math.max(1, Math.floor(w.length / 6))));
}

/* ---------- talking to the phones ---------- */
function screen() {
  if (G.view === 'final') return { k: 'final' };
  if (G.view === 'intro') return { k: 'wait', th: G.game, t: GAMES[G.game].name, h: GAMES[G.game].how };
  if (G.view === 'lobby') return { k: 'lobby' };
  if (G.view !== 'game') return { k: 'wait', t: 'Get ready', h: 'The host is choosing a game' };
  const it = item(), k = kind(), done = G.phase === 'done';
  if (k === 'sheet') return G.phase === 'open' ? { k, th: G.game, phase: 'open', sid: sheet().id, n: list().length, cl: list().map(x => x.c || ''), one: GAMES[G.game].one } : { k: 'marked', th: G.game, phase: G.phase, i: G.i, h: `${GAMES[G.game].one} ${G.i + 1} of ${list().length}`, a: done ? it.a : '' };
  return { k, th: G.game, phase: G.phase, who: it.who || '', h: `${GAMES[G.game].name}, ${G.i + 1} of ${list().length}`, c: k === 'write' || k === 'vote' ? it.c : '', what: it.what || '', a: done ? it.a : '' };
}
function push() {
  v = Math.max(v + 1, Date.now());
  net?.send({ t: 's', v, q: G.q, who: G.who, out: G.out, age: G.phase === 'open' ? Math.round(performance.now() - openAt) : 0, ui: screen(),
    players: G.players.map(p => ({ pub: p.pub, av: p.av, name: p.name, score: p.score, n: (G.view === 'game' && kind() === 'sheet' ? sheet().ans : G.ans)[p.pub]?.n || 0, got: G.phase === 'done' ? G.got[p.pub] || 0 : 0, place: place(p) })) });
}
function update() { save(); push(); draw(); }
function hear(m) {
  if (typeof m.pub !== 'string' || typeof m.id !== 'string') return;
  let p = find(m.pub);
  if (m.t === 'hi') {
    if (!p) { if (G.players.length >= MAX) return push(); p = { pub: m.pub.slice(0, 20), id: m.id, name: unique(m.name), score: 0, by: {} }; dress(p, m.av); G.players.push(p); hop = p.pub; beep(660, .12); setTimeout(() => beep(880, .15), 110); }
    else if (p.id !== m.id) return;
    p.seen = Date.now(); return update();
  }
  if (!p || p.id !== m.id) return push(); // unknown phone: the list tells it so
  if (m.t === 'av') { if (G.view === 'lobby' && m.av !== p.av) { dress(p, m.av); if (p.av === m.av) { hop = p.pub; beep(780, .1); } return update(); } return; }
  const back = !here(p); p.seen = Date.now(); if (back) { push(); draw(); }
  if (m.t === 'sheet') {
    /* answers typed just before marking began still count, until the first one is revealed */
    if (G.view !== 'game' || kind() !== 'sheet' || !Array.isArray(m.v)) return; const sh = sheet(); if (m.sid !== sh.id || Object.keys(sh.told).length) return;
    const n = Number(m.n) || 1; if (sh.ans[p.pub]?.n >= n) return push();
    sh.ans[p.pub] = { n, v: m.v.slice(0, list().length).map(x => String(x ?? '').trim().slice(0, 60)) }; if (G.phase === 'mark') G.ans = answersFor(G.i); return update();
  }
  if (G.view !== 'game' || G.phase !== 'open' || m.q !== G.q) return;
  if (m.t === 'buzz' && kind() === 'buzz' && !G.out.includes(p.pub) && !buzzes.some(b => b.pub === p.pub)) take(p.pub, Number(m.el));
  if (m.t === 'ans' && kind() !== 'buzz') {
    const n = Number(m.n) || 1, old = G.ans[p.pub]; if (old && old.n >= n) return push();
    G.ans[p.pub] = { n, v: String(m.v ?? '').trim().slice(0, 80) }; if (!old) beep(700, .08); update();
  }
}

/* ---------- questions with buzzers ---------- */
const worth = () => 1;
/* Wait a moment after the first buzz, then give it to whoever reacted fastest */
function take(pub, el) {
  if (!buzzes.length) G.worth = worth();
  buzzes.push({ pub, el: Number.isFinite(el) && el >= 0 ? el : Infinity });
  picking ??= setTimeout(() => { picking = null; if (G.phase !== 'open') return; buzzes.sort((a, b) => a.el - b.el); const w = buzzes.find(b => find(b.pub)); if (w) grab(w.pub, w.el); }, WAIT);
}
function grab(pub, el = null) { G.who = pub; G.phase = 'buzzed'; G.el = Number.isFinite(el) ? el : null; beep(880, .3); update(); }
/* the host can buzz for anyone, which is how people without a phone play */
function hostBuzz(pub) { if (G.view !== 'game' || kind() !== 'buzz' || G.phase !== 'open' || G.out.includes(pub) || !find(pub)) return; clearPick(); G.worth = worth(); grab(pub); }
function clearPick() { clearTimeout(picking); picking = null; buzzes = []; }
function openBuzz() { clearPick(); G.q++; G.phase = 'open'; G.who = null; openAt = performance.now(); update(); }

/* ---------- moving through a game ---------- */
/* ---------- answer sheets: everything on screen at once, marked together afterwards ---------- */
const sheet = () => G.sheets[G.set] ??= { id: Net.randomId().slice(0, 8), ans: {}, marks: {}, told: {} };
const answersFor = i => Object.fromEntries(Object.entries(sheet().ans).map(([p, a]) => [p, { n: a.n, v: a.v[i] || '' }]));
const filled = p => (sheet().ans[p.pub]?.v || []).filter(Boolean).length;
const keep = () => { if (G.view === 'game' && kind() === 'sheet' && G.phase === 'done') sheet().marks[G.i] = G.got; };
function openSheet() {
  clearPick(); zoom = -1; list(); const told = sheet().told, n = list().length;
  if (Object.keys(told).length) { let i = 0; while (told[i] && i < n - 1) i++; return markAt(i); }
  Object.assign(G, { i: 0, q: G.q + 1, who: null, out: [], ans: {}, got: {}, phase: 'open' }); update();
}
function markAt(i) { const sh = sheet(); zoom = -1; Object.assign(G, { i, q: G.q + 1, who: null, out: [], ans: answersFor(i), got: sh.marks[i] || {}, phase: sh.told[i] ? 'done' : 'mark' }); update(); }

function load(i) {
  if (kind() === 'sheet') return openSheet();
  clearPick();
  Object.assign(G, { i, q: G.q + 1, who: null, out: [], ans: {}, got: {}, worth: 0, el: null, phase: kind() === 'buzz' ? 'ready' : 'open' });
  openAt = performance.now(); update();
}
function showAnswer() {
  const k = kind(), it = item(); clearPick(); G.phase = 'done'; G.got = {};
  if (k === 'buzz') G.who = null;
  else {
    snap();
    if (k === 'write' || k === 'sheet') G.players.forEach(p => { if (right(G.ans[p.pub]?.v || '', it.a)) G.got[p.pub] = 1; });
    if (k === 'vote') G.players.forEach(p => { if (G.ans[p.pub]?.v === it.a) G.got[p.pub] = 1; });
    for (const [pub, n] of Object.entries(G.got)) give(pub, n);
    if (k === 'sheet') { sheet().told[G.i] = 1; keep(); }
    if (Object.keys(G.got).length) chime(true);
  }
  update();
}
const act = {
  begin() { G.view = 'game'; load(0); },
  music() { P.tunes = P.tunes === false; savePrefs(); lobbyMusic(); draw(); },
  lobby() { if (G.phase === 'buzzed') openBuzz(); G.view = 'lobby'; update(); },
  home() { clearPick(); G.view = 'home'; G.q++; update(); },
  setup() { openSetup(); },
  go() { openBuzz(); },
  answer: showAnswer,
  yes() { snap(); const n = G.worth, p = find(G.who); give(G.who, n); G.got = { [G.who]: n }; G.phase = 'done'; if (p && G.el != null && (!G.best || G.el < G.best.el)) G.best = { el: G.el, name: p.name }; chime(true); update(); },
  no() { G.out.push(G.who); chime(false); if (G.players.every(p => G.out.includes(p.pub))) return showAnswer(); openBuzz(); },
  cancel() { openBuzz(); },
  mark() { const slow = G.players.filter(p => !p.manual && filled(p) < list().length).map(p => esc(p.name)); ask('Everyone finished?', `<p>${slow.length ? `Still some gaps: ${and(slow)}. ` : ''}Phones lock, then you go through the answers together.</p>`, 'Start marking', () => { zoom = -1; markAt(0); swoosh(); }); },
  small() { zoom = -1; draw(); },
  bigger() { zoom = (zoom + 1) % list().length; draw(); },
  before() { zoom = (zoom < 1 ? list().length : zoom) - 1; draw(); },
  next() { const sh = kind() === 'sheet'; if (G.i + 1 < list().length) return sh ? markAt(G.i + 1) : load(G.i + 1); if (sh) delete G.sheets[G.set]; G.played[G.game] = 1; G.view = 'board'; G.q++; update(); swoosh(); },
  prev() { if (kind() === 'sheet') return G.i ? markAt(G.i - 1) : Object.keys(sheet().told).length || openSheet(); if (G.i) load(G.i - 1); },
  finish() { ask('Finish the quiz?', '<p>This shows the final leaderboard on the TV and everyone’s place on their phone. You can still go back.</p>', 'Show the leaderboard', () => { G.view = 'final'; G.q++; shown = ''; update(); drums(); }); },
  undo() { const u = undo.pop(); if (u) { const [who, got, q] = JSON.parse(u); who.forEach(([pub, s, by]) => { const p = find(pub); if (p) { p.score = s; p.by = by; } }); if (q === G.q) { G.got = got; keep(); } update(); } },
  add() { ask('Add a team without a phone', '<label>Team name <input id="nm" maxlength="20" required></label>', 'Add', () => { const n = $('#nm').value; if (G.players.length < MAX && n.trim()) { const p = { pub: Net.randomId().slice(0, 10), id: Net.randomId(), name: unique(n), score: 0, by: {}, manual: true }; dress(p); G.players.push(p); hop = p.pub; } update(); }); },
  again() { ask('Play again with the same teams?', '<p>Everyone stays in the room and all scores go back to 0.</p>', 'Reset and play', () => { G.players.forEach(p => { p.score = 0; p.by = {}; }); undo = []; G.played = {}; G.best = null; G.sheets = {}; G.life = {}; G.view = 'home'; G.q++; update(); }); },
  fresh() { ask('Start a new quiz?', '<p>This clears the teams and scores, and makes a new room code. Everyone will need to join again.</p>', 'Start again', () => { const old = net; G.players = []; push(); G = blank(); undo = []; setTimeout(() => old?.close(), 800); net = null; save(); connect(); draw(); }); },
  picture: savePicture,
  full() { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch(() => {}); } catch { /* not supported */ } },
};
function ask(title, body, ok, done) {
  const d = $('#dlg'); d.innerHTML = `<form method="dialog"><h2>${title}</h2>${body}<div class="row"><button class="go" value="ok">${ok}</button><button type="submit" value="no" formnovalidate>Cancel</button></div></form>`;
  d.onclose = () => { if (d.returnValue === 'ok') done(); d.returnValue = ''; }; d.showModal();
}
/* a short message in the header, for a few seconds */
let flash = '', flashT; function say2(t) { flash = t; clearTimeout(flashT); flashT = setTimeout(() => { flash = ''; draw(); }, 3500); draw(); }

/* ---------- drawing the TV ---------- */
let shown = '', footShown = '', scene = '', hop = ''; const was = {};
const btn = (a, l, k = '', c = 'go', off = false) => `<button class="${c}" data-a="${a}" ${off ? 'disabled' : ''}>${l}${k ? `<kbd>${k}</kbd>` : ''}</button>`;
function draw() {
  const themed = ['game', 'intro', 'board'].includes(G.view); wear(themed ? G.game : ''); document.body.dataset.view = G.view;
  $('#net').textContent = !up ? 'Reconnecting…' : flash || (G.view === 'lobby' ? '' : `Room ${G.code}`);
  $('#undo').disabled = !undo.length; $('#bHome').hidden = !G.players.length || G.view === 'home'; $('#bLobby').hidden = G.view === 'lobby';
  const html = { lobby: vLobby, home: vHome, intro: vIntro, game: vGame, board: () => vBoard(false), final: () => vBoard(true) }[G.view]();
  if (html !== shown) {
    const m = $('#main'), f = document.activeElement?.id, c = f && document.activeElement.selectionStart; m.innerHTML = html; shown = html;
    /* new screens bounce in; small changes to the same screen do not */
    const now = [G.view, G.game, G.set, G.view === 'game' ? G.i : ''].join('|'); m.classList.toggle('enter', now !== scene); m.classList.toggle('told', now + G.phase !== scene + m.dataset.phase && G.phase === 'done'); scene = now; m.dataset.phase = G.phase;
    if (f && m.querySelector('#' + CSS.escape(f))) { const e = $('#' + CSS.escape(f)); e.focus(); try { e.setSelectionRange(c, c); } catch { /* not text */ } }
  }
  hop = ''; foot(); lobbyMusic();
}
function foot() {
  const buzz = G.view === 'game' && kind() === 'buzz', f = $('#foot');
  f.hidden = !G.players.length || ['final', 'board', 'intro', 'lobby'].includes(G.view);
  if (G.view === 'game' && kind() === 'sheet' && G.phase === 'open') { /* while people write, show how far they have got instead of scores */
    const n = list().length, h = G.players.map(p => { const d = filled(p); return `<div class="pl how-far ${d === n ? 'who1' : ''} ${here(p) ? '' : 'out'}">${face(p.av)}<span>${esc(p.name)}</span><b>${p.manual ? 'On paper' : d === n ? 'All done' : `${d} of ${n}`}</b></div>`; }).join('');
    if (h !== footShown) { f.innerHTML = h; footShown = h; } return;
  }
  const html = G.players.map((p, i) => `<div class="pl ${buzz && G.out.includes(p.pub) || !here(p) ? 'out' : ''} ${buzz && G.who === p.pub ? 'who1' : ''}"><button class="nm" data-buzz="${p.pub}">${face(p.av)}<span>${esc(p.name)}</span>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button><button data-pt="-1" data-p="${p.pub}" aria-label="Take a point from ${esc(p.name)}">−</button><output id="sc${p.pub}">${p.score}</output><button data-pt="1" data-p="${p.pub}" aria-label="Give ${esc(p.name)} a point">+</button></div>`).join('');
  if (html !== footShown) { f.innerHTML = html; footShown = html; }
  G.players.forEach(p => { const o = $('#sc' + CSS.escape(p.pub)), from = was[p.pub]; was[p.pub] = p.score; if (o && from != null && from !== p.score && !f.hidden) countUp(o, from, p.score); });
}
/* scores tick up one at a time, with a small +2 floating off */
function countUp(o, from, to) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const d = Math.sign(to - from), n = Math.abs(to - from); if (n > 3) return;
  let x = from; o.textContent = x; const t = setInterval(() => { if (!o.isConnected) return clearInterval(t); x += d; o.textContent = x; o.classList.remove('pop'); o.getBoundingClientRect(); o.classList.add('pop'); if (x === to) clearInterval(t); }, 170);
  const plus = document.createElement('i'); plus.className = 'plus'; plus.textContent = (d > 0 ? '+' : '−') + n; o.parentNode.append(plus); setTimeout(() => plus.remove(), 1400);
}
let qrFor = '', qrSvg = '';
function vLobby() {
  const n = G.players.length, link = new URL('./#' + G.code, location.href.split('#')[0].split('?')[0]).href, addr = new URL('./', location.href).href.replace(/^https?:\/\/|\/$/g, '');
  if (qrFor !== link) { const qr = qrcode(0, 'M'); qr.addData(link); qr.make(); qrSvg = qr.createSvgTag({ scalable: true, margin: 2 }); qrFor = link; }
  return `<div class="lobby"><div class="how"><h2>Scan to join</h2><div class="qr">${qrSvg}</div><p>or go to <span class="addr">${esc(addr)}</span> and enter</p><p class="code">${G.code}</p></div>
<div class="who"><h2>${n ? `${n} ${n > 1 ? 'teams' : 'team'} in!` : 'Captains, scan in!'}</h2><ul class="crowd">${G.players.map((p, i) => `<li class="${here(p) ? '' : 'off'} ${hop === p.pub ? 'hop' : ''}" style="--i:${i}"><button class="pic" data-cycle="${p.pub}" aria-label="Change ${esc(p.name)}'s character">${face(p.av)}</button><span>${esc(p.name)}</span>${here(p) ? '' : '<small>away</small>'}<button class="x" data-rm="${p.pub}" aria-label="Remove ${esc(p.name)}">✕</button></li>`).join('') || Object.keys(CAST).slice(0, 5).map((a, i) => `<li class="ghost" style="--i:${i}">${face(a)}</li>`).join('')}</ul>
<div class="row">${btn('add', 'Add a team without a phone', '', '', n >= MAX)}${btn('music', P.tunes === false ? 'Music is off' : 'Music is on', '', 'dim')}${btn('fresh', 'New quiz', '', 'dim')}${btn('home', 'Choose a game', '', 'go', !n)}</div></div></div>${SNOW}${HILLS}`;
}
const SNOW = `<div class="flakes" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => `<i style="left:${i * 37 % 100}%;--s:${6 + i * 7 % 11}px;animation-delay:-${i * 53 % 140 / 10}s;animation-duration:${9 + i % 7}s"></i>`).join('')}</div>`;
const HILLS = `<svg class="hills" viewBox="0 0 1600 260" preserveAspectRatio="none" aria-hidden="true"><g fill="#ffd23f" opacity=".13">${Array.from({ length: 15 }, (_, i) => `<path d="M800 260L${-600 + i * 190} -40h96z"/>`).join('')}</g><path d="M0 150h1600v110H0z" fill="#e0352b"/>${Array.from({ length: 32 }, (_, i) => `<path d="M${i * 50} ${i % 2 ? 150 : 187}h50v37h-50z" fill="#fffdf5"/>`).join('')}<path d="M0 224h1600v36H0z" fill="#120826"/></svg>`;

function vIntro() {
  const g = GAMES[G.game];
  return `<div class="intro"><div class="medal">${PICS[G.game]}</div><h2>${g.name.split(' ').map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join(' ')}</h2><p>${esc(g.how)}</p><div class="row">${btn('home', 'Back', '', 'dim')}${btn('begin', 'Let’s play', 'Space')}</div></div>`;
}
function vHome() {
  const pics = PICS;
  return `<div class="doors">${Object.entries(GAMES).map(([g, x]) => `<button class="door" data-game="${g}"><span class="art">${pics[g]}</span><span class="txt"><h2>${x.name}${G.played[g] ? ' <small>Played</small>' : ''}</h2><p>${x.about}</p></span></button>`).join('')}</div><div class="row">${btn('finish', 'Finish the quiz')}</div>`;
}
/* a still, zoomed in on [across, down, times] when it has a crop */
function shot(x) {
  let css = ''; if (x.crop) { const [cx, cy, z] = x.crop, at = c => Math.min(1, Math.max(0, (c - .5 / z) / (1 - 1 / z))) * 100; css = ` style="transform:scale(${z});transform-origin:${at(cx)}% ${at(cy)}%"`; }
  return `<span class="shot ${x.whole ? 'whole' : ''}"><img src="${esc(x.src)}" alt=""${css}></span>`;
}
function vGame() {
  const it = item(), l = list(), g = GAMES[G.game], k = g.type, ph = G.phase, S = Object.keys(sets(G.game)), w = find(G.who)?.name;
  const head = `<div class="bar"><h2>${g.one} ${G.i + 1} of ${l.length}</h2>${S.length > 1 ? `<div class="sets">${S.map(n => `<button class="dim" data-set="${esc(n)}" aria-pressed="${n === G.set}">${esc(n)}</button>`).join('')}</div>` : ''}</div>`;
  const nextL = G.i + 1 === l.length ? 'Finish round' : 'Next', back = btn('prev', k === 'sheet' && !G.i ? 'Back to answering' : 'Back', '', 'dim', !G.i && (k !== 'sheet' || !!Object.keys(sheet().told).length));
  if (k === 'sheet' && ph === 'open') {
    const big = l[zoom];
    return `${head.replace(/<h2>.*?<\/h2>/, `<h2>${G.game === 'film' ? 'Which films?' : 'Which shows?'}</h2>`)}${big ? `<div class="stage photo">${shot(big)}<b class="num">${zoom + 1}</b></div>` : `<div class="grid" style="--n:${l.length > 12 ? 5 : l.length > 6 ? 4 : 3}">${l.map((x, i) => `<button class="cell" data-zoom="${i}" aria-label="Show number ${i + 1} bigger">${shot(x)}<b class="num">${i + 1}</b></button>`).join('')}</div>`}
<div class="row">${big ? btn('before', 'Previous', '←', '') + btn('small', 'Show them all', 'Esc', 'dim') + btn('bigger', 'Next', '→', '') : '<span class="tip">Click one to make it bigger</span>'}${btn('mark', 'Mark the answers')}</div>`;
  }
  if (k === 'buzz') {
    const ready = ph === 'ready', o = it.both.length, same = it.one.slice(0, -o), mid = it.one.slice(-o), end = it.two.slice(o), buzzer = w ? face(find(G.who).av) : '';
    const stage = ready ? it.n ? '<p>Fingers on buzzers…</p>' : `<div class="words2"><p class="clue">${esc(it.cat)}</p><p class="what">${esc(it.tip)}</p></div>` : `<div class="sm"><p>${esc(it.q)}</p><b>+</b><div class="pic2 photo"><img src="${esc(it.src)}" alt=""></div></div>`;
    return `${head}<div class="stage ${ready ? '' : 'turned'}">${ready ? '' : `<div class="turn">${esc(it.cat)}, ${it.n + 1} of ${it.of}</div>`}${stage}</div>
${ph === 'done' ? `<div class="cap">${buzzer}<span>${esc(same)}<mark>${esc(mid)}</mark>${esc(end)}${w ? ` – 1 point to ${esc(w)}!` : ''}<small>${esc(it.one)} + ${esc(it.two)}</small></span></div>` : ph === 'buzzed' ? `<div class="cap green">${buzzer}${esc(w || '')}!</div>` : ''}
<div class="row">${ph === 'buzzed' ? btn('yes', 'Right', 'Y', 'yes') + btn('no', 'Wrong', 'X', 'dim') + btn('cancel', 'Not them', 'Esc', '')
  : back + (ready ? btn('go', 'Show the question', 'Space') : ph === 'open' ? btn('answer', 'Show answer', 'R', '') : '') + btn('next', nextL, 'N', ph === 'done' ? 'go' : '')}</div>`;
  }
  const done = ph === 'done';
  const stage = it.src ? shot(it) : `<div class="words2"><p class="clue ${it.c.length > 44 ? 'long' : ''}">${esc(it.c)}</p>${it.what ? `<p class="what">${esc(it.what)}</p>` : ''}</div>${it.who ? `<div class="turn ${it.who}">${WHO[it.who]}</div>` : ''}`;
  const cap = k === 'vote' ? `${it.a === 'Real' ? 'Real!' : 'Made up!'} ${it.why}` : it.a;
  const chip = p => {
    const a = G.ans[p.pub]?.v;
    if (done) return `<div class="${G.got[p.pub] ? 'ok' : ''}">${face(p.av)}<span>${esc(p.name)}</span><em>${a ? esc(a) : p.manual ? 'On paper' : 'No answer'}</em>${k === 'write' || k === 'sheet' ? `<button data-mark="${p.pub}">${G.got[p.pub] ? 'Mark wrong' : 'Mark right'}</button>` : G.got[p.pub] ? `<b>+${G.got[p.pub]}</b>` : ''}</div>`;
    if (p.manual && k === 'vote') return `<div>${face(p.av)}<span>${esc(p.name)}</span>${['Real', 'Made up'].map(x => `<button data-vote="${x}" data-p="${p.pub}" aria-pressed="${a === x}">${x}</button>`).join('')}</div>`;
    return `<div class="${a ? 'in' : ''}">${face(p.av)}<span>${esc(p.name)}</span><em>${a ? 'Answered' : p.manual ? 'Mark after the answer' : 'Thinking…'}</em>${it.who ? `<button data-life="${p.pub}" ${G.life[p.pub] ? 'disabled' : ''}>${G.life[p.pub] ? 'Lifeline used' : 'Use lifeline'}</button>` : ''}</div>`;
  };
  return `${head}<div class="stage low ${it.src ? 'photo' : ''} ${it.who ? 'turned' : ''}">${stage}${k === 'sheet' ? `<b class="num">${G.i + 1}</b>` : ''}</div>${done ? `<div class="cap">${esc(cap)}</div>` : ''}${k === 'sheet' && !done ? '' : `<div class="vote">${G.players.map(chip).join('')}</div>`}
<div class="row">${back}${done ? btn('next', nextL, 'Space') : btn('answer', 'Show answer', 'Space') + btn('next', nextL, 'N', '')}</div>`;
}
const breakdown = p => Object.entries(p.by || {}).filter(([, n]) => n).map(([g, n]) => `${GAMES[g]?.name || 'Host’s points'} ${n}`).join(' · ');
function vBoard(final) {
  const r = ranked(), top = r[0]?.score || 0, w = r.filter(p => p.score === top).map(p => p.name);
  const title = !top ? 'No points yet' : final ? (w.length > 1 ? `${and(w)} share the title!` : `Champions: ${w[0]}!`) : `After ${GAMES[G.game]?.name || 'that round'}`;
  return `<div class="bar"><h2 class="${final ? 'big' : ''}" style="--d:${final ? r.length * .8 + .3 : 0}s">${esc(title)}</h2></div>
<ol class="board ${final ? 'final' : ''}">${r.map((p, i) => `<li class="${top && p.score === top ? 'top' : ''}" style="--d:${(r.length - 1 - i) * (final ? .8 : .12) + (final ? .3 : 0)}s"><b>${ordinal(place(p))}</b>${face(p.av)}<span>${esc(p.name)}<small>${esc(breakdown(p))}</small></span><i style="width:${top ? p.score / top * 100 : 0}%"></i><output>${p.score}</output></li>`).join('')}</ol>
${final && G.best ? `<p class="tip">Fastest correct buzz: ${esc(G.best.name)}, ${(G.best.el / 1000).toFixed(1)} seconds</p>` : ''}
<div class="row">${final ? btn('home', 'Back to the games', '', 'dim') + btn('again', 'Play again', '', '') + btn('picture', 'Save as a picture') : btn('home', 'Choose a game') + btn('finish', 'Finish the quiz', '', '')}</div>${final && top ? `<div class="snow" style="--d:${r.length * .8 + .3}s" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${i * 37 % 100}%;animation-delay:${r.length * .8 + .3 + (i * 53 % 60) / 10}s;animation-duration:${5 + i % 5}s;background:${['#ffd23f', '#ff7fc0', '#fffdf5', '#7be0c0'][i % 4]}"></i>`).join('')}</div>` : ''}`;
}
async function savePicture() {
  const r = ranked(), W = 1200, H = 250 + r.length * 104 + 60, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const fit = (t, w) => { while (x.measureText(t).width > w && t.length > 2) t = t.slice(0, -2) + '…'; return t; };
  const faces = await Promise.all(r.map(p => new Promise(ok => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => ok(null); m.src = faceUrl(p.av); })));
  x.fillStyle = '#33207a'; x.fillRect(0, 0, W, H); x.fillStyle = '#fffdf5'; x.textAlign = 'center'; x.font = '72px "Lilita One", sans-serif'; x.fillText('Big Fat Quiz', W / 2, 110);
  x.font = '600 32px Outfit, sans-serif'; x.fillStyle = '#e2dcff'; x.fillText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 170);
  r.forEach((p, i) => { const y = 220 + i * 104; x.fillStyle = p.score && place(p) === 1 ? '#ffd23f' : '#fffdf5'; x.beginPath(); x.roundRect(80, y, W - 160, 88, 22); x.fill(); x.fillStyle = '#33207a'; x.textAlign = 'left'; x.font = '44px "Lilita One", sans-serif'; x.fillText(ordinal(place(p)), 110, y + 60); x.fillStyle = '#120826'; x.font = '600 42px Outfit, sans-serif'; if (faces[i]) x.drawImage(faces[i], 232, y + 2, 84, 84); x.fillText(fit(p.name, 560), 336, y + 58); x.textAlign = 'right'; x.font = '50px "Lilita One", sans-serif'; x.fillText(p.score, W - 115, y + 62); });
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Big Fat Quiz leaderboard.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
}

/* ---------- sound ---------- */
let ac; const ctx = () => { ac ??= new AudioContext(); ac.resume(); return ac; };
function tone(f, d, vol = .3) { try { const c = ctx(), t = c.currentTime;[[1, vol, 'triangle'], [2, vol * .35, 'sine'], [4.02, vol * .12, 'sine'], [.5, vol * .3, 'sine']].forEach(([m, g, w], i) => { const o = c.createOscillator(), a = c.createGain(), L = i === 2 ? .25 : d + .35; o.type = w; o.frequency.value = f * m; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .012); a.gain.exponentialRampToValueAtTime(.001, t + L); o.connect(a).connect(c.destination); o.start(t); o.stop(t + L); }); } catch { /* sound is a bonus */ } }
const beep = (f, d) => tone(f, d, .22);
const chime = ok => (ok ? [523, 659, 784, 1047] : [196, 155]).forEach((f, i) => setTimeout(() => tone(f, ok ? .25 : .4, .25), i * (ok ? 90 : 200)));
const swoosh = () => [392, 523, 659, 988].forEach((f, i) => setTimeout(() => tone(f, .16, .2), i * 70));
function hit(at, vol, len = .09, cut = 900) { const c = ctx(), n = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; n.buffer = b; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = vol; n.connect(f).connect(g).connect(c.destination); n.start(c.currentTime + at); }
/* drum roll while the places appear, then a crash and a fanfare for the winner */
function drums() { try { const end = G.players.length * .8 + .3; for (let t = 0; t < end; t += .055) hit(t, .15 + .4 * t / end); hit(end, .8, 1.2, 7000); setTimeout(() => { if (G.view === 'final') fanfare(); }, end * 1000); } catch { fanfare(); } }
const parse = s => s.split(' ').map(n => { const [, l, a, o, b] = n.match(/^([A-Ga-g])([#-]?)(,?)([\d.]+)$/); return { m: (l >= 'a' ? 72 : 60) + { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[l.toLowerCase()] + (a === '#' ? 1 : a === '-' ? -1 : 0) - (o ? 12 : 0), b: +b }; });
/* quiet tunes while people join. Browsers only allow sound after the first click or key press */
let tune = 0, tuneT = 0, tuneOn = false, touched = false;
function lobbyMusic() {
  const want = touched && G.view === 'lobby' && P.tunes !== false && !document.hidden; if (want === tuneOn) return; tuneOn = want; clearTimeout(tuneT); if (!want) return;
  const play = () => { const [, bpm, n] = TUNES[tune++ % TUNES.length], l = parse(n); let i = 0; const step = () => { if (!tuneOn) return; const x = l[i++]; if (!x) { tuneT = setTimeout(play, 1500); return; } const d = x.b * 66 / bpm; tone(440 * 2 ** ((x.m - 69) / 12), d, .07); tuneT = setTimeout(step, d * 1000); }; step(); }; play();
}
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { if (!touched) { touched = true; lobbyMusic(); } });
document.addEventListener('visibilitychange', lobbyMusic);
const fanfare = () => [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .35, .28), [0, 150, 300, 450, 750, 1000, 1250][i]));

/* ---------- stills from TMDB. The key stays in this browser ---------- */
let key = store.get('xq-tmdb', ''), busy = '', found = [], pick = null;
async function tmdb(path, q = {}) {
  const u = new URL('https://api.themoviedb.org/3/' + path), long = key.length > 40; // the long "read access token" goes in a header, the short key in the address
  Object.entries(q).forEach(([k, x]) => x && u.searchParams.set(k, x)); if (!long) u.searchParams.set('api_key', key);
  let res; try { res = await fetch(u, { headers: { accept: 'application/json', ...(long ? { Authorization: 'Bearer ' + key } : {}) } }); } catch { throw new Error('Could not reach TMDB. Check your internet connection.'); }
  if (res.status === 401) throw new Error('TMDB did not accept that key. Check you copied all of it.');
  if (!res.ok) throw new Error(`TMDB is not answering properly (${res.status}). Try again in a minute.`);
  return res.json();
}
async function ask4(job) { if (busy) return; busy = 'Asking TMDB…'; say(busy); let end; try { end = await job(); } catch (e) { end = e.message; } busy = ''; say(end || ''); }
/* series 0 means the general pictures; any other number means a still from each episode of that series */
async function openPick(f, series = 0) {
  const tv = f.media_type === 'tv', base = `${tv ? 'tv' : 'movie'}/${f.id}`, name = f.title || f.name;
  const seasons = pick?.id === f.id ? pick.seasons : tv ? ((await tmdb(base)).seasons || []).map(s => s.season_number).filter(Boolean) : [];
  const paths = series ? (await tmdb(`${base}/season/${series}`)).episodes.map(e => e.still_path) : ((await tmdb(base + '/images', { include_image_language: 'null' })).backdrops || []).map(b => b.file_path);
  pick = { id: f.id, f, tv, name, seasons, series, paths: paths.filter(Boolean) }; return pick.paths.length ? '' : `TMDB has no pictures for ${name} here.`;
}

/* ---------- set up ---------- */
const su = $('#setup'); let msg = ''; const say = t => { msg = t; if (su.open) drawSetup(); };
const newId = () => Math.max(Date.now() * 1000, ...media.map(x => x.id + 1));
function drawSetup() {
  const y = su.scrollTop, li = k => media.filter(m => m.kind === k).map(m => `<div class="it film"><img src="${m.path ? photoUrl(m.path, 300) : m.src}" alt=""><input id="m${m.id}" data-m="${m.id}" value="${esc(m.name)}" aria-label="Answer"><button data-del="${m.id}">Remove</button></div>`).join('');
  su.innerHTML = `<div class="bar"><h2>Set up</h2><button class="go" data-x="close">Done</button></div><p>The quiz is ready to play as it is. Anything you add here is extra, and stays in this browser. Answers show on this screen, so do it before the TV is plugged in.</p><p id="err" role="status">${esc(msg)}</p>
<section id="tm"><h3>Find more food stills</h3>${key ? `<p>Search for a film or show, then click the still you want. It joins “Your pictures” in the film or telly round.</p>
<div class="it"><input id="fq" placeholder="Film or show" aria-label="Film or show"><button class="go" data-x="find" ${busy ? 'disabled' : ''}>Search</button></div>
${found.map((f, i) => `<div class="it"><span>${esc(f.title || f.name)} (${f.media_type === 'tv' ? 'TV' : 'film'}${(f.release_date || f.first_air_date) ? ', ' + esc((f.release_date || f.first_air_date).slice(0, 4)) : ''})</span><button data-see="${i}">See stills</button></div>`).join('')}
${pick ? `<div class="it"><strong>${esc(pick.name)}</strong>${pick.seasons.length ? `<select id="sea" aria-label="Series"><option value="0">General pictures</option>${pick.seasons.map(n => `<option value="${n}" ${n === pick.series ? 'selected' : ''}>Series ${n}</option>`).join('')}</select>` : ''}<button data-x="shut">Close</button></div><div class="pickgrid">${pick.paths.map((p, i) => `<button data-add="${i}" aria-label="Use still ${i + 1}"><img loading="lazy" src="${photoUrl(p, 300)}" alt=""></button>`).join('')}</div>` : ''}
<button data-x="nokey">Forget my key</button>` : `<p>Paste your TMDB API key or read access token. It is saved only in this browser and sent only to TMDB.</p><div class="it"><input id="tk" type="password" autocomplete="off" aria-label="TMDB key"><button class="go" data-x="key">Save key</button></div>`}</section>
<section><h3>Your film pictures</h3>${li('film') || '<p>None yet. Add screenshots here, or find stills above.</p>'}<input type="file" id="ffilm" accept="image/*" multiple aria-label="Add film pictures"></section>
<section><h3>Your telly pictures</h3>${li('telly') || '<p>None yet. Add screenshots here, or find stills above.</p>'}<input type="file" id="ftelly" accept="image/*" multiple aria-label="Add telly pictures"></section>
<section><h3>Host’s answer sheet</h3><p>Open <a href="answers.html" target="_blank" rel="noopener">answers.html</a> on your own phone or screen, not on the TV.</p></section>
<section><p class="tmdb"><small>Film and TV stills come from <a href="https://www.themoviedb.org" target="_blank" rel="noopener">TMDB</a>. This product uses the TMDB API but is not endorsed or certified by TMDB. Photo credits are on the answer sheet.</small></p></section>`; su.scrollTop = y;
}
function openSetup() { msg = ''; drawSetup(); su.showModal(); }
su.addEventListener('keydown', e => { if (e.key === 'Enter' && ['tk', 'fq'].includes(e.target.id)) { e.preventDefault(); su.querySelector(e.target.id === 'tk' ? '[data-x=key]' : '[data-x=find]').click(); } });
su.addEventListener('input', e => { const m = media.find(z => z.id == e.target.dataset.m); if (m) { m.name = e.target.value; put(m); } });
su.addEventListener('change', e => {
  if (e.target.id === 'sea') return ask4(() => openPick(pick.f, +e.target.value));
  const k = { ffilm: 'film', ftelly: 'telly' }[e.target.id]; if (!k) return; const files = [...e.target.files], bad = []; let left = files.length;
  files.forEach(f => { const src = URL.createObjectURL(f), el = new Image();
    const done = ok => { if (ok) { const m = { id: newId(), kind: k, name: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), blob: f, src }; media.push(m); put(m); } else bad.push(f.name); if (!--left) say(bad.length ? `Could not open ${bad.join(', ')}. Try JPG or PNG.` : 'Added. Check each answer below.'); };
    el.onload = () => done(true); el.onerror = () => done(false); el.src = src; });
});
su.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset.x;
  if (x === 'close') return su.close();
  if (x === 'key') { const k = $('#tk').value.trim().replace(/^Bearer\s+/i, ''); if (!k) return say('Paste your TMDB key first.'); key = k; return ask4(async () => { try { await tmdb('configuration'); store.set('xq-tmdb', key); return 'Key saved.'; } catch (err) { key = ''; throw err; } }); }
  if (x === 'nokey') { key = ''; found = []; pick = null; store.set('xq-tmdb', ''); return say('Key forgotten. Your pictures are still here.'); }
  if (x === 'shut') { pick = null; return say(''); }
  if (x === 'find') { const q = $('#fq').value.trim(); if (q) ask4(async () => { pick = null; found = ((await tmdb('search/multi', { query: q })).results || []).filter(f => ['tv', 'movie'].includes(f.media_type)).slice(0, 6); return found.length ? '' : `Nothing found for ${q}.`; }); return; }
  if (b.dataset.see) return ask4(async () => { const f = found[+b.dataset.see], r = await openPick(f); found = []; return r; });
  if (b.dataset.add) { const m = { id: newId(), kind: pick.tv ? 'telly' : 'film', name: pick.name, path: pick.paths[+b.dataset.add] }; media.push(m); put(m); return say(`${m.name} added to your ${pick.tv ? 'telly' : 'film'} pictures.`); }
  if (b.dataset.del) { media = media.filter(m => m.id != b.dataset.del); tx('readwrite', s => s.delete(+b.dataset.del)); drawSetup(); } });
su.addEventListener('close', () => draw());

/* ---------- controls ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || b.closest('dialog')) return; const d = b.dataset;
  if (d.a) act[d.a]();
  else if (d.game) { G.game = d.game; G.view = 'intro'; if (['film', 'telly', 'smash'].includes(d.game)) Object.values(sets(d.game)).flat().forEach(x => { new Image().src = x.src; }); G.set = Object.keys(sets(d.game))[0]; G.q++; update(); swoosh(); }
  else if (d.cycle) { const p = find(d.cycle), all = Object.keys(CAST), f = free(); for (let i = 1; p && i <= all.length; i++) { const a = all[(all.indexOf(p.av) + i) % all.length]; if (f.includes(a)) { p.av = a; break; } } hop = d.cycle; beep(780, .1); update(); }
  else if (d.zoom) { zoom = +d.zoom; draw(); }
  else if (d.set) { G.set = d.set; load(0); }
  else if (d.rm) { G.players = G.players.filter(p => p.pub !== d.rm); G.out = G.out.filter(x => x !== d.rm); delete G.ans[d.rm]; delete G.got[d.rm]; Object.values(G.sheets).forEach(s => delete s.ans[d.rm]); if (G.who === d.rm) { G.who = null; if (G.phase === 'buzzed') G.phase = 'done'; } update(); }
  else if (d.buzz) hostBuzz(d.buzz);
  else if (d.pt) { snap(); give(d.p, +d.pt, 'extra'); update(); }
  else if (d.mark) { snap(); if (G.got[d.mark]) { give(d.mark, -1); delete G.got[d.mark]; } else { give(d.mark, 1); G.got[d.mark] = 1; } keep(); update(); }
  else if (d.life) { G.life[d.life] = 1; beep(520, .2); update(); }
  else if (d.vote) { G.ans[d.p] = { n: 1, v: d.vote }; update(); }
  if (document.activeElement === b) b.blur();
});
document.addEventListener('error', e => { if (e.target.matches?.('.shot img, .photo img')) say2('A photo did not load. Check the internet, then refresh.'); }, true);
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (G.view === 'intro' && [' ', 'Enter', 'n'].includes(e.key)) { e.preventDefault(); return act.begin(); }
  if (G.view !== 'game') return;
  const k = e.key.toLowerCase(), buzz = kind() === 'buzz';
  if (buzz && /^[1-9]$/.test(k)) return G.players[k - 1] && hostBuzz(G.players[k - 1].pub);
  const a = kind() === 'sheet' && G.phase === 'open' ? { arrowright: 'bigger', arrowleft: 'before', escape: 'small' }[k] : G.phase === 'buzzed' ? { y: 'yes', x: 'no', escape: 'cancel' }[k]
    : { ' ': G.phase === 'done' ? 'next' : !buzz ? 'answer' : G.phase === 'ready' && 'go', r: ['open', 'mark'].includes(G.phase) && 'answer', n: 'next', arrowright: 'next' }[k];
  if (a) { e.preventDefault(); act[a](); }
});

/* ---------- start ---------- */
async function connect() { const c = G.code; up = false; const n = await Net.join(c, 'tv', m => { if (c === G.code) hear(m); }, s => { if (c !== G.code) return; const was = up; up = s; if (s) push(); if (was !== s) draw(); }); if (c !== G.code) return n.close(); net = n; push(); }
if (G.view === 'game') { if (!GAMES[G.game]) G.view = 'home'; else if (kind() === 'sheet') { if (!['open', 'mark', 'done'].includes(G.phase) || !G.sheets[G.set]) { G.phase = 'open'; G.i = 0; list(); sheet(); } } else { if (kind() === 'buzz' && G.phase !== 'done') { G.phase = 'ready'; G.who = null; } openAt = performance.now(); } }
G.players.forEach(p => dress(p)); save(); draw();
connect().catch(() => { $('#net').textContent = 'This browser cannot host. Try Chrome or Edge.'; });
let away = ''; setInterval(() => { push(); const now = G.players.map(here).join(); if (now !== away) { away = now; draw(); } }, 4000);
})();
