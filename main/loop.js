// --- init.js ---
function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020202);
    scene.fog = new THREE.FogExp2(0x020202, LOOK.fogDensity);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 1.6, 8.5);
    camera.rotation.order = 'YXZ';

    renderer = new THREE.WebGLRenderer({ antialias: !isMobile });
    renderer.setPixelRatio(perfPixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    if (QUALITY.tonemap) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = QUALITY.exposure;
    }
    document.body.appendChild(renderer.domElement);

    setupPostProcessing();

    const ambientLight = new THREE.AmbientLight(0x0a0a0a, LOOK.ambient);
    scene.add(ambientLight);

    flashlight = new THREE.SpotLight(0xffffee, LOOK.flashlight, 22, Math.PI / 5, 0.5, 1.2);
    flashlight.position.set(0, 1.6, 8.5);
    scene.add(flashlight);

    flashlightTarget = new THREE.Object3D();
    scene.add(flashlightTarget);
    flashlight.target = flashlightTarget;

    createCorridor();
    createDecorations();
    createLampGlows();
    createFlashlightBeam();
    createClutter();
    createWallDetails();
    createAtmosphereDetails();
    applyTextures();
    updateStageSign(false);
    resetStage(true);
    setupShadows();
    setupControls();
    createDustParticles();
    perfResetEffects();
    syncInGamePlayerBody();
    try { if (typeof scEnsure === 'function') scEnsure(); } catch (e) {}
    try { renderer.compile(scene, camera); } catch (e) {}

    window.addEventListener('resize', onWindowResize);
    window.addEventListener('orientationchange', () => setTimeout(onWindowResize, 180));
}

// --- shouldRenderLoopRun.js ---
function shouldRenderLoopRun() {
    if (document.hidden) return false;
    if (isModalVisible('pause-menu') ||
        isModalVisible('settings-modal') ||
        isModalVisible('instructions-modal') ||
        isModalVisible('character-modal') ||
        isModalVisible('victory-modal')) {
        return false;
    }
    return gameStarted || inMenu;
}

// --- stopRenderLoop.js ---
function stopRenderLoop() {
    if (mainRafId !== null) {
        cancelAnimationFrame(mainRafId);
        mainRafId = null;
    }
}

// --- startRenderLoop.js ---
function startRenderLoop() {
    if (mainRafId !== null || !shouldRenderLoopRun()) return;
    prevTime = performance.now();
    _perfLastRender = 0;
    mainRafId = requestAnimationFrame(animate);
}

// --- syncRenderLoop.js ---
function syncRenderLoop() {
    if (shouldRenderLoopRun()) startRenderLoop();
    else stopRenderLoop();
}

// --- renderSceneOnce.js ---
function renderSceneOnce() {
    if (!renderer || !scene || !camera || document.hidden) return;
    if (renderer && scene && camera) {
        if (shouldUseComposer()) {
            try { composer.render(0); } catch (e) { renderer.render(scene, camera); }
        } else {
            renderer.render(scene, camera);
        }
    }
}

