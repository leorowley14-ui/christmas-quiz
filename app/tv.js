(async () => {
const $ = s => document.querySelector(s), MAX = 12, WAIT = 300;
const GAMES = {
  pic: { name: 'Picture reveal', type: 'buzz', one: 'Picture', how: 'Watch the picture sharpen. Buzz the moment you know it: 3 points early, 1 point late.', about: 'The picture sharpens bit by bit. Buzz early for 3 points, late for 1.' },
  titles: { name: 'Lost in translation', type: 'write', one: 'Title', how: 'Every word has been swapped for another. Type the real title on your phone.', about: 'Films and songs with every word swapped. Type the real title.' },
  mus: { name: 'Name that tune', type: 'buzz', one: 'Tune', how: 'Listen, then buzz. Name it in the first 5 seconds for 3 points.', about: 'Buzz within 5 seconds of music for 3 points.' },
  humbug: { name: 'Humbug!', type: 'vote', one: 'Tradition', how: 'Is this Christmas tradition real, or did we make it up? Vote on your phone.', about: 'A strange Christmas tradition. Is it real, or did we make it up?' },
  years: { name: 'What year was it?', type: 'year', one: 'Year', how: 'Three clues, one year. The closest guess gets 2 points, or 3 if it’s spot on.', about: 'The news, the Christmas number one and a film. Closest guess wins.' },
  plots: { name: 'Terribly described films', type: 'write', one: 'Film', how: 'The plot is true, but no help at all. Type the film on your phone.', about: 'The plot is true but no help at all. Type the film.' },
};
const OWN = 'Play your own music';

/* ---------- saved state. The TV decides everything; phones only ask ---------- */
const blank = () => ({ code: Net.newCode(), players: [], q: 1, view: 'lobby', game: null, set: '', i: 0, phase: 'open', who: null, out: [], ans: {}, got: {}, worth: 0, played: {}, best: null });
let G = store.get('xq-tv2', null); if (!G?.code || !Array.isArray(G.players)) G = blank();
let P = { own: '', secs: 40, songs: SONGS, order: [], ...store.get('xq-prefs', {}) };
const save = () => store.set('xq-tv2', G), savePrefs = () => store.set('xq-prefs', P);
let net = null, up = false, v = 0, undo = [], openAt = 0, buzzes = [], picking = null;
/* things that only live while a question is on screen */
let run = false, prog = 0, secs = 0, note = 0, notes = null, img = null, au = null, raf = 0, last = 0, timer = 0;

/* ---------- pictures and music kept in this browser ---------- */
const TMDB_IMG = 'https://image.tmdb.org/t/p/';
let media = [], DB = null;
const tx = (mode, f) => { if (DB) try { const t = DB.transaction('m', mode); f(t.objectStore('m')); t.onerror = t.onabort = () => say('This browser could not save that file, so it will be gone after a refresh.'); } catch { /* memory only */ } };
await new Promise(done => { setTimeout(done, 2500); try { const q = indexedDB.open('xq-media', 1); q.onupgradeneeded = () => q.result.createObjectStore('m', { keyPath: 'id' }); q.onerror = done;
  q.onsuccess = () => { DB = q.result; tx('readonly', s => { s.getAll().onsuccess = e => { media = e.target.result.map(x => ({ ...x, src: x.blob ? URL.createObjectURL(x.blob) : TMDB_IMG + 'w1280' + x.opts[x.at] })); done(); }; }); }; } catch { done(); } });
const put = m => tx('readwrite', s => s.put({ id: m.id, kind: m.kind, name: m.name, start: m.start, blob: m.blob, opts: m.opts, at: m.at }));
const ordered = k => { const at = m => { const i = P.order.indexOf(m.id); return i < 0 ? 1e9 : i; }; return media.filter(x => x.kind === k).sort((a, b) => at(a) - at(b) || a.id - b.id); };
const mine = k => ordered(k).map(m => ({ a: m.name, src: m.src, start: m.start, id: m.id }));

/* ---------- questions ---------- */
const pair = ([c, a]) => ({ c, a });
const ownSongs = () => P.songs.split('\n').map(x => x.trim()).filter(Boolean).map(a => ({ a, ext: true }));
const ownClues = () => P.own.split('\n').map(l => l.split('=').map(x => x.trim())).filter(x => x[0] && x[1]).map(pair);
function sets(g) {
  if (g === 'pic') return { ...(mine('pic').length ? { 'Your pictures': mine('pic') } : {}), ...(mine('film').length ? { 'TMDB films': mine('film') } : {}), 'Warm-up drawings': DRAW.map(d => ({ a: d.name, src: d.src })) };
  if (g === 'mus') return { ...(mine('mus').length ? { 'Your tracks': mine('mus') } : {}), ...(ownSongs().length ? { [OWN]: ownSongs() } : {}), Carols: CAROLS.map(([a, bpm, n]) => ({ a, bpm, n })) };
  if (g === 'titles') return { ...(ownClues().length ? { 'Your clues': ownClues() } : {}), ...Object.fromEntries(Object.entries(SETS).map(([k, l]) => [k, l.map(pair)])) };
  if (g === 'plots') return { Films: PLOTS.map(pair) };
  if (g === 'humbug') return { Traditions: HUMBUG.map(([c, r, why]) => ({ c, a: r ? 'Real' : 'Humbug', why })) };
  return { Years: YEARS.map(([a, news, song, film]) => ({ a: String(a), news, song, film })) };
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
const snap = () => { undo.push(JSON.stringify(G.players.map(p => [p.pub, p.score, p.by]))); if (undo.length > 40) undo.shift(); };
function give(pub, d, key = G.view === 'game' ? G.game : 'extra') { const p = find(pub); if (!p) return; d = Math.max(-p.score, d); p.score += d; (p.by ??= {})[key] = (p.by[key] || 0) + d; }
const free = () => Object.keys(CAST).filter(a => !G.players.some(p => p.av === a));
function dress(p, want) { const f = free(); if (CAST[want] && (f.includes(want) || p.av === want)) p.av = want; else if (!CAST[p.av]) p.av = f[Math.random() * f.length | 0] || 'sprout'; }
function unique(n) { n = String(n || 'Player').trim().slice(0, 16) || 'Player'; let k = n, i = 2; while (G.players.some(p => p.name.toLowerCase() === k.toLowerCase())) k = `${n} ${i++}`; return k; }

/* ---------- typed answers: forgiving about spelling, case and small words ---------- */
const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
  .replace(/\bxmas\b/g, 'christmas').replace(/\bcoming\b/g, 'comin').replace(/\b(mummy|mum|mom)\b/g, 'mommy').replace(/\bsaint\b/g, 'st').replace(/^(the|a|an) /, '').replace(/ /g, '');
/* edits needed to turn a into b, counting two swapped letters as one slip */
function distance(a, b) {
  const D = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) D[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1);
  }
  return D[a.length][b.length];
}
const ALSO = { 'E.T.': ['ET the Extra-Terrestrial'], "Santa Claus Is Comin' to Town": ['Santa Claus Is Coming to Town'], 'Happy Xmas (War Is Over)': ['Merry Christmas War Is Over'] };
function right(given, answer) {
  const g = plain(given); if (!g) return false;
  const ways = [answer, answer.replace(/\(.*?\)/g, ''), ...(answer.match(/\((.*?)\)/g) || []), answer.split(' – ')[0], ...(ALSO[answer] || [])].map(plain).filter(Boolean);
  return ways.some(w => distance(g, w) <= (w.length < 4 ? 0 : Math.max(1, Math.floor(w.length / 6))));
}

/* ---------- music tracks in the same order as the song list ---------- */
const setOrder = ids => { const own = new Set(ids); P.order = [...P.order.filter(x => !own.has(x)), ...ids]; savePrefs(); };
function matchSongs() {
  const songs = P.songs.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const [t, a = ''] = x.split(/\s+[–-]\s+/); return { t, a }; }), tracks = ordered('mus'), pairs = [];
  tracks.forEach(m => songs.forEach(({ t, a }, i) => {
    const n = plain(m.name), title = plain(t), words = t.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2), hits = words.filter(w => n.includes(plain(w) || w)).length / (words.length || 1);
    const score = (n.includes(title) ? 10 + title.length / 100 : distance(n, title) <= 2 ? 9 : n.length > 4 && title.includes(n) ? 6 : hits * 5) + (a && n.includes(plain(a)) ? 3 : 0);
    if (score >= 4.5) pairs.push({ m, i, score });
  }));
  const spot = new Map(), used = new Set(); pairs.sort((a, b) => b.score - a.score).forEach(({ m, i }) => { if (!spot.has(m) && !used.has(i)) { spot.set(m, i); used.add(i); } });
  setOrder([...tracks].sort((a, b) => (spot.get(a) ?? 1e6) - (spot.get(b) ?? 1e6)).map(m => m.id));
  return { lost: tracks.filter(m => !spot.has(m)).map(m => m.name), missing: songs.filter((_, i) => !used.has(i)).map(x => x.t), count: tracks.length };
}
const matchNote = r => [r.lost.length ? `At the end, as they are not on the song list: ${and(r.lost)}.` : '', r.missing.length ? `No track found for: ${and(r.missing)}.` : ''].filter(Boolean).join(' ') || `All ${r.count} tracks are in playlist order.`;

