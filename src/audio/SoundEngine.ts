export type SoundEffectType =
  | 'click'
  | 'cash'
  | 'repair'
  | 'paint'
  | 'clean'
  | 'horn'
  | 'gavel'
  | 'error';

/**
 * Offline-ready Web Audio API sound synthesizer supporting UI, workshop,
 * auction gavel, car horn, and dynamic vehicle engine RPM audio.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private roadNoiseSource: AudioBufferSourceNode | null = null;
  private roadNoiseFilter: BiquadFilterNode | null = null;
  private roadNoiseGain: GainNode | null = null;
  enabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  startEngineLoop(): void {
    if (!this.enabled) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx || this.engineOsc) return;

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.value = 54;
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      gain.gain.value = 0.035;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      this.engineOsc = osc;
      this.engineFilter = filter;
      this.engineGain = gain;

      const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const noiseData = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseData.length; i++) {
        noiseData[i] = (Math.random() * 2 - 1) * 0.12;
      }
      const roadNoise = ctx.createBufferSource();
      const roadFilter = ctx.createBiquadFilter();
      const roadGain = ctx.createGain();
      roadNoise.buffer = noiseBuffer;
      roadNoise.loop = true;
      roadFilter.type = 'lowpass';
      roadFilter.frequency.value = 420;
      roadGain.gain.value = 0.002;
      roadNoise.connect(roadFilter);
      roadFilter.connect(roadGain);
      roadGain.connect(ctx.destination);
      roadNoise.start();
      this.roadNoiseSource = roadNoise;
      this.roadNoiseFilter = roadFilter;
      this.roadNoiseGain = roadGain;
    } catch {
      // Ignore audio errors
    }
  }

  updateEngineRpm(speedRatio: number): void {
    if (!this.enabled) {
      this.stopEngineLoop();
      return;
    }
    if (!this.engineOsc || !this.engineGain || !this.engineFilter || !this.ctx) {
      return;
    }
    const clamped = Math.max(0, Math.min(1, Math.abs(speedRatio)));
    const now = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(52 + clamped * 96, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(240 + clamped * 520, now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.025 + clamped * 0.035, now, 0.08);
    this.roadNoiseFilter?.frequency.setTargetAtTime(320 + clamped * 900, now, 0.1);
    this.roadNoiseGain?.gain.setTargetAtTime(0.002 + clamped * 0.014, now, 0.1);
  }

  stopEngineLoop(): void {
    try {
      if (this.engineOsc) {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      }
      this.engineFilter?.disconnect();
      this.engineGain?.disconnect();
      this.roadNoiseSource?.stop();
      this.roadNoiseSource?.disconnect();
      this.roadNoiseFilter?.disconnect();
      this.roadNoiseGain?.disconnect();
    } catch {
      // Ignore already-stopped nodes
    }
    this.engineOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.roadNoiseSource = null;
    this.roadNoiseFilter = null;
    this.roadNoiseGain = null;
  }

  play(type: SoundEffectType): void {
    if (!this.enabled) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (type === 'paint') {
        const bufferSize = Math.floor(ctx.sampleRate * 0.18);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.35;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2200;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.08, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        noise.connect(filter);
        filter.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);
        return;
      }

      if (type === 'horn') {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc1.frequency.setValueAtTime(340, now);
        osc2.frequency.setValueAtTime(425, now);
        gain.gain.setValueAtTime(0.075, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.29);
        osc2.stop(now + 0.29);
        return;
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'click') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.05);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.start(now);
        osc.stop(now + 0.06);
      } else if (type === 'cash') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1318.5, now + 0.08);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === 'gavel') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.12);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'repair') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.linearRampToValueAtTime(420, now + 0.14);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (type === 'clean') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.16);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.start(now);
        osc.stop(now + 0.2);
      } else {
        osc.type = 'square';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.setValueAtTime(120, now + 0.08);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.19);
      }
    } catch {
      // Ignore blocked AudioContext before user gesture
    }
  }
}