// --- animate.js ---
function animate() {
    if (!shouldRenderLoopRun()) {
        mainRafId = null;
        return;
    }
    mainRafId = requestAnimationFrame(animate);

    const time = performance.now();
    const rawDelta = Math.max(0, (time - prevTime) / 1000);
    const dt = Math.min(rawDelta, 0.05);
    const inputActive = isGameplayInputActive();
    perfAdaptResolution(rawDelta);
    if (inputActive) {
        playTime += dt;
    }

    if (stageHintTimer > 0) {
        stageHintTimer -= dt;
        if (stageHintTimer <= 0) {
            perfEl('stage-hint').style.display = 'none';
        }
    }

    const endingPlaying = (typeof updateEndingCutscene === 'function') && updateEndingCutscene(dt);
    if (!endingPlaying && isTransitioning && doorAnimTarget) {
        doorAnimTarget.rotation.y += (0.85 - doorAnimTarget.rotation.y) * Math.min(1, dt * 10);
    }

    let bodyIsMoving = endingPlaying && endingState.walking;
    let bodyCanSprint = false;
    let bodyStepInterval = 0.45;

    if (inputActive) {
        const targetHeight = isCrouching ? 0.85 : 1.6;
        camera.position.y += (targetHeight - camera.position.y) * Math.min(1, 12 * dt);

        let moveZ = (moveForward ? 1 : 0) - (moveBackward ? 1 : 0) - joyY;
        let moveX = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0) + joyX;
        const mag = Math.hypot(moveX, moveZ);
        if (mag > 1) { moveX /= mag; moveZ /= mag; }
        const isMoving = mag > 0.08;

        const wantsSprint = isSprinting || mobileSprint;
        const canSprint = wantsSprint && isMoving && !isCrouching && !sprintExhausted && stamina > 0;

        if (canSprint) {
            stamina = Math.max(0, stamina - dt * 0.28);
            if (stamina === 0) {
                sprintExhausted = true;
                mobileSprint = false;
                updateMobileBtnStates();
            }
        } else {
            stamina = Math.min(1, stamina + dt * 0.20);
            if (sprintExhausted && stamina >= 0.25) sprintExhausted = false;
        }
        updateStaminaUI();

        let baseSpeed = 4.5;
        let stepInterval = 0.45;
        let stepType = 'walk';
        let targetFov = PLAYER_BODY_CFG.baseFov;

        if (isCrouching) {
            baseSpeed = 2.2;
            stepInterval = 0.7;
            stepType = 'crouch';
        } else if (canSprint) {
            baseSpeed = 8.0;
            stepInterval = 0.25;
            stepType = 'sprint';
            targetFov = PLAYER_BODY_CFG.sprintFov;
        }

        bodyIsMoving = isMoving;
        bodyCanSprint = canSprint;
        bodyStepInterval = stepInterval;

        const fovDiff = targetFov - camera.fov;
        if (Math.abs(fovDiff) > 0.05) {
            camera.fov += fovDiff * Math.min(1, 10 * dt);
            camera.updateProjectionMatrix();
        } else if (fovDiff !== 0) {
            camera.fov = targetFov;
            camera.updateProjectionMatrix();
        }

        const moveSpeed = baseSpeed * dt;
        const yaw = camera.rotation.y;
        _animForward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        _animRight.set(Math.cos(yaw), 0, -Math.sin(yaw));

        const moveLen = isMoving ? moveSpeed * Math.min(1, mag) : 0;
        const steps = isMoving ? Math.max(1, Math.ceil(moveLen / 0.1)) : 1;
        const stepSpeed = moveSpeed / steps;

        for (let s = 0; s < steps; s++) {
            if (isMoving) {
                camera.position.addScaledVector(_animForward, moveZ * stepSpeed);
                camera.position.addScaledVector(_animRight, moveX * stepSpeed);
            }

            for (const c of colliders) {
                if (c.r <= 0) continue;
                const dx = camera.position.x - c.x, dz = camera.position.z - c.z;
                const d = Math.hypot(dx, dz), minD = c.r + PLAYER_RADIUS;
                if (d < minD && d > 0.0001) {
                    camera.position.x = c.x + dx / d * minD;
                    camera.position.z = c.z + dz / d * minD;
                }
            }

            if (camera.position.x > 1.7) camera.position.x = 1.7;
            if (camera.position.x < -1.7) camera.position.x = -1.7;
        }

        if (isMoving) {
            footstepTimer += dt;
            if (footstepTimer > stepInterval) {
                playFootstep(stepType);
                footstepTimer = 0;
            }
            creakCooldown -= dt;
            if (creakCooldown <= 0) {
                creakCooldown = 9 + Math.random() * 14;
                if (typeof playWallCreak === 'function') {
                    playWallCreak(scSide(), false);
                }
            }
        }

        if (NA.wallF && NA.wallF.visible) {
            if (camera.position.z < -24.2) camera.position.z = -24.2;
        } else if (camera.position.z < frontTriggerZ) {
            checkPlayerChoice(true);
        }
        if (camera.position.z > 10.0) checkPlayerChoice(false);
    } else {
        updateStaminaUI();
        const fovDiff = PLAYER_BODY_CFG.baseFov - camera.fov;
        if (Math.abs(fovDiff) > 0.05) {
            camera.fov += fovDiff * Math.min(1, 10 * dt);
            camera.updateProjectionMatrix();
        } else if (fovDiff !== 0) {
            camera.fov = PLAYER_BODY_CFG.baseFov;
            camera.updateProjectionMatrix();
        }
    }

    updateNewAnomalies(dt);
    if (inMenu) updateMenuScene(time / 1000, dt);
    else if (menuLampsDirty) restoreLamps();

    updateFlashlightFlicker(dt);
    updateScares(dt);
    updatePlayerBody(dt, {
        isMoving: bodyIsMoving,
        canSprint: bodyCanSprint,
        stepInterval: bodyStepInterval
    });

    const targetPanic = computePanicLevel();
    panicLevel += (targetPanic - panicLevel) * Math.min(1, dt * 3);
    updateHeartbeat(dt, panicLevel);

    if (heartbeatPulse > 0) heartbeatPulse = Math.max(0, heartbeatPulse - dt * 2.4);
    if (vignettePass && shouldUseComposer()) {
        vignettePass.uniforms['darkness'].value = 1.4 + panicLevel * 0.95 + heartbeatPulse * 0.25;
    }
    const pv = perfEl('panic-vignette');
    if (pv) {
        const pvVal = gameStarted ? Math.min(0.85, panicLevel * 0.65 + heartbeatPulse * 0.22) : 0;
        if (Math.abs(pvVal - _perfLastPv) > 0.01) {
            pv.style.opacity = pvVal;
            _perfLastPv = pvVal;
        }
    }

    if (playerBody && playerBody.visible && playerBodyParts && playerBodyParts.flashlightLensAnchor) {
        playerBodyParts.flashlightLensAnchor.updateWorldMatrix(true, false);
        playerBodyParts.flashlightLensAnchor.getWorldPosition(_flashAnchorPos);
        flashlight.position.copy(_flashAnchorPos);
    } else {
        _flashOffset.set(0.2, -0.2, -0.1).applyQuaternion(camera.quaternion);
        flashlight.position.copy(camera.position).add(_flashOffset);
    }
    camera.getWorldDirection(_camDir);
    flashlightTarget.position.copy(camera.position).add(_camDir.multiplyScalar(10));
    if (flashlightBeam) {
        const beamVisible = perfBeamEnabled && flashlightOn && !NA.blackoutOn && SC.flOff <= 0 && !SC.busy && flashlight.intensity > 0.05;
        flashlightBeam.visible = beamVisible;
        if (beamVisible) {
            flashlightBeam.position.copy(flashlight.position);
            flashlightBeam.lookAt(flashlightTarget.position);
            flashlightBeam.material.uniforms.uOpacity.value = 0.08 * Math.min(1, flashlight.intensity / FLASHLIGHT_BASE_INTENSITY);
        }
    }
    perfFlashShadowTick();

    if (gameStarted && !inMenu && !isTransitioning && panicLevel > 0.22 && SC.freeze <= 0) {
        const s = (panicLevel - 0.22) * 0.015;
        shakeOffset.set((Math.random() - 0.5) * s, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
        camera.position.add(shakeOffset);
    } else {
        shakeOffset.set(0, 0, 0);
    }
    updateDustParticles(dt, time);
    prevTime = time;
    if (!inMenu || time - _perfLastRender >= QUALITY.menuFrameMs) {
        _perfLastRender = time;
      if (SC.freeze <= 0) {
            if (shouldUseComposer()) {
                try { composer.render(dt); } catch (e) { renderer.render(scene, camera); }
            } else {
                renderer.render(scene, camera);
            }
        }
    }
    camera.position.sub(shakeOffset);
    perfDebugTick(rawDelta);
}

