/**
 * Procedural Sound Engine for Cursed Tournament
 * Uses Web Audio API to generate dark, Quake-style sound effects
 */

class SoundEngine {
    private ctx: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private spinOsc: OscillatorNode | null = null;
    private spinGain: GainNode | null = null;
    private _muted = false;
    private bgMusic: HTMLAudioElement | null = null;
    private bgMusicGain: GainNode | null = null;

    private getCtx(): AudioContext {
        if (!this.ctx) {
            this.ctx = new AudioContext();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.4;
            this.masterGain.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        return this.ctx;
    }

    private getMaster(): GainNode {
        this.getCtx();
        return this.masterGain!;
    }

    get muted() { return this._muted; }
    set muted(val: boolean) { this._muted = val; }

    /**
     * Ritual click - dark mechanical tick with metallic resonance
     * Pitch rises as clickNumber increases (building tension)
     */
    ritualClick(clickNumber: number, maxClicks: number) {
        if (this._muted) return;
        const ctx = this.getCtx();
        const master = this.getMaster();
        const now = ctx.currentTime;

        // Rising pitch based on progress
        const progress = clickNumber / maxClicks;
        const baseFreq = 200 + progress * 400; // 200Hz -> 600Hz

        // Short noise burst (mechanical click)
        const bufferSize = ctx.sampleRate * 0.03; // 30ms
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            const t = i / bufferSize;
            data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 30);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        // Bandpass filter for metallic character
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = baseFreq;
        filter.Q.value = 15 + progress * 15;

        // Envelope
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.6 + progress * 0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        noise.start(now);
        noise.stop(now + 0.1);

        // Add a tonal "ping" for the last few clicks
        if (progress > 0.6) {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(baseFreq * 2, now);
            osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.05);

            const oscGain = ctx.createGain();
            oscGain.gain.setValueAtTime(0.15 * progress, now);
            oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

            osc.connect(oscGain);
            oscGain.connect(master);
            osc.start(now);
            osc.stop(now + 0.08);
        }
    }

    /**
     * Start spinning sound - dark, ominous rising drone with industrial ticking
     */
    startSpinning(durationSeconds: number) {
        if (this._muted) return;
        const ctx = this.getCtx();
        const master = this.getMaster();
        const now = ctx.currentTime;

        // Deep drone oscillator
        const drone = ctx.createOscillator();
        drone.type = 'sawtooth';
        drone.frequency.setValueAtTime(40, now);
        drone.frequency.linearRampToValueAtTime(80, now + durationSeconds);

        // Sub bass
        const sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(30, now);
        sub.frequency.linearRampToValueAtTime(50, now + durationSeconds);

        // Low-pass filter for dark tone
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(200, now);
        filter.frequency.linearRampToValueAtTime(800, now + durationSeconds);
        filter.Q.value = 5;

        // Tremolo for "spinning" feel
        const lfo = ctx.createOscillator();
        lfo.type = 'square';
        lfo.frequency.setValueAtTime(3, now);
        lfo.frequency.linearRampToValueAtTime(15, now + durationSeconds * 0.5);
        lfo.frequency.linearRampToValueAtTime(4, now + durationSeconds);

        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.3;

        const tremoloGain = ctx.createGain();
        tremoloGain.gain.value = 0.7;

        lfo.connect(lfoGain);
        lfoGain.connect(tremoloGain.gain);

        // Master envelope for spin sound
        this.spinGain = ctx.createGain();
        this.spinGain.gain.setValueAtTime(0, now);
        this.spinGain.gain.linearRampToValueAtTime(0.25, now + 0.5);
        this.spinGain.gain.setValueAtTime(0.25, now + durationSeconds - 1);
        this.spinGain.gain.linearRampToValueAtTime(0.08, now + durationSeconds);

        // Connect chain
        drone.connect(filter);
        sub.connect(filter);
        filter.connect(tremoloGain);
        tremoloGain.connect(this.spinGain);
        this.spinGain.connect(master);

        drone.start(now);
        sub.start(now);
        lfo.start(now);

        // Schedule stop
        drone.stop(now + durationSeconds + 0.5);
        sub.stop(now + durationSeconds + 0.5);
        lfo.stop(now + durationSeconds + 0.5);

        // Store reference for early stop if needed
        this.spinOsc = drone;
    }

    /**
     * Stop spinning sound (fade out)
     */
    stopSpinning() {
        if (this.spinGain && this.ctx) {
            const now = this.ctx.currentTime;
            this.spinGain.gain.cancelScheduledValues(now);
            this.spinGain.gain.setValueAtTime(this.spinGain.gain.value, now);
            this.spinGain.gain.linearRampToValueAtTime(0, now + 0.3);
        }
    }

    /**
     * Reveal sound - epic dark stinger with demonic bass hit
     */
    playReveal() {
        if (this._muted) return;
        const ctx = this.getCtx();
        const master = this.getMaster();
        const now = ctx.currentTime;

        // 1. Deep impact hit
        const impact = ctx.createOscillator();
        impact.type = 'sine';
        impact.frequency.setValueAtTime(80, now);
        impact.frequency.exponentialRampToValueAtTime(25, now + 0.8);

        const impactGain = ctx.createGain();
        impactGain.gain.setValueAtTime(0.8, now);
        impactGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

        // Distortion for grit
        const distortion = ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
            const x = (i * 2) / 256 - 1;
            curve[i] = (Math.PI + 10) * x / (Math.PI + 10 * Math.abs(x));
        }
        distortion.curve = curve;

        impact.connect(distortion);
        distortion.connect(impactGain);
        impactGain.connect(master);
        impact.start(now);
        impact.stop(now + 1.2);

        // 2. Metallic crash noise
        const crashDuration = 0.3;
        const crashBuffer = ctx.createBuffer(1, ctx.sampleRate * crashDuration, ctx.sampleRate);
        const crashData = crashBuffer.getChannelData(0);
        for (let i = 0; i < crashData.length; i++) {
            const t = i / crashData.length;
            crashData[i] = (Math.random() * 2 - 1) * Math.exp(-t * 8);
        }
        const crash = ctx.createBufferSource();
        crash.buffer = crashBuffer;

        const crashFilter = ctx.createBiquadFilter();
        crashFilter.type = 'highpass';
        crashFilter.frequency.value = 2000;

        const crashGain = ctx.createGain();
        crashGain.gain.setValueAtTime(0.3, now);
        crashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

        crash.connect(crashFilter);
        crashFilter.connect(crashGain);
        crashGain.connect(master);
        crash.start(now);

        // 3. Eerie chord (dark minor)
        const chordFreqs = [110, 130.81, 164.81, 220]; // Am chord
        chordFreqs.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            osc.type = idx < 2 ? 'sawtooth' : 'triangle';
            osc.frequency.value = freq;

            const chordFilter = ctx.createBiquadFilter();
            chordFilter.type = 'lowpass';
            chordFilter.frequency.setValueAtTime(1000, now);
            chordFilter.frequency.linearRampToValueAtTime(300, now + 2);

            const chordGain = ctx.createGain();
            chordGain.gain.setValueAtTime(0, now);
            chordGain.gain.linearRampToValueAtTime(0.08, now + 0.1);
            chordGain.gain.setValueAtTime(0.08, now + 0.8);
            chordGain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);

            osc.connect(chordFilter);
            chordFilter.connect(chordGain);
            chordGain.connect(master);
            osc.start(now);
            osc.stop(now + 2.8);
        });

        // 4. Reverse-like rise into the hit
        const riser = ctx.createOscillator();
        riser.type = 'sawtooth';
        riser.frequency.setValueAtTime(2000, now);
        riser.frequency.exponentialRampToValueAtTime(100, now + 0.15);

        const riserGain = ctx.createGain();
        riserGain.gain.setValueAtTime(0.15, now);
        riserGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

        riser.connect(riserGain);
        riserGain.connect(master);
        riser.start(now);
        riser.stop(now + 0.25);
    }

    /**
     * Start background music loop (CursedAudio.mp3)
     * Plays forever in loop. Use muteBackgroundMusic/unmuteBackgroundMusic to control volume.
     */
    startBackgroundMusic() {
        if (this.bgMusic) return; // Already playing

        const ctx = this.getCtx();
        const master = this.getMaster();

        const audio = new Audio('/cursed turnament/CursedAudio.mp3');
        audio.loop = true;
        audio.crossOrigin = 'anonymous';

        const source = ctx.createMediaElementSource(audio);
        const gainNode = ctx.createGain();
        const targetVolume = this._muted ? 0 : 0.5;
        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(targetVolume, ctx.currentTime + 1);

        source.connect(gainNode);
        gainNode.connect(master);

        audio.play().catch(() => { });
        this.bgMusic = audio;
        this.bgMusicGain = gainNode;
    }

    /**
     * Mute background music (volume to 0, keeps playing)
     */
    muteBackgroundMusic() {
        if (this.bgMusicGain && this.ctx) {
            const now = this.ctx.currentTime;
            this.bgMusicGain.gain.cancelScheduledValues(now);
            this.bgMusicGain.gain.setValueAtTime(this.bgMusicGain.gain.value, now);
            this.bgMusicGain.gain.linearRampToValueAtTime(0, now + 0.3);
        }
    }

    /**
     * Unmute background music (volume back to 0.5)
     */
    unmuteBackgroundMusic() {
        if (this.bgMusicGain && this.ctx) {
            const now = this.ctx.currentTime;
            this.bgMusicGain.gain.cancelScheduledValues(now);
            this.bgMusicGain.gain.setValueAtTime(this.bgMusicGain.gain.value, now);
            this.bgMusicGain.gain.linearRampToValueAtTime(0.5, now + 0.3);
        }
    }

    /**
     * Stop background music completely (cleanup only)
     */
    stopBackgroundMusic() {
        if (this.bgMusic) {
            this.bgMusic.pause();
            this.bgMusic.currentTime = 0;
            this.bgMusic = null;
            this.bgMusicGain = null;
        }
    }

    /**
     * Cleanup
     */
    destroy() {
        this.stopSpinning();
        this.stopBackgroundMusic();
        if (this.ctx) {
            this.ctx.close();
            this.ctx = null;
        }
    }
}

// Singleton instance
export const soundEngine = new SoundEngine();
