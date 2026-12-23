// --- isModalVisible.js ---
function isModalVisible(id) {
    const el = perfEl(id);
    return !!(el && el.style.display && el.style.display !== 'none');
}

// --- updateStageHintVisibility.js ---
function updateStageHintVisibility() {
    const el = document.getElementById('stage-hint');
    if (!el) return;
    if (gameStarted && currentStage === 0) {
        stageHintTimer = 8.0;
        el.style.display = 'block';
    } else {
        stageHintTimer = 0;
        el.style.display = 'none';
    }
}

// --- setGameplayHudVisible.js ---
function setGameplayHudVisible(visible) {
    document.getElementById('crosshair').style.display = visible ? 'block' : 'none';
    document.getElementById('instructions').style.display = (visible && !isMobile) ? 'block' : 'none';
    document.getElementById('mobile-controls').style.display = (visible && isMobile) ? 'block' : 'none';
    const fsBtn = document.getElementById('fs-btn');
    if (fsBtn) {
        const canFs = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
        fsBtn.style.display = (visible && isMobile && canFs) ? 'block' : 'none';
    }
    if (!visible) {
        document.getElementById('stamina-wrap').style.display = 'none';
        _perfStaminaDisp = 'none';
        document.getElementById('stage-hint').style.display = 'none';
        document.getElementById('lock-hint').style.display = 'none';
        document.getElementById('panic-vignette').style.opacity = 0;
        _perfLastPv = 0;
    }
}

// --- updateLockHint.js ---
function updateLockHint() {
    const el = document.getElementById('lock-hint');
    if (!el) return;
    const show = !isMobile && gameStarted && !inMenu && !isTransitioning &&
        document.pointerLockElement !== document.body &&
        !window._pointerLockBlocked && !window._lockHintDismissed;
    el.style.display = show ? 'block' : 'none';
}

// --- showErrorToast.js ---
function showErrorToast(text, duration = 1500) {
    const toast = document.getElementById('error-toast');
    toast.textContent = text;
    toast.classList.remove('show');
    void toast.offsetWidth;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

// --- hideErrorToast.js ---
function hideErrorToast() {
    clearTimeout(toastTimer);
    document.getElementById('error-toast').classList.remove('show');
}

// --- formatTime.js ---
function formatTime(sec) {
    const total = Math.floor(sec);
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const r = String(total % 60).padStart(2, '0');
    return m + ':' + r;
}

// --- showVictory.js ---
function showVictory() {
    hideErrorToast();
    if (typeof scAbort === 'function') scAbort();
    gameStarted = false;
    pendingPause = false;
    resetInput();
    setGameplayHudVisible(false);
    if (document.pointerLockElement) document.exitPointerLock();
    document.getElementById('pause-btn').style.display = 'none';
    document.getElementById('victory-time').textContent = formatTime(playTime);
    document.getElementById('victory-mistakes').textContent = mistakes;
    updateAnomalyProgressUI();

    const modal = document.getElementById('victory-modal');
    modal.style.display = 'flex';
    syncRenderLoop();
    requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add('show')));
    stopGameAmbient();
    playWinSound();
}

// --- hideVictory.js ---
function hideVictory() {
    const modal = document.getElementById('victory-modal');
    modal.classList.remove('show');
    modal.style.display = 'none';
}

// --- openInstructions.js ---
function openInstructions() {
    document.getElementById('instructions-modal').style.display = 'flex';
    syncRenderLoop();
}

// --- closeInstructions.js ---
function closeInstructions() {
    document.getElementById('instructions-modal').style.display = 'none';
    syncRenderLoop();
}

// --- openSettings.js ---
function openSettings() {
    syncSettingsUI();
    document.getElementById('settings-modal').style.display = 'flex';
    syncRenderLoop();
}

// --- closeSettings.js ---
function closeSettings() {
    document.getElementById('settings-modal').style.display = 'none';
    syncRenderLoop();
    if (mainRafId === null && !document.hidden && !inMenu) renderSceneOnce();
}

