(async () => {
const $ = s => document.querySelector(s), MAX = 12, WAIT = 300;
const GAMES = {
  pic: { name: 'Sweet shop', type: 'sheet', one: 'Sweet', how: 'Name every sweet and chocolate on the screen. Take your time: we’ll mark them all together at the end.', about: 'Name the classic British sweets and chocolate. No rush: marked together at the end.' },
  mus: { name: 'Songs from the movies', type: 'buzz', one: 'Song', how: 'Buzz and name the song for 1 point. Then name a film it’s in for 1 more.', about: '1 point for the song, and 1 more if you can name a film it’s in.' },
  titles: { name: 'Lost in translation', type: 'write', one: 'Show', how: 'Classic British telly with every word swapped. Type the real show on your phone.', about: 'Classic British telly with every word swapped. Type the real show.' },
  wine: { name: 'Real wine or made up?', type: 'vote', one: 'Wine', how: 'Is it a wine you can really buy, or did we make it up? Vote on your phone.', about: 'Daft wine names. Vote: real, or made up?' },
  ads: { name: 'Finish the slogan', type: 'sheet', one: 'Slogan', how: 'Classic adverts with the end missing. Fill in as many as you can: we’ll mark them all together at the end.', about: 'Classic adverts with the end missing. Marked together at the end.' },
};
const OWN = 'Play your own music';

/* ---------- saved state. The TV decides everything; phones only ask ---------- */
const blank = () => ({ code: Net.newCode(), players: [], q: 1, view: 'lobby', game: null, set: '', i: 0, phase: 'open', who: null, out: [], ans: {}, got: {}, worth: 0, played: {}, best: null, sheets: {} });
let G = store.get('tq-tv2', null); if (!G?.code || !Array.isArray(G.players)) G = blank(); G.sheets ??= {};
let P = { own: '', songs: SONGS, order: [], ...store.get('tq-prefs', {}) };
const save = () => store.set('tq-tv2', G), savePrefs = () => store.set('tq-prefs', P);
let net = null, up = false, v = 0, undo = [], openAt = 0, buzzes = [], picking = null;
/* things that only live while a question is on screen */
let run = false, secs = 0, note = 0, notes = null, zoom = -1, au = null, raf = 0, last = 0, timer = 0;

/* ---------- pictures and music kept in this browser ---------- */
let media = [], DB = null;
const tx = (mode, f) => { if (DB) try { const t = DB.transaction('m', mode); f(t.objectStore('m')); t.onerror = t.onabort = () => say('This browser could not save that file, so it will be gone after a refresh.'); } catch { /* memory only */ } };
await new Promise(done => { setTimeout(done, 2500); try { const q = indexedDB.open('tq-media', 1); q.onupgradeneeded = () => q.result.createObjectStore('m', { keyPath: 'id' }); q.onerror = done;
  q.onsuccess = () => { DB = q.result; tx('readonly', s => { s.getAll().onsuccess = e => { media = e.target.result.map(x => ({ ...x, src: URL.createObjectURL(x.blob) })); done(); }; }); }; } catch { done(); } });
const put = m => tx('readwrite', s => s.put({ id: m.id, kind: m.kind, name: m.name, start: m.start, blob: m.blob }));
const ordered = k => { const at = m => { const i = P.order.indexOf(m.id); return i < 0 ? 1e9 : i; }; return media.filter(x => x.kind === k).sort((a, b) => at(a) - at(b) || a.id - b.id); };
const mine = k => ordered(k).map(m => ({ a: m.name, src: m.src, start: m.start, id: m.id }));

/* ---------- questions ---------- */
const pair = ([c, a]) => ({ c, a });
const songList = () => P.songs.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const [s, f = ''] = x.split(/\s*=\s*/), [t, a = ''] = s.split(/\s+[–-]\s+/); return { a: s, t, by: a, films: f.split(/\s+\/\s+/).map(z => z.trim()).filter(Boolean) }; });
const ownSongs = () => songList().map(x => ({ a: x.a, films: x.films, ext: true }));
const ownClues = () => P.own.split('\n').map(l => l.split('=').map(x => x.trim())).filter(x => x[0] && x[1]).map(pair);
function sets(g) {
  if (g === 'pic') return { ...(mine('pic').length ? { 'Your pictures': mine('pic') } : {}), ...Object.fromEntries(Object.entries(PHOTOS).map(([k, l]) => [k, l.map(([a, f]) => ({ a, src: photoUrl(f) }))])), 'Cryptic sweets': SWEETS.map(pair) };
  if (g === 'mus') return { ...(mine('mus').length ? { 'Your tracks': tracks() } : {}), ...(ownSongs().length ? { [OWN]: ownSongs() } : {}) };
  if (g === 'wine') return { Wines: WINES.map(([c, a, why]) => ({ c, a, why })) };
  if (g === 'ads') return Object.fromEntries(Object.entries(SLOGANS).map(([k, l]) => [k, l.map(pair)]));
  return { ...(ownClues().length ? { 'Your clues': ownClues() } : {}), ...Object.fromEntries(Object.entries(SETS).map(([k, l]) => [k, l.map(pair)])) };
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
const either = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' or ' + l.at(-1);
const snap = () => { undo.push(JSON.stringify([G.players.map(p => [p.pub, p.score, p.by]), G.got, G.q])); if (undo.length > 40) undo.shift(); };
function give(pub, d, key = G.view === 'game' ? G.game : 'extra') { const p = find(pub); if (!p) return; d = Math.max(-p.score, d); p.score += d; (p.by ??= {})[key] = (p.by[key] || 0) + d; }
const free = () => Object.keys(CAST).filter(a => !G.players.some(p => p.av === a));
function dress(p, want) { const f = free(); if (CAST[want] && (f.includes(want) || p.av === want)) p.av = want; else if (!CAST[p.av]) p.av = f[Math.random() * f.length | 0] || 'sprout'; }
function unique(n) { n = String(n || 'Player').trim().slice(0, 20) || 'Player'; let k = n, i = 2; while (G.players.some(p => p.name.toLowerCase() === k.toLowerCase())) k = `${n} ${i++}`; return k; }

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
const ALSO = { "Some Mothers Do 'Ave 'Em": ['Some Mothers Do Have Them'], 'Absolutely Fabulous': ['Ab Fab'], 'Last of the Summer Wine': ['Last of the Summer Wines'], 'Are You Being Served?': ['Are You Being Served'], 'The Generation Game': ['Bruce Forsyth and the Generation Game'], 'Coronation Street': ['Corrie'], 'Only Fools and Horses': ['Only Fools'],
  'Jelly babies': ['Jelly baby'], 'Mint humbugs': ['Humbugs'], 'Liquorice allsorts': ['Allsorts', 'Licorice allsorts'], 'Toffee apples': ['Candy apples'], 'Sherbet lemons': ['Lemon sherbets', 'Sherbert lemons'], 'Cinder toffee (or honeycomb)': ['Honeycomb', 'Honeycomb toffee'], 'Barley sugar': ['Barley sugar sweets', 'Barley sweets'],
  'Have a Kit Kat': ['Kit Kat'], 'On the tin': ['Tin', 'What it says on the tin', 'It says on the tin'], Specsavers: ['Spec savers'], 'Milk Tray': ['Cadburys Milk Tray'], 'Carling Black Label': ['Carling', 'Black Label'], 'Tango’d': ['Tangoed', 'Tango', 'Tangod'], 'Work, rest and play': ['Work rest play'],
  'An egg': ['Egg'], Good: ['Good KFC'], 'Fairy Liquid': ['Fairy', 'Fairy washing up liquid'], 'Can get': ['Get'], 'Cannot reach': ['Cant reach', 'Dont reach', 'Do not reach', 'Couldnt reach'], 'In your tank': ['Tank'], 'Fruit and Nut case': ['Fruit nut case', 'Fruit and nutcase'], 'The hole': ['Hole', 'Hole in the middle'], 'Durch Technik': ['Technik'], 'Without ruining your appetite': ['Without spoiling your appetite', 'Ruining your appetite'],
  Crunchie: ['Crunchy'], Yorkie: ['Yorky'], Wispa: ['Whisper'], 'Walnut Whip': ['Walnut whirl'], "Fry's Turkish Delight": ['Turkish Delight'], "Tunnock's Caramel Wafer": ['Caramel wafer', 'Tunnocks', 'Tunnocks wafer'] };
function right(given, answer) {
  const g = plain(given); if (!g) return false;
  const ways = [answer, answer.replace(/\(.*?\)/g, ''), ...(answer.match(/\((.*?)\)/g) || []), answer.split(' – ')[0], ...(ALSO[answer] || [])].map(plain).filter(Boolean);
  /* "Cadbury's Flake" and "Mars bar" count too */
  const said = [g, g.replace(/^(cadburys?|nestles?|rowntrees|maynards|bassetts)(?=.)/, ''), g.replace(/(?<=.{3})(bars?|sweets?)$/, '')];
  return ways.some(w => said.some(g => distance(g, w) <= (w.length < 4 ? 0 : Math.max(1, Math.floor(w.length / 6)))));
}

/* ---------- music tracks in the same order as the song list ---------- */
const setOrder = ids => { const own = new Set(ids); P.order = [...P.order.filter(x => !own.has(x)), ...ids]; savePrefs(); };
function pairUp() {
  const songs = songList(), all = ordered('mus'), pairs = [];
  all.forEach(m => songs.forEach(({ t, by }, i) => {
    const n = plain(m.name), title = plain(t), words = t.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2), hits = words.filter(w => n.includes(plain(w) || w)).length / (words.length || 1);
    const score = (n.includes(title) ? 10 + title.length / 100 : distance(n, title) <= 2 ? 9 : n.length > 4 && title.includes(n) ? 6 : hits * 5) + (by && n.includes(plain(by)) ? 3 : 0);
    if (score >= 4) pairs.push({ m, i, score });
  }));
  const spot = new Map(), used = new Set(); pairs.sort((a, b) => b.score - a.score).forEach(({ m, i }) => { if (!spot.has(m) && !used.has(i)) { spot.set(m, i); used.add(i); } });
  return { songs, all, spot, used };
}
/* the TV shows the tidy title and the films from the song list, not the file name */
const tracks = () => { const { songs, all, spot } = pairUp(); return all.map(m => { const x = songs[spot.get(m)]; return { a: x ? x.a : m.name, films: x ? x.films : [], src: m.src, start: m.start, id: m.id }; }); };
function matchSongs() {
  const { songs, all, spot, used } = pairUp();
  setOrder([...all].sort((a, b) => (spot.get(a) ?? 1e6) - (spot.get(b) ?? 1e6)).map(m => m.id));
  return { lost: all.filter(m => !spot.has(m)).map(m => m.name), missing: songs.filter((_, i) => !used.has(i)).map(x => x.t), count: all.length };
}
const matchNote = r => [r.lost.length ? `Not on the song list, so they have no film and go at the end: ${and(r.lost)}.` : '', r.missing.length ? `No track found for: ${and(r.missing)}.` : ''].filter(Boolean).join(' ') || `All ${r.count} tracks match the song list and are in order.`;

