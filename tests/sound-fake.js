// A minimal fake WebAudio context for the sound tests: records params, connections, starts and stops.
export class FakeParam {
  constructor(value = 1) { this.value = value; this.events = []; }
  setValueAtTime(value, time) { this.events.push({ type: "set", value, time }); this.value = value; }
  linearRampToValueAtTime(value, time) { this.events.push({ type: "linear", value, time }); }
  exponentialRampToValueAtTime(value, time) { this.events.push({ type: "exp", value, time }); }
  cancelScheduledValues(time) { this.events.push({ type: "cancel", time }); }
}
export class FakeNode {
  constructor(kind) { this.kind = kind; this.connections = []; this.disconnects = 0; }
  connect(node) { this.connections.push(node); return node; }
  disconnect() { this.connections = []; this.disconnects++; }
}
class FakeSource extends FakeNode {
  constructor(kind) { super(kind); this.frequency = new FakeParam(440); this.detune = new FakeParam(0); this.playbackRate = new FakeParam(1); this.starts = []; this.stops = []; }
  start(time, offset) { this.starts.push(time); this.offset = offset; }
  stop(time) { this.stops.push(time); }
}
export class FakeCtx {
  constructor({ without = [], throws = [] } = {}) {
    this.currentTime = 0; this.sampleRate = 8000; this.destination = new FakeNode("destination"); this.nodes = [];
    for (const m of without) this[m] = undefined;
    for (const m of throws) this[m] = () => { throw new Error("unsupported"); };
  }
  track(n) { this.nodes.push(n); return n; }
  createGain() { const g = new FakeNode("gain"); g.gain = new FakeParam(1); return this.track(g); }
  createBiquadFilter() { const f = new FakeNode("filter"); f.type = "lowpass"; f.frequency = new FakeParam(350); f.Q = new FakeParam(1); return this.track(f); }
  createConvolver() { const c = new FakeNode("convolver"); c.buffer = null; return this.track(c); }
  createDynamicsCompressor() {
    const c = new FakeNode("compressor");
    for (const k of ["threshold", "ratio", "attack", "release", "knee"]) c[k] = new FakeParam(0);
    return this.track(c);
  }
  createBuffer(channels, length, rate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { numberOfChannels: channels, length, sampleRate: rate, duration: length / rate, getChannelData: (i) => data[i] };
  }
  createWaveShaper() { const w = new FakeNode("shaper"); w.curve = null; return this.track(w); }
  createOscillator() { const o = new FakeSource("osc"); o.type = "sine"; return this.track(o); }
  createBufferSource() { const s = new FakeSource("buffer"); return this.track(s); }
  of(kind) { return this.nodes.filter((n) => n.kind === kind); }
}
// A seeded rng for deterministic block and recipe tests.
export function seeded(seed = 1) {
  let x = seed >>> 0 || 1;
  return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
}
