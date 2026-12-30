/** Anyone's idea of their own address on the internet comes from one of these. Nothing about the game goes through them. */
const HELP: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
/** The longest to wait for the ways there are to be found, and how long to give the rest once there's a good one. */
const PATIENCE = 1800;
const STRAGGLERS = 150;
const BLIP = 6000;

/**
 * A direct line between two browsers. `sure` messages always arrive, in order. `quick` ones may get lost, which is fine
 * for things that will be out of date in a moment anyway.
 */
export class Link {
  onMessage: (message: unknown) => void = () => {};
  onOpen: () => void = () => {};
  onClose: () => void = () => {};
  private readonly peer = new RTCPeerConnection({ iceServers: HELP });
  private readonly sureLine = this.peer.createDataChannel('sure', { negotiated: true, id: 0 });
  private readonly quickLine = this.peer.createDataChannel('quick', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
  private done = false;
  private open = false;
  private worry: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    for (const line of [this.sureLine, this.quickLine]) {
      line.onmessage = (e) => { try { this.onMessage(JSON.parse(String(e.data))); } catch { /* not one of ours */ } };
      line.onopen = () => { if (!this.open && this.sureLine.readyState === 'open' && this.quickLine.readyState === 'open') { this.open = true; this.onOpen(); } };
      line.onclose = () => this.close();
    }
    this.peer.onconnectionstatechange = () => {
      const { connectionState: state } = this.peer;
      clearTimeout(this.worry);
      if (state === 'failed' || state === 'closed') this.close();
      // A blip mends itself. Browsers can take half a minute to call it anything worse, and that's too long to stand still.
      if (state === 'disconnected') this.worry = setTimeout(() => this.close(), BLIP);
    };
  }

  get ready(): boolean {
    return this.open && !this.done;
  }

  sure(message: unknown): void {
    if (this.sureLine.readyState === 'open') this.sureLine.send(JSON.stringify(message));
  }

  quick(message: unknown): void {
    // If the line's clogged, skip one. There'll be another along in a twentieth of a second.
    if (this.quickLine.readyState === 'open' && this.quickLine.bufferedAmount < 60_000) this.quickLine.send(JSON.stringify(message));
  }

  /** "Here's how to reach me." Waits a moment to find out all the ways there are. */
  private async card(): Promise<string> {
    if (this.peer.iceGatheringState !== 'complete') {
      await new Promise<void>((done) => {
        setTimeout(done, PATIENCE);
        this.peer.addEventListener('icegatheringstatechange', () => { if (this.peer.iceGatheringState === 'complete') done(); });
        // An address the rest of the internet can use is the one that matters.
        this.peer.addEventListener('icecandidate', (e) => { if (e.candidate?.type === 'srflx') setTimeout(done, STRAGGLERS); });
      });
    }
    return this.peer.localDescription!.sdp;
  }

  async offer(): Promise<string> {
    await this.peer.setLocalDescription(await this.peer.createOffer());
    return this.card();
  }

  async answer(offer: string): Promise<string> {
    await this.peer.setRemoteDescription({ type: 'offer', sdp: offer });
    await this.peer.setLocalDescription(await this.peer.createAnswer());
    return this.card();
  }

  async accept(answer: string): Promise<void> {
    await this.peer.setRemoteDescription({ type: 'answer', sdp: answer });
  }

  close(): void {
    if (this.done) return;
    this.done = true;
    clearTimeout(this.worry);
    this.peer.close();
    this.onClose();
  }
}