/* ---------- talking to the phones ---------- */
function screen() {
  if (G.view === 'final') return { k: 'final' };
  if (G.view === 'intro') return { k: 'wait', th: G.game, t: GAMES[G.game].name, h: GAMES[G.game].how };
  if (G.view === 'lobby') return { k: 'lobby' };
  if (G.view !== 'game') return { k: 'wait', t: 'Get ready', h: 'The host is choosing a game' };
  const it = item(), k = kind(), done = G.phase === 'done';
  if (k === 'sheet') return G.phase === 'open' ? { k, th: G.game, phase: 'open', sid: sheet().id, n: list().length, cl: list().map(x => x.c || ''), one: GAMES[G.game].one } : { k: 'marked', th: G.game, phase: G.phase, i: G.i, h: `${GAMES[G.game].one} ${G.i + 1} of ${list().length}`, a: done ? it.a : '' };
  return { k, th: G.game, phase: G.phase, song: G.phase === 'bonus' ? it.a : '', f: done && it.films?.length ? either(it.films) : '', h: `${GAMES[G.game].name}, ${G.i + 1} of ${list().length}`, c: k === 'write' || k === 'vote' ? it.c : '', a: done ? it.a : '' };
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
/* the parts that change many times a second */
function live() {
  const w = $('#worth'); if (w) { const t = pts(G.phase === 'open' && !buzzes.length ? worth() : G.worth) + (G.game === 'mus' ? ` · ${Math.floor(secs)}s` : ''); if (w.textContent !== t) w.textContent = t; }
}

/* ---------- moving through a game ---------- */
/* ---------- answer sheets: everything on screen at once, marked together afterwards ---------- */
const sheet = () => G.sheets[G.set] ??= { id: Net.randomId().slice(0, 8), ans: {}, marks: {}, told: {} };
const answersFor = i => Object.fromEntries(Object.entries(sheet().ans).map(([p, a]) => [p, { n: a.n, v: a.v[i] || '' }]));
const filled = p => (sheet().ans[p.pub]?.v || []).filter(Boolean).length;
const keep = () => { if (G.view === 'game' && kind() === 'sheet' && G.phase === 'done') sheet().marks[G.i] = G.got; };
function openSheet() {
  halt(); clearPick(); zoom = -1; list(); const told = sheet().told, n = list().length;
  if (Object.keys(told).length) { let i = 0; while (told[i] && i < n - 1) i++; return markAt(i); }
  Object.assign(G, { i: 0, q: G.q + 1, who: null, out: [], ans: {}, got: {}, phase: 'open' }); update();
}
function markAt(i) { const sh = sheet(); zoom = -1; Object.assign(G, { i, q: G.q + 1, who: null, out: [], ans: answersFor(i), got: sh.marks[i] || {}, phase: sh.told[i] ? 'done' : 'mark' }); update(); }

function load(i) {
  if (kind() === 'sheet') return openSheet();
  halt(); clearPick(); secs = note = 0; au = notes = null;
  Object.assign(G, { i, q: G.q + 1, who: null, out: [], ans: {}, got: {}, worth: 0, el: null, phase: kind() === 'buzz' ? 'ready' : 'open' });
  openAt = performance.now(); prepare(); update();
}
function prepare() {
  const it = item();
  if (G.game === 'mus') { if (it.src) { au = new Audio(it.src); au.currentTime = it.start || 0; const a = au; a.onended = () => { if (au === a) { halt(); draw(); } }; } else if (it.n) notes = parse(it.n); }
}
function showAnswer() {
  const k = kind(), it = item(); halt(); clearPick(); G.phase = 'done'; G.got = {};
  if (k === 'buzz') G.who = null;
  else {
    snap();
    if (k === 'write' || k === 'sheet') G.players.forEach(p => { if (right(G.ans[p.pub]?.v || '', it.a)) G.got[p.pub] = 1; });
    if (k === 'vote') G.players.forEach(p => { if (G.ans[p.pub]?.v === it.a) G.got[p.pub] = 1; });
    if (k === 'year') { const d = G.players.map(p => { const y = G.ans[p.pub]?.v; return /^\d{4}$/.test(y || '') ? Math.abs(y - it.a) : Infinity; }), m = Math.min(...d); if (m < Infinity) d.forEach((x, i) => { if (x === m) G.got[G.players[i].pub] = m ? 2 : 3; }); }
    for (const [pub, n] of Object.entries(G.got)) give(pub, n);
    if (k === 'sheet') { sheet().told[G.i] = 1; keep(); }
    if (Object.keys(G.got).length) chime(true);
  }
  update();
}
const act = {
  begin() { G.view = 'game'; load(0); },
  music() { P.tunes = P.tunes === false; savePrefs(); lobbyMusic(); draw(); },
  lobby() { halt(); if (['buzzed', 'bonus'].includes(G.phase)) G.phase = 'done'; G.view = 'lobby'; update(); },
  home() { halt(); clearPick(); G.view = 'home'; G.q++; update(); },
  setup() { halt(); openSetup(); },
  go() { run = false; openBuzz(); },
  toggle() { if (run) halt(); else start(); draw(); },
  answer: showAnswer,
  yes() { snap(); const n = G.worth, p = find(G.who); give(G.who, n); G.got = { [G.who]: n }; G.phase = item().films?.length ? 'bonus' : 'done'; if (p && G.el != null && (!G.best || G.el < G.best.el)) G.best = { el: G.el, name: p.name }; chime(true); update(); },
  film() { snap(); give(G.who, 1); G.got[G.who] += 1; G.phase = 'done'; chime(true); update(); },
  nofilm() { G.phase = 'done'; chime(false); update(); },
  no() { G.out.push(G.who); chime(false); if (G.players.every(p => G.out.includes(p.pub))) return showAnswer(); openBuzz(!item().ext); },
  cancel() { openBuzz(false); },
  mark() { const slow = G.players.filter(p => !p.manual && filled(p) < list().length).map(p => esc(p.name)); ask('Everyone finished?', `<p>${slow.length ? `Still some gaps: ${and(slow)}. ` : ''}Phones lock, then you go through the answers together.</p>`, 'Start marking', () => { zoom = -1; markAt(0); swoosh(); }); },
  small() { zoom = -1; draw(); },
  bigger() { zoom = (zoom + 1) % list().length; draw(); },
  before() { zoom = (zoom < 1 ? list().length : zoom) - 1; draw(); },
  next() { const sh = kind() === 'sheet'; if (G.i + 1 < list().length) return sh ? markAt(G.i + 1) : load(G.i + 1); if (sh) delete G.sheets[G.set]; halt(); G.played[G.game] = 1; G.view = 'board'; G.q++; update(); swoosh(); },
  prev() { if (kind() === 'sheet') return G.i ? markAt(G.i - 1) : Object.keys(sheet().told).length || openSheet(); if (G.i) load(G.i - 1); },
  shuffle() { const ids = list().map(m => m.id), set = new Set(ids); for (let i = ids.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[ids[i], ids[j]] = [ids[j], ids[i]]; } P.order = [...P.order.filter(x => !set.has(x)), ...ids]; savePrefs(); load(0); say2('Shuffled'); },
  finish() { ask('Finish the quiz?', '<p>This shows the final leaderboard on the TV and everyone’s place on their phone. You can still go back.</p>', 'Show the leaderboard', () => { halt(); G.view = 'final'; G.q++; shown = ''; update(); drums(); }); },
  undo() { const u = undo.pop(); if (u) { const [who, got, q] = JSON.parse(u); who.forEach(([pub, s, by]) => { const p = find(pub); if (p) { p.score = s; p.by = by; } }); if (q === G.q) { G.got = got; keep(); } update(); } },
  add() { ask('Add someone without a phone', '<label>Name <input id="nm" maxlength="20" required></label>', 'Add', () => { const n = $('#nm').value; if (G.players.length < MAX && n.trim()) { const p = { pub: Net.randomId().slice(0, 10), id: Net.randomId(), name: unique(n), score: 0, by: {}, manual: true }; dress(p); G.players.push(p); hop = p.pub; } update(); }); },
  again() { ask('Play again with the same people?', '<p>Everyone stays in the room and all scores go back to 0.</p>', 'Reset and play', () => { G.players.forEach(p => { p.score = 0; p.by = {}; }); undo = []; G.played = {}; G.best = null; G.sheets = {}; G.view = 'home'; G.q++; update(); }); },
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
  hop = ''; live(); foot(); lobbyMusic();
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
<div class="who"><h2>${n ? `${n} ${n > 1 ? 'players' : 'player'} in!` : 'Who’s at the party?'}</h2><ul class="crowd">${G.players.map((p, i) => `<li class="${here(p) ? '' : 'off'} ${hop === p.pub ? 'hop' : ''}" style="--i:${i}"><button class="pic" data-cycle="${p.pub}" aria-label="Change ${esc(p.name)}'s character">${face(p.av)}</button><span>${esc(p.name)}</span>${here(p) ? '' : '<small>away</small>'}<button class="x" data-rm="${p.pub}" aria-label="Remove ${esc(p.name)}">✕</button></li>`).join('') || Object.keys(CAST).slice(0, 5).map((a, i) => `<li class="ghost" style="--i:${i}">${face(a)}</li>`).join('')}</ul>
<div class="row">${btn('add', 'Add someone without a phone', '', '', n >= MAX)}${btn('music', P.tunes === false ? 'Music is off' : 'Music is on', '', 'dim')}${btn('fresh', 'New quiz', '', 'dim')}${btn('home', 'Choose a game', '', 'go', !n)}</div></div></div>${SNOW}${HILLS}`;
}
const SNOW = `<div class="flakes" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => `<i style="left:${i * 37 % 100}%;--s:${6 + i * 7 % 11}px;animation-delay:-${i * 53 % 140 / 10}s;animation-duration:${9 + i % 7}s"></i>`).join('')}</div>`;
const HILLS = '<div class="ball" aria-hidden="true">' + `<svg ${_svg(CAST.disco[1])}` + '</div><svg class="hills" viewBox="0 0 1600 260" preserveAspectRatio="none" aria-hidden="true"><g fill="#ffd166" opacity=".16"><path d="M800 260L-600 -40L-510 -40Z"/><path d="M800 260L-420 -40L-330 -40Z"/><path d="M800 260L-240 -40L-150 -40Z"/><path d="M800 260L-60 -40L30 -40Z"/><path d="M800 260L120 -40L210 -40Z"/><path d="M800 260L300 -40L390 -40Z"/><path d="M800 260L480 -40L570 -40Z"/><path d="M800 260L660 -40L750 -40Z"/><path d="M800 260L840 -40L930 -40Z"/><path d="M800 260L1020 -40L1110 -40Z"/><path d="M800 260L1200 -40L1290 -40Z"/><path d="M800 260L1380 -40L1470 -40Z"/><path d="M800 260L1560 -40L1650 -40Z"/><path d="M800 260L1740 -40L1830 -40Z"/><path d="M800 260L1920 -40L2010 -40Z"/><path d="M800 260L2100 -40L2190 -40Z"/></g><path d="M0 260Q800 120 1600 260Z" fill="#ffd166"/><path d="M0 262Q800 150 1600 262Z" fill="#430722"/></svg>';

function vIntro() {
  const g = GAMES[G.game];
  return `<div class="intro"><div class="medal">${PICS[G.game]}</div><h2>${g.name.split(' ').map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join(' ')}</h2><p>${esc(g.how)}</p><div class="row">${btn('home', 'Back', '', 'dim')}${btn('begin', 'Let’s play', 'Space')}</div></div>`;
}
function vHome() {
  const pics = PICS;
  return `<div class="doors">${Object.entries(GAMES).map(([g, x]) => `<button class="door" data-game="${g}"><span class="art">${pics[g]}</span><span class="txt"><h2>${x.name}${G.played[g] ? ' <small>Played</small>' : ''}</h2><p>${x.about}</p></span></button>`).join('')}</div><div class="row">${btn('finish', 'Finish the quiz')}</div>`;
}
function vGame() {
  const it = item(), l = list(), g = GAMES[G.game], k = g.type, ph = G.phase, S = Object.keys(sets(G.game)), w = find(G.who)?.name;
  const first = G.i === 0 && (ph === 'ready' || k !== 'buzz' && ph === 'open');
  const head = `<div class="bar"><h2>${g.one} ${G.i + 1} of ${l.length}</h2>${S.length > 1 ? `<div class="sets">${S.map(n => `<button class="dim" data-set="${esc(n)}" aria-pressed="${n === G.set}">${esc(n)}</button>`).join('')}</div>` : ''}${first && l[0].id && l.length > 1 ? btn('shuffle', 'Shuffle order', '', '') : ''}</div>`;
  const nextL = G.i + 1 === l.length ? 'Finish round' : 'Next', back = btn('prev', k === 'sheet' && !G.i ? 'Back to answering' : 'Back', '', 'dim', !G.i && (k !== 'sheet' || !!Object.keys(sheet().told).length));
  if (k === 'sheet' && ph === 'open') {
    const show = (x, i) => x.src ? `<img src="${esc(x.src)}" alt="Number ${i + 1}">` : `<p>${esc(x.c)}</p>`, big = l[zoom];
    return `${head.replace(/<h2>.*?<\/h2>/, `<h2>${G.game === 'pic' ? 'Name' : 'Finish'} all ${l.length}</h2>`)}${big ? `<div class="stage photo ${big.src ? 'white' : ''}">${big.src ? show(big, zoom) : `<p class="clue">${esc(big.c)}</p>`}<b class="num">${zoom + 1}</b></div>` : `<div class="grid" style="--n:${l.length > 12 ? 5 : l.length > 6 ? 4 : 3}">${l.map((x, i) => `<button class="cell ${x.src ? '' : 'words'}" data-zoom="${i}" aria-label="Show number ${i + 1} bigger">${show(x, i)}<b class="num">${i + 1}</b></button>`).join('')}</div>`}
