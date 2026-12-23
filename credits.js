// ================= КИНО ТҮРІНДЕГІ ТИТРЛАР / КОНЦОВКА =================
(function () {
    const CR = {
        active: false,
        closing: false,
        mode: 'ending', // 'ending' | 'replay' | 'menu'
        raf: null,
        lastTs: 0,
        startY: 0,
        y: 0,
        endY: 0,
        stageH: 0,
        holdTime: 0,
        holdDuration: 3.0,
        fastForward: false,
        keyDown: false,
        pointerDown: false,
        hadMenuAmbient: false,
        closeTimer: null,
        bgCanvas: null,
        bgCtx: null,
        bgW: 0,
        bgH: 0,
        bgTime: 0,
        particles: [],
        origShowVictory: null,
        origHideVictory: null,
        origRestartGame: null,
        origGoToMainMenu: null,
        musicGen: 0,
        musicTimer: null,
        musicStartTimer: null,
        musicOut: null,
        musicNodes: []
    };

    // Кино аяқталу музыкасының аккордтары (playWinSound()-пен үндесетін A major / F# minor)
    const CREDITS_CHORDS = [
        { bass: 110.00, notes: [220.00, 329.63, 440.00, 554.37] }, // A
        { bass: 92.50,  notes: [185.00, 277.18, 369.99, 440.00] }, // F#m
        { bass: 73.42,  notes: [146.83, 220.00, 293.66, 369.99] }, // D
        { bass: 82.41,  notes: [164.81, 246.94, 329.63, 415.30] }  // E
    ];

    function makeEl(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = String(text);
        return node;
    }

    function tr(key, fallback) {
        if (typeof t === 'function') {
            const val = t(key);
            if (val !== key) return val;
        }
        return fallback;
    }

    function getTextFromId(id, fallback) {
        const node = document.getElementById(id);
        const val = node ? node.textContent.trim() : '';
        return val || fallback;
    }

    function getDiscoveredText() {
        const total = typeof TOTAL_ANOMALIES === 'number' ? TOTAL_ANOMALIES : 40;
        if (typeof discoveredAnomalies !== 'undefined' && discoveredAnomalies && typeof discoveredAnomalies.size === 'number') {
            return discoveredAnomalies.size + '/' + total;
        }
        return getTextFromId('victory-anomalies', '0/' + total);
    }

    function makeCorridorEmblem() {
        const wrap = makeEl('div', 'credits-emblem');
        wrap.setAttribute('aria-hidden', 'true');
        wrap.innerHTML =
            '<svg viewBox="0 0 80 96" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<defs>' +
            '<radialGradient id="crDoorGlow" cx="50%" cy="60%" r="55%">' +
            '<stop offset="0%" stop-color="#e03838" stop-opacity="0.55"/>' +
            '<stop offset="55%" stop-color="#7a1010" stop-opacity="0.22"/>' +
            '<stop offset="100%" stop-color="#000000" stop-opacity="0"/>' +
            '</radialGradient>' +
            '<linearGradient id="crFrame" x1="40" y1="6" x2="40" y2="90" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0%" stop-color="#e05656" stop-opacity="0.75"/>' +
            '<stop offset="100%" stop-color="#6e1616" stop-opacity="0.25"/>' +
            '</linearGradient>' +
            '</defs>' +
            '<ellipse cx="40" cy="56" rx="34" ry="36" fill="url(#crDoorGlow)"/>' +
            '<path d="M10 90 L10 10 L70 10 L70 90" stroke="url(#crFrame)" stroke-width="1.2" opacity="0.55"/>' +
            '<path d="M21 88 L21 20 L59 20 L59 88" stroke="url(#crFrame)" stroke-width="1.2" opacity="0.78"/>' +
            '<rect x="30" y="30" width="20" height="56" stroke="#f0d9d0" stroke-opacity="0.5" stroke-width="1.1" fill="rgba(160,20,20,0.12)"/>' +
            '<line x1="10" y1="10" x2="30" y2="30" stroke="#c84040" stroke-opacity="0.26" stroke-width="1"/>' +
            '<line x1="70" y1="10" x2="50" y2="30" stroke="#c84040" stroke-opacity="0.26" stroke-width="1"/>' +
            '<line x1="6" y1="88" x2="74" y2="88" stroke="#c84040" stroke-opacity="0.45" stroke-width="1"/>' +
            '<circle cx="46.5" cy="59" r="1.4" fill="#f3d8cf" opacity="0.85"/>' +
            '</svg>';
        return wrap;
    }

    function makeDivider() {
        const div = makeEl('div', 'credits-divider');
        div.appendChild(makeEl('span', 'credits-diamond'));
        return div;
    }

    function buildCreditsTrack(mode) {
        const track = document.getElementById('credits-track');
        if (!track) return;
        track.innerHTML = '';

        const authorName = tr('credits.authorName', 'Абуов Жандос');

        // Кіріспе тақырып
        track.appendChild(makeCorridorEmblem());
        track.appendChild(makeEl('div', 'credits-eyebrow', tr('credits.eyebrow', ' 3D-ХОРРОР ЖОБА')));
        track.appendChild(makeEl('h1', 'credits-title', 'Anomaly Corridor'));
        track.appendChild(makeDivider());
        let epilogueText = tr('credits.epilogue', 'Сегізінші кезең артта қалды...\nБірақ дәліз әлі де есіңізде.');
        if (mode === 'ending') {
            const totalAn = typeof TOTAL_ANOMALIES === 'number' ? TOTAL_ANOMALIES : 40;
            const foundAn = (typeof discoveredAnomalies !== 'undefined' && discoveredAnomalies) ? discoveredAnomalies.size : 0;
            const errCnt = typeof mistakes === 'number' ? mistakes : 0;
            const lang = typeof currentLang === 'string' ? currentLang : 'kk';
            if (foundAn >= totalAn) {
                epilogueText = lang === 'ru'
                    ? 'Все 40 тайн раскрыты.\nВы вышли к свету, зная каждый шаг этого коридора.'
                    : lang === 'en'
                    ? 'All 40 anomalies uncovered.\nYou stepped into the light knowing every secret of the corridor.'
                    : 'Барлық 40 құпия ашылды.\nДәліздің әр сырын танып, жарыққа аман шықтыңыз.';
            } else if (errCnt === 0) {
                epilogueText = lang === 'ru'
                    ? 'Ни одной ошибки.\nКоридор так и не смог вас обмануть.'
                    : lang === 'en'
                    ? 'Zero mistakes.\nThe corridor never managed to deceive you.'
                    : 'Бірде-бір қатесіз.\nДәліз сізді алдай алмады.';
            }
        }
        track.appendChild(makeEl('p', 'credits-epilogue', epilogueText));

        // Басты бөлім: ЖАСАҒАНДАР
        track.appendChild(makeEl('div', 'credits-section', tr('credits.secCreators', 'ЖАСАҒАНДАР')));
        const hero = makeEl('div', 'credits-hero');
        hero.appendChild(makeEl('div', 'credits-hero-role', tr('credits.roleAuthor', 'АВТОР ЖӘНЕ ӘЗІРЛЕУШІ')));
        hero.appendChild(makeEl('div', 'credits-hero-name', authorName));
        hero.appendChild(makeEl('div', 'credits-hero-note', tr('credits.authorNote', ' • Жеке жоба')));
        track.appendChild(hero);

        // Жұмыс бағыттары
        track.appendChild(makeEl('div', 'credits-section', tr('credits.secCraft', 'ЖҰМЫС БАҒЫТТАРЫ')));
        const roles = [
            tr('credits.roleIdea', 'ИДЕЯ ЖӘНЕ СЦЕНАРИЙ'),
            tr('credits.roleCode', 'БАҒДАРЛАМАЛАУ ЖӘНЕ ЛОГИКА'),
            tr('credits.roleDesign', '3D-ОРТА ЖӘНЕ АНОМАЛИЯЛАР'),
            tr('credits.roleAudio', 'ДЫБЫС ДИЗАЙНЫ ЖӘНЕ АТМОСФЕРА'),
            tr('credits.roleUi', 'ИНТЕРФЕЙС ЖӘНЕ ТІЛДІК ҚОЛДАУ')
        ];
        const roleList = makeEl('div', 'credits-role-list');
        roles.forEach(function (roleLabel) {
            const row = makeEl('div', 'credits-role-row');
            row.appendChild(makeEl('span', 'credits-role-label', roleLabel));
            row.appendChild(makeEl('span', 'credits-role-sep'));
            row.appendChild(makeEl('span', 'credits-role-name', authorName));
            roleList.appendChild(row);
        });
        track.appendChild(roleList);

        // Технологиялар
        track.appendChild(makeEl('div', 'credits-section', tr('credits.secTech', 'ҚОЛДАНЫЛҒАН ТЕХНОЛОГИЯЛАР')));
        const techList = makeEl('div', 'credits-tech-list');
        ['Three.js (r128)', 'Web Audio API', 'HTML5 • CSS3 • JavaScript'].forEach(function (name) {
            techList.appendChild(makeEl('div', 'credits-tech-item', name));
        });
        track.appendChild(techList);

        // Ойын статистикасы
        track.appendChild(makeEl('div', 'credits-section', tr('credits.secStats', 'СІЗДІҢ НӘТИЖЕҢІЗ')));
        const statsWrap = makeEl('div', 'credits-stats');
        const addStat = function (label, value) {
            const box = makeEl('div', 'credits-stat-box');
            box.appendChild(makeEl('div', 'credits-stat-label', label));
            box.appendChild(makeEl('div', 'credits-stat-value', value));
            statsWrap.appendChild(box);
        };
        if (mode === 'menu') {
            addStat(tr('victory.anomalies', 'Аномалиялар'), getDiscoveredText());
        } else {
            addStat(tr('victory.time', 'Уақыт'), getTextFromId('victory-time', '00:00'));
            addStat(tr('victory.mistakes', 'Қателер'), getTextFromId('victory-mistakes', '0'));
            addStat(tr('victory.anomalies', 'Аномалиялар'), getDiscoveredText());
        }
        track.appendChild(statsWrap);

        // Қорытынды рақмет + СОҢЫ кадры
        track.appendChild(makeDivider());
        track.appendChild(makeEl('div', 'credits-thanks', tr('credits.thanks', 'ОЙНАҒАНЫҢЫЗҒА РАХМЕТ!')));

        const endCard = makeEl('div', 'credits-end-card');
        endCard.id = 'credits-end-card';
        endCard.appendChild(makeEl('div', 'credits-end-word', tr('credits.theEnd', 'СОҢЫ')));
        endCard.appendChild(makeEl('div', 'credits-copyright', tr('credits.copyright', '© 2026 Абуов Жандос')));
        track.appendChild(endCard);
    }

    function initBgParticles() {
        const count = 52;
        CR.particles = [];
        for (let i = 0; i < count; i++) {
            const isEmber = i % 4 === 0;
            CR.particles.push({
                x: Math.random(),
                y: Math.random(),
                r: isEmber ? (1.1 + Math.random() * 1.6) : (0.6 + Math.random() * 1.3),
                vy: isEmber ? -(0.018 + Math.random() * 0.03) : -(0.006 + Math.random() * 0.014),
                vx: (Math.random() - 0.5) * 0.008,
                phase: Math.random() * Math.PI * 2,
                alpha: isEmber ? (0.28 + Math.random() * 0.42) : (0.12 + Math.random() * 0.28),
                ember: isEmber
            });
        }
    }

    function resizeBgCanvas() {
        const overlay = document.getElementById('credits-overlay');
        const canvas = document.getElementById('credits-bg-canvas');
        if (!overlay || !canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.max(1, overlay.clientWidth || window.innerWidth || 1280);
        const h = Math.max(1, overlay.clientHeight || window.innerHeight || 720);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        CR.bgCanvas = canvas;
        CR.bgCtx = canvas.getContext('2d');
        if (CR.bgCtx) CR.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        CR.bgW = w;
        CR.bgH = h;
    }

    function renderBg(dt) {
        const ctx = CR.bgCtx;
        if (!ctx || !CR.bgW || !CR.bgH) return;
        const w = CR.bgW;
        const h = CR.bgH;
        CR.bgTime += dt * (CR.fastForward ? 2.2 : 1);
        const t = CR.bgTime;

        ctx.clearRect(0, 0, w, h);

        // Дәліз шамының әлсіз жарық сәулесі (жоғарыдан ортаға)
        const pulse = 0.88 + Math.sin(t * 0.9) * 0.08 + Math.sin(t * 3.7) * 0.04;
        const beam = ctx.createRadialGradient(w * 0.5, h * 0.14, 10, w * 0.5, h * 0.46, Math.max(w, h) * 0.62);
        beam.addColorStop(0, 'rgba(155, 24, 24, ' + (0.20 * pulse).toFixed(3) + ')');
        beam.addColorStop(0.45, 'rgba(80, 10, 12, ' + (0.10 * pulse).toFixed(3) + ')');
        beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = beam;
        ctx.fillRect(0, 0, w, h);

        // Қалқып жүрген тозаң мен шоқ бөлшектері
        for (let i = 0; i < CR.particles.length; i++) {
            const p = CR.particles[i];
            p.y += p.vy * dt * (CR.fastForward ? 2.6 : 1);
            p.x += (p.vx + Math.sin(t * 0.7 + p.phase) * 0.004) * dt;
            if (p.y < -0.04) {
                p.y = 1.04;
                p.x = Math.random();
            }
            if (p.x < -0.04) p.x = 1.04;
            else if (p.x > 1.04) p.x = -0.04;

            const px = p.x * w;
            const py = p.y * h;
            const flicker = 0.65 + 0.35 * Math.sin(t * 1.8 + p.phase);
            const a = p.alpha * flicker;

            ctx.beginPath();
            ctx.arc(px, py, p.r, 0, Math.PI * 2);
            ctx.fillStyle = p.ember
                ? 'rgba(225, 78, 62, ' + a.toFixed(3) + ')'
                : 'rgba(240, 228, 218, ' + a.toFixed(3) + ')';
            ctx.fill();
        }
    }

    function updateProgressBar() {
        const fill = document.getElementById('credits-progress-fill');
        if (!fill) return;
        const span = CR.startY - CR.endY;
        const pct = span > 0 ? Math.max(0, Math.min(100, ((CR.startY - CR.y) / span) * 100)) : 100;
        fill.style.width = pct.toFixed(2) + '%';
    }

    function computeLayout(preserveProgress) {
        const overlay = document.getElementById('credits-overlay');
        const track = document.getElementById('credits-track');
        const endCard = document.getElementById('credits-end-card');
        if (!overlay || !track || !endCard) return;

        const oldStart = CR.startY || (CR.stageH + 12);
        const oldEnd = CR.endY;
        let progress = 0;
        if (preserveProgress && oldEnd < oldStart) {
            progress = Math.max(0, Math.min(1, (CR.y - oldStart) / (oldEnd - oldStart)));
        }

        CR.stageH = overlay.clientHeight || window.innerHeight || 720;
        const endCenter = endCard.offsetTop + endCard.offsetHeight / 2;
        const newStart = Math.round(CR.stageH * 0.86);
        CR.startY = newStart;
        CR.endY = CR.stageH / 2 - endCenter;

        CR.y = preserveProgress ? (newStart + (CR.endY - newStart) * progress) : newStart;
        track.style.transform = 'translate3d(0, ' + CR.y.toFixed(2) + 'px, 0)';
        resizeBgCanvas();
        updateProgressBar();
    }

    function updateFastForward() {
        CR.fastForward = CR.keyDown || CR.pointerDown;
        const hint = document.getElementById('credits-speed-hint');
        if (hint) hint.classList.toggle('fast', CR.fastForward);
    }

    function trackMusicNode(node) {
        CR.musicNodes.push(node);
        return node;
    }

    function pruneMusicNode(node) {
        const idx = CR.musicNodes.indexOf(node);
        if (idx >= 0) CR.musicNodes.splice(idx, 1);
    }

    function playCreditsTone(freq, dur, peak, gen, type, startDelay) {
        if (gen !== CR.musicGen || !CR.musicOut || !audioCtx || document.hidden || audioCtx.state !== 'running') return;
        const now = audioCtx.currentTime + (startDelay || 0);

        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = type || 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(g);
        g.connect(CR.musicOut);

        trackMusicNode(osc);
        osc.onended = function () {
            try { osc.disconnect(); } catch (e) {}
            try { g.disconnect(); } catch (e) {}
            pruneMusicNode(osc);
        };

        osc.start(now);
        osc.stop(now + dur + 0.05);
    }

    function startCreditsMusic() {
        stopCreditsMusic(true);
        if (typeof initAudio === 'function') {
            try { initAudio(); } catch (e) {}
        }
        if (typeof audioCtx === 'undefined' || !audioCtx || typeof masterGain === 'undefined' || !masterGain) return;
        if (audioCtx.state === 'suspended' && !document.hidden) {
            audioCtx.resume().catch(function () {});
        }

        const gen = ++CR.musicGen;
        const now = audioCtx.currentTime;

        const out = audioCtx.createGain();
        out.gain.setValueAtTime(0.0001, now);
        out.gain.linearRampToValueAtTime(0.55, now + 1.8);
        out.connect(masterGain);
        if (typeof sendToReverb === 'function') sendToReverb(out, 'high');
        CR.musicOut = out;

        // Жұмсақ фондық кино-аккорд (pad)
        const padFilter = audioCtx.createBiquadFilter();
        padFilter.type = 'lowpass';
        padFilter.frequency.value = 460;
        padFilter.Q.value = 0.8;
        const padGain = audioCtx.createGain();
        padGain.gain.value = 0.16;
        padFilter.connect(padGain);
        padGain.connect(out);

        [110.0, 164.81, 220.0].forEach(function (f) {
            const osc = audioCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = f;
            osc.connect(padFilter);
            osc.start(now);
            trackMusicNode(osc);
        });
        trackMusicNode(padFilter);
        trackMusicNode(padGain);

        // Баяу пианино/арпеджио ноталары
        let step = 0;
        const playStep = function () {
            if (gen !== CR.musicGen || !CR.active) return;
            const chord = CREDITS_CHORDS[Math.floor(step / 4) % CREDITS_CHORDS.length];
            const idx = step % 4;
            if (idx === 0) {
                playCreditsTone(chord.bass, 3.8, 0.22, gen, 'sine', 0);
            }
            const note = chord.notes[idx];
            playCreditsTone(note, 2.7, 0.13, gen, 'triangle', 0);
            playCreditsTone(note * 2, 1.9, 0.028, gen, 'sine', 0);
            step++;
        };

        CR.musicStartTimer = setTimeout(function () {
            CR.musicStartTimer = null;
            if (gen !== CR.musicGen || !CR.active) return;
            playStep();
            CR.musicTimer = setInterval(playStep, 1150);
        }, 750);
    }

    function stopCreditsMusic(immediate) {
        CR.musicGen++;
        if (CR.musicStartTimer) {
            clearTimeout(CR.musicStartTimer);
            CR.musicStartTimer = null;
        }
        if (CR.musicTimer) {
            clearInterval(CR.musicTimer);
            CR.musicTimer = null;
        }

        const out = CR.musicOut;
        const nodes = CR.musicNodes.slice();
        CR.musicOut = null;
        CR.musicNodes = [];

        if (!out || typeof audioCtx === 'undefined' || !audioCtx) {
            nodes.forEach(function (n) {
                if (n && typeof n.stop === 'function') { try { n.stop(); } catch (e) {} }
                try { n.disconnect(); } catch (e) {}
            });
            return;
        }

        const cleanup = function () {
            nodes.forEach(function (n) {
                if (n && typeof n.stop === 'function') { try { n.stop(); } catch (e) {} }
                try { n.disconnect(); } catch (e) {}
            });
            try { out.disconnect(); } catch (e) {}
        };

        if (immediate) {
            cleanup();
        } else {
            const now = audioCtx.currentTime;
            out.gain.cancelScheduledValues(now);
            out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), now);
            out.gain.linearRampToValueAtTime(0.0001, now + 0.72);
            setTimeout(cleanup, 800);
        }
    }

    function tick(ts) {
        if (!CR.active || CR.closing) return;
        const track = document.getElementById('credits-track');
        if (!track) return;

        if (!CR.lastTs) CR.lastTs = ts;
        const dt = Math.min(0.05, Math.max(0, (ts - CR.lastTs) / 1000));
        CR.lastTs = ts;

        if (!document.hidden) {
            renderBg(dt);
            const baseSpeed = Math.max(38, Math.min(62, CR.stageH * 0.068));
            const speed = CR.fastForward ? baseSpeed * 4.2 : baseSpeed;

            if (CR.y > CR.endY) {
                CR.y = Math.max(CR.endY, CR.y - speed * dt);
                track.style.transform = 'translate3d(0, ' + CR.y.toFixed(2) + 'px, 0)';
                updateProgressBar();
            } else {
                updateProgressBar();
                CR.holdTime += dt * (CR.fastForward ? 3.5 : 1);
                if (CR.holdTime >= CR.holdDuration) {
                    closeCredits();
                    return;
                }
            }
        }

        CR.raf = requestAnimationFrame(tick);
    }

    function closeCreditsImmediate() {
        if (CR.closeTimer) {
            clearTimeout(CR.closeTimer);
            CR.closeTimer = null;
        }
        if (CR.raf) {
            cancelAnimationFrame(CR.raf);
            CR.raf = null;
        }
        stopCreditsMusic(true);
        CR.active = false;
        CR.closing = false;
        CR.keyDown = false;
        CR.pointerDown = false;
        CR.lastTs = 0;
        CR.holdTime = 0;
        CR.particles = [];
        updateFastForward();

        const fill = document.getElementById('credits-progress-fill');
        if (fill) fill.style.width = '0%';

        const overlay = document.getElementById('credits-overlay');
        if (overlay) {
            overlay.classList.remove('visible');
            overlay.classList.remove('open');
        }
    }

    function closeCredits() {
        if (!CR.active || CR.closing) return;
        CR.closing = true;
        CR.keyDown = false;
        CR.pointerDown = false;
        updateFastForward();

        if (CR.raf) {
            cancelAnimationFrame(CR.raf);
            CR.raf = null;
        }
        stopCreditsMusic(false);

        const overlay = document.getElementById('credits-overlay');
        const mode = CR.mode;
        const restoreMenuAmbient = mode === 'menu' && CR.hadMenuAmbient;

        if (overlay) overlay.classList.remove('visible');

        CR.closeTimer = setTimeout(function () {
            CR.closeTimer = null;
            if (overlay) overlay.classList.remove('open');
            CR.active = false;
            CR.closing = false;
            CR.hadMenuAmbient = false;
            CR.particles = [];
            const fill = document.getElementById('credits-progress-fill');
            if (fill) fill.style.width = '0%';

            if (restoreMenuAmbient && typeof startMenuAmbient === 'function' && (typeof inMenu === 'undefined' || inMenu)) {
                try { startMenuAmbient(); } catch (e) {}
            }
        }, 820);
    }

    function openCredits(mode) {
        const overlay = document.getElementById('credits-overlay');
        if (!overlay) return;

        if (CR.closing) closeCreditsImmediate();
        if (CR.active) return;

        CR.mode = mode || 'ending';
        CR.active = true;
        CR.closing = false;
        CR.lastTs = 0;
        CR.holdTime = 0;
        CR.keyDown = false;
        CR.pointerDown = false;
        updateFastForward();

        try {
            if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
        } catch (e) {}

        CR.hadMenuAmbient = (typeof ambient !== 'undefined' && !!ambient);
        if (CR.mode === 'menu' && CR.hadMenuAmbient && typeof stopMenuAmbient === 'function') {
            try { stopMenuAmbient(); } catch (e) {}
        }

        const skipBtn = document.getElementById('credits-skip-btn');
        if (skipBtn) skipBtn.textContent = tr('credits.skip', 'Өткізіп жіберу ▸');
        const speedText = document.getElementById('credits-speed-text');
        if (speedText) speedText.textContent = tr('credits.speedHint', 'Жылдамдату үшін экранды басып тұрыңыз (Space)');

        CR.bgTime = 0;
        initBgParticles();
        buildCreditsTrack(CR.mode);
        overlay.classList.add('open');
        void overlay.offsetHeight;
        computeLayout(false);
        renderBg(0);

        requestAnimationFrame(function () {
            if (CR.active && !CR.closing) overlay.classList.add('visible');
        });

        startCreditsMusic();
        CR.raf = requestAnimationFrame(tick);
    }

    function bindEvents() {
        const overlay = document.getElementById('credits-overlay');
        if (overlay) {
            overlay.addEventListener('pointerdown', function (e) {
                if (!CR.active || CR.closing) return;
                if (e.target && e.target.closest && e.target.closest('#credits-skip-btn')) return;
                CR.pointerDown = true;
                updateFastForward();
            });
        }

        const releasePointer = function () {
            if (!CR.pointerDown) return;
            CR.pointerDown = false;
            updateFastForward();
        };
        window.addEventListener('pointerup', releasePointer);
        window.addEventListener('pointercancel', releasePointer);

        window.addEventListener('keydown', function (e) {
            if (!CR.active || CR.closing) return;
            if (e.code === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                closeCredits();
                return;
            }
            if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
                e.preventDefault();
                e.stopPropagation();
                CR.keyDown = true;
                updateFastForward();
            }
        }, true);

        window.addEventListener('keyup', function (e) {
            if (!CR.active) return;
            if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
                CR.keyDown = false;
                updateFastForward();
            }
        }, true);

        window.addEventListener('resize', function () {
            if (CR.active) computeLayout(true);
        });

        const clearInputs = function () {
            CR.keyDown = false;
            CR.pointerDown = false;
            CR.lastTs = 0;
            updateFastForward();
        };
        window.addEventListener('blur', clearInputs);
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) clearInputs();
        });
    }

    function wrapGameFunctions() {
        if (typeof window.showVictory === 'function' && !window.showVictory._creditsWrapped) {
            CR.origShowVictory = window.showVictory;
            const wrappedShowVictory = function () {
                const res = CR.origShowVictory.apply(this, arguments);
                openCredits('ending');
                return res;
            };
            wrappedShowVictory._creditsWrapped = true;
            window.showVictory = wrappedShowVictory;
        }

        if (typeof window.hideVictory === 'function' && !window.hideVictory._creditsWrapped) {
            CR.origHideVictory = window.hideVictory;
            const wrappedHideVictory = function () {
                closeCreditsImmediate();
                return CR.origHideVictory.apply(this, arguments);
            };
            wrappedHideVictory._creditsWrapped = true;
            window.hideVictory = wrappedHideVictory;
        }

        if (typeof window.restartGame === 'function' && !window.restartGame._creditsWrapped) {
            CR.origRestartGame = window.restartGame;
            const wrappedRestart = function () {
                closeCreditsImmediate();
                return CR.origRestartGame.apply(this, arguments);
            };
            wrappedRestart._creditsWrapped = true;
            window.restartGame = wrappedRestart;
        }

        if (typeof window.goToMainMenu === 'function' && !window.goToMainMenu._creditsWrapped) {
            CR.origGoToMainMenu = window.goToMainMenu;
            const wrappedMenu = function () {
                closeCreditsImmediate();
                return CR.origGoToMainMenu.apply(this, arguments);
            };
            wrappedMenu._creditsWrapped = true;
            window.goToMainMenu = wrappedMenu;
        }
    }

    window.openCredits = openCredits;
    window.closeCredits = closeCredits;

    bindEvents();
    wrapGameFunctions();
})();