/* ---------- talking to the phones ---------- */
function screen() {
  if (G.view === 'final') return { k: 'final' };
  if (G.view === 'intro') return { k: 'wait', th: G.game, t: GAMES[G.game].name, h: GAMES[G.game].how };
  if (G.view === 'lobby') return { k: 'lobby' };
  if (G.view !== 'game') return { k: 'wait', t: 'Get ready', h: 'The host is choosing a game' };
  const it = item(), k = kind(), done = G.phase === 'done';
  return { k, th: G.game, phase: G.phase, h: `${GAMES[G.game].name}, ${G.i + 1} of ${list().length}`, c: k === 'write' || k === 'vote' ? it.c : '', a: done ? it.a : '' };
}
function push() {
  v = Math.max(v + 1, Date.now());
  net?.send({ t: 's', v, q: G.q, who: G.who, out: G.out, age: G.phase === 'open' ? Math.round(performance.now() - openAt) : 0, ui: screen(),
    players: G.players.map(p => ({ pub: p.pub, av: p.av, name: p.name, score: p.score, n: G.ans[p.pub]?.n || 0, got: G.phase === 'done' ? G.got[p.pub] || 0 : 0, place: place(p) })) });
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
  if (G.view !== 'game' || G.phase !== 'open' || m.q !== G.q) return;
  if (m.t === 'buzz' && kind() === 'buzz' && !G.out.includes(p.pub) && !buzzes.some(b => b.pub === p.pub)) take(p.pub, Number(m.el));
  if (m.t === 'ans' && kind() !== 'buzz') {
    const n = Number(m.n) || 1, old = G.ans[p.pub]; if (old && old.n >= n) return push();
    G.ans[p.pub] = { n, v: String(m.v ?? '').trim().slice(0, 80) }; if (!old) beep(700, .08); update();
  }
}

