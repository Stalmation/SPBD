(function () {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    let context = null;
    let master = null;
    let musicGain = null;
    let musicTimer = null;
    let musicStep = 0;
    localStorage.removeItem('spbdMuted');
    let muted = false;
    let lastGameOverAt = 0;

    function ensure() {
        if (!AudioContextClass) return null;
        if (!context) {
            context = new AudioContextClass();
            master = context.createGain();
            master.gain.value = muted ? 0 : 0.9;
            master.connect(context.destination);
            musicGain = context.createGain();
            musicGain.gain.value = 0.28;
            musicGain.connect(master);
        }
        if (context.state === 'suspended') context.resume().catch(function () {});
        return context;
    }

    function tone(freq, duration, type, gainValue, when, destination) {
        const ctx = ensure();
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = when || ctx.currentTime;
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(gainValue || 0.08, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        osc.connect(gain);
        gain.connect(destination || master);
        osc.start(start);
        osc.stop(start + duration + 0.02);
    }

    function play(name) {
        const ctx = ensure();
        if (!ctx || muted) return;
        const now = ctx.currentTime;
        if (name === 'game_over') {
            if (Date.now() - lastGameOverAt < 700) return;
            lastGameOverAt = Date.now();
        }
        if (name === 'select' || name === 'selection' || name === 'button') {
            tone(name === 'button' ? 520 : 640, 0.08, 'triangle', 0.05, now);
        } else if (name === 'correct' || name === 'win') {
            tone(523, 0.12, 'sine', 0.07, now);
            tone(659, 0.14, 'sine', 0.06, now + 0.09);
            tone(784, 0.18, 'sine', 0.05, now + 0.18);
        } else if (name === 'wrong') {
            tone(220, 0.16, 'triangle', 0.06, now);
            tone(165, 0.2, 'triangle', 0.05, now + 0.1);
        } else if (name === 'life') {
            tone(196, 0.18, 'sine', 0.06, now);
        } else if (name === 'game_over') {
            tone(185, 0.22, 'sawtooth', 0.035, now);
            tone(139, 0.26, 'triangle', 0.05, now + 0.16);
            tone(92, 0.5, 'sine', 0.06, now + 0.34);
        } else if (name === 'ready') {
            tone(440, 0.1, 'sine', 0.04, now);
            tone(554, 0.14, 'sine', 0.035, now + 0.08);
        } else if (name === 'popup') {
            tone(480, 0.1, 'triangle', 0.04, now);
        }
    }

    function scheduleMusic() {
        const ctx = ensure();
        if (!ctx || muted) return;
        // Спокойная мажорная фраза: редкие ноты и паузы, повтор только через ~25 секунд.
        const melody = [
            329.63, 392.00, 440.00, 392.00, 329.63, 293.66, 261.63, 0,
            293.66, 329.63, 392.00, 329.63, 293.66, 261.63, 246.94, 0,
            261.63, 329.63, 392.00, 523.25, 440.00, 392.00, 329.63, 0,
            392.00, 440.00, 392.00, 329.63, 293.66, 329.63, 261.63, 0
        ];
        const pads = [
            [196.00, 261.63],
            [220.00, 329.63],
            [174.61, 261.63],
            [196.00, 293.66]
        ];
        const step = 0.78;
        const start = ctx.currentTime + 0.05;
        melody.forEach(function (freq, index) {
            if (!freq) return;
            const when = start + index * step;
            tone(freq, 0.58, 'sine', 0.062, when, musicGain);
            tone(freq * 2, 0.22, 'sine', 0.012, when, musicGain);
        });
        pads.forEach(function (pad, bar) {
            const when = start + bar * 8 * step;
            tone(pad[0], step * 7.2, 'sine', 0.024, when, musicGain);
            tone(pad[1], step * 7.2, 'sine', 0.016, when, musicGain);
        });
        musicStep += 1;
        musicTimer = setTimeout(scheduleMusic, melody.length * step * 1000 - 30);
    }

    function startMusic() {
        if (musicTimer || muted) return;
        ensure();
        scheduleMusic();
    }

    function setMuted(next) {
        muted = next;
        localStorage.setItem('spbdMuted', muted ? '1' : '0');
        if (master) master.gain.value = muted ? 0 : 0.9;
        if (muted && musicTimer) {
            clearTimeout(musicTimer);
            musicTimer = null;
        } else if (!muted) {
            startMusic();
        }
    }

    function unlock() {
        const ctx = ensure();
        if (!ctx || muted) return;
        const begin = function () {
            if (!muted) startMusic();
        };
        if (ctx.state === 'suspended') ctx.resume().then(begin).catch(function () {});
        else begin();
    }

    window.SPBDAudio = {
        play: play,
        unlock: unlock,
        startMusic: startMusic,
        toggle: function () { setMuted(!muted); },
        isMuted: function () { return muted; }
    };

    window.addEventListener('pointerdown', unlock, { once: false });
    window.addEventListener('touchstart', unlock, { once: false, passive: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('message', function (event) {
        if (event.data && event.data.type === 'spbd-toggle-sound') {
            unlock();
            window.SPBDAudio.toggle();
        }
    });
    document.addEventListener('click', function (event) {
        if (event.target && event.target.closest && event.target.closest('button')) play('button');
    }, true);
})();