<div class="row">${big ? btn('before', 'Previous', '←', '') + btn('small', 'Show them all', 'Esc', 'dim') + btn('bigger', 'Next', '→', '') : '<span class="tip">Click one to make it bigger</span>'}${btn('mark', 'Mark the answers')}</div>`;
  }
  if (k === 'buzz') {
    const ready = ph === 'ready';
    const stage = ready ? `<p>${it.ext ? 'Start the song, then press Space' : 'Ears at the ready'}</p>` : `<div class="bells ${(it.src || it.ext) && run ? 'all' : ''}">${[0, 1, 2, 3, 4, 5, 6, 7].map(bell).join('')}</div>`;
    return `${head}<div class="stage">${stage}${ph === 'open' || ph === 'buzzed' ? '<span class="worth" id="worth"></span>' : ''}</div>
${ph === 'done' ? `<div class="cap">${w ? face(find(G.who).av) : ''}<span>${esc(it.a)}${w ? ` – ${pts(G.got[G.who] || 0)} to ${esc(w)}!` : ''}${it.films?.length ? `<small>As heard in ${esc(either(it.films))}</small>` : ''}</span></div>` : ph === 'bonus' ? `<div class="cap green">${face(find(G.who)?.av)}<span>${esc(it.a)}<small>1 point! Now, which film is it from, ${esc(w || '')}?</small></span></div>` : ph === 'buzzed' ? `<div class="cap green">${face(find(G.who)?.av)}${esc(w || '')}!</div>` : ''}
<div class="row">${ph === 'bonus' ? btn('film', 'Right film', 'Y', 'yes') + btn('nofilm', 'Wrong film', 'X', 'dim') : ph === 'buzzed' ? btn('yes', 'Right', 'Y', 'yes') + btn('no', 'Wrong', 'X', 'dim') + btn('cancel', 'Not them', 'Esc', '')
  : back + (ready ? btn('go', 'Start', 'Space') : ph === 'open' ? btn('toggle', run ? 'Pause' : 'Carry on', 'Space') : '') + (ph === 'open' ? btn('answer', 'Show answer', 'R', '') : '') + btn('next', nextL, 'N', ph === 'done' ? 'go' : '')}</div>
