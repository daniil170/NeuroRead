export type AmbientSoundType = "off" | "brown" | "rain" | "drone";

/**
 * Zero-dependency Web Audio API procedural soundscape generator
 * for calm ADHD focus without external audio files.
 */
export class AmbientSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: (AudioBufferSourceNode | OscillatorNode)[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(volume: number): void {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        Math.max(0, Math.min(1, volume)) * 0.45,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  public stop(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already stopped sources
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    }
    this.activeSources = [];
    this.activeNodes = [];
  }

  public start(type: AmbientSoundType, volume = 0.6): void {
    this.stop();
    if (type === "off") return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.setVolume(volume);

    if (type === "brown" || type === "rain") {
      const durationSec = 4;
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * durationSec;
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      if (type === "brown") {
        let lastOut = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 3.2;
        }
      } else {
        // Soft rain pink-textured noise
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2 + white * 0.12) * 0.38;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      if (type === "brown") {
        filter.type = "lowpass";
        filter.frequency.value = 380;
      } else {
        filter.type = "bandpass";
        filter.frequency.value = 1100;
        filter.Q.value = 0.55;
      }

      source.connect(filter);
      filter.connect(this.masterGain);
      source.start();

      this.activeSources.push(source);
      this.activeNodes.push(filter);
      return;
    }

    // Soft warm harmonic ambient drone
    const freqs = [110, 164.81, 220];
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 340;
    filter.connect(this.masterGain);
    this.activeNodes.push(filter);

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      oscGain.gain.value = idx === 0 ? 0.22 : 0.08;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      this.activeSources.push(osc);
      this.activeNodes.push(oscGain);
    });
  }

  public playGentleChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.2);
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
