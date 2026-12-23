// --- clearTransitionTimers.js ---
function clearTransitionTimers() {
    transitionToken++;
    if (_choiceTimerA !== null) { clearTimeout(_choiceTimerA); _choiceTimerA = null; }
    if (_choiceTimerB !== null) { clearTimeout(_choiceTimerB); _choiceTimerB = null; }
    if (_pitTimerA !== null) { clearTimeout(_pitTimerA); _pitTimerA = null; }
    if (_pitTimerB !== null) { clearTimeout(_pitTimerB); _pitTimerB = null; }
    doorAnimTarget = null;
    if (typeof cleanupEndingCutscene === 'function') cleanupEndingCutscene(false);
}

// --- resetGameSessionState.js ---
function resetGameSessionState() {
    clearTransitionTimers();
    playTime = 0;
    mistakes = 0;
    currentStage = 0;
    lastAnomalyType = 0;
    anomalyBag = [];
    isTransitioning = false;
    pendingPause = false;
    stamina = 1.0;
    sprintExhausted = false;
    heartbeatTimer = 0;
    heartbeatPulse = 0;
    panicLevel = 0;
    creakCooldown = 8 + Math.random() * 10;
    footstepTimer = 0;

    flashlightOn = true;
    flashlight.visible = true;
    flashlight.intensity = FLASHLIGHT_BASE_INTENSITY;
    flickerTimeLeft = 0;
    flickerCooldown = 8 + Math.random() * 12;

    if (camera.fov !== PLAYER_BODY_CFG.baseFov) {
        camera.fov = PLAYER_BODY_CFG.baseFov;
        camera.updateProjectionMatrix();
    }

    if (typeof SC !== 'undefined') {
        SC.t = 0;
        SC.next = (typeof scRand0 === 'function') ? scRand0() : 9999;
        SC.hardCool = 45;
        SC.lookBackCool = 35;
    }
    if (typeof scAbort === 'function') scAbort();
    perfResetEffects();
    resetInput();
}

// --- startGame.js ---
function startGame() {
    document.getElementById('main-menu').style.display = 'none';
    document.getElementById('pause-btn').style.display = 'block';
    inMenu = false;
    gameStarted = true;
    resetGameSessionState();
    restoreLamps();
    initAudio();
    stopMenuAmbient();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    startGameAmbient();
    resetStage(true);
    setGameplayHudVisible(true);
    updateStageHintVisibility();
    updateMobileBtnStates();
    prevTime = performance.now();
    syncRenderLoop();
    acquirePointerLock();
}

// --- pauseGame.js ---
function pauseGame() {
    if (!gameStarted) return;
    gameStarted = false;
    pendingPause = false;
    if (isTransitioning) {
        clearTransitionTimers();
        isTransitioning = false;
        const fade = document.getElementById('fade');
        if (fade) fade.style.opacity = 0;
        if (typeof NA !== 'undefined' && NA.pitFalling) {
            NA.pitFalling = false;
            NA.pitVy = 0;
            if (camera) camera.position.y = isCrouching ? 0.85 : 1.6;
        }
    }
    if (typeof scAbort === 'function') scAbort();
    resetInput();
    setGameplayHudVisible(false);
    if (document.pointerLockElement) document.exitPointerLock();
    pauseGameAudio();
    if (audioCtx && audioCtx.state === 'running') audioCtx.suspend();
    document.getElementById('pause-menu').style.display = 'flex';
    syncRenderLoop();
}

// --- resumeGame.js ---
function resumeGame() {
    document.getElementById('pause-menu').style.display = 'none';
    gameStarted = true;
    initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    resumeGameAudio();
    setGameplayHudVisible(true);
    updateMobileBtnStates();
    prevTime = performance.now();
    syncRenderLoop();
    acquirePointerLock();
}

// --- restartGame.js ---
function restartGame() {
    hideVictory();
    resetGameSessionState();
    document.getElementById('pause-btn').style.display = 'block';
    gameStarted = true;
    inMenu = false;
    initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    startGameAmbient();
    resetStage(true);
    setGameplayHudVisible(true);
    updateStageHintVisibility();
    updateMobileBtnStates();
    prevTime = performance.now();
    syncRenderLoop();
    acquirePointerLock();
}

// --- goToMainMenu.js ---
function goToMainMenu() {
    document.getElementById('pause-menu').style.display = 'none';
    document.getElementById('pause-btn').style.display = 'none';
    hideVictory();
    hideErrorToast();
    setGameplayHudVisible(false);
    document.getElementById('main-menu').style.display = 'flex';
    gameStarted = false;
    inMenu = true;
    document.getElementById('fade').style.opacity = 0;

    resetGameSessionState();
    resetStage(true);

    stopGameAmbient();
    initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    startMenuAmbient();
    prevTime = performance.now();
    syncRenderLoop();
}

