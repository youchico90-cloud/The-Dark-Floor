// ================= СКРИМЕР ЖӘНЕ ҚОРҚЫНЫШ ЭФФЕКТІЛЕРІ =================
const SC = {
    t: 0, next: 9999, freeze: 0, after: null, busy: false, active: false, seq: null,
    fig: null, flOff: 0, still: 0, hardCool: 0, lookBackCool: 0, _joltTimer: 0
};

const scSide = () => (Math.random() < 0.5 ? -1 : 1);

function scEnsure() {
    SC._joltTimer = 0;
}

function scWhisper(side = 0) {
    if (typeof heartbeatPulse !== 'undefined') {
        heartbeatPulse = Math.max(heartbeatPulse, 0.55);
    }
    if (typeof canPlayVoice !== 'function' || !canPlayVoice('spatial', 350, false)) return;
    if (typeof audioCtx === 'undefined' || !audioCtx || typeof masterGain === 'undefined' || !masterGain) return;

    const now = audioCtx.currentTime;
    const src = audioCtx.createBufferSource();
    src.buffer = getNoiseBuffer();

    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, now);
    bp.frequency.linearRampToValueAtTime(2100, now + 0.35);
    bp.frequency.linearRampToValueAtTime(780, now + 0.85);
    bp.Q.value = 5.5;

    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    const nodes = [src, bp, g];
    src.connect(bp);
    bp.connect(g);

    if (audioCtx.createStereoPanner && side !== 0) {
        const pan = audioCtx.createStereoPanner();
        pan.pan.value = Math.max(-0.9, Math.min(0.9, side * 0.82));
        g.connect(pan);
        pan.connect(masterGain);
        if (typeof sendToReverb === 'function') sendToReverb(pan, 'high');
        nodes.push(pan);
    } else {
        g.connect(masterGain);
        if (typeof sendToReverb === 'function') sendToReverb(g, 'high');
    }

    src.start(now, Math.random() * 0.4);
    src.stop(now + 0.92);
    trackVoice('spatial', src, nodes, null, 1300);
}

function scScream() {
    if (typeof heartbeatPulse !== 'undefined') heartbeatPulse = 1.0;
    SC._joltTimer = 0.28;
    if (typeof renderer !== 'undefined' && renderer && renderer.domElement) {
        renderer.domElement.style.filter = 'contrast(1.45) brightness(1.25)';
    }

    if (typeof canPlayVoice !== 'function' || !canPlayVoice('horror', 300, false)) return;
    if (typeof audioCtx === 'undefined' || !audioCtx || typeof masterGain === 'undefined' || !masterGain) return;

    const now = audioCtx.currentTime;
    const out = audioCtx.createGain();
    out.gain.setValueAtTime(0.0001, now);
    out.gain.linearRampToValueAtTime(0.45, now + 0.015);
    out.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    const osc1 = audioCtx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(520, now);
    osc1.frequency.exponentialRampToValueAtTime(190, now + 0.65);

    const osc2 = audioCtx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(556, now);
    osc2.frequency.exponentialRampToValueAtTime(145, now + 0.65);

    const sub = audioCtx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.45);

    const noise = audioCtx.createBufferSource();
    noise.buffer = getNoiseBuffer();
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.Q.value = 1.8;

    const ng = audioCtx.createGain();
    ng.gain.setValueAtTime(0.55, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, now);
    lp.frequency.exponentialRampToValueAtTime(650, now + 0.7);

    osc1.connect(lp);
    osc2.connect(lp);
    sub.connect(lp);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(lp);
    lp.connect(out);
    out.connect(masterGain);
    if (typeof sendToReverb === 'function') sendToReverb(out, 'high');

    osc1.start(now);
    osc2.start(now);
    sub.start(now);
    noise.start(now, Math.random() * 0.3);
    osc1.stop(now + 0.74);
    osc2.stop(now + 0.74);
    sub.stop(now + 0.5);
    noise.stop(now + 0.58);

    trackVoice('horror', osc1, [osc1, osc2, sub, noise, bp, ng, lp, out], null, 1100);
}

// Басқа файлдар скримерді тоқтату үшін шақырады: лампаларды және экран эффектін қалпына келтіреді
function scAbort() {
    SC.active = false; SC.seq = null; SC.flOff = 0; SC.freeze = 0;
    SC.after = null; SC.busy = false; SC._joltTimer = 0;
    if (typeof renderer !== 'undefined' && renderer && renderer.domElement) {
        renderer.domElement.style.filter = '';
        renderer.domElement.style.transform = '';
    }
    try { applyStageLightingColors(); restoreLamps(); } catch (e) {}
}

// SC.still (қозғалмай тұру уақыты) қорқыныш деңгейі үшін сақталған
const _scLastPos = new THREE.Vector3();
function updateScares(delta) {
    const dt = Math.min(delta, 0.1);
    if (SC._joltTimer > 0) {
        SC._joltTimer = Math.max(0, SC._joltTimer - dt);
        if (SC._joltTimer === 0 && typeof renderer !== 'undefined' && renderer && renderer.domElement) {
            renderer.domElement.style.filter = '';
        }
    }
    if (!isGameplayInputActive()) { SC.still = 0; return; }
    const cam = camera.position;
    SC.still = cam.distanceTo(_scLastPos) < 0.002 ? SC.still + dt : 0;
    _scLastPos.copy(cam);
}
