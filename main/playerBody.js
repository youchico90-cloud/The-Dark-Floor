// --- syncInGamePlayerBody.js ---
function syncInGamePlayerBody() {
    if (playerBody) {
        scene.remove(playerBody);
        if (typeof window.disposeCharacterObject === 'function') {
            window.disposeCharacterObject(playerBody);
        }
        playerBody = null;
        playerBodyModel = null;
        playerBodyParts = null;
    }

    if (typeof window.getSelectedCharacter !== 'function') return;
    const ch = window.getSelectedCharacter();
    if (!ch) return;

    const isLow = (QUALITY.level === 'low');
    // Бірінші жақтан көрінетін дене: кейіпкер "көрінбейтін" болса да қол, фонарик және аяқ көрсетіледі
    let built = (typeof ch.build === 'function') ? ch.build({ lowDetail: isLow }) : null;
    if (!built && typeof buildGuardCharacter === 'function') built = buildGuardCharacter({ lowDetail: isLow });
    if (!built) return;

    built.rotation.y = Math.PI;

    playerBody = new THREE.Group();
    playerBody.userData.ignoreAnomaly = true;
    playerBody.userData.builtLowDetail = isLow;
    playerBody.add(built);

    playerBodyModel = built;
    playerBodyParts = (built.userData && built.userData.parts) ? built.userData.parts : null;

    if (playerBodyParts) {
        if (playerBodyParts.headGroup) playerBodyParts.headGroup.visible = false;
        if (playerBodyParts.collar) playerBodyParts.collar.visible = false;
        // Төмен қарағанда аяқ ұштары көрінуі үшін аяқтар кеудеден сәл алға тұрады
        if (playerBodyParts.legLeftPivot) playerBodyParts.legLeftPivot.position.z += 0.08;
        if (playerBodyParts.legRightPivot) playerBodyParts.legRightPivot.position.z += 0.08;
    }

    // Қараңғы дәлізде қол мен аяқ көрінуі үшін жеңіл өзіндік жарық (жарық көзі қосылмайды)
    const _fpMats = new Set();
    built.traverse(obj => {
        if (obj.isMesh && obj.material && obj.material.emissive && !_fpMats.has(obj.material)) {
            _fpMats.add(obj.material);
            if (obj.material.emissive.getHex() === 0) {
                if (obj.material.map) {
                    obj.material.emissive.setHex(0xffffff);
                    obj.material.emissiveMap = obj.material.map;
                    obj.material.emissiveIntensity = 0.14;
                } else {
                    obj.material.emissive.copy(obj.material.color).multiplyScalar(0.18);
                }
            }
        }
    });

    const allowBodyShadow = (QUALITY.level === 'high' || QUALITY.level === 'medium');
    const noopRaycast = function () {};
    playerBody.traverse(obj => {
        if (obj.isMesh) {
            obj.raycast = noopRaycast;
            obj.receiveShadow = allowBodyShadow;
            // Дене көлеңке түсірмейді: шамдардың статикалық көлеңке картасында "елес көлеңке" қатып қалмауы үшін
            obj.castShadow = false;
        }
    });

    playerBody.visible = !inMenu;
    scene.add(playerBody);
    updatePlayerBody(0);
}

