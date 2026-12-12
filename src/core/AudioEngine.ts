export class AudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicEnabled = true;
  private rainActive = false;

  // Continuous SFX nodes
  private grindGain: GainNode | null = null;
  private grindOsc: OscillatorNode | null = null;
  private grindFilter: BiquadFilterNode | null = null;

  private espressoGain: GainNode | null = null;
  private espressoOsc: OscillatorNode | null = null;

  private steamGain: GainNode | null = null;
  private steamFilter: BiquadFilterNode | null = null;

  private pourGain: GainNode | null = null;
  private pourFilter: BiquadFilterNode | null = null;

  // Cozy ambient rain & lofi music nodes
  private rainGain: GainNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private lofiTimer: number | null = null;
  private lofiStep = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
      this.setupLoops();
      this.startLofiScheduler();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.applyAmbienceGains();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopAllLoops();
    }
    this.applyAmbienceGains();
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.applyAmbienceGains();
  }

  public setRainAmbience(active: boolean): void {
    this.rainActive = active;
    this.applyAmbienceGains();
  }

  private applyAmbienceGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(this.rainActive && !this.muted ? 0.055 : 0, now, 0.35);
    }
    if (this.musicMasterGain) {
      this.musicMasterGain.gain.setTargetAtTime(
        this.musicEnabled && !this.muted ? 0.11 : 0,
        now,
        0.25
      );
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr * 2, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private setupLoops(): void {
    if (!this.ctx || !this.noiseBuffer) return;

    // 1. Grinder motor + bean crunch
    const gNoise = this.ctx.createBufferSource();
    gNoise.buffer = this.noiseBuffer;
    gNoise.loop = true;
    const gFilter = this.ctx.createBiquadFilter();
    gFilter.type = 'bandpass';
    gFilter.frequency.value = 520;
    gFilter.Q.value = 1.4;
    const gOsc = this.ctx.createOscillator();
    gOsc.type = 'sawtooth';
    gOsc.frequency.value = 92;
    const gGain = this.ctx.createGain();
    gGain.gain.value = 0;
    const oscSub = this.ctx.createGain();
    oscSub.gain.value = 0.16;

    gNoise.connect(gFilter);
    gFilter.connect(gGain);
    gOsc.connect(oscSub);
    oscSub.connect(gGain);
    gGain.connect(this.ctx.destination);
    gNoise.start();
    gOsc.start();
    this.grindGain = gGain;
    this.grindOsc = gOsc;
    this.grindFilter = gFilter;

    // 2. Espresso pump hum + liquid trickle
    const eNoise = this.ctx.createBufferSource();
    eNoise.buffer = this.noiseBuffer;
    eNoise.loop = true;
    const eFilter = this.ctx.createBiquadFilter();
    eFilter.type = 'lowpass';
    eFilter.frequency.value = 420;
    const eOsc = this.ctx.createOscillator();
    eOsc.type = 'triangle';
    eOsc.frequency.value = 60;
    const eOscGain = this.ctx.createGain();
    eOscGain.gain.value = 0.25;
    const eGain = this.ctx.createGain();
    eGain.gain.value = 0;

    eNoise.connect(eFilter);
    eFilter.connect(eGain);
    eOsc.connect(eOscGain);
    eOscGain.connect(eGain);
    eGain.connect(this.ctx.destination);
    eNoise.start();
    eOsc.start();
    this.espressoGain = eGain;
    this.espressoOsc = eOsc;

    // 3. Milk steam wand hiss
    const sNoise = this.ctx.createBufferSource();
    sNoise.buffer = this.noiseBuffer;
    sNoise.loop = true;
    const sFilter = this.ctx.createBiquadFilter();
    sFilter.type = 'bandpass';
    sFilter.frequency.value = 2400;
    sFilter.Q.value = 1.1;
    const sGain = this.ctx.createGain();
    sGain.gain.value = 0;

    sNoise.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(this.ctx.destination);
    sNoise.start();
    this.steamGain = sGain;
    this.steamFilter = sFilter;

    // 4. Gentle milk pouring stream
    const pNoise = this.ctx.createBufferSource();
    pNoise.buffer = this.noiseBuffer;
    pNoise.loop = true;
    const pFilter = this.ctx.createBiquadFilter();
    pFilter.type = 'bandpass';
    pFilter.frequency.value = 1100;
    pFilter.Q.value = 2.0;
    const pGain = this.ctx.createGain();
    pGain.gain.value = 0;

    pNoise.connect(pFilter);
    pFilter.connect(pGain);
    pGain.connect(this.ctx.destination);
    pNoise.start();
    this.pourGain = pGain;
    this.pourFilter = pFilter;

    // 5. Cozy rain-on-window patter loop
    const rNoise = this.ctx.createBufferSource();
    rNoise.buffer = this.noiseBuffer;
    rNoise.loop = true;
    const rFilter = this.ctx.createBiquadFilter();
    rFilter.type = 'lowpass';
    rFilter.frequency.value = 950;
    const rGain = this.ctx.createGain();
    rGain.gain.value = 0;

    rNoise.connect(rFilter);
    rFilter.connect(rGain);
    rGain.connect(this.ctx.destination);
    rNoise.start();
    this.rainGain = rGain;

    // 6. Warm Lofi electric piano master bus
    const mFilter = this.ctx.createBiquadFilter();
    mFilter.type = 'lowpass';
    mFilter.frequency.value = 1150;
    const mGain = this.ctx.createGain();
    mGain.gain.value = 0;
    mFilter.connect(mGain);
    mGain.connect(this.ctx.destination);
    this.musicMasterGain = mGain;
    (this.musicMasterGain as unknown as { _input: BiquadFilterNode })._input = mFilter;
  }

  private startLofiScheduler(): void {
    if (this.lofiTimer !== null) return;
    // Cozy Rhodes Maj7 / Min9 progression in C major (FMaj7 -> Em7 -> Dm9 -> CMaj7)
    const chords: number[][] = [
      [174.61, 220.0, 261.63, 329.63], // FMaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [130.81, 196.0, 246.94, 329.63], // CMaj7
    ];

    const playChord = () => {
      if (!this.ctx || !this.musicMasterGain || this.muted || !this.musicEnabled) return;
      if (this.ctx.state !== 'running') return;
      const input = (this.musicMasterGain as unknown as { _input: BiquadFilterNode })._input;
      const chord = chords[this.lofiStep % chords.length];
      this.lofiStep++;
      const now = this.ctx.currentTime;

      chord.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        // Slight warm tape detune for genuine cozy lofi feel
        osc.frequency.setValueAtTime(freq * (1 + (Math.random() - 0.5) * 0.004), now + i * 0.045);

        env.gain.setValueAtTime(0.0005, now + i * 0.045);
        env.gain.linearRampToValueAtTime(i === 0 ? 0.24 : 0.14, now + i * 0.045 + 0.14);
        env.gain.exponentialRampToValueAtTime(0.001, now + 2.9);

        osc.connect(env);
        env.connect(input);
        osc.start(now + i * 0.045);
        osc.stop(now + 3.0);
      });
    };

    playChord();
    this.lofiTimer = window.setInterval(playChord, 3100);
  }

  public stopAllLoops(): void {
    const now = this.ctx?.currentTime ?? 0;
    this.grindGain?.gain.setTargetAtTime(0, now, 0.04);
    this.espressoGain?.gain.setTargetAtTime(0, now, 0.05);
    this.steamGain?.gain.setTargetAtTime(0, now, 0.05);
    this.pourGain?.gain.setTargetAtTime(0, now, 0.04);
  }

  public setGrind(active: boolean): void {
    if (!this.ctx || !this.grindGain || !this.grindOsc || !this.grindFilter) return;
    const now = this.ctx.currentTime;
    const target = active && !this.muted ? 0.14 : 0;
    this.grindGain.gain.setTargetAtTime(target, now, 0.04);
    if (active) {
      this.grindOsc.frequency.setTargetAtTime(88 + Math.random() * 14, now, 0.05);
      this.grindFilter.frequency.setTargetAtTime(480 + Math.random() * 240, now, 0.05);
    }
  }

  public setEspresso(active: boolean, pressureNorm = 1): void {
    if (!this.ctx || !this.espressoGain || !this.espressoOsc) return;
    const now = this.ctx.currentTime;
    const target = active && !this.muted ? 0.12 : 0;
    this.espressoGain.gain.setTargetAtTime(target, now, 0.08);
    this.espressoOsc.frequency.setTargetAtTime(54 + pressureNorm * 14, now, 0.1);
  }

  public setSteam(active: boolean, depthNorm: number): void {
    if (!this.ctx || !this.steamGain || !this.steamFilter) return;
    const now = this.ctx.currentTime;
    const target = active && !this.muted ? 0.13 : 0;
    this.steamGain.gain.setTargetAtTime(target, now, 0.05);
    const freq = depthNorm < 0.3 ? 3800 : depthNorm <= 0.68 ? 1950 : 720;
    this.steamFilter.frequency.setTargetAtTime(freq, now, 0.06);
  }

  public setPour(active: boolean, heightNorm: number): void {
    if (!this.ctx || !this.pourGain || !this.pourFilter) return;
    const now = this.ctx.currentTime;
    const target = active && !this.muted ? 0.085 : 0;
    this.pourGain.gain.setTargetAtTime(target, now, 0.04);
    this.pourFilter.frequency.setTargetAtTime(750 + heightNorm * 750, now, 0.06);
  }

  public playThud(freq = 140): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playKnockBox(): void {
    if (this.muted || !this.ctx) return;
    this.playThud(190);
    setTimeout(() => this.playThud(115), 75);
  }

  public playIceClink(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const base = 1850 + Math.random() * 480;
    [base, base * 1.48].forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.03);
      gain.gain.setValueAtTime(idx === 0 ? 0.14 : 0.07, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.24);
    });
  }

  public playClunk(): void {
    if (this.muted || !this.ctx) return;
    this.playThud(220);
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.12);
    gain.gain.setValueAtTime(0.11, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now + 0.04);
    osc.stop(now + 0.14);
  }

  public playBell(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const harmonics = [1568, 3136, 4680];
    harmonics.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      const amp = idx === 0 ? 0.22 : idx === 1 ? 0.09 : 0.04;
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + (1.7 - idx * 0.4));
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.8);
    });
  }

  public playChime(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      gain.gain.setValueAtTime(0.09, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.36);
    });
  }
}