// --- endingCutscene.js ---
const _endingWhiteCol = new THREE.Color(0xfff6e5);
const endingState = {
    active: false, t: 0, dir: -1, door: null, doorZ: -25, token: 0,
    startX: 0, startY: 1.6, startZ: 0, stepAccum: 0,
    fadeStarted: false, done: false, walking: false,
    glowPlane: null, glowLight: null, origBg: null, origFogCol: null, origFogDen: null
};

function cleanupEndingCutscene(keepFade = false) {
    if (endingState.glowPlane && endingState.glowPlane.parent) {
        endingState.glowPlane.parent.remove(endingState.glowPlane);
        if (endingState.glowPlane.geometry) endingState.glowPlane.geometry.dispose();
        if (endingState.glowPlane.material) endingState.glowPlane.material.dispose();
    }
    if (endingState.glowLight && endingState.glowLight.parent) {
        endingState.glowLight.parent.remove(endingState.glowLight);
    }
    endingState.glowPlane = null;
    endingState.glowLight = null;
    if (scene) {
        if (endingState.origBg) scene.background.copy(endingState.origBg);
        if (scene.fog) {
            if (endingState.origFogCol) scene.fog.color.copy(endingState.origFogCol);
            if (endingState.origFogDen !== null) scene.fog.density = endingState.origFogDen;
        }
    }
    endingState.origBg = null;
    endingState.origFogCol = null;
    endingState.origFogDen = null;
    endingState.active = false;
    endingState.walking = false;
    endingState.door = null;
    if (!keepFade) {
        const fade = document.getElementById('fade');
        if (fade) {
            fade.style.transition = '';
            fade.style.backgroundColor = '';
            fade.style.opacity = 0;
        }
    }
}

function startEndingCutscene(wentForward) {
    isTransitioning = true;
    const token = ++transitionToken;
    if (typeof scAbort === 'function') scAbort();
    resetInput();
    setGameplayHudVisible(false);
    const pBtn = document.getElementById('pause-btn');
    if (pBtn) pBtn.style.display = 'none';
    if (document.pointerLockElement && document.exitPointerLock) {
        try { document.exitPointerLock(); } catch (e) {}
    }

    const dir = wentForward ? -1 : 1;
    const door = wentForward ? frontDoorGroup : backDoorGroup;
    doorAnimTarget = door;

    if (typeof NA !== 'undefined') {
        if (NA.doorVoid) NA.doorVoid.visible = false;
        if (NA.backDoorVoid) NA.backDoorVoid.visible = false;
    }

    endingState.active = true;
    endingState.t = 0;
    endingState.dir = dir;
    endingState.door = door;
    endingState.doorZ = door ? door.position.z : (wentForward ? -25 : 11);
    endingState.startX = camera.position.x;
    endingState.startY = camera.position.y;
    endingState.startZ = camera.position.z;
    endingState.stepAccum = 0.25;
    endingState.fadeStarted = false;
    endingState.done = false;
    endingState.walking = false;
    endingState.token = token;

    if (scene) {
        endingState.origBg = scene.background.clone();
        if (scene.fog) {
            endingState.origFogCol = scene.fog.color.clone();
            endingState.origFogDen = scene.fog.density;
        }
        const gp = new THREE.Mesh(
            new THREE.PlaneGeometry(2.2, 3.7),
            new THREE.MeshBasicMaterial({ color: 0xfff8ea, fog: false, side: THREE.DoubleSide })
        );
        gp.position.set(0, 1.8, endingState.doorZ + dir * 0.16);
        gp.userData.noShadowCast = true;
        gp.userData.noReceiveShadow = true;
        scene.add(gp);
        endingState.glowPlane = gp;

        const gl = new THREE.PointLight(0xfff2d6, 0, 15);
        gl.position.set(0, 2.0, endingState.doorZ + dir * 0.55);
        scene.add(gl);
        endingState.glowLight = gl;
    }

    if (typeof playDoorLatch === 'function') playDoorLatch();
    _choiceTimerA = setTimeout(() => {
        _choiceTimerA = null;
        if (token === transitionToken && typeof playDoorOpen === 'function') playDoorOpen();
    }, 65);
}

