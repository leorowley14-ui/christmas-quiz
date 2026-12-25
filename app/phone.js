{
const $ = s => document.querySelector(s);
/* id is this phone's secret; pub is the public label the TV shares with everyone */
const me = store.get('xq-me', null) || { id: Net.randomId(), pub: Net.randomId().slice(0, 10), name: '' };
store.set('xq-me', me);
let net = null, state = null, mine = null, code = '', heard = 0, opened = 0, pressed = null, lastPhase = '', timers = [], lock = null, asked = 0;

const fromLink = Net.cleanCode(location.hash.slice(1)), last = store.get('xq-room', null);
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
  say('hi', { name: me.name });
}
function hear(m) {
  if (!net || m.t !== 's' || (state && m.v <= state.v)) return;
  heard = Date.now();
  const p = m.players.find(x => x.pub === me.pub);
  if (!p) { if (mine) return fail('The host took you out of the quiz. You can join again.'); return; }
  if (!mine) { store.set('xq-room', code); $('#join').hidden = true; $('#play').hidden = false; document.activeElement?.blur(); keepAwake(); }
  if (m.q !== state?.q) { opened = performance.now() - (m.age || 0); pressed = null; }
  state = m; mine = p; draw();
}
function draw() {
  if (!mine) return;
  $('#me').textContent = mine.name; $('#pts').textContent = mine.score;
  const lost = !net?.up() || Date.now() - heard > 12000;
  $('#net').hidden = !lost; $('#net').textContent = net?.up() ? 'Waiting for the TV…' : 'Reconnecting…';
  const b = $('#buzz'), s = state, other = s.who && s.players.find(p => p.pub === s.who)?.name, own = s.who === me.pub, out = s.out.includes(me.pub);
  let cls = 'wait', txt = 'Get ready', hint = 'Watch the TV';
  if (s.phase === 'open') { if (out) { txt = 'Locked out'; hint = 'Someone else gets a chance now'; } else if (pressed) { txt = 'Buzzed!'; hint = ''; } else { cls = 'live'; txt = 'Buzz!'; hint = 'Tap when you know it'; } }
  if (s.phase === 'buzzed') { if (own) { cls = 'mine'; txt = 'You’re first!'; hint = 'Say your answer out loud'; } else { txt = `${other || 'Someone'} got there first`; hint = ''; } }
  if (s.phase === 'done') { if (own) { cls = 'mine'; txt = 'Correct!'; hint = 'Point to you'; } else { txt = other ? `Point to ${other}` : 'No points this time'; hint = 'Next one coming up'; } }
  b.className = cls; b.textContent = txt; b.disabled = cls !== 'live' || lost; $('#hint').textContent = hint;
  const now = s.q + s.phase; if (now !== lastPhase) { if (cls === 'live') navigator.vibrate?.(60); if (cls === 'mine') navigator.vibrate?.([120, 60, 200]); lastPhase = now; }
}
/* The time taken since this phone saw the round open is sent too, so a slower connection is not a disadvantage */
function press(e) { e.preventDefault(); if ($('#buzz').disabled || pressed || state?.phase !== 'open') return; pressed = { q: state.q, el: Math.round(performance.now() - opened) }; say('buzz', pressed); navigator.vibrate?.(40); keepAwake(); draw(); }
function rebuzz() { if (pressed && state?.phase === 'open' && state.q === pressed.q) say('buzz', pressed); }
async function keepAwake() { try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && mine) { keepAwake(); say('here'); } });

$('#buzz').addEventListener('pointerdown', press);
$('#buzz').addEventListener('click', press); // keyboards and screen readers
$('#code').addEventListener('input', e => { e.target.value = Net.cleanCode(e.target.value); });
$('#join').addEventListener('submit', e => {
  e.preventDefault(); code = Net.cleanCode($('#code').value); me.name = $('#name').value.trim().slice(0, 16);
  if (!Net.validCode(code)) return fail('The room code is five letters. Check it on the TV.');
  if (!me.name) return fail('Add your name first.');
  store.set('xq-me', me); start();
});
addEventListener('hashchange', () => { const c = Net.cleanCode(location.hash.slice(1)); if (c && c !== code) { fail(''); $('#code').value = c; } });
/* reopened after a lock or refresh: go straight back in */
if (me.name && last && (!fromLink || fromLink === last)) { code = last; start(); }
}