${ph === 'open' && it.ext ? `<p class="tip">${run ? 'Someone buzzed? Pause the song, then mark it here.' : 'Play the song again, then press Space.'}</p>` : ''}`;
  }
  const done = ph === 'done', got = Object.keys(G.got).map(p => find(p)?.name).filter(Boolean);
  const stage = k === 'year' ? `<dl class="facts">${[['In the news', it.news], ['UK Christmas number one', it.song], ['At the cinema', it.film]].map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : it.src ? `<img src="${esc(it.src)}" alt="">` : `<p class="clue ${it.c.length > 44 ? 'long' : ''}">${esc(it.c)}</p>`;
  const cap = k === 'vote' ? `${it.a === 'Real' ? 'Real!' : 'Made up!'} ${it.why}` : k === 'year' ? `${it.a}${got.length ? ` – ${and(got)} ${Object.values(G.got)[0] === 3 ? (got.length > 1 ? 'are' : 'is') + ' spot on!' : (got.length > 1 ? 'were' : 'was') + ' closest!'}` : ''}` : it.a;
  const chip = p => {
    const a = G.ans[p.pub]?.v;
    if (done) return `<div class="${G.got[p.pub] ? 'ok' : ''}">${face(p.av)}<span>${esc(p.name)}</span><em>${a ? esc(a) : p.manual ? 'On paper' : 'No answer'}</em>${k === 'write' || k === 'sheet' ? `<button data-mark="${p.pub}">${G.got[p.pub] ? 'Mark wrong' : 'Mark right'}</button>` : G.got[p.pub] ? `<b>+${G.got[p.pub]}</b>` : ''}</div>`;
    if (p.manual && k === 'vote') return `<div>${face(p.av)}<span>${esc(p.name)}</span>${['Real', 'Made up'].map(x => `<button data-vote="${x}" data-p="${p.pub}" aria-pressed="${a === x}">${x}</button>`).join('')}</div>`;
    if (p.manual && k === 'year') return `<div>${face(p.av)}<span>${esc(p.name)}</span><input id="yr${p.pub}" data-yr="${p.pub}" inputmode="numeric" maxlength="4" placeholder="Year" value="${esc(a || '')}" aria-label="${esc(p.name)}'s guess"></div>`;
    return `<div class="${a ? 'in' : ''}">${face(p.av)}<span>${esc(p.name)}</span><em>${a ? 'Answered' : p.manual ? 'Mark after the answer' : 'Thinking…'}</em></div>`;
  };
  return `${head}<div class="stage low ${it.src ? 'photo white' : ''}">${stage}${k === 'sheet' ? `<b class="num">${G.i + 1}</b>` : ''}</div>${done ? `<div class="cap">${esc(cap)}</div>` : ''}${k === 'sheet' && !done ? '' : `<div class="vote">${G.players.map(chip).join('')}</div>`}
<div class="row">${back}${done ? btn('next', nextL, 'Space') : btn('answer', 'Show answer', 'Space') + btn('next', nextL, 'N', '')}</div>`;
}
const breakdown = p => Object.entries(p.by || {}).filter(([, n]) => n).map(([g, n]) => `${GAMES[g]?.name || 'Host’s points'} ${n}`).join(' · ');
function vBoard(final) {
  const r = ranked(), top = r[0]?.score || 0, w = r.filter(p => p.score === top).map(p => p.name);
  const title = !top ? 'No points yet' : final ? (w.length > 1 ? `${and(w)} share the crown!` : `${w[0]} wins the quiz!`) : `After ${GAMES[G.game]?.name || 'that round'}`;
  return `<div class="bar"><h2 class="${final ? 'big' : ''}" style="--d:${final ? r.length * .8 + .3 : 0}s">${esc(title)}</h2></div>
<ol class="board ${final ? 'final' : ''}">${r.map((p, i) => `<li class="${top && p.score === top ? 'top' : ''}" style="--d:${(r.length - 1 - i) * (final ? .8 : .12) + (final ? .3 : 0)}s"><b>${ordinal(place(p))}</b>${face(p.av)}<span>${esc(p.name)}<small>${esc(breakdown(p))}</small></span><i style="width:${top ? p.score / top * 100 : 0}%"></i><output>${p.score}</output></li>`).join('')}</ol>
${final && G.best ? `<p class="tip">Fastest correct buzz: ${esc(G.best.name)}, ${(G.best.el / 1000).toFixed(1)} seconds</p>` : ''}
<div class="row">${final ? btn('home', 'Back to the games', '', 'dim') + btn('again', 'Play again', '', '') + btn('picture', 'Save as a picture') : btn('home', 'Choose a game') + btn('finish', 'Finish the quiz', '', '')}</div>${final && top ? `<div class="snow" style="--d:${r.length * .8 + .3}s" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${i * 37 % 100}%;animation-delay:${r.length * .8 + .3 + (i * 53 % 60) / 10}s;animation-duration:${5 + i % 5}s;background:${['#ffd166', '#ffd7e4', '#fffaf3', '#ff8fb5'][i % 4]}"></i>`).join('')}</div>` : ''}`;
}
async function savePicture() {
  const r = ranked(), W = 1200, H = 250 + r.length * 104 + 60, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const fit = (t, w) => { while (x.measureText(t).width > w && t.length > 2) t = t.slice(0, -2) + '…'; return t; };
  const faces = await Promise.all(r.map(p => new Promise(ok => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => ok(null); m.src = faceUrl(p.av); })));
  x.fillStyle = '#6d0f3a'; x.fillRect(0, 0, W, H); x.fillStyle = '#fffaf3'; x.textAlign = 'center'; x.font = '72px Limelight, Georgia, serif'; x.fillText('Quiz Night at Tiffany’s', W / 2, 110);
  x.font = '600 32px Outfit, sans-serif'; x.fillStyle = '#ffd7e4'; x.fillText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 170);
  r.forEach((p, i) => { const y = 220 + i * 104; x.fillStyle = p.score && place(p) === 1 ? '#ffd166' : '#fffaf3'; x.beginPath(); x.roundRect(80, y, W - 160, 88, 22); x.fill(); x.fillStyle = '#6d0f3a'; x.textAlign = 'left'; x.font = '44px Limelight, Georgia, serif'; x.fillText(ordinal(place(p)), 110, y + 60); x.fillStyle = '#24040f'; x.font = '600 42px Outfit, sans-serif'; if (faces[i]) x.drawImage(faces[i], 232, y + 2, 84, 84); x.fillText(fit(p.name, 560), 336, y + 58); x.textAlign = 'right'; x.font = '50px Limelight, Georgia, serif'; x.fillText(p.score, W - 115, y + 62); });
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Quiz Night leaderboard.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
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

