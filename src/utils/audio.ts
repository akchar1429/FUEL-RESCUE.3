/**
 * Audio feedback manager utilizing the standard Web Audio API (`AudioContext`).
 * Synthesizes dynamic emergency siren frequencies and dispatch alert tones without
 * requiring external MP3 or audio asset downloads.
 */
class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  /**
   * Initializes or resumes the Web Audio Context lazily upon first user interaction
   * to comply with browser autoplay policies.
   */
  private initCtx(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Updates mute state for all acoustic notifications.
   * @param muted Boolean flag indicating whether sound is muted
   */
  public setMuted(muted: boolean): void {
    this.isMuted = muted;
  }

  /**
   * Returns current mute setting.
   */
  public getIsMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Synthesizes a high-urgency alternating sawtooth warble alarm for zero-fuel emergencies.
   */
  public playDryAlertAlarm(): void {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      // High urgency double warble beep
      [0, 0.22, 0.44].forEach((offset, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880 + (idx % 2 === 0 ? 100 : -100), now + offset);
        osc.frequency.exponentialRampToValueAtTime(1320, now + offset + 0.12);

        gain.gain.setValueAtTime(0.18, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + offset);
        osc.stop(now + offset + 0.2);
      });
    } catch {
      // Audio context might fail if user hasn't interacted yet
    }
  }

  /**
   * Synthesizes an arpeggiated 4-note chime signaling an incoming emergency ticket
   * at the petrol pump operator console.
   */
  public playStationIncomingChime(): void {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      notes.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.1);

        gain.gain.setValueAtTime(0.15, now + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.35);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + i * 0.1);
        osc.stop(now + i * 0.1 + 0.38);
      });
    } catch {
      // Audio failure safely ignored
    }
  }

  /**
   * Synthesizes a confirmation tone when a roadside runner unit is dispatched.
   */
  public playDispatchAssignedTone(): void {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);

        gain.gain.setValueAtTime(0.12, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.28);
      });
    } catch {
      // Ignore
    }
  }

  /**
   * Synthesizes a pleasant C-major chord confirming refuel completion and emergency resolution.
   */
  public playSuccessChime(): void {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.85);
      });
    } catch {
      // Ignore
    }
  }
}

export const soundManager = new SoundManager();
