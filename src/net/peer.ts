import { compact, expand, b64u, unb64u } from './compact';
// Peer-to-peer link for online co-op, with no server of our own: the two players swap one code each
// (copy/paste over any chat app). Each code is a WebRTC session description with every ICE
// candidate already gathered, deflated and base64url'd. A public STUN server only tells each
// browser its own public address; game data flows directly between the two browsers.

const ICE: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
// the prefix says which code it is, so players can tell them apart at a glance
const PREFIX = { offer: 'PHONG-', answer: 'TRALOI-' } as const;
const OLD = 'MAY1.';

/** Thrown when a code is valid but the wrong kind for this step. */
export class WrongCode extends Error {
  constructor(readonly got: 'offer' | 'answer') {
    super('wrong code');
  }
}

export type NetMsg =
  | { t: 'hello'; v: string; name: string }
  | { t: 'start'; level: string; seed: number; chars?: string[] }
  | { t: 'in'; i: import('../game/types').PlayerInput }
  | { t: 'snap'; s: import('../game/sim').Snapshot; ev: import('../game/types').GameEvent[] }
  | { t: 'menu' }
  | { t: 'bye' };

async function pack(desc: RTCSessionDescriptionInit): Promise<string> {
  const t = desc.type as 'offer' | 'answer';
  const c = compact(t, desc.sdp ?? '');
  if (c) return PREFIX[t] + b64u(c);
  // Unusual SDP: fall back to the full compressed form.
  const json = new TextEncoder().encode(JSON.stringify({ t, s: desc.sdp }));
  const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return PREFIX[t] + b64u(new Uint8Array(await new Response(stream).arrayBuffer()));
}

async function unpack(code: string): Promise<RTCSessionDescriptionInit> {
  let clean = code.trim().replace(/\s+/g, '');
  const j = clean.indexOf('#join=');
  if (j >= 0) clean = decodeURIComponent(clean.slice(j + 6));
  const pre = [PREFIX.offer, PREFIX.answer, OLD].find((p) => clean.startsWith(p));
  if (!pre) throw new Error('bad code');
  const bytes = unb64u(clean.slice(pre.length));
  if (bytes[0] === 0xc9) { try { return expand(bytes); } catch { /* maybe deflate data */ } }
  const stream = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const o = JSON.parse(await new Response(stream).text()) as { t: RTCSdpType; s: string };
  if ((o.t !== 'offer' && o.t !== 'answer') || typeof o.s !== 'string') throw new Error('bad code');
  return { type: o.t, sdp: o.s };
}

export class Peer {
  readonly host: boolean;
  private pc: RTCPeerConnection;
  private ch: RTCDataChannel | null = null;
  onMessage: (m: NetMsg) => void = () => {};
  onOpen: () => void = () => {};
  onClose: () => void = () => {};
  private closed = false;
  private dropTimer?: ReturnType<typeof setTimeout>;

  constructor(host: boolean) {
    this.host = host;
    this.pc = new RTCPeerConnection({ iceServers: ICE });
    if (!host) this.pc.ondatachannel = (e) => this.bind(e.channel);
    this.pc.onconnectionstatechange = () => {
      const s = this.pc.connectionState;
      clearTimeout(this.dropTimer);
      if (s === 'failed' || s === 'closed') this.fireClose();
      // 'disconnected' is often a short blip (Wi-Fi hiccup): give it time to recover.
      // Before the channel opens ICE keeps retrying on its own until 'failed', so don't cut it short.
      else if (s === 'disconnected' && this.everOpen) this.dropTimer = setTimeout(() => this.fireClose(), 15000);
    };
  }

  get open(): boolean {
    return this.ch?.readyState === 'open';
  }

  private bind(ch: RTCDataChannel) {
    this.ch = ch;
    ch.onopen = () => {
      this.everOpen = true;
      this.onOpen();
    };
    ch.onclose = () => this.fireClose();
    ch.onmessage = (e) => {
      try {
        this.onMessage(JSON.parse(String(e.data)) as NetMsg);
      } catch {
        /* ignore malformed packets */
      }
    };
  }

  private fireClose() {
    if (this.closed) return;
    this.closed = true;
    this.onClose();
  }

  private async gathered(): Promise<string> {
    if (this.pc.iceGatheringState !== 'complete')
      await new Promise<void>((res) => {
        const done = () => this.pc.iceGatheringState === 'complete' && res();
        this.pc.addEventListener('icegatheringstatechange', done);
        setTimeout(res, 4000); // good enough: host candidates are already in
      });
    return pack(this.pc.localDescription!);
  }

  /** Host step 1: the code to send to the friend. */
  async createOffer(): Promise<string> {
    this.bind(this.pc.createDataChannel('game', { ordered: true }));
    await this.pc.setLocalDescription(await this.pc.createOffer());
    return this.gathered();
  }

  /** Guest: read the host's code, return the reply code. */
  async acceptOffer(code: string): Promise<string> {
    const d = await unpack(code);
    if (d.type !== 'offer') throw new WrongCode('answer');
    await this.pc.setRemoteDescription(d);
    await this.pc.setLocalDescription(await this.pc.createAnswer());
    return this.gathered();
  }

  /** Host step 2: read the friend's reply; the channel opens shortly after. */
  async acceptAnswer(code: string): Promise<void> {
    const d = await unpack(code);
    if (d.type !== 'answer') throw new WrongCode('offer');
    await this.pc.setRemoteDescription(d);
  }

  /** Short tech note for the "lost" toast, so a failed cross-network try can be diagnosed. */
  diag(): string {
    const kinds = (sdp?: string) => {
      const out = new Set<string>();
      for (const m of (sdp ?? '').matchAll(/a=candidate:\S+ 1 (\w+) \d+ (\S+) \d+ typ (\w+)/g))
        out.add(m[3] + (m[2].endsWith('.local') ? '-mdns' : m[2].includes(':') ? '-v6' : '-v4') + (m[1].toLowerCase() === 'tcp' ? '-tcp' : ''));
      return [...out].join(',') || 'none';
    };
    return `${this.everOpen ? 'drop' : this.pc.iceConnectionState} | me ${kinds(this.pc.localDescription?.sdp)} | them ${kinds(this.pc.remoteDescription?.sdp)}`;
  }
  private everOpen = false;

  send(m: NetMsg): void {
    if (this.ch?.readyState === 'open') this.ch.send(JSON.stringify(m));
  }

  close(): void {
    this.send({ t: 'bye' });
    this.closed = true;
    try {
      this.ch?.close();
      this.pc.close();
    } catch {
      /* already closed */
    }
  }
}

/** Same game data on both sides? (Different builds would mean different kitchens and recipes.) */
export function contentVersion(parts: unknown[]): string {
  const s = JSON.stringify(parts);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