/* ---------- set up ---------- */
const su = $('#setup'); let msg = ''; const say = t => { msg = t; if (su.open) drawSetup(); };
function drawSetup() {
  const y = su.scrollTop, li = k => ordered(k).map((m, i, all) => `<div class="it">${k === 'pic' ? `<img src="${m.src}" alt="">` : `<b class="no">${i + 1}</b>`}<input id="m${m.id}" data-m="${m.id}" value="${esc(m.name)}" aria-label="Answer">${k === 'mus' ? `<input class="s" id="s${m.id}" data-s="${m.id}" type="number" min="0" value="${m.start || 0}" aria-label="Start at, in seconds"> sec <button data-up="${m.id}" aria-label="Move ${esc(m.name)} up" ${i ? '' : 'disabled'}>↑</button><button data-down="${m.id}" aria-label="Move ${esc(m.name)} down" ${i + 1 < all.length ? '' : 'disabled'}>↓</button>` : ''}<button data-del="${m.id}">Remove</button></div>`).join('');
  su.innerHTML = `<div class="bar"><h2>Set up</h2><button class="go" data-x="close">Done</button></div><p>Do this before the TV is plugged in, as answers show here. Everything you add stays in this browser on this computer and is never uploaded.</p><p id="err" role="status">${esc(msg)}</p>
<section><h3>Your own sweet pictures</h3><p>Optional: the quiz already has 26 photos. Name each one with its answer.</p>${li('pic')}<input type="file" id="fpic" accept="image/*" multiple aria-label="Add pictures"></section>
<section><h3>Music tracks</h3><p>Add MP3 or WAV files. Set the second where each clip should begin. They play in the order shown here.</p>${mine('mus').length > 1 ? '<div class="row left"><button data-x="match">Match the song list</button></div>' : ''}${li('mus')}<input type="file" id="fmus" accept="audio/*" multiple aria-label="Add music"></section>
<section><h3>Song list and films</h3><p>One per line, in playing order: song – artist = film. Put a slash between films if there is more than one. Your music tracks use this list too, for their titles and films.</p><textarea id="songs">${esc(P.songs)}</textarea></section>
<section><h3>Your own title clues</h3><p>One per line: the clue, an equals sign, then the answer.</p><textarea id="own" placeholder="Just Jokers and Ponies = Only Fools and Horses">${esc(P.own)}</textarea></section>
<section><h3>Host’s answer sheet</h3><p>Open <a href="answers.html" target="_blank" rel="noopener">answers.html</a> on your own phone or screen, not on the TV.</p></section>`; su.scrollTop = y;
}
function openSetup() { msg = ''; drawSetup(); su.showModal(); }
su.addEventListener('input', e => { const d = e.target.dataset, x = e.target.value, m = media.find(z => z.id == (d.m ?? d.s)); if (e.target.id === 'own') P.own = x; else if (e.target.id === 'songs') P.songs = x; else if (d.m) { m.name = x; put(m); } else if (d.s) { m.start = +x || 0; put(m); } savePrefs(); });
su.addEventListener('change', e => {
  const k = { fpic: 'pic', fmus: 'mus' }[e.target.id]; if (!k) return; const files = [...e.target.files]; let bad = [], left = files.length; msg = '';
  files.forEach((f, j) => { const src = URL.createObjectURL(f), el = k === 'pic' ? new Image() : new Audio(); let over = false;
    const done = ok => { if (over) return; over = true; if (ok) { const m = { id: Date.now() * 1000 + j, kind: k, name: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/^\d{1,2}\s*[.)]?\s+/, ''), start: 0, blob: f, src }; media.push(m); media.sort((a, b) => a.id - b.id); put(m); } else bad.push(f.name); if (!--left) { const r = k === 'mus' && ownSongs().length ? matchSongs() : null; say(bad.length ? `Could not open ${bad.join(', ')}. Try JPG or PNG for pictures and MP3 for music.` : r ? matchNote(r) : ''); } };
    el.onerror = () => done(false); if (k === 'pic') el.onload = () => done(true); else { el.preload = 'metadata'; el.onloadedmetadata = () => done(true); } el.src = src; });
});
su.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset.x, sw = null;
  if (x === 'close') return su.close();
  if (x === 'match') return say(matchNote(matchSongs()));
  const mv = b.dataset.up || b.dataset.down; if (mv) { const ids = ordered('mus').map(m => m.id), i = ids.findIndex(z => z == mv), j = i + (b.dataset.up ? -1 : 1); [ids[i], ids[j]] = [ids[j], ids[i]]; setOrder(ids); return drawSetup(); }
  if (b.dataset.del) { media = media.filter(m => m.id != b.dataset.del); tx('readwrite', s => s.delete(+b.dataset.del)); drawSetup(); } });
