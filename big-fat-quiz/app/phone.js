{
const $ = s => document.querySelector(s);
/* id is this phone's secret; pub is the public label the TV shares with everyone */
const me = store.get('sq-me', null) || { id: Net.randomId(), pub: Net.randomId().slice(0, 10), name: '' };
store.set('sq-me', me);
let net = null, state = null, mine = null, code = '', heard = 0, opened = 0, pressed = null, lastPhase = '', timers = [], lock = null, asked = 0;

wear(''); $('#cast').innerHTML = ['pizza', 'burger', 'pad'].map(face).join('');
const fromLink = Net.cleanCode(location.hash.slice(1)), last = store.get('sq-room', null);
$('#name').value = me.name; $('#code').value = fromLink || last || '';
(fromLink && !me.name ? $('#name') : $('#code').value ? $('#name') : $('#code')).focus?.();

function fail(text) { stop(); $('#play').hidden = true; $('#join').hidden = false; $('#enter').disabled = false; $('#enter').textContent = 'Join the quiz'; $('#err').hidden = !text; $('#err').textContent = text || ''; }
function stop() { timers.forEach(clearInterval); timers = []; net?.close(); net = null; state = mine = pressed = null; lastPhase = ''; }
const say = (t, more = {}) => net?.send({ t, id: me.id, pub: me.pub, ...more });

async function start() {
  stop(); asked = Date.now(); heard = 0;
  $('#err').hidden = true; $('#enter').disabled = true; $('#enter').textContent = 'Joining…';
  const attempt = asked;
  try { const n = await Net.join(code, 'phone', hear, up => { if (up) hello(); draw(); }); if (attempt !== asked) return n.close(); net = n; }
  catch { return fail('This browser cannot join. Try Chrome or Safari, and check the address starts with https.'); }
  hello();
  timers.push(setInterval(hello, 1500), setInterval(draw, 1000), setInterval(() => mine && say('here'), 5000), setInterval(rebuzz, 500));
}
/* keep asking until the TV has us on its list */
function hello() {
  if (mine) return say('here');
  if (Date.now() - asked > 15000) return fail(heard ? 'The quiz is full. Ask the host to make room.' : 'No quiz found with that code. Check the letters on the TV, then try again.');
  say('hi', { name: me.name, av: me.av });
}
function hear(m) {
  if (!net || m.t !== 's' || (state && m.v <= state.v)) return;
  heard = Date.now();
  const p = m.players.find(x => x.pub === me.pub);
  if (!p) { if (mine) return fail('The host took you out of the quiz. You can join again.'); return; }
  if (!mine) { store.set('sq-room', code); $('#join').hidden = true; $('#play').hidden = false; document.activeElement?.blur(); keepAwake(); }
  if (m.q !== state?.q) { opened = performance.now() - (m.age || 0); pressed = null; sent = null; note = ''; count = p.n || 0; $('#txt').value = ''; }
  state = m; mine = p; draw();
}
const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'), points = n => `${n} ${n === 1 ? 'point' : 'points'}`;
function draw() {
  if (!mine) return;
  wear(state.ui.th); if ($('#face').dataset.av !== mine.av) { $('#face').dataset.av = mine.av; $('#face').innerHTML = face(mine.av); }
  $('#me').textContent = mine.name; $('#pts').textContent = mine.score;
  const lost = !net?.up() || Date.now() - heard > 12000;
  $('#net').hidden = !lost; $('#net').textContent = net?.up() ? 'Waiting for the TV…' : 'Reconnecting…';
  const s = state, u = s.ui, k = u.k, done = u.phase === 'done', asking = ['write', 'vote', 'year'].includes(k) && !done;
  const other = s.who && s.players.find(p => p.pub === s.who)?.name, own = s.who === me.pub, out = s.out.includes(me.pub);
  let cls = 'wait', txt = 'Get ready', hint = u.h || '';
  if (k === 'wait') txt = u.t;
  const lobby = k === 'lobby'; $('#pick').hidden = !lobby; if (lobby) { cls = 'mine small'; txt = 'You’re in!'; hint = wish && mine.av !== wish ? 'Asking…' : 'Pick your character, then watch the TV'; picker(); }
  if (k === 'final') { cls = mine.place === 1 && mine.score ? 'mine' : 'wait'; txt = mine.place === 1 && mine.score ? 'You won!' : `You came ${ordinal(mine.place)}`; hint = `Final score: ${points(mine.score)}`; }
  const form = k === 'sheet'; $('#sheet').hidden = !form; if (form) paper(u); else if (sid) { if (k === 'marked') sendSheet(); sid = ''; }
  if (k === 'marked') { cls = done && mine.got ? 'mine' : 'wait'; txt = done ? (mine.got ? `Yes! +${mine.got}` : 'Not this one') : 'Time to mark!'; if (done) hint = `${u.h}: it was ${u.a}`; }
  else if (k === 'buzz') {
    if (u.phase === 'open') { if (out) { txt = 'Locked out'; hint = 'Someone else gets a chance now'; } else if (pressed) txt = 'Buzzed!'; else { cls = 'live'; txt = 'Buzz!'; hint = 'Tap when you know it'; } }
    if (u.phase === 'buzzed') { if (own) { cls = 'mine'; txt = 'You’re first!'; hint = 'Say the whole smash out loud'; } else txt = `${other || 'Someone'} got there first`; }
    if (done) { if (own) { cls = 'mine'; txt = `Correct! +${mine.got}`; } else txt = other ? `${other} got it` : 'No points this time'; hint = `It was ${u.a}`; }
  } else if (done) { cls = mine.got ? 'mine' : 'wait'; txt = mine.got ? `Yes! +${mine.got}` : k === 'year' ? `It was ${u.a}` : sent ? 'Not this time' : 'No answer sent'; hint = k === 'vote' ? (u.a === 'Real' ? 'It’s real' : 'It was made up') : `It was ${u.a}`; }
  const b = $('#buzz'); b.hidden = asking || form; b.className = cls; const pic = cls === 'live' ? '' : own || cls.startsWith('mine') || k === 'wait' || k === 'final' ? mine.av : s.who ? s.players.find(x => x.pub === s.who)?.av : ''; const html = (pic ? face(pic) : '') + `<span>${esc(txt)}</span>`; if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.disabled = cls !== 'live' || lost;
  $('#clue').hidden = !(asking && u.c); $('#clue').innerHTML = u.c ? esc(u.c) + (u.what ? `<small>${esc(u.what)}</small>` : '') : '';
  $('#turn').hidden = !(asking && u.who); $('#turn').className = u.who || ''; $('#turn').textContent = u.who === 'old' ? 'Grown-ups only!' : 'Captains only!';
  $('#vote').hidden = !(asking && k === 'vote'); document.querySelectorAll('#vote button').forEach(x => x.setAttribute('aria-pressed', sent?.v === x.dataset.v));
  $('#ans').hidden = !(asking && k !== 'vote'); const t = $('#txt'); t.inputMode = k === 'year' ? 'numeric' : 'text'; t.maxLength = k === 'year' ? 4 : 80; $('#ansL').textContent = k === 'year' ? 'Which year?' : 'Your answer';
  if (asking) hint = sent ? (mine.n >= sent.n ? `Sent: ${sent.v}. You can change it until the answer shows.` : 'Sending…') : note || hint;
  if (form) hint = !page.v.some(Boolean) ? 'Your answers save as you type' : mine.n >= page.n ? 'Saved. You can still change answers.' : 'Saving…';
  $('#hint').textContent = hint;
  const now = s.q + (u.phase || k); if (now !== lastPhase) { if (cls === 'live') navigator.vibrate?.(60); if (cls === 'mine') navigator.vibrate?.([120, 60, 200]); lastPhase = now; }
}
/* choosing a character: ones already taken are greyed out */
let wish = '', wishAt = 0, drawn = '';
function picker() {
  if (mine.av === wish || Date.now() - wishAt > 3000) wish = '';
  const taken = state.players.filter(x => x.pub !== me.pub).map(x => x.av), html = Object.entries(CAST).map(([a, [n]]) => `<button data-av="${a}" aria-label="${n}" aria-pressed="${mine.av === a}" ${taken.includes(a) ? 'disabled' : ''}>${face(a)}<span>${n}</span></button>`).join('');
  if (html !== drawn) { $('#pick').innerHTML = html; drawn = html; }
}
$('#pick').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; me.av = wish = b.dataset.av; wishAt = Date.now(); store.set('sq-me', me); say('av', { av: me.av }); navigator.vibrate?.(30); draw(); });
/* typed answers, votes and years: resent until the TV confirms it has the latest one */
let sent = null, count = 0, note = '';
function answer(v) { note = ''; sent = { q: state.q, n: ++count, v }; say('ans', sent); navigator.vibrate?.(40); keepAwake(); draw(); }
$('#vote').addEventListener('click', e => { const v = e.target.dataset.v; if (v && state) answer(v); });
$('#ans').addEventListener('submit', e => { e.preventDefault(); const v = $('#txt').value.trim(); if (!v || !state) return; if (state.ui.k === 'year' && !/^(19|20)\d\d$/.test(v)) { sent = null; note = 'Type all four digits, like 1984.'; return draw(); } $('#txt').blur(); answer(v); });
/* the numbered answer sheet: kept on this phone too, and resent until the TV has the latest version */
let sid = '', page = { v: [], n: 0 }, sheetT = 0;
function paper(u) {
  if (sid === u.sid) return; sid = u.sid; const old = store.get('sq-sheet', null); page = old?.sid === sid ? old : { sid, n: 0, v: Array(u.n).fill('') };
  $('#sheet').innerHTML = u.cl.map((c, i) => `<label><b>${i + 1}</b><span>${c ? `<i>${esc(c)}</i>` : ''}<input data-i="${i}" maxlength="60" value="${esc(page.v[i] || '')}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="${i + 1 < u.n ? 'next' : 'done'}" aria-label="Answer ${i + 1}"></span></label>`).join(''); scrollTo(0, 0);
}
function sendSheet() { clearTimeout(sheetT); if (page.n) say('sheet', { sid: page.sid, n: page.n, v: page.v }); }
$('#sheet').addEventListener('input', e => { page.v[+e.target.dataset.i] = e.target.value; page.n = Math.max(page.n + 1, Date.now()); store.set('sq-sheet', page); clearTimeout(sheetT); sheetT = setTimeout(sendSheet, 600); keepAwake(); draw(); });
$('#sheet').addEventListener('submit', e => e.preventDefault());
$('#sheet').addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); const n = $(`#sheet [data-i="${+e.target.dataset.i + 1}"]`); n ? n.focus() : e.target.blur(); });
/* The time taken since this phone saw the round open is sent too, so a slower connection is not a disadvantage */
function press(e) { e.preventDefault(); if ($('#buzz').disabled || pressed || state?.ui.phase !== 'open') return; pressed = { q: state.q, el: Math.round(performance.now() - opened) }; say('buzz', pressed); navigator.vibrate?.(40); keepAwake(); draw(); }
function rebuzz() { if (wish && state?.ui.k === 'lobby' && mine.av !== wish) say('av', { av: wish }); if (sid && mine?.n < page.n && Date.now() - page.n > 1500) sendSheet(); if (state?.ui.phase !== 'open') return; if (pressed && state.q === pressed.q) say('buzz', pressed); if (sent && sent.q === state.q && mine.n < sent.n) say('ans', sent); }
async function keepAwake() { try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && mine) { keepAwake(); say('here'); } });

$('#buzz').addEventListener('pointerdown', press);
$('#buzz').addEventListener('click', press); // keyboards and screen readers
$('#code').addEventListener('input', e => { e.target.value = Net.cleanCode(e.target.value); });
$('#join').addEventListener('submit', e => {
  e.preventDefault(); code = Net.cleanCode($('#code').value); me.name = $('#name').value.trim().slice(0, 20);
  if (!Net.validCode(code)) return fail('The room code is five letters. Check it on the TV.');
  if (!me.name) return fail('Add your team name first.');
  store.set('sq-me', me); start();
});
addEventListener('hashchange', () => { const c = Net.cleanCode(location.hash.slice(1)); if (c && c !== code) { fail(''); $('#code').value = c; } });
/* reopened after a lock or refresh: go straight back in */
if (me.name && last && (!fromLink || fromLink === last)) { code = last; start(); }
}
