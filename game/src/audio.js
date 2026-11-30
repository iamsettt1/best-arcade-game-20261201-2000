// Ember Harvest — audio.
// Tiny synthesized WebAudio blips: no audio files, nothing fetched.
// The context is created on the first user gesture, so browsers never
// block it; M toggles mute, and every cue degrades to silence when the
// context is unavailable.

export function createAudio() {
  const audio = {
    context: null,
    muted: false,

    ensure() {
      if (!this.context) {
        try {
          const Ctor = window.AudioContext ?? window.webkitAudioContext;
          if (!Ctor) return;
          this.context = new Ctor();
        } catch {
          this.context = null;
        }
      }
      if (this.context && this.context.state === 'suspended') {
        this.context.resume().catch(() => {});
      }
    },

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },

    // One short oscillator note with a fast decay envelope.
    blip({ type = 'sine', from = 440, to = 660, seconds = 0.12, gain = 0.12 }) {
      if (this.muted || !this.context) return;
      try {
        const now = this.context.currentTime;
        const osc = this.context.createOscillator();
        const amp = this.context.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(from, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
        amp.gain.setValueAtTime(gain, now);
        amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
        osc.connect(amp);
        amp.connect(this.context.destination);
        osc.start(now);
        osc.stop(now + seconds + 0.02);
      } catch {
        // Sound is garnish: a failed blip never breaks the game.
      }
    },

    play(event) {
      if (this.muted) return;
      this.ensure();
      if (!this.context) return;
      switch (event) {
        case 'pickup':
          this.blip({ type: 'sine', from: 620, to: 980, seconds: 0.1, gain: 0.1 });
          break;
        case 'pulse':
          this.blip({ type: 'triangle', from: 220, to: 60, seconds: 0.35, gain: 0.16 });
          break;
        case 'detonate':
          this.blip({ type: 'square', from: 180, to: 40, seconds: 0.22, gain: 0.12 });
          break;
        case 'hit':
          this.blip({ type: 'sawtooth', from: 160, to: 45, seconds: 0.4, gain: 0.18 });
          break;
        case 'clear':
          this.blip({ type: 'sine', from: 520, to: 520, seconds: 0.12, gain: 0.12 });
          setTimeout(() => this.blip({ type: 'sine', from: 660, to: 660, seconds: 0.12, gain: 0.12 }), 110);
          setTimeout(() => this.blip({ type: 'sine', from: 880, to: 880, seconds: 0.2, gain: 0.12 }), 220);
          break;
        case 'over':
          this.blip({ type: 'sawtooth', from: 320, to: 60, seconds: 0.7, gain: 0.14 });
          break;
        default:
          break;
      }
    },
  };
  return audio;
}