/* ---------- questions with buzzers ---------- */
const worth = () => G.game === 'pic' ? (prog < 1 / 3 ? 3 : prog < 2 / 3 ? 2 : 1) : (secs <= 5 ? 3 : secs <= 15 ? 2 : 1);
/* Wait a moment after the first buzz, then give it to whoever reacted fastest */
function take(pub, el) {
  if (!buzzes.length) G.worth = worth();
  buzzes.push({ pub, el: Number.isFinite(el) && el >= 0 ? el : Infinity });
  picking ??= setTimeout(() => { picking = null; if (G.phase !== 'open') return; buzzes.sort((a, b) => a.el - b.el); const w = buzzes.find(b => find(b.pub)); if (w) grab(w.pub, w.el); }, WAIT);
}
function grab(pub, el = null) { halt(); G.who = pub; G.phase = 'buzzed'; G.el = Number.isFinite(el) ? el : null; beep(880, .3); update(); }
/* the host can buzz for anyone, which is how people without a phone play */
function hostBuzz(pub) { if (G.view !== 'game' || kind() !== 'buzz' || G.phase !== 'open' || G.out.includes(pub) || !find(pub)) return; clearPick(); G.worth = worth(); grab(pub); }
function clearPick() { clearTimeout(picking); picking = null; buzzes = []; }
function openBuzz(go = true) { clearPick(); G.q++; G.phase = 'open'; G.who = null; openAt = performance.now(); if (go) start(); update(); }
function start() {
  run = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); const it = item();
  if (G.game !== 'mus' || it.ext) return;
  if (au) au.play().catch(() => { halt(); say2('That track would not play. Try an MP3.'); }); else { clearTimeout(timer); beat(); }
}
function halt() { run = false; clearTimeout(timer); au?.pause(); }
function tick(t) {
  if (!run) return; const dt = Math.min(1, Math.max(0, (t - last) / 1000)); last = t; secs += dt;
  if (G.game === 'pic') { prog = Math.min(1, prog + dt / P.secs); paint(); if (prog >= 1) { run = false; draw(); } }
  live(); if (run) raf = requestAnimationFrame(tick);
}
const parse = s => s.split(' ').map(n => { const [, l, a, o, b] = n.match(/^([A-Ga-g])([#-]?)(,?)([\d.]+)$/); return { m: (l >= 'a' ? 72 : 60) + { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[l.toLowerCase()] + (a === '#' ? 1 : a === '-' ? -1 : 0) - (o ? 12 : 0), b: +b }; });
function beat() {
  if (!run || !notes) return; const n = notes[note]; if (!n) { note = 0; run = false; return draw(); }
  const d = n.b * 60 / item().bpm; tone(440 * 2 ** ((n.m - 69) / 12), d);
  const b = document.querySelectorAll('.stage .bells svg')[[0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][n.m % 12] + (n.m % 12 === 0 && n.m >= 72 ? 7 : 0)];
  if (b) { b.classList.remove('on'); b.getBoundingClientRect(); b.classList.add('on'); }
  note++; timer = setTimeout(beat, d * 1000);
}
let small, mid;
function paint() {
  const cv = $('#cv'); if (!cv || !img) return; const p = G.phase === 'done' ? 1 : prog, W = 1200, H = Math.round(W * img.naturalHeight / img.naturalWidth) || 800;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const c = cv.getContext('2d');
  if (p >= 1) { c.imageSmoothingEnabled = true; c.drawImage(img, 0, 0, W, H); cv.style.filter = ''; return; }
  small ??= document.createElement('canvas'); mid ??= document.createElement('canvas');
  const w = Math.min(W, Math.round(7 * 1.17 ** Math.floor(p * 24))), h = Math.max(1, Math.round(w * H / W)), mw = Math.min(W, w * 4), mh = Math.max(1, Math.round(mw * H / W));
  mid.width = mw; mid.height = mh; let q = mid.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(img, 0, 0, mw, mh);
  small.width = w; small.height = h; q = small.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(mid, 0, 0, w, h);
  c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, W, H); cv.style.filter = `blur(${((1 - p) * 7).toFixed(1)}px)`;
}
/* the parts that change many times a second */
function live() {
  const w = $('#worth'); if (w) { const t = pts(G.phase === 'open' && !buzzes.length ? worth() : G.worth) + (G.game === 'mus' ? ` · ${Math.floor(secs)}s` : ''); if (w.textContent !== t) w.textContent = t; }
  const b = $('#pb'); if (b) b.style.width = prog * 100 + '%';
}

/* ---------- moving through a game ---------- */
function load(i) {
  halt(); clearPick(); prog = secs = note = 0; img = au = notes = null;
  Object.assign(G, { i, q: G.q + 1, who: null, out: [], ans: {}, got: {}, worth: 0, el: null, phase: kind() === 'buzz' ? 'ready' : 'open' });
  openAt = performance.now(); prepare(); update();
}
function prepare() {
  const it = item(), q = G.q;
  if (G.game === 'pic') { const im = new Image(); im.onload = () => { if (G.q >= q && item().src === it.src) { img = im; paint(); } }; im.src = it.src; const nx = list()[G.i + 1]; if (nx) new Image().src = nx.src; }
  if (G.game === 'mus') { if (it.src) { au = new Audio(it.src); au.currentTime = it.start || 0; const a = au; a.onended = () => { if (au === a) { halt(); draw(); } }; } else if (it.n) notes = parse(it.n); }
}
function showAnswer() {
  const k = kind(), it = item(); halt(); clearPick(); G.phase = 'done'; G.got = {};
  if (k === 'buzz') G.who = null;
  else {
    snap();
    if (k === 'write') G.players.forEach(p => { if (right(G.ans[p.pub]?.v || '', it.a)) G.got[p.pub] = 1; });
    if (k === 'vote') G.players.forEach(p => { if (G.ans[p.pub]?.v === it.a) G.got[p.pub] = 1; });
    if (k === 'year') { const d = G.players.map(p => { const y = G.ans[p.pub]?.v; return /^\d{4}$/.test(y || '') ? Math.abs(y - it.a) : Infinity; }), m = Math.min(...d); if (m < Infinity) d.forEach((x, i) => { if (x === m) G.got[G.players[i].pub] = m ? 2 : 3; }); }
    for (const [pub, n] of Object.entries(G.got)) give(pub, n);
    if (Object.keys(G.got).length) chime(true);
  }
  update();
}
const act = {
  begin() { G.view = 'game'; load(0); },
  music() { P.tunes = P.tunes === false; savePrefs(); lobbyMusic(); draw(); },
  lobby() { halt(); if (G.phase === 'buzzed') G.phase = 'done'; G.view = 'lobby'; update(); },
  home() { halt(); clearPick(); G.view = 'home'; G.q++; update(); },
  setup() { halt(); openSetup(); },
  go() { run = false; openBuzz(); },
  toggle() { if (run) halt(); else { if (prog >= 1) prog = 0; start(); } draw(); },
  answer: showAnswer,
  yes() { snap(); const n = G.worth, p = find(G.who); give(G.who, n); G.got = { [G.who]: n }; G.phase = 'done'; if (p && G.el != null && (!G.best || G.el < G.best.el)) G.best = { el: G.el, name: p.name }; chime(true); update(); },
  no() { G.out.push(G.who); chime(false); if (G.players.every(p => G.out.includes(p.pub))) return showAnswer(); openBuzz(!item().ext && prog < 1); },
  cancel() { openBuzz(false); },
  next() { if (G.i + 1 < list().length) return load(G.i + 1); halt(); G.played[G.game] = 1; G.view = 'board'; G.q++; update(); swoosh(); },
  prev() { if (G.i) load(G.i - 1); },
  shuffle() { const ids = list().map(m => m.id), set = new Set(ids); for (let i = ids.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[ids[i], ids[j]] = [ids[j], ids[i]]; } P.order = [...P.order.filter(x => !set.has(x)), ...ids]; savePrefs(); load(0); say2('Shuffled'); },
  finish() { ask('Finish the quiz?', '<p>This shows the final leaderboard on the TV and everyone’s place on their phone. You can still go back.</p>', 'Show the leaderboard', () => { halt(); G.view = 'final'; G.q++; shown = ''; update(); drums(); }); },
  undo() { const u = undo.pop(); if (u) { JSON.parse(u).forEach(([pub, s, by]) => { const p = find(pub); if (p) { p.score = s; p.by = by; } }); if (G.phase === 'done') G.got = {}; update(); } },
  add() { ask('Add someone without a phone', '<label>Name <input id="nm" maxlength="16" required></label>', 'Add', () => { const n = $('#nm').value; if (G.players.length < MAX && n.trim()) { const p = { pub: Net.randomId().slice(0, 10), id: Net.randomId(), name: unique(n), score: 0, by: {}, manual: true }; dress(p); G.players.push(p); hop = p.pub; } update(); }); },
  again() { ask('Play again with the same people?', '<p>Everyone stays in the room and all scores go back to 0.</p>', 'Reset and play', () => { G.players.forEach(p => { p.score = 0; p.by = {}; }); undo = []; G.played = {}; G.best = null; G.view = 'home'; G.q++; update(); }); },
  fresh() { ask('Start a new quiz?', '<p>This clears the players and scores, and makes a new room code. Everyone will need to join again.</p>', 'Start again', () => { const old = net; halt(); G.players = []; push(); G = blank(); undo = []; setTimeout(() => old?.close(), 800); net = null; save(); connect(); draw(); }); },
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
const santa = new Image(); santa.onload = () => { if ($('#dc')) paintDoor(santa); }; santa.src = SANTA;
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
  hop = ''; if ($('#dc') && santa.complete) paintDoor(santa); paint(); live(); foot(); lobbyMusic();
}
function foot() {
  const buzz = G.view === 'game' && kind() === 'buzz', f = $('#foot');
  f.hidden = !G.players.length || ['final', 'board', 'intro', 'lobby'].includes(G.view);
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
<div class="who"><h2>${n ? `${n} ${n > 1 ? 'players' : 'player'} in!` : 'Who’s playing?'}</h2><ul class="crowd">${G.players.map((p, i) => `<li class="${here(p) ? '' : 'off'} ${hop === p.pub ? 'hop' : ''}" style="--i:${i}"><button class="pic" data-cycle="${p.pub}" aria-label="Change ${esc(p.name)}'s character">${face(p.av)}</button><span>${esc(p.name)}</span>${here(p) ? '' : '<small>away</small>'}<button class="x" data-rm="${p.pub}" aria-label="Remove ${esc(p.name)}">✕</button></li>`).join('') || Object.keys(CAST).slice(0, 5).map((a, i) => `<li class="ghost" style="--i:${i}">${face(a)}</li>`).join('')}</ul>
<div class="row">${btn('add', 'Add someone without a phone', '', '', n >= MAX)}${btn('music', P.tunes === false ? 'Carols are off' : 'Carols are on', '', 'dim')}${btn('fresh', 'New quiz', '', 'dim')}${btn('home', 'Choose a game', '', 'go', !n)}</div></div></div>${SNOW}${HILLS}`;
}
const SNOW = `<div class="flakes" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => `<i style="left:${i * 37 % 100}%;--s:${6 + i * 7 % 11}px;animation-delay:-${i * 53 % 140 / 10}s;animation-duration:${9 + i % 7}s"></i>`).join('')}</div>`;
const HILLS = '<svg class="hills" viewBox="0 0 1600 260" preserveAspectRatio="none" aria-hidden="true"><path d="M0 150Q260 30 560 130T1130 110T1600 140V260H0Z" fill="#ffc9d6" opacity=".55"/><path d="M0 200Q300 90 700 185T1600 170V260H0Z" fill="#fff8f6"/></svg>';
const PICS = { titles: BOOK, mus: NOTES, humbug: SWEET, years: DATE, plots: TICKET };
function vIntro() {
  const g = GAMES[G.game];
  return `<div class="intro"><div class="medal">${G.game === 'pic' ? '<canvas id="dc"></canvas>' : PICS[G.game]}</div><h2>${g.name.split(' ').map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join(' ')}</h2><p>${esc(g.how)}</p><div class="row">${btn('home', 'Back', '', 'dim')}${btn('begin', 'Let’s play', 'Space')}</div></div>`;
}
function vHome() {
  const pics = { pic: '<canvas id="dc"></canvas>', ...PICS };
  return `<div class="doors">${Object.entries(GAMES).map(([g, x]) => `<button class="door" data-game="${g}"><span class="art">${pics[g]}</span><span class="txt"><h2>${x.name}${G.played[g] ? ' <small>Played</small>' : ''}</h2><p>${x.about}</p></span></button>`).join('')}</div><div class="row">${btn('finish', 'Finish the quiz')}</div>`;
}
function vGame() {
  const it = item(), l = list(), g = GAMES[G.game], k = g.type, ph = G.phase, S = Object.keys(sets(G.game)), w = find(G.who)?.name;
  const first = G.i === 0 && (ph === 'ready' || k !== 'buzz' && ph === 'open');
  const head = `<div class="bar"><h2>${g.one} ${G.i + 1} of ${l.length}</h2>${S.length > 1 ? `<div class="sets">${S.map(n => `<button class="dim" data-set="${esc(n)}" aria-pressed="${n === G.set}">${esc(n)}</button>`).join('')}</div>` : ''}${first && l[0].id && l.length > 1 ? btn('shuffle', 'Shuffle order', '', '') : ''}
${G.game === 'pic' ? `<label>Reveal over <select id="secs">${[20, 40, 60, 90].map(x => `<option value="${x}" ${x === P.secs ? 'selected' : ''}>${x} seconds</option>`).join('')}</select></label>` : ''}</div>`;
  const nextL = G.i + 1 === l.length ? 'Finish round' : 'Next', back = btn('prev', 'Back', '', 'dim', !G.i);
  if (k === 'buzz') {
    const pic = G.game === 'pic', ready = ph === 'ready';
    const stage = ready ? `<p>${pic ? 'Eyes on the screen' : it.ext ? 'Start the song, then press Space' : 'Ears at the ready'}</p>` : pic ? '<canvas id="cv"></canvas>' : `<div class="bells ${(it.src || it.ext) && run ? 'all' : ''}">${[0, 1, 2, 3, 4, 5, 6, 7].map(bell).join('')}</div>`;
    return `${head}<div class="stage">${stage}${ph === 'open' || ph === 'buzzed' ? '<span class="worth" id="worth"></span>' : ''}</div>
${ph === 'done' ? `<div class="cap">${w ? face(find(G.who).av) : ''}${esc(it.a)}${w ? ` – ${pts(G.got[G.who] || 0)} to ${esc(w)}!` : ''}</div>` : ph === 'buzzed' ? `<div class="cap green">${face(find(G.who)?.av)}${esc(w || '')}!</div>` : pic ? '<div class="prog"><i id="pb"></i></div>' : ''}
<div class="row">${ph === 'buzzed' ? btn('yes', 'Right', 'Y', 'yes') + btn('no', 'Wrong', 'X', 'dim') + btn('cancel', 'Not them', 'Esc', '')
  : back + (ready ? btn('go', 'Start', 'Space') : ph === 'open' ? btn('toggle', run ? 'Pause' : 'Carry on', 'Space') : '') + (ph === 'open' ? btn('answer', 'Show answer', 'R', '') : '') + btn('next', nextL, 'N', ph === 'done' ? 'go' : '')}</div>
${ph === 'open' && it.ext ? `<p class="tip">${run ? 'Someone buzzed? Pause the song, then mark it here.' : 'Play the song again, then press Space.'}</p>` : ''}`;
  }
  const done = ph === 'done', got = Object.keys(G.got).map(p => find(p)?.name).filter(Boolean);
  const stage = k === 'year' ? `<dl class="facts">${[['In the news', it.news], ['UK Christmas number one', it.song], ['At the cinema', it.film]].map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : `<p class="clue ${it.c.length > 44 ? 'long' : ''}">${esc(it.c)}</p>`;
  const cap = k === 'vote' ? `${it.a === 'Real' ? 'Real!' : 'Humbug!'} ${it.why}` : k === 'year' ? `${it.a}${got.length ? ` – ${and(got)} ${Object.values(G.got)[0] === 3 ? (got.length > 1 ? 'are' : 'is') + ' spot on!' : (got.length > 1 ? 'were' : 'was') + ' closest!'}` : ''}` : it.a;
  const chip = p => {
    const a = G.ans[p.pub]?.v;
    if (done) return `<div class="${G.got[p.pub] ? 'ok' : ''}">${face(p.av)}<span>${esc(p.name)}</span><em>${a ? esc(a) : 'No answer'}</em>${k === 'write' ? `<button data-mark="${p.pub}">${G.got[p.pub] ? 'Mark wrong' : 'Mark right'}</button>` : G.got[p.pub] ? `<b>+${G.got[p.pub]}</b>` : ''}</div>`;
    if (p.manual && k === 'vote') return `<div>${face(p.av)}<span>${esc(p.name)}</span>${['Real', 'Humbug'].map(x => `<button data-vote="${x}" data-p="${p.pub}" aria-pressed="${a === x}">${x}</button>`).join('')}</div>`;
    if (p.manual && k === 'year') return `<div>${face(p.av)}<span>${esc(p.name)}</span><input id="yr${p.pub}" data-yr="${p.pub}" inputmode="numeric" maxlength="4" placeholder="Year" value="${esc(a || '')}" aria-label="${esc(p.name)}'s guess"></div>`;
    return `<div class="${a ? 'in' : ''}">${face(p.av)}<span>${esc(p.name)}</span><em>${a ? 'Answered' : p.manual ? 'Mark after the answer' : 'Thinking…'}</em></div>`;
  };
  return `${head}<div class="stage low">${stage}</div>${done ? `<div class="cap">${esc(cap)}</div>` : ''}<div class="vote">${G.players.map(chip).join('')}</div>
<div class="row">${back}${done ? btn('next', nextL, 'Space') : btn('answer', 'Show answer', 'Space') + btn('next', nextL, 'N', '')}</div>`;
}
const breakdown = p => Object.entries(p.by || {}).filter(([, n]) => n).map(([g, n]) => `${GAMES[g]?.name || 'Host’s points'} ${n}`).join(' · ');
function vBoard(final) {
  const r = ranked(), top = r[0]?.score || 0, w = r.filter(p => p.score === top).map(p => p.name);
  const title = !top ? 'No points yet' : final ? (w.length > 1 ? `${and(w)} share the crown!` : `${w[0]} wins the quiz!`) : `After ${GAMES[G.game]?.name || 'that round'}`;
  return `<div class="bar"><h2 class="${final ? 'big' : ''}" style="--d:${final ? r.length * .8 + .3 : 0}s">${esc(title)}</h2></div>
<ol class="board ${final ? 'final' : ''}">${r.map((p, i) => `<li class="${top && p.score === top ? 'top' : ''}" style="--d:${(r.length - 1 - i) * (final ? .8 : .12) + (final ? .3 : 0)}s"><b>${ordinal(place(p))}</b>${face(p.av)}<span>${esc(p.name)}<small>${esc(breakdown(p))}</small></span><i style="width:${top ? p.score / top * 100 : 0}%"></i><output>${p.score}</output></li>`).join('')}</ol>
${final && G.best ? `<p class="tip">Fastest correct buzz: ${esc(G.best.name)}, ${(G.best.el / 1000).toFixed(1)} seconds</p>` : ''}
<div class="row">${final ? btn('home', 'Back to the games', '', 'dim') + btn('again', 'Play again', '', '') + btn('picture', 'Save as a picture') : btn('home', 'Choose a game') + btn('finish', 'Finish the quiz', '', '')}</div>${final && top ? `<div class="snow" style="--d:${r.length * .8 + .3}s" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${i * 37 % 100}%;animation-delay:${r.length * .8 + .3 + (i * 53 % 60) / 10}s;animation-duration:${5 + i % 5}s;background:${['#ffd23f', '#ffc9d6', '#fff8f6', '#37b98a'][i % 4]}"></i>`).join('')}</div>` : ''}`;
}
async function savePicture() {
  const r = ranked(), W = 1200, H = 250 + r.length * 104 + 60, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const fit = (t, w) => { while (x.measureText(t).width > w && t.length > 2) t = t.slice(0, -2) + '…'; return t; };
  const faces = await Promise.all(r.map(p => new Promise(ok => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => ok(null); m.src = faceUrl(p.av); })));
  x.fillStyle = '#c4122f'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff8f6'; x.textAlign = 'center'; x.font = '72px Shrikhand, Georgia, serif'; x.fillText('Christmas quiz night', W / 2, 110);
  x.font = '600 32px Outfit, sans-serif'; x.fillStyle = '#ffc9d6'; x.fillText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 170);
  r.forEach((p, i) => { const y = 220 + i * 104; x.fillStyle = p.score && place(p) === 1 ? '#ffd23f' : '#fff8f6'; x.beginPath(); x.roundRect(80, y, W - 160, 88, 22); x.fill(); x.fillStyle = '#c4122f'; x.textAlign = 'left'; x.font = '44px Shrikhand, Georgia, serif'; x.fillText(ordinal(place(p)), 110, y + 60); x.fillStyle = '#3a0610'; x.font = '600 42px Outfit, sans-serif'; if (faces[i]) x.drawImage(faces[i], 232, y + 2, 84, 84); x.fillText(fit(p.name, 560), 336, y + 58); x.textAlign = 'right'; x.font = '50px Shrikhand, Georgia, serif'; x.fillText(p.score, W - 115, y + 62); });
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Christmas quiz leaderboard.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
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
/* quiet carols while people join. Browsers only allow sound after the first click or key press */
let tune = 0, tuneT = 0, tuneOn = false, touched = false;
function lobbyMusic() {
  const want = touched && G.view === 'lobby' && P.tunes !== false && !document.hidden; if (want === tuneOn) return; tuneOn = want; clearTimeout(tuneT); if (!want) return;
  const play = () => { const [, bpm, n] = CAROLS[tune++ % CAROLS.length], l = parse(n); let i = 0; const step = () => { if (!tuneOn) return; const x = l[i++]; if (!x) { tuneT = setTimeout(play, 1500); return; } const d = x.b * 66 / bpm; tone(440 * 2 ** ((x.m - 69) / 12), d, .07); tuneT = setTimeout(step, d * 1000); }; step(); }; play();
}
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { if (!touched) { touched = true; lobbyMusic(); } });
document.addEventListener('visibilitychange', lobbyMusic);
const fanfare = () => [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .35, .28), [0, 150, 300, 450, 750, 1000, 1250][i]));