// --- applyQualityLive.js ---
function applyQualityLive(mode) {
    const nextLvl = (mode === 'auto' || !QUALITY_PRESETS[mode]) ? AUTO_QUALITY_LEVEL : mode;
    const prevLevel = QUALITY.level;
    const prevTonemap = QUALITY.tonemap;
    const prevDust = QUALITY.dustCount;

    Object.assign(QUALITY, QUALITY_PRESETS[nextLvl]);

    perfPixelRatioBase = Math.min(window.devicePixelRatio || 1, QUALITY.pixelRatioMax);
    perfPixelRatioCap = Math.max(0.3, perfPixelRatioBase * perfUserScale);
    perfPixelRatio = perfPixelRatioCap;
    applyRendererResolution(true);

    if (renderer && !composer) {
        const wantTm = QUALITY.tonemap ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
        if (prevTonemap !== QUALITY.tonemap || renderer.toneMapping !== wantTm) {
            renderer.toneMapping = wantTm;
            renderer.toneMappingExposure = QUALITY.exposure;
            if (scene) {
                const seenTm = new Set();
                scene.traverse(o => {
                    if (!o.isMesh || !o.material) return;
                    const mats = Array.isArray(o.material) ? o.material : [o.material];
                    for (let k = 0; k < mats.length; k++) {
                        if (mats[k] && !seenTm.has(mats[k])) {
                            seenTm.add(mats[k]);
                            mats[k].needsUpdate = true;
                        }
                    }
                });
            }
        }
    }
    if (QUALITY.glow && lampGlowSprites.length === 0 && typeof createLampGlows === 'function') {
        createLampGlows();
        if (typeof applyStageLightingColors === 'function') applyStageLightingColors();
        if (typeof restoreLamps === 'function') restoreLamps();
        if (typeof currentAnomalyType !== 'undefined' && currentAnomalyType === 25) setLampLevel(2, 0);
    }
    if (QUALITY.beam && !flashlightBeam && typeof createFlashlightBeam === 'function') {
        createFlashlightBeam();
    }
    if ((QUALITY.fakeAO || QUALITY.decals > 0) && (!decorGroup || decorGroup.children.length === 0)) {
        if (decorGroup && decorGroup.parent) decorGroup.parent.remove(decorGroup);
        createAtmosphereDetails();
        if (decorGroup && typeof NA !== 'undefined' && NA.ready) {
            decorGroup.children.forEach(o => {
                if (o.isMesh && o.userData) {
                    if (o.userData.corridorSpan && NA.parts) NA.parts.push(o);
                    else if (o.userData.followFront && NA.frontEnds) NA.frontEnds.push(o);
                }
            });
            if (NA.shift && typeof applyLength === 'function') applyLength(NA.shift);
        }
        if (decorGroup) {
            decorGroup.traverse(o => {
                if (o.isMesh && o.material && o.material.isMeshStandardMaterial) {
                    o.receiveShadow = !(o.userData && o.userData.noReceiveShadow);
                }
            });
        }
    }

    if (dustPoints && prevDust !== QUALITY.dustCount) {
        scene.remove(dustPoints);
        if (dustPoints.geometry) dustPoints.geometry.dispose();
        if (dustPoints.material) dustPoints.material.dispose();
        dustPoints = null;
        dustSeeds = null;
        createDustParticles();
    }

    if (typeof ensureQualityTextures === 'function') {
        ensureQualityTextures();
    }
    perfResetEffects();
    if (prevLevel !== QUALITY.level && typeof updateStaticShadows === 'function') {
        updateStaticShadows();
    }
    syncSettingsUI();
}

// --- syncSettingsUI.js ---
function syncSettingsUI() {
    const $ = id => document.getElementById(id);
    const q = userGet('quality', 'auto');
    $('quality-select').value = ['auto', 'high', 'medium', 'low'].indexOf(q) >= 0 ? q : 'auto';
    $('quality-current').textContent = t('settings.nowQuality', { level: t('settings.' + QUALITY.level) });
    $('flash-shadow-select').value = userFlashShadow;
    $('res-slider').value = Math.round(perfUserScale * 100);
    $('res-value').textContent = Math.round(perfUserScale * 100) + '%';
    $('auto-res').checked = perfAutoRes;
    $('show-fps').checked = DEBUG_PERF;
    for (const id in FX_ROWS) {
        const el = $(id), cfg = FX_ROWS[id];
        el.checked = userFx[cfg.key];
        el.closest('.setting-row').classList.toggle('disabled', !cfg.avail());
    }
}