su.addEventListener('close', () => { if (G.view === 'game' && kind() !== 'sheet' && (G.phase === 'ready' || kind() !== 'buzz' && G.phase === 'open' && !Object.keys(G.ans).length)) { G.set = sets(G.game)[G.set] && G.i ? G.set : Object.keys(sets(G.game))[0]; load(Math.min(G.i, list().length - 1)); } else draw(); });

/* ---------- controls ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || b.closest('dialog')) return; const d = b.dataset;
  if (d.a) act[d.a]();
  else if (d.game) { G.game = d.game; G.view = 'intro'; if (d.game === 'pic') Object.values(PHOTOS).flat().forEach(([, f]) => { new Image().src = photoUrl(f); }); G.set = Object.keys(sets(d.game))[0]; G.q++; update(); swoosh(); }
  else if (d.cycle) { const p = find(d.cycle), all = Object.keys(CAST), f = free(); for (let i = 1; p && i <= all.length; i++) { const a = all[(all.indexOf(p.av) + i) % all.length]; if (f.includes(a)) { p.av = a; break; } } hop = d.cycle; beep(780, .1); update(); }
  else if (d.zoom) { zoom = +d.zoom; draw(); }
  else if (d.set) { G.set = d.set; load(0); }
  else if (d.rm) { G.players = G.players.filter(p => p.pub !== d.rm); G.out = G.out.filter(x => x !== d.rm); delete G.ans[d.rm]; delete G.got[d.rm]; Object.values(G.sheets).forEach(s => delete s.ans[d.rm]); if (G.who === d.rm) { G.who = null; if (['buzzed', 'bonus'].includes(G.phase)) G.phase = 'done'; } update(); }
  else if (d.buzz) hostBuzz(d.buzz);
  else if (d.pt) { snap(); give(d.p, +d.pt, 'extra'); update(); }
  else if (d.mark) { snap(); if (G.got[d.mark]) { give(d.mark, -1); delete G.got[d.mark]; } else { give(d.mark, 1); G.got[d.mark] = 1; } keep(); update(); }
  else if (d.vote) { G.ans[d.p] = { n: 1, v: d.vote }; update(); }
  if (document.activeElement === b) b.blur();
});
document.addEventListener('input', e => { const y = e.target.dataset?.yr; if (y) { G.ans[y] = { n: 1, v: e.target.value.trim() }; save(); } });
document.addEventListener('error', e => { if (e.target.matches?.('.cell img, .photo img')) say2('A photo did not load. Check the internet, then refresh.'); }, true);
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (G.view === 'intro' && [' ', 'Enter', 'n'].includes(e.key)) { e.preventDefault(); return act.begin(); }
  if (G.view !== 'game') return;
  const k = e.key.toLowerCase(), buzz = kind() === 'buzz';
  if (buzz && /^[1-9]$/.test(k)) return G.players[k - 1] && hostBuzz(G.players[k - 1].pub);
  const a = kind() === 'sheet' && G.phase === 'open' ? { arrowright: 'bigger', arrowleft: 'before', escape: 'small' }[k] : G.phase === 'bonus' ? { y: 'film', x: 'nofilm' }[k] : G.phase === 'buzzed' ? { y: 'yes', x: 'no', escape: 'cancel' }[k]
    : { ' ': G.phase === 'done' ? 'next' : !buzz ? 'answer' : G.phase === 'ready' ? 'go' : 'toggle', r: ['open', 'mark'].includes(G.phase) && 'answer', n: 'next', arrowright: 'next' }[k];
  if (a) { e.preventDefault(); act[a](); }
});

/* ---------- start ---------- */
async function connect() { const c = G.code; up = false; const n = await Net.join(c, 'tv', m => { if (c === G.code) hear(m); }, s => { if (c !== G.code) return; const was = up; up = s; if (s) push(); if (was !== s) draw(); }); if (c !== G.code) return n.close(); net = n; push(); }
if (G.view === 'game') { if (!GAMES[G.game]) G.view = 'home'; else if (kind() === 'sheet') { if (!['open', 'mark', 'done'].includes(G.phase) || !G.sheets[G.set]) { G.phase = 'open'; G.i = 0; list(); sheet(); } } else { if (kind() === 'buzz' && G.phase !== 'done') { G.phase = 'ready'; G.who = null; } openAt = performance.now(); prepare(); } }
if (mine('mus').length && !P.sorted) { P.sorted = true; matchSongs(); }
G.players.forEach(p => dress(p)); save(); draw();
connect().catch(() => { $('#net').textContent = 'This browser cannot host. Try Chrome or Edge.'; });
let away = ''; setInterval(() => { push(); const now = G.players.map(here).join(); if (now !== away) { away = now; draw(); } }, 4000);
})();
