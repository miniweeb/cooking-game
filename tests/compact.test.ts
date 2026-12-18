import { describe, it, expect } from 'vitest';
import { compact, expand } from '../src/net/compact';

const fp = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, '0').toUpperCase()).join(':');
const sdp = [
  'v=0', 'a=ice-ufrag:abcd', 'a=ice-pwd:0123456789abcdefghijkl', `a=fingerprint:sha-256 ${fp}`, 'a=setup:actpass',
  'a=candidate:1 1 udp 2113937151 0b2c3d4e-1111-2222-3333-444455556666.local 50000 typ host generation 0',
  'a=candidate:2 1 udp 1677729535 113.160.1.2 61000 typ srflx raddr 0.0.0.0 rport 0',
  'a=candidate:3 1 udp 1677729279 2402:800:63ab::1f 62000 typ srflx raddr :: rport 0',
].join('\r\n');

describe('compact codes', () => {
  it('keeps creds, fingerprint, IPv4 and IPv6 candidates', () => {
    const b = compact('offer', sdp)!;
    const { type, sdp: out } = expand(b);
    expect(type).toBe('offer');
    expect(out).toContain('a=ice-pwd:0123456789abcdefghijkl');
    expect(out).toContain(fp);
    expect(out).toContain('113.160.1.2 61000 typ srflx');
    expect(out).toContain('2402:800:63ab:0:0:0:0:1f 62000 typ srflx');
    expect(out).toContain('0b2c3d4e-1111-2222-3333-444455556666.local 50000 typ host');
  });
});