// --- setupGraphicsSettings.js ---
function setupGraphicsSettings() {
    const $ = id => document.getElementById(id);

    $('quality-select').addEventListener('change', (e) => {
        const v = e.target.value;
        try {
            if (v === 'auto') localStorage.removeItem('quality');
            else localStorage.setItem('quality', v);
        } catch (err) {}
        applyQualityLive(v);
    });

    $('flash-shadow-select').addEventListener('change', (e) => {
        userFlashShadow = e.target.value;
        userSet('flashShadow', userFlashShadow);
        perfFlashShadowOverride = null;
        perfApplyShadowQuality();
    });

    $('res-slider').addEventListener('input', (e) => {
        $('res-value').textContent = e.target.value + '%';
    });
    $('res-slider').addEventListener('change', (e) => {
        perfUserScale = parseFloat(e.target.value) / 100;
        userSet('resScale', e.target.value);
        perfPixelRatioCap = Math.max(0.3, perfPixelRatioBase * perfUserScale);
        perfPixelRatio = perfPixelRatioCap;
        onWindowResize(true);
    });

    $('auto-res').addEventListener('change', (e) => {
        perfAutoRes = e.target.checked;
        userSet('autoRes', perfAutoRes ? '1' : '0');
    });

    $('show-fps').addEventListener('change', (e) => {
        DEBUG_PERF = e.target.checked;
        userSet('showFps', DEBUG_PERF ? '1' : '0');
    });

    Object.keys(FX_ROWS).forEach(id => {
        $(id).addEventListener('change', (e) => {
            userFx[FX_ROWS[id].key] = e.target.checked;
            userSet('gfx', JSON.stringify(userFx));
            perfResetEffects();
        });
    });
}

// --- setMouseSensitivity.js ---
function setMouseSensitivity(percent) {
    mouseSensitivity = percent / 100;
    document.getElementById('sensitivity-value').textContent = Math.round(percent) + '%';
    try { localStorage.setItem('mouseSensitivity', String(percent)); } catch (e) {}
}

// --- setupSensitivitySlider.js ---
function setupSensitivitySlider() {
    const slider = document.getElementById('sensitivity-slider');
    try {
        const saved = localStorage.getItem('mouseSensitivity');
        if (saved !== null && !isNaN(parseFloat(saved))) slider.value = saved;
    } catch (e) {}
    setMouseSensitivity(parseFloat(slider.value));
    slider.addEventListener('input', () => setMouseSensitivity(parseFloat(slider.value)));
}

// --- updateStaminaUI.js ---
function updateStaminaUI() {
    const wrap = perfEl('stamina-wrap');
    const fill = perfEl('stamina-fill');
    if (!wrap || !fill) return;
    if (!gameStarted || stamina >= 0.995) {
        if (_perfStaminaDisp !== 'none') {
            wrap.style.display = 'none';
            _perfStaminaDisp = 'none';
        }
        return;
    }
    if (!_perfStaminaOrigin) {
        fill.style.transformOrigin = 'left center';
        _perfStaminaOrigin = true;
    }
    if (_perfStaminaDisp !== 'block') {
        wrap.style.display = 'block';
        _perfStaminaDisp = 'block';
    }
    const clampedStamina = Math.max(0, Math.min(1, stamina));
    const sc = 'scaleX(' + (Math.round(clampedStamina * 100) / 100) + ')';
    if (_perfStaminaScale !== sc) {
        fill.style.transform = sc;
        _perfStaminaScale = sc;
    }
    const bg = sprintExhausted ? '#b00000' : '#c8c8c8';
    if (_perfStaminaBg !== bg) {
        fill.style.backgroundColor = bg;
        _perfStaminaBg = bg;
    }
}