// --- updateMenuScene.js ---
function updateMenuScene(t, delta) {
    camera.position.x = Math.sin(t * 0.3) * 0.35;
    camera.position.y = 1.6 + Math.sin(t * 0.5) * 0.03;
    camera.position.z = 7 + Math.sin(t * 0.12) * 1.5;
    camera.rotation.y = Math.sin(t * 0.2) * 0.18;
    camera.rotation.x = Math.sin(t * 0.27) * 0.03;

    const safeDelta = Number.isFinite(delta) ? Math.max(0, delta) : 0;
    const dt = Math.min(safeDelta, 0.1);
    if (menuFlickerLeft > 0) {
        menuLampsDirty = true;
        menuFlickerLeft -= dt;
        menuFlickerStep -= dt;
        if (menuFlickerLeft <= 0) {
            setLampLevel(menuFlickerLamp, 1);
            menuFlickerCooldown = 4 + Math.random() * 8;
        } else if (menuFlickerStep <= 0) {
            menuFlickerStep = 0.04 + Math.random() * 0.08;
            setLampLevel(menuFlickerLamp, Math.random() < 0.5 ? 0 : 0.2 + Math.random() * 0.5);
        }
    } else {
        menuFlickerCooldown -= dt;
        if (menuFlickerCooldown <= 0) {
            menuFlickerLamp = 1 + Math.floor(Math.random() * 3);
            menuFlickerLeft = 0.3 + Math.random() * 0.6;
            menuFlickerStep = 0;
            playClickSound();
        }
    }
}

