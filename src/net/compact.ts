const MAGIC = 0xc9;
const SETUPS = ['actpass', 'active', 'passive'];

function b64u(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64u(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)), (c) => c.charCodeAt(0));
}

/** Compact binary form: only what the other side can't guess (ICE creds, DTLS fingerprint, a few UDP candidates). */
function ipv6(a: string): number[] | null {
  const [l, r] = a.split('::');
  const L = l ? l.split(':') : [], R = r !== undefined ? (r ? r.split(':') : []) : [];
  const parts = r !== undefined ? [...L, ...Array(8 - L.length - R.length).fill('0'), ...R] : L;
  if (parts.length !== 8 || parts.some((h) => !/^[0-9a-f]{1,4}$/i.test(h))) return null;
  return parts.flatMap((h) => { const v = parseInt(h, 16); return [v >> 8, v & 255]; });
}

export function compact(type: 'offer' | 'answer', sdp: string): Uint8Array | null {
  const get = (re: RegExp) => sdp.match(re)?.[1];
  const ufrag = get(/a=ice-ufrag:(\S+)/), pwd = get(/a=ice-pwd:(\S+)/);
  const fp = get(/a=fingerprint:sha-256 ([0-9A-Fa-f:]+)/);
  const setup = SETUPS.indexOf(get(/a=setup:(\w+)/) ?? '');
  if (!ufrag || !pwd || !fp || setup < 0 || ufrag.length > 255 || pwd.length > 255) return null;
  const fpb = fp.split(':').map((h) => parseInt(h, 16));
  if (fpb.length !== 32) return null;
  type C = { kind: number; addr: number[]; port: number };
  const cands: C[] = [];
  for (const m of sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/gi)) {
    const [, a, p, typ] = m;
    const srflx = typ === 'srflx' ? 1 : 0;
    let c: C | null = null;
    const v4 = a.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
    const md = a.match(/^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i);
    if (v4) c = { kind: 0 | srflx, addr: v4.slice(1).map(Number), port: +p };
    else if (a.includes(':')) {
      const v6 = ipv6(a);
      if (v6) c = { kind: 4 | srflx, addr: v6, port: +p };
    }
    else if (md) c = { kind: 2, addr: (md.slice(1).join('').match(/../g) ?? []).map((h) => parseInt(h, 16)), port: +p };
    if (c && !cands.some((x) => x.kind === c!.kind && x.addr.join() === c!.addr.join())) cands.push(c);
  }
  // Prefer public (srflx) first, then one local; 3 max keeps the code short.
  cands.sort((x, y) => (y.kind & 1) - (x.kind & 1));
  const pick = cands.slice(0, 6);
  const out = [MAGIC, (type === 'offer' ? 0 : 1) | (setup << 1), ufrag.length, ...[...ufrag].map((c) => c.charCodeAt(0)),
    pwd.length, ...[...pwd].map((c) => c.charCodeAt(0)), ...fpb, pick.length];
  for (const c of pick) out.push(c.kind, ...c.addr, c.port >> 8, c.port & 255);
  return new Uint8Array(out);
}

export function expand(b: Uint8Array): { type: 'offer' | 'answer'; sdp: string } {
  let i = 0;
  const byte = () => { if (i >= b.length) throw new Error('bad code'); return b[i++]; };
  if (byte() !== MAGIC) throw new Error('bad code');
  const f = byte();
  const type = f & 1 ? 'answer' : 'offer';
  const setup = SETUPS[(f >> 1) & 3];
  const str = () => { const n = byte(); let s = ''; for (let k = 0; k < n; k++) s += String.fromCharCode(byte()); return s; };
  const ufrag = str(), pwd = str();
  const fp: string[] = [];
  for (let k = 0; k < 32; k++) fp.push(byte().toString(16).padStart(2, '0').toUpperCase());
  const n = byte();
  const lines: string[] = [];
  for (let k = 0; k < n; k++) {
    const kind = byte();
    let addr: string;
    if (kind & 4) {
      const w: string[] = [];
      for (let q = 0; q < 8; q++) w.push(((byte() << 8) | byte()).toString(16));
      addr = w.join(':');
    } else if (kind === 2) {
      const h = Array.from({ length: 16 }, () => byte().toString(16).padStart(2, '0')).join('');
      addr = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}.local`;
    } else addr = [byte(), byte(), byte(), byte()].join('.');
    const port = (byte() << 8) | byte();
    lines.push(kind & 1
      ? `a=candidate:${k + 1} 1 udp 1677729535 ${addr} ${port} typ srflx raddr 0.0.0.0 rport 0 generation 0`
      : `a=candidate:${k + 1} 1 udp 2113937151 ${addr} ${port} typ host generation 0`);
  }
  if (!setup) throw new Error('bad code');
  const sdp = ['v=0', `o=- ${Date.now()} 2 IN IP4 127.0.0.1`, 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...lines,
    `a=ice-ufrag:${ufrag}`, `a=ice-pwd:${pwd}`, `a=fingerprint:sha-256 ${fp.join(':')}`, `a=setup:${setup}`,
    'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
  return { type, sdp };
}
export { b64u, unb64u };