// --- updatePlayerBody.js ---
function updatePlayerBody(dt = 0, animState = null) {
    if (!playerBody) return;
    if (inMenu) {
        playerBody.visible = false;
        return;
    }
    playerBody.visible = true;

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const frozen = (typeof SC !== 'undefined' && SC.freeze > 0);
    const inputActive = isGameplayInputActive();

    let isMoving = false;
    let canSprint = false;
    let stepInterval = 0.45;
    if (inputActive) {
        if (animState) {
            isMoving = !!animState.isMoving;
            canSprint = !!animState.canSprint;
            stepInterval = animState.stepInterval || 0.45;
        } else {
            const moveZ = (moveForward ? 1 : 0) - (moveBackward ? 1 : 0) - joyY;
            const moveX = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0) + joyX;
            isMoving = Math.hypot(moveX, moveZ) > 0.08;
            const wantsSprint = isSprinting || mobileSprint;
            canSprint = wantsSprint && isMoving && !isCrouching && !sprintExhausted && stamina > 0;
            if (isCrouching) stepInterval = 0.7;
            else if (canSprint) stepInterval = 0.25;
        }
    }

    if (safeDt === 0 && !frozen) {
        playerBodyAnim.moveBlend = isMoving ? 1 : 0;
        playerBodyAnim.sprintBlend = canSprint ? 1 : 0;
    } else if (!frozen && safeDt > 0) {
        const blendAlpha = Math.min(1, safeDt * 10);
        const sprintAlpha = Math.min(1, safeDt * 8);

        playerBodyAnim.moveBlend += ((isMoving ? 1 : 0) - playerBodyAnim.moveBlend) * blendAlpha;
        playerBodyAnim.sprintBlend += ((canSprint ? 1 : 0) - playerBodyAnim.sprintBlend) * sprintAlpha;

        playerBodyAnim.idleTime += safeDt;
        if (isMoving) {
            const phaseSpeed = (Math.PI / Math.max(0.1, stepInterval)) * PLAYER_BODY_CFG.animSpeedMult;
            playerBodyAnim.phase = (playerBodyAnim.phase + phaseSpeed * safeDt) % (Math.PI * 2);
        }
    }

    // Отыру деңгейі камера биіктігінен алынады (1.6 м = тұру, 0.85 м = отыру): дене камерамен әрқашан сәйкес
    playerBodyAnim.crouchBlend = Math.max(0, Math.min(1, (1.6 - camera.position.y) / 0.75));
    playerBodyAnim.backOffset = PLAYER_BODY_CFG.backOffsetStanding +
        (PLAYER_BODY_CFG.backOffsetCrouching - PLAYER_BODY_CFG.backOffsetStanding) * playerBodyAnim.crouchBlend;

    const m = playerBodyAnim.moveBlend;
    const sp = playerBodyAnim.sprintBlend;
    const cr = playerBodyAnim.crouchBlend;
    const ph = playerBodyAnim.phase;

    let bodyFloorY = PLAYER_BODY_CFG.floorY;
    if (typeof NA !== 'undefined' && NA.pitFalling) {
        const expectedEyeY = 0.85 + (1 - cr) * 0.75;
        bodyFloorY = Math.min(PLAYER_BODY_CFG.floorY, camera.position.y - expectedEyeY);
    }

    const yaw = camera.rotation.y;
    playerBody.position.set(
        camera.position.x + Math.sin(yaw) * playerBodyAnim.backOffset,
        bodyFloorY,
        camera.position.z + Math.cos(yaw) * playerBodyAnim.backOffset
    );
    playerBody.rotation.set(0, yaw, 0);

    const parts = playerBodyParts;
    if (!parts) return;

    const breath = Math.sin(playerBodyAnim.idleTime * (1.8 + sp * 2.4));
    const sL = Math.sin(ph);
    const sR = -sL;

    const swingAmp = (0.48 + sp * 0.34) * (1 - cr * 0.45) * m;
    const hipBase = cr * -0.92;
    const hipL = hipBase - sL * swingAmp;
    const hipR = hipBase - sR * swingAmp;

    const kneeBase = cr * 1.72;
    const kneeSwingL = (0.12 + 0.48 * Math.max(0, Math.cos(ph)) + 0.15 * Math.max(0, sL)) * (1 + sp * 0.55) * m;
    const kneeSwingR = (0.12 + 0.48 * Math.max(0, Math.cos(ph + Math.PI)) + 0.15 * Math.max(0, sR)) * (1 + sp * 0.55) * m;
    const kneeL = Math.max(0, kneeBase + kneeSwingL * (1 - cr * 0.55));
    const kneeR = Math.max(0, kneeBase + kneeSwingR * (1 - cr * 0.55));

    const ankleComp = Math.max(cr, 0.4 * m);
    const ankleL = -(hipL + kneeL) * ankleComp;
    const ankleR = -(hipR + kneeR) * ankleComp;

    if (parts.legLeftPivot) parts.legLeftPivot.rotation.x = hipL;
    if (parts.legRightPivot) parts.legRightPivot.rotation.x = hipR;
    if (parts.kneeLeftPivot) parts.kneeLeftPivot.rotation.x = kneeL;
    if (parts.kneeRightPivot) parts.kneeRightPivot.rotation.x = kneeR;
    if (parts.ankleLeftPivot) parts.ankleLeftPivot.rotation.x = ankleL;
    if (parts.ankleRightPivot) parts.ankleRightPivot.rotation.x = ankleR;

    if (parts.torsoPivot) {
        parts.torsoPivot.position.y = 0.05 + breath * 0.008;
        parts.torsoPivot.rotation.x = 0.05 * m + 0.20 * sp + 0.34 * cr - breath * 0.015;
        parts.torsoPivot.rotation.y = sL * (0.07 + sp * 0.07) * m;
    }

    // Бірінші жақтан көрініс: қолдар камераның еңісіне ілесіп жүреді
    const fpPitch = Math.max(-1.4, Math.min(1.4, camera.rotation.x));
    const fpTorsoRx = parts.torsoPivot ? parts.torsoPivot.rotation.x : 0;
    if (parts.armRightPivot) {
        const rx = -1.5 - fpPitch - fpTorsoRx + sL * 0.035 * m * (1 + sp) + breath * 0.008;
        const frx = parts.forearmRightPivot ? -0.08 : 0;
        parts.armRightPivot.rotation.x = rx;
        parts.armRightPivot.rotation.z = 0.22 - cr * 0.04 + breath * 0.01;
        if (parts.forearmRightPivot) parts.forearmRightPivot.rotation.x = frx;
        if (parts.flashlightGroup) parts.flashlightGroup.rotation.x = -fpPitch - fpTorsoRx - rx - frx;
    }
    if (parts.armLeftPivot) {
        const lx = -0.8 - fpPitch * 0.6 - fpTorsoRx + sL * (0.12 + sp * 0.1) * m;
        parts.armLeftPivot.rotation.x = lx;
        parts.armLeftPivot.rotation.z = -0.17 - cr * 0.05 + breath * 0.012;
        if (parts.forearmLeftPivot) parts.forearmLeftPivot.rotation.x = -0.22 - m * 0.10;
    }

    if (parts.bodyPivot) {
        const L1 = 0.43;
        const L2 = 0.345;
        const footH = 0.085;
        const worldFootL = hipL + kneeL + ankleL;
        const worldFootR = hipR + kneeR + ankleR;
        const dropL = L1 * Math.cos(hipL) + L2 * Math.cos(hipL + kneeL) +
            footH * Math.cos(worldFootL) + Math.abs(Math.sin(worldFootL)) * 0.115;
        const dropR = L1 * Math.cos(hipR) + L2 * Math.cos(hipR + kneeR) +
            footH * Math.cos(worldFootR) + Math.abs(Math.sin(worldFootR)) * 0.115;
        const bob = Math.abs(Math.sin(ph)) * (0.02 + sp * 0.035) * m * (1 - cr * 0.5);
        parts.bodyPivot.position.y = Math.max(dropL, dropR) + bob;
    }

    if (parts.flashlightLensMesh && parts.flashlightLensMesh.material) {
        const nextIntensity = Math.max(0, Math.min(1, flashlight.intensity / FLASHLIGHT_BASE_INTENSITY));
        if (Math.abs(nextIntensity - _lastLensEmissive) > 0.01) {
            parts.flashlightLensMesh.material.emissiveIntensity = nextIntensity;
            _lastLensEmissive = nextIntensity;
        }
    }
}

// --- resetPlayerBodyPose.js ---
function resetPlayerBodyPose() {
    playerBodyAnim.phase = 0;
    playerBodyAnim.idleTime = 0;
    playerBodyAnim.moveBlend = 0;
    playerBodyAnim.sprintBlend = 0;
    playerBodyAnim.crouchBlend = 0;
    playerBodyAnim.backOffset = PLAYER_BODY_CFG.backOffsetStanding;
    updatePlayerBody(0);
}
