/* Connects the TV and the phones through free public message relays (MQTT over secure WebSockets).
   Every message goes through every relay, so one being down does not matter; repeats are dropped.
   Messages are encrypted with a key made from the room code, so relays do not see names in plain text. */
const Net = (() => {
  const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // no I, L or O, which are easy to misread
  const LENGTH = 5;
  const enc = new TextEncoder(), dec = new TextDecoder();

  const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(LENGTH)), n => LETTERS[n % LETTERS.length]).join('');
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, LENGTH);
  const validCode = s => s.length === LENGTH && [...s].every(c => LETTERS.includes(c));
  const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');

  async function secrets(code) {
    const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('tiffany-quiz-v1'), iterations: 150000 }, base, 384));
    const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const topic = 'tiffany-quiz/' + Array.from(bits.slice(32), b => b.toString(16).padStart(2, '0')).join('');
    return { key, topic };
  }

  /* role is 'tv' or 'phone'. Returns {send, close, up}. onStatus(true/false) says whether any relay is reachable. */
  async function join(code, role, onMessage, onStatus) {
    const { key, topic } = await secrets(code);
    const inbox = `${topic}/${role}`, outbox = `${topic}/${role === 'tv' ? 'phone' : 'tv'}`;
    const seen = new Set();
    const test = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('relay');
    let up = false;
    const status = () => { const now = links.some(c => c.connected); if (now !== up) { up = now; onStatus?.(up); } };

    const links = (test ? test.split(',') : RELAYS).map(url => {
      const c = mqtt.connect(url, { clientId: 'tq-' + randomId(), reconnectPeriod: 2000, connectTimeout: 8000, keepalive: 30, clean: true });
      c.on('connect', () => c.subscribe(inbox, () => { status(); onStatus?.(true); }));
      c.on('close', status); c.on('offline', status); c.on('error', () => {});
      c.on('message', async (_, data) => {
        try {
          const raw = new Uint8Array(data);
          const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12));
          const m = JSON.parse(dec.decode(plain));
          if (!m || seen.has(m._)) return;
          seen.add(m._);
          if (seen.size > 600) seen.delete(seen.values().next().value);
          onMessage(m);
        } catch { /* not one of ours */ }
      });
      return c;
    });

    async function send(m) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify({ ...m, _: randomId() }))));
      const out = new Uint8Array(12 + body.length); out.set(iv); out.set(body, 12);
      for (const c of links) if (c.connected) c.publish(outbox, mqtt.Buffer ? mqtt.Buffer.from(out) : out);
    }
    const wake = () => { if (document.visibilityState === 'visible') for (const c of links) if (!c.connected) c.reconnect(); };
    document.addEventListener('visibilitychange', wake);
    addEventListener('online', wake);
    return { send, up: () => up, close() { document.removeEventListener('visibilitychange', wake); removeEventListener('online', wake); links.forEach(c => c.end(true)); } };
  }

  return { join, newCode, cleanCode, validCode, randomId, LENGTH };
})();
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing */ } },
};
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