/* ---------- film pictures from TMDB. The key stays in this browser ---------- */
let key = store.get('xq-tmdb', ''), found = [], busy = '';
async function tmdb(path, q = {}) {
  const u = new URL('https://api.themoviedb.org/3/' + path), long = key.length > 40; // the long "read access token" goes in a header, the short key in the address
  Object.entries(q).forEach(([k, x]) => x && u.searchParams.set(k, x)); if (!long) u.searchParams.set('api_key', key);
  let res; try { res = await fetch(u, { headers: { accept: 'application/json', ...(long ? { Authorization: 'Bearer ' + key } : {}) } }); } catch { throw new Error('Could not reach TMDB. Check your internet connection.'); }
  if (res.status === 401) throw new Error('TMDB did not accept that key. Check you copied all of it.');
  if (!res.ok) throw new Error(`TMDB is not answering properly (${res.status}). Try again in a minute.`);
  return res.json();
}
/* pictures with no language are the ones without words on */
async function addFilm(id, name) {
  const { backdrops = [] } = await tmdb(`movie/${id}/images`, { include_image_language: 'null' });
  const opts = backdrops.filter(b => !b.iso_639_1 && b.width >= 1000).sort((a, b) => b.vote_average - a.vote_average || b.vote_count - a.vote_count).slice(0, 15).map(b => b.file_path);
  if (!opts.length) return false;
  const m = { id: Math.max(Date.now() * 1000, ...media.map(x => x.id + 1)), kind: 'film', name, opts, at: 0, src: TMDB_IMG + 'w1280' + opts[0] }; media.push(m); put(m); return true;
}
async function getPicks() {
  const missed = [], have = new Set(media.filter(m => m.kind === 'film').map(m => m.name));
  for (const [i, [name, year]] of FILMS.entries()) {
    if (have.has(name)) continue; busy = `Getting film ${i + 1} of ${FILMS.length}…`; say(busy);
    const { results = [] } = await tmdb('search/movie', { query: name, primary_release_year: year }), hit = results.find(x => plain(x.title) === plain(name)) || results[0];
    if (!hit || !await addFilm(hit.id, name)) missed.push(name);
  }
  return missed.length ? `Done, but there was no picture without words for ${and(missed)}.` : 'Done. Check each picture below, and swap any you don’t like.';
}
async function tmdbDo(job) { if (busy) return; busy = 'Asking TMDB…'; say(busy); let end; try { end = await job(); } catch (e) { end = e.message; } busy = ''; say(end || ''); }