// --- updateFlashlightFlicker.js ---
function updateFlashlightFlicker(delta) {
    if (NA.blackoutOn || SC.busy) {
        flashlight.intensity = (NA.blackoutOn && NA.deadFlashTimer > 0) ? 0.35 : 0;
        return;
    }
    if (!flashlightOn) {
        flickerTimeLeft = 0;
        flashlight.intensity = 0;
        return;
    }
    if (!gameStarted || !flashlightOn || isTransitioning) {
        flickerTimeLeft = 0;
        flashlight.intensity = FLASHLIGHT_BASE_INTENSITY;
        return;
    }

    const safeDelta = Number.isFinite(delta) ? Math.max(0, delta) : 0;
    const dt = Math.min(safeDelta, 0.1);

    if (flickerTimeLeft > 0) {
        flickerTimeLeft -= dt;
        flickerStep -= dt;

        if (flickerTimeLeft <= 0) {
            flashlight.intensity = FLASHLIGHT_BASE_INTENSITY;
            flickerCooldown = 8 + Math.random() * 17;
            playClickSound();
        } else if (flickerStep <= 0) {
            flickerStep = 0.03 + Math.random() * 0.07;
            if (flickerType === 'out' && flickerTimeLeft > 0.15) {
                flashlight.intensity = 0;
            } else {
                flashlight.intensity = Math.random() < 0.4 ? 0 :
                    FLASHLIGHT_BASE_INTENSITY * (0.15 + Math.random() * 0.6);
            }
        }
    } else {
        flashlight.intensity = FLASHLIGHT_BASE_INTENSITY;
        flickerCooldown -= dt;
        if (flickerCooldown <= 0) {
            flickerType = Math.random() < 0.3 ? 'out' : 'stutter';
            flickerTimeLeft = flickerType === 'out' ? 0.5 + Math.random() * 0.8 : 0.2 + Math.random() * 0.4;
            flickerStep = 0;
            playClickSound();
        }
    }
}

// --- computePanicLevel.js ---
function computePanicLevel() {
    if (!gameStarted || inMenu) return 0;
    let p = currentStage >= 5 ? (currentStage - 4) * 0.14 : 0;

    if (SC.still > 4.5) p += Math.min(0.42, (SC.still - 4.5) * 0.055);

    const cam = camera.position;
    const t = currentAnomalyType;
    if (t === 8 && NA.dripOn) {
        const d = Math.hypot(cam.x - NA.src.x, cam.z - NA.src.z);
        if (d < 5.5) p += (1 - d / 5.5) * 0.45;
    } else if (t === 11 && NA.ghost && NA.ghost.visible) {
        p += 0.52;
    } else if (t === 12 && NA.shadowDetached) {
        const d = Math.abs(cam.z - NA.shadowWall.position.z);
        p += d < 6 ? 0.55 : 0.25;
    } else if (t === 13 && NA.pitTriggered) {
        const d = Math.max(0, cam.z - (-7.5));
        p += d < 5 ? 0.62 * (1 - d / 5) + 0.15 : 0.15;
    } else if (t === 14 && NA.mirrorGroup && NA.mirrorGroup.visible) {
        const d = Math.abs(cam.z + 10);
        if (d < 5.5) p += (1 - d / 5.5) * 0.48;
    } else if (t === 15 && NA.blackoutOn) {
        p += 0.7;
    } else if (t === 18 && cam.z < -9) {
        p += 0.35;
    } else if (t === 19 && cam.z < -15) {
        p += 0.45;
    }
    return Math.min(1, p);
}
