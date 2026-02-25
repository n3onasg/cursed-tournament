/**
 * Procedural Sound Engine for Cursed Tournament
 * Uses Web Audio API to generate dark, Quake-style sound effects
 */

class SoundEngine {
    private ctx: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private spinOsc: OscillatorNode | null = null;
    private spinGain: GainNode | null = null;
    private spinAudio: HTMLAudioElement | null = null;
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
     * Start spinning sound - plays humm.mp3 during carousel spin
     */
    startSpinning(durationSeconds: number) {
        if (this._muted) return;
        this.stopSpinning();

        const ctx = this.getCtx();
        const master = this.getMaster();

        const audio = new Audio('/cursed turnament/humm.mp3');
        audio.loop = true;
        audio.crossOrigin = 'anonymous';

        const source = ctx.createMediaElementSource(audio);
        this.spinGain = ctx.createGain();
        const now = ctx.currentTime;
        this.spinGain.gain.setValueAtTime(0, now);
        this.spinGain.gain.linearRampToValueAtTime(0.7, now + 0.5);

        source.connect(this.spinGain);
        this.spinGain.connect(master);

        audio.play().catch(() => { });
        this.spinAudio = audio;
    }

    /**
     * Stop spinning sound (fade out and pause audio)
     */
    stopSpinning() {
        if (this.spinGain && this.ctx) {
            const now = this.ctx.currentTime;
            this.spinGain.gain.cancelScheduledValues(now);
            this.spinGain.gain.setValueAtTime(this.spinGain.gain.value, now);
            this.spinGain.gain.linearRampToValueAtTime(0, now + 0.3);
        }
        if (this.spinAudio) {
            const audio = this.spinAudio;
            setTimeout(() => {
                audio.pause();
                audio.currentTime = 0;
            }, 400);
            this.spinAudio = null;
        }
    }

    /**
     * Reveal sound - plays scream.mp3 when curse card appears
     */
    playReveal() {
        if (this._muted) return;
        const ctx = this.getCtx();
        const master = this.getMaster();

        const audio = new Audio('/cursed turnament/scream.mp3');
        audio.crossOrigin = 'anonymous';

        const source = ctx.createMediaElementSource(audio);
        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.8, ctx.currentTime);

        source.connect(gainNode);
        gainNode.connect(master);

        audio.play().catch(() => { });
    }

    /**
     * Start background music loop (CursedAudio.mp3)
     * Plays forever in loop. Use muteBackgroundMusic/unmuteBackgroundMusic to control volume.
     */
    startBackgroundMusic() {
        // If audio element exists but is paused (autoplay was blocked), retry play
        if (this.bgMusic) {
            if (this.bgMusic.paused) {
                this.bgMusic.play().catch(() => { });
            }
            return;
        }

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