/* ---------- set up ---------- */
const su = $('#setup'); let msg = ''; const say = t => { msg = t; if (su.open) drawSetup(); };
function drawSetup() {
  const y = su.scrollTop, li = k => ordered(k).map((m, i, all) => `<div class="it">${k === 'pic' ? `<img src="${m.src}" alt="">` : `<b class="no">${i + 1}</b>`}<input id="m${m.id}" data-m="${m.id}" value="${esc(m.name)}" aria-label="Answer">${k === 'mus' ? `<input class="s" id="s${m.id}" data-s="${m.id}" type="number" min="0" value="${m.start || 0}" aria-label="Start at, in seconds"> sec <button data-up="${m.id}" aria-label="Move ${esc(m.name)} up" ${i ? '' : 'disabled'}>↑</button><button data-down="${m.id}" aria-label="Move ${esc(m.name)} down" ${i + 1 < all.length ? '' : 'disabled'}>↓</button>` : ''}<button data-del="${m.id}">Remove</button></div>`).join('');
  su.innerHTML = `<div class="bar"><h2>Set up</h2><button class="go" data-x="close">Done</button></div><p>Do this before the TV is plugged in, as answers show here. Everything you add stays in this browser on this computer and is never uploaded.</p><p id="err" role="status">${esc(msg)}</p>
<section><h3>Film stills and pictures</h3><p>Choose as many images as you like. Name each one with its answer.</p>${li('pic')}<input type="file" id="fpic" accept="image/*" multiple aria-label="Add pictures"></section>
<section id="tm"><h3>Film pictures from TMDB</h3>${key ? `<p>Get ten Christmas films picked for you, or add your own. Pictures are chosen with no words on.</p>
<div class="row left"><button class="go" data-x="picks" ${busy ? 'disabled' : ''}>Get film pictures</button><button data-x="nokey">Forget my key</button></div>
<div class="it"><input id="fq" placeholder="Add a film by name" aria-label="Film name"><button data-x="find" ${busy ? 'disabled' : ''}>Search</button></div>
${found.map(f => `<div class="it"><span>${esc(f.title)}${f.release_date ? ` (${esc(f.release_date.slice(0, 4))})` : ''}</span><button data-film="${f.id}">Add</button></div>`).join('')}
${media.filter(m => m.kind === 'film').map(m => `<div class="it film"><img src="${TMDB_IMG}w300${esc(m.opts[m.at])}" alt=""><input id="m${m.id}" data-m="${m.id}" value="${esc(m.name)}" aria-label="Answer"><button data-swap="${m.id}" ${m.opts.length < 2 ? 'disabled' : ''}>Another picture</button><button data-del="${m.id}">Remove</button></div>`).join('')}`
  : `<p>Paste your TMDB API key or read access token. It is saved only in this browser and sent only to TMDB.</p><div class="it"><input id="tk" type="password" autocomplete="off" aria-label="TMDB key"><button class="go" data-x="key">Save key</button></div>`}
<p><small>This product uses the TMDB API but is not endorsed or certified by <a href="https://www.themoviedb.org" target="_blank" rel="noopener">TMDB</a>.</small></p></section>
<section><h3>Music tracks</h3><p>Add MP3 or WAV files. Set the second where each clip should begin. They play in the order shown here.</p>${mine('mus').length > 1 ? '<div class="row left"><button data-x="match">Put in playlist order</button></div>' : ''}${li('mus')}<input type="file" id="fmus" accept="audio/*" multiple aria-label="Add music"></section>
<section><h3>Songs you play yourself</h3><p>One song per line, in the order you will play them. The quiz keeps time and score, and shows the title at the end.</p><textarea id="songs">${esc(P.songs)}</textarea></section>
<section><h3>Your own title clues</h3><p>One per line: the clue, an equals sign, then the answer.</p><textarea id="own" placeholder="House Solitary = Home Alone">${esc(P.own)}</textarea></section>
<section><h3>Host’s answer sheet</h3><p>Open <a href="answers.html" target="_blank" rel="noopener">answers.html</a> on your own phone or screen, not on the TV.</p></section>`; su.scrollTop = y;
}
function openSetup() { msg = ''; drawSetup(); su.showModal(); }
su.addEventListener('keydown', e => { if (e.key === 'Enter' && ['tk', 'fq'].includes(e.target.id)) { e.preventDefault(); su.querySelector(e.target.id === 'tk' ? '[data-x=key]' : '[data-x=find]').click(); } });
su.addEventListener('input', e => { const d = e.target.dataset, x = e.target.value, m = media.find(z => z.id == (d.m ?? d.s)); if (e.target.id === 'own') P.own = x; else if (e.target.id === 'songs') P.songs = x; else if (d.m) { m.name = x; put(m); } else if (d.s) { m.start = +x || 0; put(m); } savePrefs(); });
su.addEventListener('change', e => {
  const k = { fpic: 'pic', fmus: 'mus' }[e.target.id]; if (!k) return; const files = [...e.target.files]; let bad = [], left = files.length; msg = '';
  files.forEach((f, j) => { const src = URL.createObjectURL(f), el = k === 'pic' ? new Image() : new Audio(); let over = false;
    const done = ok => { if (over) return; over = true; if (ok) { const m = { id: Date.now() * 1000 + j, kind: k, name: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/^\d{1,2}\s*[.)]?\s+/, ''), start: 0, blob: f, src }; media.push(m); media.sort((a, b) => a.id - b.id); put(m); } else bad.push(f.name); if (!--left) { const r = k === 'mus' && ownSongs().length ? matchSongs() : null; say(bad.length ? `Could not open ${bad.join(', ')}. Try JPG or PNG for pictures and MP3 for music.` : r ? matchNote(r) : ''); } };
    el.onerror = () => done(false); if (k === 'pic') el.onload = () => done(true); else { el.preload = 'metadata'; el.onloadedmetadata = () => done(true); } el.src = src; });
});
su.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset.x, sw = media.find(m => m.id == b.dataset.swap);
  if (x === 'close') return su.close();
  if (x === 'key') { const k = $('#tk').value.trim().replace(/^Bearer\s+/i, ''); if (!k) return say('Paste your TMDB key first.'); key = k; return tmdbDo(async () => { try { await tmdb('configuration'); store.set('xq-tmdb', key); return 'Key saved. Now press Get film pictures.'; } catch (err) { key = ''; throw err; } }); }
  if (x === 'nokey') { key = ''; found = []; store.set('xq-tmdb', ''); return say('Key forgotten. Your pictures are still here.'); }
  if (x === 'match') return say(matchNote(matchSongs()));
  const mv = b.dataset.up || b.dataset.down; if (mv) { const ids = ordered('mus').map(m => m.id), i = ids.findIndex(z => z == mv), j = i + (b.dataset.up ? -1 : 1); [ids[i], ids[j]] = [ids[j], ids[i]]; setOrder(ids); return drawSetup(); }
  if (x === 'picks') return tmdbDo(getPicks);
  if (x === 'find') { const q = $('#fq').value.trim(); if (q) tmdbDo(async () => { found = ((await tmdb('search/movie', { query: q })).results || []).slice(0, 6); return found.length ? '' : `Nothing found for ${q}.`; }); return; }
  if (b.dataset.film) { const f = found.find(z => z.id == b.dataset.film); return tmdbDo(async () => { const ok = await addFilm(f.id, f.title); found = []; return ok ? `${f.title} added.` : `TMDB has no picture without words for ${f.title}.`; }); }
  if (sw) { sw.at = (sw.at + 1) % sw.opts.length; sw.src = TMDB_IMG + 'w1280' + sw.opts[sw.at]; put(sw); return drawSetup(); } if (b.dataset.del) { media = media.filter(m => m.id != b.dataset.del); tx('readwrite', s => s.delete(+b.dataset.del)); drawSetup(); } });
