// --- isGameplayInputActive.js ---
function isGameplayInputActive() {
    if (!gameStarted || inMenu || isTransitioning) return false;
    if (isModalVisible('pause-menu') ||
        isModalVisible('settings-modal') ||
        isModalVisible('instructions-modal') ||
        isModalVisible('character-modal') ||
        isModalVisible('victory-modal')) {
        return false;
    }
    const creditsEl = document.getElementById('credits-overlay');
    if (creditsEl && creditsEl.classList.contains('open')) return false;
    return true;
}

// --- acquirePointerLock.js ---
function acquirePointerLock() {
    if (isMobile) return;
    if (document.pointerLockElement === document.body) return;
    try {
        const res = document.body.requestPointerLock();
        if (res && typeof res.catch === 'function') {
            res.catch(() => {
                window._pointerLockBlocked = true;
                updateLockHint();
            });
        }
    } catch (e) {
        window._pointerLockBlocked = true;
        updateLockHint();
    }
    updateLockHint();
}

// --- resetInput.js ---
function resetInput() {
    moveForward = moveBackward = moveLeft = moveRight = false;
    isSprinting = false;
    isCrouching = false;
    mobileSprint = false;
    joyTouchId = null;
    lookTouchId = null;
    joyX = 0;
    joyY = 0;
    lastLookX = 0;
    lastLookY = 0;
    window._isDragLooking = false;
    window._dragLookMoved = false;
    const knob = document.getElementById('joystick-knob');
    if (knob) knob.style.transform = 'translate(-50%, -50%)';
    if (typeof window.resetMobileControls === 'function') {
        window.resetMobileControls();
    } else {
        updateMobileBtnStates();
    }
}

// --- updateMobileBtnStates.js ---
function updateMobileBtnStates() {
    const fBtn = document.getElementById('mob-flash');
    const sBtn = document.getElementById('mob-sprint');
    const cBtn = document.getElementById('mob-crouch');
    if (fBtn) fBtn.classList.toggle('active', flashlightOn && !NA.blackoutOn);
    if (sBtn) sBtn.classList.toggle('active', mobileSprint);
    if (cBtn) cBtn.classList.toggle('active', isCrouching);
}

// --- toggleFlashlight.js ---
function toggleFlashlight() {
    if (NA.blackoutOn) {
        playBrokenFlashlightSound();
        NA.deadFlashTimer = 0.06;
        flashlightOn = false;
    } else {
        flashlightOn = !flashlightOn;
        playFlashlightSound(flashlightOn);
    }
    // visible ешқашан өшірілмейді: жарық саны өзгерсе барлық шейдер қайта компиляцияланып, ойын қатады.
    flashlight.visible = true;
    updateMobileBtnStates();
}

// --- toggleFullscreen.js ---
function toggleFullscreen() {
    try {
        const doc = document;
        const el = document.documentElement;
        if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
            if (el.requestFullscreen) el.requestFullscreen();
            else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        } else {
            if (doc.exitFullscreen) doc.exitFullscreen();
            else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
        }
    } catch (e) {}
}