function updateEndingCutscene(dt) {
    if (!endingState.active) return false;
    endingState.t += dt;
    const t = endingState.t;
    const dir = endingState.dir;

    if (endingState.door) {
        endingState.door.rotation.y += (1.55 - endingState.door.rotation.y) * Math.min(1, dt * 4.5);
    }
    if (endingState.glowLight) {
        endingState.glowLight.intensity = Math.min(7.0, t * 4.5);
    }

    const targetYaw = dir < 0 ? 0 : Math.PI;
    let dy = targetYaw - camera.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    camera.rotation.y += dy * Math.min(1, dt * 4.2);
    camera.rotation.x += (0 - camera.rotation.x) * Math.min(1, dt * 4.2);
    camera.rotation.z += (0 - camera.rotation.z) * Math.min(1, dt * 4.2);
    camera.position.x += (0 - camera.position.x) * Math.min(1, dt * 3.5);

    const walkP = Math.max(0, Math.min(1, (t - 0.35) / 2.2));
    const ease = walkP * walkP * (3 - 2 * walkP);
    const targetZ = endingState.doorZ + dir * 2.15;
    camera.position.z = endingState.startZ + (targetZ - endingState.startZ) * ease;
    endingState.walking = walkP > 0 && walkP < 0.88;
    const bob = endingState.walking ? Math.sin(t * 9.0) * 0.025 : 0;
    camera.position.y += (1.6 + bob - camera.position.y) * Math.min(1, dt * 8);

    if (endingState.walking) {
        endingState.stepAccum += dt;
        if (endingState.stepAccum >= 0.48) {
            endingState.stepAccum = 0;
            if (typeof playFootstep === 'function') playFootstep('walk');
        }
    }

    if (t > 1.2 && scene) {
        const lp = Math.min(1, (t - 1.2) / 1.4);
        if (endingState.origBg) scene.background.copy(endingState.origBg).lerp(_endingWhiteCol, lp * 0.7);
        if (scene.fog && endingState.origFogCol) {
            scene.fog.color.copy(endingState.origFogCol).lerp(_endingWhiteCol, lp * 0.7);
            scene.fog.density = endingState.origFogDen * (1 - lp * 0.65);
        }
    }

    if (t >= 1.35 && !endingState.fadeStarted) {
        endingState.fadeStarted = true;
        const fade = document.getElementById('fade');
        if (fade) {
            fade.style.transition = 'opacity 1.15s ease';
            fade.style.backgroundColor = '#ffffff';
            fade.style.opacity = 1;
        }
    }

    if (t >= 2.75 && !endingState.done) {
        endingState.done = true;
        const token = endingState.token;
        cleanupEndingCutscene(true);
        currentStage = 0;
        resetStage(true);
        showVictory();
        _choiceTimerB = setTimeout(() => {
            _choiceTimerB = null;
            if (token !== transitionToken) return;
            const fade = document.getElementById('fade');
            if (fade) {
                fade.style.transition = '';
                fade.style.backgroundColor = '';
                fade.style.opacity = 0;
            }
            isTransitioning = false;
            pendingPause = false;
        }, 950);
    }
    return true;
}

// --- checkPlayerChoice.js ---
function checkPlayerChoice(wentForward) {
    if (isTransitioning) return;
    const hasAnomaly = (currentAnomalyType > 0);
    const correct = (wentForward && !hasAnomaly) || (!wentForward && hasAnomaly);
    if (correct && currentStage >= 8) {
        if (hasAnomaly) { try { markAnomalyDiscovered(currentAnomalyType); } catch (e) { console.warn(e); } }
        startEndingCutscene(wentForward);
        return;
    }

    isTransitioning = true;
    const token = ++transitionToken;
    if (typeof scAbort === 'function') scAbort();
    doorAnimTarget = wentForward ? frontDoorGroup : backDoorGroup;
    playDoorSound();

    const fade = document.getElementById('fade');
    fade.style.opacity = 1;

    _choiceTimerA = setTimeout(() => {
        _choiceTimerA = null;
        if (token !== transitionToken || inMenu || !gameStarted) return;

        let hasAnomaly = (currentAnomalyType > 0);
        let correct = (wentForward && !hasAnomaly) || (!wentForward && hasAnomaly);

        if (correct) {
            if (hasAnomaly) { try { markAnomalyDiscovered(currentAnomalyType); } catch (e) { console.warn(e); } }
            currentStage++;
            if (currentStage > 8) {
                currentStage = 0;
                resetStage(true);
                showVictory();
                _choiceTimerB = setTimeout(() => {
                    _choiceTimerB = null;
                    if (token !== transitionToken) return;
                    fade.style.opacity = 0;
                    isTransitioning = false;
                    pendingPause = false;
                }, 150);
                return;
            }
        } else {
            mistakes++;
            showErrorToast(t('toast.wrongRule'));
            currentStage = 0;
        }

        resetStage();

        _choiceTimerB = setTimeout(() => {
            _choiceTimerB = null;
            if (token !== transitionToken || inMenu || !gameStarted) return;
            fade.style.opacity = 0;
            isTransitioning = false;
            if (pendingPause) {
                pendingPause = false;
                pauseGame();
            } else {
                updateLockHint();
            }
        }, 150);
    }, 300);
}