su.addEventListener('close', () => { if (G.view === 'game' && (G.phase === 'ready' || kind() !== 'buzz' && G.phase === 'open' && !Object.keys(G.ans).length)) { G.set = sets(G.game)[G.set] && G.i ? G.set : Object.keys(sets(G.game))[0]; load(Math.min(G.i, list().length - 1)); } else draw(); });

/* ---------- controls ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || b.closest('dialog')) return; const d = b.dataset;
  if (d.a) act[d.a]();
  else if (d.game) { G.game = d.game; G.view = 'intro'; G.set = Object.keys(sets(d.game))[0]; G.q++; update(); swoosh(); }
  else if (d.cycle) { const p = find(d.cycle), all = Object.keys(CAST), f = free(); for (let i = 1; p && i <= all.length; i++) { const a = all[(all.indexOf(p.av) + i) % all.length]; if (f.includes(a)) { p.av = a; break; } } hop = d.cycle; beep(780, .1); update(); }
  else if (d.set) { G.set = d.set; load(0); }
  else if (d.rm) { G.players = G.players.filter(p => p.pub !== d.rm); G.out = G.out.filter(x => x !== d.rm); delete G.ans[d.rm]; delete G.got[d.rm]; if (G.who === d.rm) { G.who = null; if (G.phase === 'buzzed') G.phase = 'done'; } update(); }
  else if (d.buzz) hostBuzz(d.buzz);
  else if (d.pt) { snap(); give(d.p, +d.pt, 'extra'); update(); }
  else if (d.mark) { snap(); if (G.got[d.mark]) { give(d.mark, -1); delete G.got[d.mark]; } else { give(d.mark, 1); G.got[d.mark] = 1; } update(); }
  else if (d.vote) { G.ans[d.p] = { n: 1, v: d.vote }; update(); }
  if (document.activeElement === b) b.blur();
});
document.addEventListener('input', e => { const y = e.target.dataset?.yr; if (y) { G.ans[y] = { n: 1, v: e.target.value.trim() }; save(); } });
document.addEventListener('change', e => { if (e.target.id === 'secs') { P.secs = +e.target.value; savePrefs(); e.target.blur(); } });
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (G.view === 'intro' && [' ', 'Enter', 'n'].includes(e.key)) { e.preventDefault(); return act.begin(); }
  if (G.view !== 'game') return;
  const k = e.key.toLowerCase(), buzz = kind() === 'buzz';
  if (buzz && /^[1-9]$/.test(k)) return G.players[k - 1] && hostBuzz(G.players[k - 1].pub);
  const a = G.phase === 'buzzed' ? { y: 'yes', x: 'no', escape: 'cancel' }[k]
    : { ' ': G.phase === 'done' ? 'next' : !buzz ? 'answer' : G.phase === 'ready' ? 'go' : 'toggle', r: G.phase === 'open' && 'answer', n: 'next', arrowright: 'next' }[k];
  if (a) { e.preventDefault(); act[a](); }
});

/* ---------- start ---------- */
async function connect() { const c = G.code; up = false; const n = await Net.join(c, 'tv', m => { if (c === G.code) hear(m); }, s => { if (c !== G.code) return; const was = up; up = s; if (s) push(); if (was !== s) draw(); }); if (c !== G.code) return n.close(); net = n; push(); }
if (G.view === 'game') { if (!GAMES[G.game]) G.view = 'home'; else { if (kind() === 'buzz' && G.phase !== 'done') { G.phase = 'ready'; G.who = null; } openAt = performance.now(); prepare(); } }
if (mine('mus').length && !P.sorted) { P.sorted = true; matchSongs(); }
G.players.forEach(p => dress(p)); save(); draw();
connect().catch(() => { $('#net').textContent = 'This browser cannot host. Try Chrome or Edge.'; });
let away = ''; setInterval(() => { push(); const now = G.players.map(here).join(); if (now !== away) { away = now; draw(); } }, 4000);
})();