// --- setupMobileTouchControls.js ---
function setupMobileTouchControls() {
    const joyZone = document.getElementById('joystick-zone');
    const knob = document.getElementById('joystick-knob');
    const lookZone = document.getElementById('look-zone');
    const fBtn = document.getElementById('mob-flash');
    const sBtn = document.getElementById('mob-sprint');
    const cBtn = document.getElementById('mob-crouch');

    const updateJoyFromTouch = (touch) => {
        const rect = joyZone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.36;
        let dx = touch.clientX - cx;
        let dy = touch.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
            dx = (dx / dist) * maxR;
            dy = (dy / dist) * maxR;
        }
        knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        joyX = dx / maxR;
        joyY = dy / maxR;
        if (Math.hypot(joyX, joyY) < 0.12) { joyX = 0; joyY = 0; }
    };

    joyZone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (joyTouchId === null && e.changedTouches.length > 0) {
            const t = e.changedTouches[0];
            joyTouchId = t.identifier;
            updateJoyFromTouch(t);
        }
    }, { passive: false });

    joyZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        e.stopPropagation();
        for (const t of e.changedTouches) {
            if (t.identifier === joyTouchId) {
                updateJoyFromTouch(t);
                break;
            }
        }
    }, { passive: false });

    const endJoy = (e) => {
        for (const t of e.changedTouches) {
            if (t.identifier === joyTouchId) {
                joyTouchId = null;
                joyX = 0;
                joyY = 0;
                knob.style.transform = 'translate(-50%, -50%)';
                break;
            }
        }
    };
    joyZone.addEventListener('touchend', endJoy);
    joyZone.addEventListener('touchcancel', endJoy);

    lookZone.addEventListener('touchstart', (e) => {
        if (!gameStarted || isTransitioning) return;
        e.preventDefault();
        if (lookTouchId === null && e.changedTouches.length > 0) {
            const t = e.changedTouches[0];
            lookTouchId = t.identifier;
            lastLookX = t.clientX;
            lastLookY = t.clientY;
        }
    }, { passive: false });

    lookZone.addEventListener('touchmove', (e) => {
        if (!gameStarted || isTransitioning) return;
        e.preventDefault();
        for (const t of e.changedTouches) {
            if (t.identifier === lookTouchId) {
                const dx = t.clientX - lastLookX;
                const dy = t.clientY - lastLookY;
                lastLookX = t.clientX;
                lastLookY = t.clientY;

                camera.rotation.y -= dx * 0.0048 * mouseSensitivity;
                camera.rotation.x -= dy * 0.0042 * mouseSensitivity;
                const maxPitch = Math.PI / 2.2;
                camera.rotation.x = Math.max(-maxPitch, Math.min(maxPitch, camera.rotation.x));
                break;
            }
        }
    }, { passive: false });

    const endLook = (e) => {
        for (const t of e.changedTouches) {
            if (t.identifier === lookTouchId) {
                lookTouchId = null;
                break;
            }
        }
    };
    lookZone.addEventListener('touchend', endLook);
    lookZone.addEventListener('touchcancel', endLook);

    fBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!gameStarted) return;
        toggleFlashlight();
    }, { passive: false });

    sBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!gameStarted) return;
        mobileSprint = !mobileSprint;
        if (mobileSprint) isCrouching = false;
        updateMobileBtnStates();
    }, { passive: false });

    cBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!gameStarted) return;
        isCrouching = !isCrouching;
        if (isCrouching) mobileSprint = false;
        updateMobileBtnStates();
    }, { passive: false });
}

