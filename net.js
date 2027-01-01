// Online verbinding van Rushtown.
// Supabase Realtime brengt spelers met elkaar in contact. Daarna praten ze rechtstreeks (WebRTC).
// Lukt dat niet tussen twee spelers, dan loopt hun verkeer op een laag tempo via Supabase.
// De sleutel hieronder is een publieke sleutel en hoort in de pagina te staan. Het project heeft geen tabellen.
window.stormNet = (() => {
  const URL = 'https://tqmeynnfttzjbcdxyexf.supabase.co', KEY = 'sb_publishable_7Krn2c4hzjDssMLgoLAYug_dxG_tJAr';
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  const OK = /^[a-z0-9]{12}$/, GONE = 8000, MAXPEERS = 11, noRtc = /[?&]relay\b/.test(location.search);
  let client = null;
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');

  function join(name) {
    client ??= supabase.createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const me = newId(), P = new Map(), ch = client.channel('storm-' + name, { config: { broadcast: { self: false, ack: false } } });
    let mine = {}, seq = 0, dirty = false, sentAt = 0, relayAt = 0, snap = [], closed = false, fail = null;
    const timers = [], stats = { relay: 0, sig: 0 };
    const rebuild = () => snap = [{ peer: me, sameTab: true, isMe: true, kind: 'viewer', presence: mine },
      ...[...P.values()].filter(p => p.pr).map(p => p.view)];
    const sig = (k, t, d) => { if (!closed) { stats.sig++; ch.send({ type: 'broadcast', event: 'sig', payload: { f: me, t, k, d } }) } };
    const alive = p => { p.at = performance.now() };

    function got(p, m) {
      alive(p);
      if (m.bye) return drop(p.id);
      if (!Number.isFinite(m.s) || m.s <= p.seq || !m.p || typeof m.p !== 'object' || Array.isArray(m.p)) return;
      p.seq = m.s; p.pr = m.p; p.view = { peer: p.id, sameTab: false, isMe: false, kind: 'viewer', presence: m.p }; rebuild();
    }
    function drop(id) { const p = P.get(id); if (!p) return; P.delete(id); clearTimeout(p.timer); try { p.pc?.close() } catch {} rebuild() }
    function peer(id) {
      if (!OK.test(id) || id === me) return null;
      let p = P.get(id);
      if (!p) { if (P.size >= MAXPEERS) return null; P.set(id, p = { id, seq: -1, pr: null, view: null, pc: null, dc: null, born: performance.now(), at: performance.now(), tries: 0 }) }
      return p;
    }
    const open = p => p.dc?.readyState === 'open';
    function wire(p, dc) {
      p.dc = dc;
      dc.onopen = () => { alive(p); dirty = true };
      dc.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > 16000 || P.get(p.id) !== p) return; try { got(p, JSON.parse(e.data)) } catch {} };
    }
    function link(p) {
      try { p.pc?.close() } catch {}
      p.dc = null; const pc = p.pc = new RTCPeerConnection({ iceServers: ICE });
      pc.ondatachannel = e => { if (p.pc === pc) wire(p, e.channel) };
      return pc;
    }
    // Wacht kort op alle routes, zodat elk paar maar twee berichten via Supabase nodig heeft.
    const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); setTimeout(r, 1500);
      pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r()) });
    async function offer(p) {
      if (noRtc || p.tries >= 3 || open(p) || P.get(p.id) !== p) return;
      p.tries++; const pc = link(p); wire(p, pc.createDataChannel('g', { ordered: false, maxRetransmits: 0 }));
      p.timer = setTimeout(() => offer(p), 9000);
      try { await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (p.pc === pc) sig('offer', p.id, pc.localDescription.sdp) } catch {}
    }
    async function onSig(m) {
      if (closed || !m || (m.t && m.t !== me)) return;
      if (m.k === 'bye') return drop(m.f);
      const nieuw = !P.has(m.f), p = peer(m.f); if (!p) return; alive(p);
      if (m.k === 'hi' || m.k === 'yo') {
        if (m.k === 'hi') sig('yo', m.f);
        dirty = true; if ((nieuw || !p.pc) && me < p.id) offer(p);
      } else if (m.k === 'offer' && !noRtc && typeof m.d === 'string' && me > p.id) {
        const pc = link(p);
        try { await pc.setRemoteDescription({ type: 'offer', sdp: m.d }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
          if (p.pc === pc) sig('answer', p.id, pc.localDescription.sdp) } catch {}
      } else if (m.k === 'answer' && typeof m.d === 'string' && p.pc?.signalingState === 'have-local-offer') {
        try { await p.pc.setRemoteDescription({ type: 'answer', sdp: m.d }) } catch {}
      }
    }
    function pump() {
      const now = performance.now();
      for (const p of [...P.values()]) if (now - p.at > GONE) drop(p.id);
      if (!dirty && now - sentAt < 250) return;
      dirty = false; sentAt = now; const s = JSON.stringify({ s: ++seq, p: mine }); let slow = 0;
      for (const p of P.values()) {
        if (open(p)) { if (p.dc.bufferedAmount < 65536) try { p.dc.send(s) } catch {} }
        else if (now - p.born > 2500) slow++;
      }
      // Blijf ruim onder de gratis grens van 100 berichten per seconde.
      const n = P.size + 1, gap = Math.max(125, n * n * 1000 / 45);
      if (slow && now - relayAt > gap) { relayAt = now; stats.relay++; ch.send({ type: 'broadcast', event: 'st', payload: { f: me, s: seq, p: mine } }) }
    }
    function leave() {
      if (closed) return Promise.resolve();
      sig('bye'); closed = true; timers.forEach(clearInterval); removeEventListener('pagehide', leave);
      for (const p of [...P.values()]) { if (open(p)) try { p.dc.send('{"bye":1}') } catch {} setTimeout(() => { try { p.pc?.close() } catch {} }, 200); clearTimeout(p.timer) }
      P.clear(); rebuild();
      return new Promise(r => setTimeout(() => { client.removeChannel(ch).finally(r) }, 200));
    }
    rebuild();
    ch.on('broadcast', { event: 'sig' }, e => onSig(e.payload));
    ch.on('broadcast', { event: 'st' }, e => { const m = e.payload; if (closed || !m || typeof m.f !== 'string') return; const p = peer(m.f); if (p) got(p, m) });

    return new Promise((res, rej) => {
      const t = setTimeout(() => { client.removeChannel(ch); rej(new Error('timeout')) }, 12000);
      ch.subscribe(st => {
        if (st === 'SUBSCRIBED') {
          sig('hi');
          if (timers.length) return;
          clearTimeout(t);
          timers.push(setInterval(pump, 33), setInterval(() => { if (P.size < MAXPEERS) sig('hi') }, 20000));
          setTimeout(() => sig('hi'), 2500); addEventListener('pagehide', leave);
          res({ name, leave, stats, peers: () => snap,
            presence: async patch => { mine = { ...mine, ...patch }; for (const k in mine) if (mine[k] === null) delete mine[k]; dirty = true; rebuild() },
            links: () => [...P.values()].map(p => open(p) ? 'direct' : 'supabase'),
            onPeers: (f, e) => { fail = e; return () => {} } });
        }
      });
    });
  }

  // De lijst met open kamers: elke host zet zijn kamer erin, het startscherm kijkt mee. Valt een host weg, dan verdwijnt zijn regel vanzelf.
  let list = null, ready = false, cb = null, info = null, sentI = '', sentT = 0, timer = 0, idle = 0, closing = false;
  const key = newId();
  const emit = () => cb?.(ready ? Object.values(list.presenceState()).flat() : undefined);
  function tell() {
    if (!ready) return; const s = JSON.stringify(info); if (s === sentI) return;
    // Hooguit eens per drie seconden, ruim onder de gratis grens.
    const rest = sentT + 3000 - performance.now(); if (info && rest > 0) { timer ||= setTimeout(() => { timer = 0; tell() }, rest); return }
    sentI = s; sentT = performance.now(); (info ? list.track(info) : list.untrack()).catch(() => { sentI = '' });
  }
  function sync() {
    if (closing) return;
    if ((cb || info) && !list) {
      client ??= supabase.createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      sentI = 'null'; const ch = list = client.channel('rushtown-kamers-10', { config: { presence: { key } } });
      ch.on('presence', { event: 'sync' }, () => list === ch && emit()).subscribe(st => {
        if (list !== ch) return;
        if (st === 'SUBSCRIBED') { ready = true; sentI = 'null'; tell(); emit() } else { ready = false; if (st !== 'CLOSED') cb?.(null) }
      });
    } else tell();
    // Niemand kijkt en er is geen kamer: na vijftien seconden mag de verbinding dicht.
    clearTimeout(idle); if (!cb && !info && list) idle = setTimeout(() => { const ch = list; list = null; ready = false; closing = true; client.removeChannel(ch).finally(() => { closing = false; sync() }) }, 15000);
  }
  const show = i => { if (!i && !info) return; if (i && info && JSON.stringify(i) === JSON.stringify(info)) return; info = i; sync() };
  const watch = f => { cb = f; sync(); if (f && ready) emit() };
  return { join, show, watch };
})();
