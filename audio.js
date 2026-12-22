/* Smart Safety Helmet — Web Audio API Piezo Buzzer & Alert Synthesizer */
(function (global) {
  class HelmetAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.volume = 0.22;
      this.lastProximityBeep = 0;
      this.alarmTimer = null;
      this.ringTimer = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(m) {
      this.muted = Boolean(m);
      if (this.muted) {
        this.stopAlarm();
        this.stopRing();
      }
    }

    tone(freq, durationMs, type = 'square', gainScale = 1, delayMs = 0) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const start = ctx.currentTime + delayMs / 1000;
      const end = start + durationMs / 1000;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      const peak = Math.max(0.001, this.volume * gainScale);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    }

    playSafeChime() {
      this.tone(880, 90, 'sine', 0.65, 0);
      this.tone(1174, 130, 'sine', 0.7, 95);
    }

    playClick() {
      this.tone(1600, 35, 'triangle', 0.35, 0);
    }

    playTurnTick(on) {
      this.tone(on ? 920 : 690, 42, 'triangle', 0.25, 0);
    }

    playAlcoholAlert() {
      this.tone(2100, 140, 'sawtooth', 0.55, 0);
      this.tone(1450, 140, 'sawtooth', 0.55, 165);
      this.tone(2100, 180, 'sawtooth', 0.55, 330);
    }

    playSmsSent() {
      this.tone(1046, 80, 'sine', 0.6, 0);
      this.tone(1318, 80, 'sine', 0.6, 90);
      this.tone(1568, 160, 'sine', 0.65, 180);
    }

    tickProximity(distanceCm, active) {
      if (!active || this.muted || distanceCm > 160) return;
      const now = performance.now();
      const interval = Math.max(120, Math.min(1150, (distanceCm - 12) * 8));
      if (now - this.lastProximityBeep >= interval) {
        this.lastProximityBeep = now;
        const freq = distanceCm < 45 ? 2700 : distanceCm < 90 ? 2250 : 1850;
        const dur = distanceCm < 45 ? 65 : 50;
        this.tone(freq, dur, 'square', distanceCm < 45 ? 0.5 : 0.3, 0);
      }
    }

    startAlarm() {
      if (this.alarmTimer || this.muted) return;
      let toggle = false;
      const pulse = () => {
        if (this.muted) return;
        this.tone(toggle ? 2800 : 1950, 160, 'square', 0.65, 0);
        toggle = !toggle;
      };
      pulse();
      this.alarmTimer = setInterval(pulse, 210);
    }

    stopAlarm() {
      if (this.alarmTimer) {
        clearInterval(this.alarmTimer);
        this.alarmTimer = null;
      }
    }

    startRing() {
      if (this.ringTimer || this.muted) return;
      const ringBurst = () => {
        if (this.muted) return;
        this.tone(440, 380, 'sine', 0.5, 0);
        this.tone(480, 380, 'sine', 0.5, 0);
        this.tone(440, 380, 'sine', 0.5, 480);
        this.tone(480, 380, 'sine', 0.5, 480);
      };
      ringBurst();
      this.ringTimer = setInterval(ringBurst, 2400);
    }

    stopRing() {
      if (this.ringTimer) {
        clearInterval(this.ringTimer);
        this.ringTimer = null;
      }
    }
  }

  global.HelmetAudio = HelmetAudio;
})(window);