// --- setupControls.js ---
function setupControls() {
    setupVolumeSlider();
    setupSensitivitySlider();
    setupGraphicsSettings();
    setupMobileTouchControls();

    const uiBlockSelector = 'button, input, select, #pause-menu, #settings-modal, #instructions-modal, #character-modal, #main-menu, #victory-modal, #splash-screen, #credits-overlay';

    let isDragLooking = false;
    let dragLookMoved = false;
    let dragStartX = 0, dragStartY = 0;
    let dragLastX = 0, dragLastY = 0;

    const clearDragState = () => {
        isDragLooking = false;
        dragLookMoved = false;
        window._isDragLooking = false;
        window._dragLookMoved = false;
    };

    document.addEventListener('pointerdown', unlockMenuAudio);
    document.addEventListener('touchend', unlockMenuAudio, { passive: true });
    document.addEventListener('keydown', unlockMenuAudio);

    window.addEventListener('touchstart', () => {
        if (!isMobile && (!window.matchMedia || !window.matchMedia('(any-pointer: fine)').matches)) {
            isMobile = true;
            if (gameStarted && !inMenu) setGameplayHudVisible(true);
            updateLockHint();
        }
    }, { once: true, passive: true });

    window.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && isMobile && !/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
            isMobile = false;
            clearDragState();
            resetInput();
            if (gameStarted && !inMenu) setGameplayHudVisible(true);
            updateLockHint();
        }
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            clearDragState();
            resetInput();
            if (gameStarted) pauseGame();
            syncRenderLoop();
        } else {
            prevTime = performance.now();
            syncRenderLoop();
        }
    });

    if (typeof window.openCharacterModal === 'function') {
        const origOpenChar = window.openCharacterModal;
        window.openCharacterModal = function () {
            const res = origOpenChar.apply(this, arguments);
            syncRenderLoop();
            return res;
        };
    }
    if (typeof window.closeCharacterModal === 'function') {
        const origCloseChar = window.closeCharacterModal;
        window.closeCharacterModal = function () {
            const res = origCloseChar.apply(this, arguments);
            syncRenderLoop();
            return res;
        };
    }

    document.addEventListener('mousedown', (e) => {
        if (isMobile || e.button !== 0 || !isGameplayInputActive()) return;
        if (document.pointerLockElement === document.body) return;
        if (e.target && e.target.closest && e.target.closest(uiBlockSelector)) return;
        window._lockHintDismissed = true;
        updateLockHint();
        isDragLooking = true;
        window._isDragLooking = true;
        dragLookMoved = false;
        window._dragLookMoved = false;
        dragStartX = dragLastX = e.clientX;
        dragStartY = dragLastY = e.clientY;
    });

    window.addEventListener('mouseup', () => {
        if (!isDragLooking && !window._isDragLooking) return;
        isDragLooking = false;
        window._isDragLooking = false;
    });

    document.body.addEventListener('click', (e) => {
        if (!gameStarted || inMenu || isTransitioning || isMobile) return;
        if (e.target && e.target.closest && e.target.closest(uiBlockSelector)) return;
        if (dragLookMoved || window._dragLookMoved) {
            dragLookMoved = false;
            window._dragLookMoved = false;
            return;
        }
        initAudio();
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        acquirePointerLock();
    });

    document.addEventListener('mousemove', (event) => {
        if (isMobile || !isGameplayInputActive()) return;
        let movementX = 0;
        let movementY = 0;

        if (document.pointerLockElement === document.body) {
            movementX = event.movementX || event.mozMovementX || 0;
            movementY = event.movementY || event.mozMovementY || 0;
            // Браузердің кенет секіріс (spike) қатесін сүзу
            if (Math.abs(movementX) > 300 || Math.abs(movementY) > 300) return;
        } else if (isDragLooking && window._isDragLooking) {
            movementX = event.clientX - dragLastX;
            movementY = event.clientY - dragLastY;
            dragLastX = event.clientX;
            dragLastY = event.clientY;
            if (!dragLookMoved && Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY) > 4) {
                dragLookMoved = true;
                window._dragLookMoved = true;
            }
        } else {
            return;
        }

        camera.rotation.y -= movementX * 0.002 * mouseSensitivity;
        camera.rotation.x -= movementY * 0.002 * mouseSensitivity;

        const maxPitch = Math.PI / 2.2;
        camera.rotation.x = Math.max(-maxPitch, Math.min(maxPitch, camera.rotation.x));
    });

    document.addEventListener('keydown', (e) => {
        if (!gameStarted) return;
        if (e.code === 'KeyW') moveForward = true;
        if (e.code === 'KeyS') moveBackward = true;
        if (e.code === 'KeyA') moveLeft = true;
        if (e.code === 'KeyD') moveRight = true;

        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') isSprinting = true;

        if (e.code === 'Space') {
            e.preventDefault();
            isCrouching = true;
        }

        if (e.code === 'KeyF' && !e.repeat) toggleFlashlight();
    });

    document.addEventListener('keyup', (e) => {
        if (e.code === 'KeyW') moveForward = false;
        if (e.code === 'KeyS') moveBackward = false;
        if (e.code === 'KeyA') moveLeft = false;
        if (e.code === 'KeyD') moveRight = false;

        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') isSprinting = false;
        if (e.code === 'Space') isCrouching = false;
    });

    document.addEventListener('pointerlockchange', () => {
        if (isMobile) return;
        pendingPause = false;
        clearDragState();
        window._lockHintDismissed = false;
        updateLockHint();
    });

    document.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        const setEl = document.getElementById('settings-modal');
        const helpEl = document.getElementById('instructions-modal');
        const setOpen = setEl && setEl.style.display === 'flex';
        const helpOpen = helpEl && helpEl.style.display === 'flex';
        if (setOpen || helpOpen) return;

        if (e.code === 'KeyP') {
            if (gameStarted) pauseGame();
            else {
                const pm = document.getElementById('pause-menu');
                if (pm && pm.style.display === 'flex') resumeGame();
            }
        } else if (e.code === 'Escape' && !isMobile) {
            if (document.pointerLockElement === document.body) return;
            if (gameStarted && !inMenu && !isTransitioning) pauseGame();
            else {
                const pm = document.getElementById('pause-menu');
                if (pm && pm.style.display === 'flex') resumeGame();
            }
        }
    });

    window.addEventListener('blur', () => {
        clearDragState();
        resetInput();
    });
}
