// --- createCorridor.js ---
function createCorridor() {
    const floorGeo = new THREE.PlaneGeometry(4, 38);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.95, metalness: 0.22 });
    floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.z = -7;
    scene.add(floorMesh);

    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.95 });
    const ceiling = new THREE.Mesh(floorGeo, ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 4, -7);
    scene.add(ceiling);

    const wallGeo = new THREE.PlaneGeometry(38, 4);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.9 });
    const leftWall = new THREE.Mesh(wallGeo, wallMat);
    leftWall.position.set(-2, 2, -7);
    leftWall.rotation.y = Math.PI / 2;
    scene.add(leftWall);

    rightWallMesh = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.9 }));
    rightWallMesh.position.set(2, 2, -7);
    rightWallMesh.rotation.y = -Math.PI / 2;
    scene.add(rightWallMesh);

    // Еден плинтусы және төбе карнизі (6-аномалиямен бірге масштабталуы үшін X бойымен 38м)
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1a1816, roughness: 0.88, metalness: 0.1 });
    const baseboardGeo = new THREE.BoxGeometry(38, 0.12, 0.03);
    const baseboardLipGeo = new THREE.BoxGeometry(38, 0.022, 0.042);
    const corniceGeo = new THREE.BoxGeometry(38, 0.07, 0.045);
    const corniceStepGeo = new THREE.BoxGeometry(38, 0.024, 0.075);
    [-1, 1].forEach(side => {
        const bb = new THREE.Mesh(baseboardGeo, trimMat);
        bb.rotation.y = Math.PI / 2;
        bb.position.set(side * 1.985, 0.06, -7);
        bb.userData.noShadowCast = true;
        bb.userData.corridorSpan = true;
        scene.add(bb);

        const lip = new THREE.Mesh(baseboardLipGeo, trimMat);
        lip.rotation.y = Math.PI / 2;
        lip.position.set(side * 1.979, 0.126, -7);
        lip.userData.noShadowCast = true;
        lip.userData.corridorSpan = true;
        scene.add(lip);

        const corn = new THREE.Mesh(corniceGeo, trimMat);
        corn.rotation.y = Math.PI / 2;
        corn.position.set(side * 1.977, 3.965, -7);
        corn.userData.noShadowCast = true;
        corn.userData.corridorSpan = true;
        scene.add(corn);

        const cStep = new THREE.Mesh(corniceStepGeo, trimMat);
        cStep.rotation.y = Math.PI / 2;
        cStep.position.set(side * 1.962, 3.988, -7);
        cStep.userData.noShadowCast = true;
        cStep.userData.corridorSpan = true;
        scene.add(cStep);
    });

    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x2d2b28, metalness: 0.65, roughness: 0.62 });
    const clampMat = new THREE.MeshStandardMaterial({ color: 0x1d1f21, metalness: 0.75, roughness: 0.55 });
    const pipeMainGeo = new THREE.CylinderGeometry(0.042, 0.042, 37.8, QUALITY.segs);
    const pipeThinGeo = new THREE.CylinderGeometry(0.025, 0.025, 37.8, QUALITY.segs);
    const clampGeo = new THREE.BoxGeometry(0.24, 0.09, 0.06);

    const pipesMerged = new THREE.Mesh(mergeStaticGeometries([
        { geo: pipeMainGeo, px: -1.78, py: 3.78, pz: -7, rx: Math.PI / 2 },
        { geo: pipeThinGeo, px: -1.66, py: 3.85, pz: -7, rx: Math.PI / 2 },
        { geo: pipeThinGeo, px: 1.82, py: 3.83, pz: -7, rx: Math.PI / 2 }
    ]), pipeMat);
    pipesMerged.userData.noShadowCast = true;
    scene.add(pipesMerged);
    pipeMainGeo.dispose();
    pipeThinGeo.dispose();

    markShared(clampGeo);
    markShared(clampMat);
    const nearClamps = [];
    [8, 1.6, -4.8, -11.2, -17.6].forEach(z => {
        nearClamps.push({ px: -1.74, py: 3.84, pz: z }, { px: 1.82, py: 3.86, pz: z });
    });
    scene.add(makeInstanced(clampGeo, clampMat, nearClamps, { noShadowCast: true, ignoreAnomaly: true }));
    scene.add(makeInstanced(clampGeo, clampMat, [
        { px: -1.74, py: 3.84, pz: -24 },
        { px: 1.82, py: 3.86, pz: -24 }
    ], { noShadowCast: true }));

    const ventTex = (() => {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 192;
        const g = c.getContext('2d');
        g.fillStyle = '#090a0b';
        g.fillRect(0, 0, 256, 192);
        for (let y = 16; y < 176; y += 14) {
            g.fillStyle = '#2d3135';
            g.fillRect(14, y, 228, 7);
            g.fillStyle = '#474c52';
            g.fillRect(14, y, 228, 2);
            g.fillStyle = '#050506';
            g.fillRect(14, y + 7, 228, 4);
        }
        for (let i = 0; i < 6; i++) {
            const x = 25 + Math.random() * 206, y = 12 + Math.random() * 168, r = 18 + Math.random() * 35;
            const gr = g.createRadialGradient(x, y, 1, x, y, r);
            gr.addColorStop(0, 'rgba(20,16,12,0.55)');
            gr.addColorStop(1, 'rgba(20,16,12,0)');
            g.fillStyle = gr;
            g.fillRect(0, 0, 256, 192);
        }
        g.strokeStyle = '#3b3e42';
        g.lineWidth = 12;
        g.strokeRect(6, 6, 244, 180);
        return markSRGB(new THREE.CanvasTexture(c));
    })();
    const ventFrameMat = new THREE.MeshStandardMaterial({ color: 0x2c2f33, metalness: 0.6, roughness: 0.6 });
    const ventFaceMat = new THREE.MeshStandardMaterial({ map: ventTex, metalness: 0.45, roughness: 0.72 });
    const ventRimGeo = new THREE.BoxGeometry(0.76, 0.04, 0.56);
    const ventFaceGeo = new THREE.PlaneGeometry(0.68, 0.48);

    markShared(ventRimGeo);
    markShared(ventFaceGeo);
    scene.add(makeInstanced(ventRimGeo, ventFrameMat,
        [3.5, -10.5, -17.5].map(z => ({ px: 0.65, py: 3.98, pz: z })),
        { noShadowCast: true, ignoreAnomaly: true }
    ));
    scene.add(makeInstanced(ventFaceGeo, ventFaceMat,
        [3.5, -10.5, -17.5].map(z => ({ px: 0.65, py: 3.958, pz: z, rx: Math.PI / 2 })),
        { noShadowCast: true, ignoreAnomaly: true }
    ));

    const doorGeo = new THREE.BoxGeometry(2, 3.5, 0.1);
    const frontDoorMat = new THREE.MeshStandardMaterial({ color: 0x4a3325, roughness: 0.78 });
    const backDoorMat = frontDoorMat.clone();
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x26282a, metalness: 0.72, roughness: 0.55 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0x8f7744, metalness: 0.78, roughness: 0.36 });
    const doorTrimMat = new THREE.MeshStandardMaterial({ color: 0x2b1c13, roughness: 0.85 });
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x231a14, roughness: 0.84 });
    (PROP_TEX_MATS.frame_wood = PROP_TEX_MATS.frame_wood || []).push(
        { mat: doorTrimMat, color: 0xc8c8c8, rx: 1, ry: 1 },
        { mat: doorFrameMat, color: 0xc8c8c8, rx: 1, ry: 1 }
    );

    const kickGeo = new THREE.BoxGeometry(1.92, 0.42, 0.112);
    const barGeo = new THREE.BoxGeometry(1.96, 0.085, 0.114);
    const hingeSeg = Math.min(QUALITY.segs, 10);
    const hingeGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.14, hingeSeg);
    const plateGeo = new THREE.BoxGeometry(0.085, 0.27, 0.016);
    const keyholeGeo = new THREE.BoxGeometry(0.016, 0.042, 0.018);
    const neckGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.07, hingeSeg);
    const leverGeo = new THREE.BoxGeometry(0.15, 0.028, 0.028);
    const knobGeo = new THREE.SphereGeometry(0.03, hingeSeg, hingeSeg);

    const buildDoorDetails = (group, dirX, isFront) => {
        const kick = new THREE.Mesh(kickGeo, darkMetalMat);
        kick.position.set(dirX * 1.0, -1.52, 0);
        kick.userData.noShadowCast = true;
        group.add(kick);

        [0.58, -0.32].forEach(yPos => {
            const bar = new THREE.Mesh(barGeo, doorTrimMat);
            bar.position.set(dirX * 1.0, yPos, 0);
            bar.userData.noShadowCast = true;
            group.add(bar);
        });

        [-1.15, 0.0, 1.15].forEach(yPos => {
            const hinge = new THREE.Mesh(hingeGeo, darkMetalMat);
            hinge.position.set(dirX * 0.02, yPos, isFront ? 0.055 : -0.055);
            hinge.userData.noShadowCast = true;
            group.add(hinge);
        });

        [-1, 1].forEach(sideZ => {
            const plate = new THREE.Mesh(plateGeo, brassMat);
            plate.position.set(dirX * 1.72, -0.04, sideZ * 0.055);
            plate.userData.noShadowCast = true;
            group.add(plate);

            const keyhole = new THREE.Mesh(keyholeGeo, darkMetalMat);
            keyhole.position.set(dirX * 1.72, -0.105, sideZ * 0.058);
            keyhole.userData.noShadowCast = true;
            group.add(keyhole);

            const neck = new THREE.Mesh(neckGeo, brassMat);
            neck.rotation.x = Math.PI / 2;
            neck.position.set(dirX * 1.72, 0.02, sideZ * 0.08);
            neck.userData.noShadowCast = true;
            group.add(neck);

            const lever = new THREE.Mesh(leverGeo, brassMat);
            lever.position.set(dirX * 1.655, 0.02, sideZ * 0.11);
            lever.userData.noShadowCast = true;
            group.add(lever);

            const knob = new THREE.Mesh(knobGeo, brassMat);
            knob.position.set(dirX * 1.72, 0.02, sideZ * 0.11);
            knob.userData.noShadowCast = true;
            group.add(knob);
        });
    };

    frontDoorGroup = new THREE.Group();
    frontDoorMesh = new THREE.Mesh(doorGeo, frontDoorMat);
    frontDoorMesh.position.set(1, 0, 0);
    frontDoorGroup.add(frontDoorMesh);
    buildDoorDetails(frontDoorGroup, 1, true);
    frontDoorGroup.position.set(-1, 1.75, -25);
    scene.add(frontDoorGroup);

    backDoorGroup = new THREE.Group();
    backDoorMesh = new THREE.Mesh(doorGeo, backDoorMat);
    backDoorMesh.position.set(-1, 0, 0);
    backDoorGroup.add(backDoorMesh);
    buildDoorDetails(backDoorGroup, -1, false);
    backDoorGroup.position.set(1, 1.75, 11);
    scene.add(backDoorGroup);

    const jambGeo = new THREE.BoxGeometry(0.16, 3.65, 0.22);
    const headerGeo = new THREE.BoxGeometry(2.34, 0.18, 0.24);
    const thresholdGeo = new THREE.BoxGeometry(2.08, 0.03, 0.28);

    [-25, 11].forEach(zPos => {
        const isFront = zPos === -25;
        [-1.08, 1.08].forEach(xPos => {
            const jamb = new THREE.Mesh(jambGeo, doorFrameMat);
            jamb.position.set(xPos, 1.825, zPos);
            if (isFront) { jamb.userData.followFront = true; jamb.userData.followFrontOffset = 0; }
            scene.add(jamb);
        });
        const header = new THREE.Mesh(headerGeo, doorFrameMat);
        header.position.set(0, 3.59, zPos);
        if (isFront) { header.userData.followFront = true; header.userData.followFrontOffset = 0; }
        scene.add(header);

        const threshold = new THREE.Mesh(thresholdGeo, darkMetalMat);
        threshold.position.set(0, 0.015, zPos);
        threshold.userData.noShadowCast = true;
        if (isFront) { threshold.userData.followFront = true; threshold.userData.followFrontOffset = 0; }
        scene.add(threshold);
    });

    const exitTex = (() => {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 128;
        const g = c.getContext('2d');
        g.fillStyle = '#092412';
        g.fillRect(0, 0, 256, 128);
        const gr = g.createRadialGradient(128, 64, 15, 128, 64, 130);
        gr.addColorStop(0, 'rgba(70,220,120,0.4)');
        gr.addColorStop(1, 'rgba(5,20,10,0.95)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 256, 128);
        g.strokeStyle = '#3d995c';
        g.lineWidth = 6;
        g.strokeRect(8, 8, 240, 112);
        g.fillStyle = '#7dffab';
        g.font = 'bold 60px monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('EXIT', 128, 66);
        g.fillStyle = 'rgba(15,12,8,0.48)';
        for (let i = 0; i < 9; i++) {
            g.fillRect(Math.random() * 240, Math.random() * 116, 12 + Math.random() * 28, 4 + Math.random() * 14);
        }
        return markSRGB(new THREE.CanvasTexture(c));
    })();
    const exitBoxGeo = makeBevelBox(0.72, 0.32, 0.09, 0.012);
    const exitFaceGeo = new THREE.PlaneGeometry(0.64, 0.25);
    const exitRodGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.14, Math.min(QUALITY.segs, 10));
    const exitCaseMat = new THREE.MeshStandardMaterial({ color: 0x1c1e20, roughness: 0.7, metalness: 0.5 });
    const exitFaceMat = new THREE.MeshStandardMaterial({
        map: exitTex,
        emissiveMap: exitTex,
        emissive: 0x44cc77,
        emissiveIntensity: 0.48,
        roughness: 0.45
    });

    [[-24.92, 0], [10.92, Math.PI]].forEach(cfg => {
        const isFront = cfg[1] === 0;
        const box = new THREE.Mesh(exitBoxGeo, exitCaseMat);
        box.position.set(0, 3.78, cfg[0]);
        box.userData.noShadowCast = true;
        if (isFront) { box.userData.followFront = true; box.userData.followFrontOffset = 0.08; }
        scene.add(box);

        const face = new THREE.Mesh(exitFaceGeo, exitFaceMat);
        face.rotation.y = cfg[1];
        face.position.set(0, 3.78, cfg[0] + (isFront ? 0.047 : -0.047));
        face.userData.noShadowCast = true;
        if (isFront) { face.userData.followFront = true; face.userData.followFrontOffset = 0.127; }
        scene.add(face);

        [-0.22, 0.22].forEach(rx => {
            const rod = new THREE.Mesh(exitRodGeo, exitCaseMat);
            rod.position.set(rx, 3.96, cfg[0]);
            rod.userData.noShadowCast = true;
            if (isFront) { rod.userData.followFront = true; rod.userData.followFrontOffset = 0.08; }
            scene.add(rod);
        });
    });
}

// --- resetCorridor.js ---
function resetCorridor() {
    if (floorMesh) floorMesh.visible = true;
    if (rightWallMesh) rightWallMesh.material.color.setHex(0x262626);
    if (frontDoorMesh) frontDoorMesh.material.color.setHex(0x4a3325);
    if (backDoorMesh) backDoorMesh.material.color.setHex(0x4a3325);
    if (frontDoorGroup) {
        frontDoorGroup.visible = true;
        frontDoorGroup.rotation.y = 0;
    }
    if (backDoorGroup) {
        backDoorGroup.visible = true;
        backDoorGroup.rotation.y = 0;
    }
    doorAnimTarget = null;

    if (specialPainting) {
        specialPainting.visible = true;
        specialPainting.rotation.x = 0;
    }
    if (specialPaintingCanvas) specialPaintingCanvas.material.color.setHex(0x3b5e2b);

    if (specialPlant) {
        specialPlant.position.set(1.55, 0, -5);
        specialPlant.rotation.z = 0;
    }
    if (specialPlantCollider) {
        specialPlantCollider.x = 1.55;
        specialPlantCollider.z = -5;
    }
}

// --- createDecorations.js ---
function createDecorations() {
    const lampPositions = [7, 0, -7, -14, -21];
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x26282a, metalness: 0.68, roughness: 0.55 });
    const hoodMat = new THREE.MeshStandardMaterial({ color: 0x222426, metalness: 0.65, roughness: 0.58, side: THREE.DoubleSide });
    (PROP_TEX_MATS.lamp_metal = PROP_TEX_MATS.lamp_metal || []).push(
        { mat: housingMat, color: 0x9a9a9a, rx: 1, ry: 1 },
        { mat: hoodMat, color: 0x8a8a8a, rx: 2, ry: 1 }
    );
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.9 });

    const smallSeg = Math.min(QUALITY.segs, 10);
    const plateGeo = new THREE.CylinderGeometry(0.22, 0.25, 0.04, QUALITY.segs);
    const stemGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.08, smallSeg);
    const hoodGeo = new THREE.CylinderGeometry(0.30, 0.48, 0.12, QUALITY.segs, 1, true);
    const rimGeo = new THREE.TorusGeometry(0.47, 0.02, 6, QUALITY.segs);
    const cageGeo = new THREE.BoxGeometry(0.76, 0.014, 0.016);
    const wireGeo = new THREE.CylinderGeometry(0.011, 0.011, 1.82, smallSeg);
    const bulbGeo = new THREE.CylinderGeometry(0.28, 0.39, 0.09, QUALITY.segs);

    const housingUnitGeo = markShared(mergeStaticGeometries([
        { geo: plateGeo, py: 3.98 },
        { geo: stemGeo, py: 3.95 },
        { geo: rimGeo, py: 3.845, rx: Math.PI / 2 },
        { geo: cageGeo, py: 3.835, ry: 0 },
        { geo: cageGeo, py: 3.835, ry: Math.PI / 2 }
    ]));
    plateGeo.dispose(); stemGeo.dispose(); rimGeo.dispose(); cageGeo.dispose();
    markShared(hoodGeo);
    markShared(wireGeo);
    markShared(bulbGeo);

    const nearLampPos = lampPositions.slice(0, 4);
    scene.add(makeInstanced(housingUnitGeo, housingMat,
        nearLampPos.map(z => ({ pz: z })), { noShadowCast: true, ignoreAnomaly: true }));
    scene.add(makeInstanced(hoodGeo, hoodMat,
        nearLampPos.map(z => ({ py: 3.90, pz: z })), { noShadowCast: true, ignoreAnomaly: true }));
    scene.add(makeInstanced(wireGeo, cableMat,
        nearLampPos.map((z, idx) => ({ px: idx % 2 === 0 ? -0.92 : 0.92, py: 3.985, pz: z, rz: Math.PI / 2 })),
        { noShadowCast: true, ignoreAnomaly: true }));

    // 5-ші шам (z = -21) 6-аномалия кезінде NA.far арқылы жасырылуы мүмкін болғандықтан жеке сақталады
    const lastZ = lampPositions[4];
    const lastHousing = new THREE.Mesh(housingUnitGeo, housingMat);
    lastHousing.position.set(0, 0, lastZ);
    lastHousing.userData.noShadowCast = true;
    scene.add(lastHousing);

    const lastHood = new THREE.Mesh(hoodGeo, hoodMat);
    lastHood.position.set(0, 3.90, lastZ);
    lastHood.userData.noShadowCast = true;
    scene.add(lastHood);

    const lastWire = new THREE.Mesh(wireGeo, cableMat);
    lastWire.rotation.z = Math.PI / 2;
    lastWire.position.set(-0.92, 3.985, lastZ);
    lastWire.userData.noShadowCast = true;
    scene.add(lastWire);

    lampPositions.forEach((zPos) => {
        const lampMat = new THREE.MeshStandardMaterial({
            color: 0xd8d2c0,
            emissive: 0xffeedd,
            emissiveIntensity: 0.8,
            roughness: 0.6
        });
        (PROP_TEX_MATS.lamp_glass = PROP_TEX_MATS.lamp_glass || []).push(
            { mat: lampMat, color: 0xffffff, emissiveMap: true, rx: 1, ry: 1 }
        );
        const lampMesh = new THREE.Mesh(bulbGeo, lampMat);
        lampMesh.position.set(0, 3.89, zPos);
        scene.add(lampMesh);
        lampMeshes.push(lampMesh);

        const light = new THREE.PointLight(0xffeedd, 0.6, 9);
        light.position.set(0, 3.7, zPos);
        scene.add(light);
        ceilingLights.push(light);
    });

    const signGeo = new THREE.PlaneGeometry(1.2, 0.6);
    const signMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    stageSignMesh = new THREE.Mesh(signGeo, signMat);
    stageSignMesh.position.set(-1.94, 2.5, -4);
    stageSignMesh.rotation.y = Math.PI / 2;
    scene.add(stageSignMesh);
    updateStageSign(false);

    const makePaintingTex = (variant) => {
        const c = document.createElement('canvas');
        c.width = 192; c.height = 256;
        const g = c.getContext('2d');
        const bg = g.createLinearGradient(0, 0, 0, 256);
        bg.addColorStop(0, variant === 0 ? '#8c9487' : '#9c8b78');
        bg.addColorStop(0.65, variant === 0 ? '#4d5448' : '#574636');
        bg.addColorStop(1, '#262420');
        g.fillStyle = bg;
        g.fillRect(0, 0, 192, 256);
        g.fillStyle = 'rgba(25,22,18,0.62)';
        if (variant === 0) {
            g.beginPath(); g.arc(96, 108, 30, 0, Math.PI * 2); g.fill();
            g.beginPath(); g.ellipse(96, 225, 68, 86, 0, Math.PI, Math.PI * 2); g.fill();
        } else {
            g.fillRect(28, 80, 18, 176);
            g.fillRect(140, 62, 24, 194);
            g.beginPath(); g.arc(95, 72, 20, 0, Math.PI * 2); g.fill();
        }
        g.strokeStyle = 'rgba(30,22,14,0.35)';
        g.lineWidth = 1;
        for (let i = 0; i < 12; i++) {
            g.beginPath();
            const x = Math.random() * 192, y = Math.random() * 256;
            g.moveTo(x, y);
            g.lineTo(x + (Math.random() - 0.5) * 40, y + 18 + Math.random() * 40);
            g.stroke();
        }
        const vig = g.createRadialGradient(96, 128, 35, 96, 128, 150);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(15,12,8,0.72)');
        g.fillStyle = vig;
        g.fillRect(0, 0, 192, 256);
        return markSRGB(new THREE.CanvasTexture(c));
    };

    const outerFrameMat = new THREE.MeshStandardMaterial({ color: 0x26150a, roughness: 0.72, metalness: 0.12 });
    (PROP_TEX_MATS.frame_wood = PROP_TEX_MATS.frame_wood || []).push(
        { mat: outerFrameMat, color: 0xd8d8d8, rx: 1, ry: 1 }
    );
    const innerGoldMat = new THREE.MeshStandardMaterial({ color: 0x4c3a20, roughness: 0.54, metalness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({
        color: 0xd0dadc,
        transparent: true,
        opacity: 0.15,
        roughness: 0.06,
        metalness: 0.7,
        depthWrite: false
    });

    const frameBackGeo = makeBevelBox(0.08, 1.44, 1.04, 0.012);
    const canvasGeo = new THREE.PlaneGeometry(0.85, 1.25);
    const railVGeo = makeBevelBox(0.055, 1.46, 0.085, 0.01);
    const railHGeo = makeBevelBox(0.055, 0.085, 1.06, 0.01);
    const innerVGeo = new THREE.BoxGeometry(0.04, 1.29, 0.032);
    const innerHGeo = new THREE.BoxGeometry(0.04, 0.032, 0.89);
    const cornerBossGeo = new THREE.BoxGeometry(0.068, 0.115, 0.115);
    const glassGeo = new THREE.PlaneGeometry(0.86, 1.26);

    const paintingData = [
        { z: -10, color: 0x3b5e2b },
        { z: -18, color: 0x5c3a21 }
    ];

    const mergedOuterFrameGeo = markShared(mergeStaticGeometries([
        { geo: frameBackGeo },
        { geo: railVGeo, px: 0.052, pz: -0.485 },
        { geo: railVGeo, px: 0.052, pz: 0.485 },
        { geo: railHGeo, px: 0.052, py: -0.685 },
        { geo: railHGeo, px: 0.052, py: 0.685 }
    ]));
    const mergedGoldTrimGeo = markShared(mergeStaticGeometries([
        { geo: innerVGeo, px: 0.054, pz: -0.435 },
        { geo: innerVGeo, px: 0.054, pz: 0.435 },
        { geo: innerHGeo, px: 0.054, py: -0.635 },
        { geo: innerHGeo, px: 0.054, py: 0.635 },
        { geo: cornerBossGeo, px: 0.056, py: -0.68, pz: -0.48 },
        { geo: cornerBossGeo, px: 0.056, py: -0.68, pz: 0.48 },
        { geo: cornerBossGeo, px: 0.056, py: 0.68, pz: -0.48 },
        { geo: cornerBossGeo, px: 0.056, py: 0.68, pz: 0.48 }
    ]));
    frameBackGeo.dispose(); railVGeo.dispose(); railHGeo.dispose();
    innerVGeo.dispose(); innerHGeo.dispose(); cornerBossGeo.dispose();
    markShared(canvasGeo);
    markShared(glassGeo);

    paintingData.forEach((data, index) => {
        const paintingGroup = new THREE.Group();
        paintingGroup.add(new THREE.Mesh(mergedOuterFrameGeo, outerFrameMat));

        const canvasMat = new THREE.MeshStandardMaterial({
            color: data.color,
            map: makePaintingTex(index),
            roughness: 0.78
        });
        const canvas = new THREE.Mesh(canvasGeo, canvasMat);
        canvas.rotation.y = Math.PI / 2;
        canvas.position.x = 0.045;
        paintingGroup.add(canvas);

        const goldTrim = new THREE.Mesh(mergedGoldTrimGeo, innerGoldMat);
        goldTrim.userData.noShadowCast = true;
        paintingGroup.add(goldTrim);

        const glass = new THREE.Mesh(glassGeo, glassMat);
        glass.rotation.y = Math.PI / 2;
        glass.position.x = 0.062;
        glass.userData.noShadowCast = true;
        glass.userData.noReceiveShadow = true;
        paintingGroup.add(glass);

        paintingGroup.position.set(-1.95, 2.0, data.z);
        scene.add(paintingGroup);

        if (index === 0) {
            specialPainting = paintingGroup;
            specialPaintingCanvas = canvas;
        }
    });

    const potProfile = [
        [0.00, 0.00], [0.17, 0.00], [0.22, 0.36], [0.245, 0.37],
        [0.255, 0.44], [0.23, 0.45], [0.215, 0.41], [0.00, 0.41]
    ].map(p => new THREE.Vector2(p[0], p[1]));
    const potGeo = new THREE.LatheGeometry(potProfile, QUALITY.segs);
    const potMat = new THREE.MeshStandardMaterial({ color: 0x6b3518, roughness: 0.86 });
    (PROP_TEX_MATS.plant_pot = PROP_TEX_MATS.plant_pot || []).push(
        { mat: potMat, color: 0xe0dad5, rx: 2, ry: 1 }
    );
    const soilGeo = new THREE.CylinderGeometry(0.21, 0.20, 0.05, QUALITY.segs);
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x1b140e, roughness: 1.0 });

    const makeCurvedLeafGeo = (w, len, bend, kink) => {
        const g = new THREE.PlaneGeometry(w, len, 2, 6);
        g.translate(0, len * 0.5, 0);
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const t = Math.max(0, Math.min(1, y / len));
            const taper = Math.sin(Math.pow(t, 0.72) * Math.PI);
            let zBend = t * t * bend;
            let yCurved = y - t * t * (bend * 0.28);
            if (kink && t > 0.52) {
                const kt = t - 0.52;
                zBend += kt * 0.55;
                yCurved -= kt * 0.32;
            }
            pos.setXYZ(i, x * (0.25 + 0.9 * taper), yCurved, zBend);
        }
        g.computeVertexNormals();
        return g;
    };

    const leafHealthyGeo = makeCurvedLeafGeo(0.14, 0.56, 0.22, false);
    const leafDroopGeo = makeCurvedLeafGeo(0.13, 0.62, 0.36, false);
    const leafBrokenGeo = makeCurvedLeafGeo(0.12, 0.54, 0.26, true);
    const spikeGeo = new THREE.ConeGeometry(0.05, 0.52, 5);
    spikeGeo.translate(0, 0.26, 0);
    const plantStemGeo = new THREE.CylinderGeometry(0.011, 0.018, 0.28, Math.min(QUALITY.segs, 8));
    plantStemGeo.translate(0, 0.14, 0);

    const leafMatDark = new THREE.MeshStandardMaterial({ color: 0x1b4628, roughness: 0.78, side: THREE.DoubleSide });
    const leafMatMid = new THREE.MeshStandardMaterial({ color: 0x25532f, roughness: 0.75, side: THREE.DoubleSide });
    const leafMatDry = new THREE.MeshStandardMaterial({ color: 0x453e20, roughness: 0.92, side: THREE.DoubleSide });
    (PROP_TEX_MATS.plant_leaf = PROP_TEX_MATS.plant_leaf || []).push(
        { mat: leafMatDark, color: 0xaab0a8, rx: 1, ry: 1 },
        { mat: leafMatMid, color: 0xd8dfd4, rx: 1, ry: 1 },
        { mat: leafMatDry, color: 0xb89658, rx: 1, ry: 1 }
    );
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x2a351e, roughness: 0.9 });

    function createPlant(x, z) {
        const plantGroup = new THREE.Group();
        const pot = new THREE.Mesh(potGeo, potMat);
        plantGroup.add(pot);

        const soil = new THREE.Mesh(soilGeo, soilMat);
        soil.position.y = 0.40;
        soil.userData.noShadowCast = true;
        plantGroup.add(soil);

        for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2 + 0.3;
            const stem = new THREE.Mesh(plantStemGeo, stemMat);
            stem.position.set(Math.cos(ang) * 0.04, 0.41, Math.sin(ang) * 0.04);
            stem.rotation.z = (Math.random() - 0.5) * 0.45;
            stem.rotation.x = (Math.random() - 0.5) * 0.45;
            stem.userData.noShadowCast = true;
            plantGroup.add(stem);

            const spike = new THREE.Mesh(spikeGeo, leafMatMid);
            spike.position.set(Math.cos(ang) * 0.03, 0.43, Math.sin(ang) * 0.03);
            spike.rotation.y = ang;
            spike.rotation.x = 0.15 + Math.random() * 0.25;
            spike.userData.noShadowCast = true;
            plantGroup.add(spike);
        }

        for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
            const isBroken = i === 2 || i === 6;
            const geo = isBroken ? leafBrokenGeo : (i % 2 === 0 ? leafDroopGeo : leafHealthyGeo);
            const mat = isBroken ? leafMatDry : (i % 2 === 0 ? leafMatDark : leafMatMid);
            const leaf = new THREE.Mesh(geo, mat);
            leaf.position.set(Math.cos(ang) * 0.05, 0.43 + (i % 2) * 0.03, Math.sin(ang) * 0.05);
            leaf.rotation.y = ang;
            leaf.rotation.x = isBroken ? 0.62 : (0.28 + Math.random() * 0.28);
            leaf.userData.noShadowCast = true;
            plantGroup.add(leaf);
        }

        const fallen = new THREE.Mesh(leafBrokenGeo, leafMatDry);
        fallen.position.set(-0.24, 0.018, 0.16);
        fallen.rotation.x = Math.PI / 2 - 0.05;
        fallen.rotation.z = 0.9;
        fallen.scale.setScalar(0.65);
        fallen.userData.noShadowCast = true;
        plantGroup.add(fallen);

        plantGroup.position.set(x, 0, z);
        scene.add(plantGroup);
        return plantGroup;
    }

    specialPlant = createPlant(1.55, -5);
    specialPlantCollider = { x: 1.55, z: -5, r: 0.28 };
    colliders.push(specialPlantCollider);

    createPlant(-1.55, -14);
    colliders.push({ x: -1.55, z: -14, r: 0.28 });

    createPlant(1.55, -22);
    colliders.push({ x: 1.55, z: -22, r: 0.28 });
}

// --- createClutter.js ---
function createClutter() {
    const rnd = (a, b) => a + Math.random() * (b - a);

    const metal = new THREE.MeshStandardMaterial({ color: 0x4a4d4f, metalness: 0.7, roughness: 0.55 });
    (PROP_TEX_MATS.galvanized_metal = PROP_TEX_MATS.galvanized_metal || []).push(
        { mat: metal, color: 0xa0a0a0, rx: 2.4, ry: 1 }
    );
    const bin = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.8, QUALITY.segs, 1, true), metal);
    body.material.side = THREE.DoubleSide;
    body.position.y = 0.4;
    bin.add(body);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), metal);
    bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.02;
    bin.add(bottom);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 20), metal);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.8;
    rim.userData.noShadowCast = true;
    bin.add(rim);
    for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.285 - i * 0.012, 0.012, 6, 20), metal);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.2 + i * 0.28;
        ring.userData.noShadowCast = true;
        bin.add(ring);
    }
    const trashMat = new THREE.MeshStandardMaterial({ color: 0x2b2b26, roughness: 1 });
    const lumpGeo = new THREE.IcosahedronGeometry(0.13, 0);
    const lumpMerged = new THREE.Mesh(mergeStaticGeometries([0, 1, 2, 3].map(() => {
        const sc = rnd(0.77, 1.23);
        return { geo: lumpGeo, px: rnd(-0.12, 0.12), py: 0.72 + rnd(0, 0.06), pz: rnd(-0.12, 0.12), sx: sc, sy: sc, sz: sc };
    })), trashMat);
    lumpGeo.dispose();
    lumpMerged.userData.noShadowCast = true;
    bin.add(lumpMerged);
    bin.position.set(1.62, 0, -24.3);
    scene.add(bin);
    colliders.push({ x: 1.62, z: -24.3, r: 0.3 });

    const bucket = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: 0x7d8286, metalness: 0.85, roughness: 0.4, side: THREE.DoubleSide });
    (PROP_TEX_MATS.galvanized_metal = PROP_TEX_MATS.galvanized_metal || []).push(
        { mat: bMat, color: 0xf0f0f0, rx: 3, ry: 1 }
    );
    const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.34, QUALITY.segs, 1, true), bMat);
    bBody.position.y = 0.17;
    bucket.add(bBody);
    const bBot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14), bMat);
    bBot.rotation.x = -Math.PI / 2; bBot.position.y = 0.01;
    bucket.add(bBot);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 6, 16, Math.PI), bMat);
    handle.position.y = 0.34; handle.rotation.y = 0.3;
    handle.userData.noShadowCast = true;
    bucket.add(handle);
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14),
        new THREE.MeshStandardMaterial({ color: 0x0a0f0a, roughness: 0.1, metalness: 0.3 }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.24;
    bucket.add(water);
    bucket.position.set(-1.66, 0, 3);
    scene.add(bucket);
    colliders.push({ x: -1.66, z: 3, r: 0.23 });

    const profile = [[0, 0], [0.05, 0], [0.055, 0.02], [0.055, 0.17], [0.045, 0.21],
        [0.022, 0.26], [0.02, 0.32], [0.026, 0.33], [0.026, 0.34], [0, 0.34]]
        .map(p => new THREE.Vector2(p[0], p[1]));
    const bottleGeo = new THREE.LatheGeometry(profile, QUALITY.segs);
    const glassMats = [0x2f5a3a, 0x5a3a1a, 0xbfd8d8].map(col => new THREE.MeshStandardMaterial({
        color: col, transparent: true, opacity: 0.6, roughness: 0.08, metalness: 0.1
    }));
    const bottles = [
        [-1.4, -8.5, true], [-1.1, -9.2, false], [-1.75, -9.7, true],
        [1.5, -16.2, true], [1.2, -17.0, false], [1.75, -17.4, true],
        [0.3, -12.5, true], [1.3, 5.5, true], [-0.9, -3.2, false]
    ];
    markShared(bottleGeo);
    const bottleBuckets = [[], [], []];
    bottles.forEach((b, i) => {
        const entry = b[2]
            ? { px: b[0], py: 0.055, pz: b[1], ry: rnd(0, Math.PI * 2), rz: Math.PI / 2 }
            : { px: b[0], py: 0, pz: b[1] };
        bottleBuckets[i % glassMats.length].push(entry);
    });
    bottleBuckets.forEach((list, c) => {
        if (list.length) scene.add(makeInstanced(bottleGeo, glassMats[c], list, { noShadowCast: true, ignoreAnomaly: true }));
    });

    const sideTex = (() => {
        const c = document.createElement('canvas'); c.width = 8; c.height = 64;
        const g = c.getContext('2d');
        for (let y = 0; y < 64; y += 2) { g.fillStyle = y % 4 ? '#b8b09a' : '#8f8873'; g.fillRect(0, y, 8, 2); }
        return markSRGB(new THREE.CanvasTexture(c));
    })();
    const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 1 });
    const paperPileGeo = makeBevelBox(0.5, 0.07, 0.36, 0.008);
    const newsMats = [0, 1, 2, 3].map(idx => new THREE.MeshStandardMaterial({ map: makeNewsprintTexture(idx), roughness: 1 }));
    const pileX = 1.62, pileZ = -12.0;
    for (let i = 0; i < 6; i++) {
        const topMat = newsMats[i % 4];
        const sheet = new THREE.Mesh(paperPileGeo,
            [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
        sheet.position.set(pileX + rnd(-0.03, 0.03), 0.035 + i * 0.07, pileZ + rnd(-0.04, 0.04));
        sheet.rotation.y = rnd(-0.3, 0.3) + Math.PI / 2;
        if (i < 5) sheet.userData.noShadowCast = true;
        scene.add(sheet);
    }
    colliders.push({ x: pileX, z: pileZ, r: 0.28 });

    const floorSheetGeo = getCachedGeo('news_sheet', () => new THREE.PlaneGeometry(0.45, 0.34));
    [[0.7, -19.5], [-1.2, -2.0], [-0.2, 6.5]].forEach((p, i) => {
        const idx = (i + 1) % 4;
        const mat = getCachedMat('news_floor_' + idx, () => new THREE.MeshStandardMaterial({
            map: makeNewsprintTexture(idx), roughness: 1, side: THREE.DoubleSide
        }));
        const sheet = new THREE.Mesh(floorSheetGeo, mat);
        sheet.rotation.x = -Math.PI / 2;
        sheet.rotation.z = rnd(0, Math.PI * 2);
        sheet.position.set(p[0], 0.008 + i * 0.002, p[1]);
        scene.add(sheet);
    });
}

// --- createWallDetails.js ---
function createWallDetails() {
    const rnd = (a, b) => a + Math.random() * (b - a);
    const L = -1.985, R = 1.985;
    const faceY = x => (x < 0 ? Math.PI / 2 : -Math.PI / 2);

    function decal(tex, w, h, x, y, z, opts) {
        const mat = new THREE.MeshStandardMaterial(Object.assign({
            map: tex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
        }, opts));
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
        m.position.set(x, y, z);
        m.rotation.y = faceY(x);
        m.rotation.z = rnd(-0.04, 0.04);
        m.userData.noShadowCast = true;
        scene.add(m);
        return m;
    }

    function stainTexture() {
        const c = document.createElement('canvas'); c.width = c.height = 256;
        const g = c.getContext('2d');
        for (let i = 0; i < 5; i++) {
            const x = rnd(100, 156), y = rnd(90, 150), r = rnd(40, 80);
            const gr = g.createRadialGradient(x, y, 2, x, y, r);
            gr.addColorStop(0, 'rgba(50,38,18,0.5)');
            gr.addColorStop(0.6, 'rgba(60,48,25,0.25)');
            gr.addColorStop(1, 'rgba(60,48,25,0)');
            g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
        }
        for (let i = 0; i < 4; i++) {
            const x = rnd(100, 156), len = rnd(60, 120);
            const gr = g.createLinearGradient(0, 100, 0, 100 + len);
            gr.addColorStop(0, 'rgba(45,35,15,0.35)');
            gr.addColorStop(1, 'rgba(45,35,15,0)');
            g.fillStyle = gr; g.fillRect(x, 100, rnd(3, 7), len);
        }
        return markSRGB(new THREE.CanvasTexture(c));
    }
    [[R, 3.1, -19, 1.3, 1.6], [R, 2.9, 5, 1.0, 1.2], [R, 0.8, -12.5, 0.9, 1.1],
     [L, 1.2, -13.5, 0.9, 1.1], [L, 3.0, -1, 1.1, 1.3]].forEach(d => {
        decal(stainTexture(), d[3], d[4], d[0], d[1], d[2], { transparent: true, depthWrite: false });
    });

    function bloodSmearTexture(kind) {
        const c = document.createElement('canvas'); c.width = c.height = 256;
        const g = c.getContext('2d');
        for (let i = 0; i < 5; i++) {
            const x = 60 + i * 26 + rnd(-6, 6);
            const y0 = 35 + rnd(0, 25);
            const len = 95 + rnd(20, 90);
            const gr = g.createLinearGradient(x, y0, x + rnd(-12, 12), y0 + len);
            gr.addColorStop(0, kind === 0 ? 'rgba(46,9,8,0.65)' : 'rgba(38,8,7,0.52)');
            gr.addColorStop(0.55, 'rgba(32,7,7,0.34)');
            gr.addColorStop(1, 'rgba(28,6,6,0)');
            g.strokeStyle = gr;
            g.lineWidth = rnd(6, 15);
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(x, y0);
            g.quadraticCurveTo(x + rnd(-14, 14), y0 + len * 0.5, x + rnd(-18, 18), y0 + len);
            g.stroke();
        }
        for (let k = 0; k < 18; k++) {
            g.fillStyle = 'rgba(42,8,8,' + rnd(0.2, 0.5) + ')';
            g.beginPath();
            g.arc(rnd(40, 215), rnd(35, 215), rnd(2, 8), 0, Math.PI * 2);
            g.fill();
        }
        return markSRGB(new THREE.CanvasTexture(c));
    }
    decal(bloodSmearTexture(0), 0.72, 0.85, L + 0.008, 1.25, -6.9, { transparent: true, depthWrite: false });
    decal(bloodSmearTexture(1), 0.95, 0.72, R - 0.008, 0.65, -20.8, { transparent: true, depthWrite: false });
    decal(bloodSmearTexture(0), 0.65, 0.78, R - 0.008, 1.45, -13.1, { transparent: true, depthWrite: false });

    function writingTexture(textKey, tally) {
        const c = document.createElement('canvas'); c.width = 256; c.height = 192;
        const g = c.getContext('2d');
        const rot = rnd(-0.07, 0.07);
        const jit = []; for (let i = 0; i < 8; i++) jit.push(rnd(-2, 2));
        const draw = () => {
            g.clearRect(0, 0, 256, 192);
            const text = t(textKey);
            g.save();
            g.translate(128, 72);
            g.rotate(rot);
            let fs = 26;
            g.font = 'bold ' + fs + 'px monospace';
            while (g.measureText(text).width > 236 && fs > 12) { fs--; g.font = 'bold ' + fs + 'px monospace'; }
            g.textAlign = 'center';
            g.fillStyle = 'rgba(22,14,12,0.72)';
            g.fillText(text, 0, 0);
            g.fillStyle = 'rgba(40,10,9,0.45)';
            g.fillText(text, 2, 2);
            g.restore();
            if (tally) {
                g.strokeStyle = 'rgba(28,18,16,0.68)';
                g.lineWidth = 3;
                for (let b = 0; b < 2; b++) {
                    const bx = 54 + b * 82;
                    for (let s = 0; s < 4; s++) {
                        g.beginPath();
                        g.moveTo(bx + s * 13, 118);
                        g.lineTo(bx + s * 13 + jit[b * 4 + s], 160);
                        g.stroke();
                    }
                    g.beginPath();
                    g.moveTo(bx - 6, 152);
                    g.lineTo(bx + 46, 124);
                    g.stroke();
                }
            }
        };
        draw();
        const tex = markSRGB(new THREE.CanvasTexture(c));
        registerLocalizedTexture(() => { draw(); tex.needsUpdate = true; });
        return tex;
    }
    decal(writingTexture('writing.lookback', false), 1.05, 0.75, L + 0.008, 1.62, -16.5, { transparent: true, depthWrite: false });
    decal(writingTexture('writing.noexit', true), 0.95, 0.75, R - 0.008, 1.48, -2.5, { transparent: true, depthWrite: false });
    decal(writingTexture('writing.return', true), 0.95, 0.75, L + 0.008, 1.32, 6.2, { transparent: true, depthWrite: false });

    function posterTexture(kind) {
        const c = document.createElement('canvas'); c.width = 200; c.height = 280;
        const g = c.getContext('2d');
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(200, 0); g.lineTo(200, 230); g.lineTo(165, 252);
        g.lineTo(178, 280); g.lineTo(0, 280); g.closePath();
        g.fillStyle = '#b3a784'; g.fill();
        g.save(); g.clip();
        const v = g.createRadialGradient(100, 140, 60, 100, 140, 190);
        v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,40,10,0.6)');
        g.fillStyle = v; g.fillRect(0, 0, 200, 280);
        if (kind === 0) {
            g.fillStyle = '#5f5a4c'; g.fillRect(20, 25, 160, 190);
            g.fillStyle = '#2e2b24';
            g.beginPath(); g.arc(100, 95, 32, 0, Math.PI * 2); g.fill();
            g.beginPath(); g.ellipse(100, 215, 62, 55, 0, Math.PI, Math.PI * 2); g.fill();
            g.fillStyle = '#6d6451'; g.fillRect(30, 232, 110, 5); g.fillRect(30, 246, 80, 5);
        } else {
            g.fillStyle = '#4a4436'; g.fillRect(20, 24, 160, 34);
            for (let i = 0; i < 12; i++) g.fillRect(20, 78 + i * 15, 100 + Math.random() * 60, 4);
        }
        g.restore();
        g.fillStyle = 'rgba(200,185,140,0.75)';
        g.save(); g.translate(18, 8); g.rotate(-0.6); g.fillRect(-22, -7, 44, 14); g.restore();
        g.save(); g.translate(182, 8); g.rotate(0.6); g.fillRect(-22, -7, 44, 14); g.restore();
        return markSRGB(new THREE.CanvasTexture(c));
    }
    poster0NormalTex = posterTexture(0);
    poster0Mesh = decal(poster0NormalTex, 0.5, 0.7, R - 0.005, 1.8, -15, { alphaTest: 0.5 });
    decal(posterTexture(1), 0.5, 0.7, L + 0.005, 1.75, -22, { alphaTest: 0.5 });

    const socketTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const g = c.getContext('2d');
        g.fillStyle = '#9a9380'; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = '#4a453b'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
        const gr = g.createRadialGradient(64, 64, 10, 64, 64, 52);
        gr.addColorStop(0, 'rgba(20,16,12,0.52)'); gr.addColorStop(1, 'rgba(20,16,12,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        g.fillStyle = '#6f695a';
        g.beginPath(); g.arc(64, 64, 34, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#111';
        g.beginPath(); g.arc(48, 64, 7, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(80, 64, 7, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#3c3832';
        g.beginPath(); g.arc(64, 64, 3, 0, Math.PI * 2); g.fill();
        return markSRGB(new THREE.CanvasTexture(c));
    })();
    const socketGeo = markShared(new THREE.BoxGeometry(0.02, 0.12, 0.12));
    const socketMat = markShared(new THREE.MeshStandardMaterial({ map: socketTex, roughness: 0.75 }));
    // ҚАТЕ ТҮЗЕТІЛДІ: ry/rz бұрулары BoxGeometry(0.02, 0.12, 0.12) розеткасын көлденең жатқызып,
    // қабырғаға жартылай кіргізіп жіберген. Қабырғалар x = ±2, қалыңдығы 0.02 (жартысы 0.01),
    // сондықтан px: ±1.99 қойғанда қабырғаға дәл жабысып, тесіктері сыртқа қарап тік тұрады.
    scene.add(makeInstanced(socketGeo, socketMat, [
        { px: 1.99, py: 0.36, pz: 4.5 },
        { px: -1.99, py: 0.36, pz: -11.5 }
    ], { noShadowCast: true, ignoreAnomaly: true }));
    // ҚАТЕ ТҮЗЕТІЛДІ: rotation.y / rotation.z алынып тасталды — енді розетка қабырғаға кірмей,
    // оң жақ қабырғаға (x = 2) дәл жабысып, тік орналасады.
    const farSocket = new THREE.Mesh(socketGeo, socketMat);
    farSocket.position.set(1.99, 0.36, -20.5);
    farSocket.userData.noShadowCast = true;
    scene.add(farSocket);

    const swBaseGeo = markShared(new THREE.BoxGeometry(0.022, 0.13, 0.095));
    const swRockGeo = markShared(new THREE.BoxGeometry(0.028, 0.045, 0.036));
    const swMat = markShared(new THREE.MeshStandardMaterial({ color: 0x9b947f, roughness: 0.72 }));
    const swRockMat = markShared(new THREE.MeshStandardMaterial({ color: 0x7a7361, roughness: 0.65 }));
    scene.add(makeInstanced(swBaseGeo, swMat, [
        { px: L + 0.01, py: 1.32, pz: 9.6 },
        { px: L + 0.01, py: 1.32, pz: -3.2 }
    ], { noShadowCast: true, ignoreAnomaly: true }));
    scene.add(makeInstanced(swRockGeo, swRockMat, [
        { px: L + 0.022, py: 1.32, pz: 9.6, rz: 0.32 },
        { px: L + 0.022, py: 1.32, pz: -3.2, rz: 0.32 }
    ], { noShadowCast: true, ignoreAnomaly: true }));
    const farSwBase = new THREE.Mesh(swBaseGeo, swMat);
    farSwBase.position.set(R - 0.01, 1.32, -23.7);
    farSwBase.userData.noShadowCast = true;
    scene.add(farSwBase);
    const farSwRock = new THREE.Mesh(swRockGeo, swRockMat);
    farSwRock.position.set(R - 0.022, 1.32, -23.7);
    farSwRock.rotation.z = -0.32;
    farSwRock.userData.noShadowCast = true;
    scene.add(farSwRock);

    const camBodyMat = new THREE.MeshStandardMaterial({ color: 0x6c6b64, roughness: 0.68, metalness: 0.25 });
    const camDarkMat = new THREE.MeshStandardMaterial({ color: 0x161719, roughness: 0.5, metalness: 0.6 });
    const camLedMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xaa0000, emissiveIntensity: 0.8 });
    const camArmGeo = new THREE.BoxGeometry(0.04, 0.04, 0.24);
    const camMountGeo = new THREE.BoxGeometry(0.11, 0.11, 0.03);
    const smallSeg = Math.min(QUALITY.segs, 10);
    const camHousingGeo = makeBevelBox(0.12, 0.11, 0.28, 0.01);
    const camVisorGeo = new THREE.BoxGeometry(0.135, 0.02, 0.32);
    const camLensGeo = new THREE.CylinderGeometry(0.038, 0.042, 0.06, smallSeg);
    const camLedGeo = new THREE.SphereGeometry(0.01, smallSeg, smallSeg);

    function createSecurityCamera(x, y, z, yaw, pitch) {
        const mount = new THREE.Mesh(camMountGeo, camDarkMat);
        mount.position.set(x > 0 ? 1.98 : -1.98, y, z);
        mount.rotation.y = faceY(x);
        mount.userData.noShadowCast = true;
        scene.add(mount);

        const camRig = new THREE.Group();
        const arm = new THREE.Mesh(camArmGeo, camDarkMat);
        arm.position.set(0, 0.02, -0.1);
        camRig.add(arm);

        const head = new THREE.Group();
        const housing = new THREE.Mesh(camHousingGeo, camBodyMat);
        head.add(housing);

        const visor = new THREE.Mesh(camVisorGeo, camBodyMat);
        visor.position.set(0, 0.058, 0.02);
        visor.userData.noShadowCast = true;
        head.add(visor);

        const lens = new THREE.Mesh(camLensGeo, camDarkMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(0, -0.005, 0.155);
        lens.userData.noShadowCast = true;
        head.add(lens);

        const led = new THREE.Mesh(camLedGeo, camLedMat);
        led.position.set(0.036, 0.028, 0.142);
        led.userData.noShadowCast = true;
        head.add(led);

        head.rotation.x = pitch;
        camRig.add(head);
        camRig.position.set(x, y, z);
        camRig.rotation.y = yaw;
        scene.add(camRig);
    }
    createSecurityCamera(1.80, 3.45, -23.2, -0.45, 0.35);
    createSecurityCamera(-1.80, 3.45, 8.8, 2.68, 0.35);

    const copper = markShared(new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.8, roughness: 0.4 }));
    const wireTipGeo = markShared(new THREE.CylinderGeometry(0.006, 0.006, 0.03, smallSeg));
    const wireTipEntries = [];
    function wire(x, y, z, s, drop, color, jz) {
        const pts = [
            new THREE.Vector3(x, y, z),
            new THREE.Vector3(x + s * 0.07, y + 0.02, z + jz * 0.3),
            new THREE.Vector3(x + s * 0.14, y - drop * 0.4, z + jz * 0.7),
            new THREE.Vector3(x + s * 0.17, y - drop, z + jz)
        ];
        const wMat = getCachedMat('wire_' + color, () => new THREE.MeshStandardMaterial({ color: color, roughness: 0.6 }));
        const wm = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.009, 6, false),
            wMat
        );
        wm.userData.noShadowCast = true;
        scene.add(wm);
        wireTipEntries.push({ px: pts[3].x, py: pts[3].y - 0.01, pz: pts[3].z });
    }

    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), new THREE.MeshBasicMaterial({ color: 0x050505 }));
    hole.position.set(-1.985, 1.3, -6.5);
    hole.rotation.y = Math.PI / 2;
    scene.add(hole);
    wire(-1.98, 1.33, -6.54, 1, 0.35, 0x111111, -0.06);
    wire(-1.98, 1.30, -6.50, 1, 0.60, 0x8a1212, 0.03);
    wire(-1.98, 1.27, -6.45, 1, 0.20, 0xb59b1c, 0.08);

    const eb = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x5d6266, metalness: 0.5, roughness: 0.6 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x6b7075, metalness: 0.5, roughness: 0.55 });
    (PROP_TEX_MATS.elec_box = PROP_TEX_MATS.elec_box || []).push(
        { mat: boxMat, color: 0xa8adb0, rx: 1, ry: 1 },
        { mat: doorMat, color: 0xb8bcc0, rx: 1, ry: 1 }
    );
    eb.add(new THREE.Mesh(makeBevelBox(0.1, 0.5, 0.34, 0.012), boxMat));
    const ebDoor = new THREE.Mesh(makeBevelBox(0.02, 0.46, 0.30, 0.004), doorMat);
    ebDoor.position.x = -0.06;
    ebDoor.userData.noShadowCast = true;
    eb.add(ebDoor);
    const ebHandle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 }));
    ebHandle.position.set(-0.085, 0, 0.11);
    ebHandle.userData.noShadowCast = true;
    eb.add(ebHandle);
    const lc = document.createElement('canvas'); lc.width = lc.height = 64;
    const lg = lc.getContext('2d');
    lg.fillStyle = '#d8b800'; lg.fillRect(0, 0, 64, 64);
    lg.fillStyle = '#111';
    lg.beginPath(); lg.moveTo(32, 8); lg.lineTo(58, 54); lg.lineTo(6, 54); lg.closePath(); lg.fill();
    lg.fillStyle = '#d8b800'; lg.font = 'bold 30px monospace'; lg.textAlign = 'center';
    lg.fillText('!', 32, 48);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial({ map: markSRGB(new THREE.CanvasTexture(lc)) }));
    label.rotation.y = -Math.PI / 2;
    label.position.set(-0.0712, 0.13, 0);
    label.userData.noShadowCast = true;
    eb.add(label);
    eb.position.set(1.96, 1.5, -8);
    scene.add(eb);
    wire(1.93, 1.26, -8.08, -1, 0.50, 0x111111, 0.05);
    wire(1.93, 1.26, -8.00, -1, 0.70, 0x8a1212, -0.04);
    wire(1.93, 1.26, -7.92, -1, 0.40, 0x1c3a8a, 0.07);
    scene.add(makeInstanced(wireTipGeo, copper, wireTipEntries, { noShadowCast: true, ignoreAnomaly: true }));

    const strapMat = new THREE.MeshStandardMaterial({ color: 0x2d3033, metalness: 0.65, roughness: 0.5 });
    const pGeo = makeBevelBox(0.024, 0.56, 0.16, 0.005);
    const cGeo = makeBevelBox(0.16, 0.02, 0.14, 0.004);
    const sGeo = new THREE.TorusGeometry(0.092, 0.013, 6, 16);
    const lGeo = new THREE.BoxGeometry(0.028, 0.045, 0.038);
    const bracket = new THREE.Mesh(mergeStaticGeometries([
        { geo: pGeo, px: 0.115, py: 1.06 },
        { geo: cGeo, px: 0.03, py: 0.83 },
        { geo: sGeo, py: 1.12, rx: Math.PI / 2 },
        { geo: lGeo, px: -0.095, py: 1.12 }
    ]), strapMat);
    pGeo.dispose(); cGeo.dispose(); sGeo.dispose(); lGeo.dispose();
    bracket.userData.noShadowCast = true;
    bracket.position.set(1.87, 0, 2);
    scene.add(bracket);

    const exLabelTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const g = c.getContext('2d');
        const draw = () => {
            g.fillStyle = '#c8c2b4'; g.fillRect(0, 0, 128, 128);
            g.fillStyle = '#181818'; g.fillRect(0, 0, 128, 30);
            g.fillStyle = '#d8d2c6'; g.textAlign = 'center';
            const label = t('label.extinguisher');
            let fs = 16;
            g.font = 'bold ' + fs + 'px sans-serif';
            while (g.measureText(label).width > 116 && fs > 8) { fs--; g.font = 'bold ' + fs + 'px sans-serif'; }
            g.fillText(label, 64, 21);
            g.fillStyle = '#7a1212'; g.fillRect(10, 40, 108, 14);
            g.fillStyle = '#242424';
            for (let r = 0; r < 5; r++) g.fillRect(12, 66 + r * 11, 70 + (r % 2) * 28, 4);
            const gr = g.createRadialGradient(64, 64, 15, 64, 64, 85);
            gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,22,12,0.45)');
            g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        };
        draw();
        const tex = markSRGB(new THREE.CanvasTexture(c));
        registerLocalizedTexture(() => { draw(); tex.needsUpdate = true; });
        return tex;
    })();

    const gaugeTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const g = c.getContext('2d');
        g.fillStyle = '#c7bfa8'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
        g.lineWidth = 10;
        g.strokeStyle = '#9e1c1c';
        g.beginPath(); g.arc(64, 64, 42, Math.PI * 0.85, Math.PI * 1.35); g.stroke();
        g.strokeStyle = '#2b6e32';
        g.beginPath(); g.arc(64, 64, 42, Math.PI * 1.35, Math.PI * 1.75); g.stroke();
        g.strokeStyle = '#9e1c1c';
        g.beginPath(); g.arc(64, 64, 42, Math.PI * 1.75, Math.PI * 2.15); g.stroke();
        g.strokeStyle = '#181818'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(64, 64); g.lineTo(32, 86); g.stroke();
        g.fillStyle = '#222'; g.beginPath(); g.arc(64, 64, 7, 0, Math.PI * 2); g.fill();
        return markSRGB(new THREE.CanvasTexture(c));
    })();

    const ex = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: 0x8f0d0d, emissive: 0x1a0000, roughness: 0.42, metalness: 0.34 });
    (PROP_TEX_MATS.extinguisher = PROP_TEX_MATS.extinguisher || []).push(
        { mat: red, color: 0xe0e0e0, rx: 1, ry: 1 }
    );
    const blk = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.72 });
    const exBrass = new THREE.MeshStandardMaterial({ color: 0x9c8240, metalness: 0.78, roughness: 0.36 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.4, QUALITY.segs), red);
    body.position.y = 1.05; ex.add(body);
    const botRim = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.008, 6, QUALITY.segs), red);
    botRim.rotation.x = Math.PI / 2; botRim.position.y = 0.85;
    botRim.userData.noShadowCast = true; ex.add(botRim);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.085, QUALITY.segs, Math.max(6, Math.floor(QUALITY.segs / 2)), 0, Math.PI * 2, 0, Math.PI / 2), red);
    dome.position.y = 1.25; ex.add(dome);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.033, 0.04, smallSeg), exBrass);
    collar.position.y = 1.32; collar.userData.noShadowCast = true; ex.add(collar);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.05, smallSeg), blk);
    neck.position.y = 1.35; neck.userData.noShadowCast = true; ex.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.038, 0.115), blk);
    head.position.y = 1.385; head.userData.noShadowCast = true; ex.add(head);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.11), blk);
    lever.position.set(0, 1.418, -0.015);
    lever.rotation.x = -0.18;
    lever.userData.noShadowCast = true; ex.add(lever);

    const pinRing = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.003, 6, smallSeg), exBrass);
    pinRing.position.set(-0.028, 1.385, -0.02);
    pinRing.rotation.y = Math.PI / 2;
    pinRing.userData.noShadowCast = true; ex.add(pinRing);

    const gaugeBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.018, smallSeg), exBrass);
    gaugeBezel.rotation.z = Math.PI / 2;
    gaugeBezel.position.set(-0.032, 1.375, 0.022);
    gaugeBezel.userData.noShadowCast = true; ex.add(gaugeBezel);

    const gaugeDial = new THREE.Mesh(
        new THREE.CircleGeometry(0.02, smallSeg),
        new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.35 })
    );
    gaugeDial.rotation.y = -Math.PI / 2;
    gaugeDial.position.set(-0.042, 1.375, 0.022);
    gaugeDial.userData.noShadowCast = true; ex.add(gaugeDial);

    const hosePort = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.025, smallSeg), exBrass);
    hosePort.rotation.x = Math.PI / 2;
    hosePort.position.set(0, 1.365, 0.06);
    hosePort.userData.noShadowCast = true; ex.add(hosePort);

    const hoseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.365, 0.07), new THREE.Vector3(-0.09, 1.33, 0.08),
        new THREE.Vector3(-0.115, 1.15, 0.09), new THREE.Vector3(-0.085, 0.96, 0.07)
    ]);
    ex.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 16, 0.012, 6, false), blk));
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.028, 0.085, smallSeg), blk);
    nozzle.position.set(-0.085, 0.915, 0.07);
    nozzle.userData.noShadowCast = true; ex.add(nozzle);

    const exLabel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0875, 0.0875, 0.17, QUALITY.segs, 1, true, -Math.PI / 2 - 0.85, 1.7),
        new THREE.MeshStandardMaterial({ map: exLabelTex, roughness: 0.78 })
    );
    exLabel.position.y = 1.06;
    exLabel.userData.noShadowCast = true; ex.add(exLabel);

    ex.position.set(1.87, 0, 2);
    scene.add(ex);
    extinguisherBodyGroup = ex;
    extinguisherCollider = { x: 1.87, z: 2, r: 0.14 };
    colliders.push(extinguisherCollider);
}

// --- setDecorVisible.js ---
// Декоративті атмосфера тобын көрсету/жасыру
function setDecorVisible(visible) {
    if (decorGroup) decorGroup.visible = !!visible;
}

// --- createAtmosphereDetails.js ---
// Жалған AO жазықтықтары және декаль атласы
function createAtmosphereDetails() {
    decorGroup = new THREE.Group();
    decorGroup.userData.ignoreAnomaly = true;
    scene.add(decorGroup);
    if (!QUALITY.fakeAO && QUALITY.decals <= 0) {
        decorGroup.visible = false;
        return;
    }

    if (QUALITY.fakeAO) {
        // Бір градиент текстурасын барлық AO жолақтарында қайта пайдалану
        const aoCv = document.createElement('canvas');
        aoCv.width = 16; aoCv.height = 128;
        const ag = aoCv.getContext('2d');
        const gr = ag.createLinearGradient(0, 0, 0, 128);
        gr.addColorStop(0, 'rgba(0,0,0,0)');
        gr.addColorStop(0.55, 'rgba(0,0,0,0.22)');
        gr.addColorStop(1, 'rgba(0,0,0,0.65)');
        ag.fillStyle = gr;
        ag.fillRect(0, 0, 16, 128);
        const aoTex = new THREE.CanvasTexture(aoCv);

        const aoMat = new THREE.MeshBasicMaterial({
            map: aoTex,
            transparent: true,
            depthWrite: false,
            fog: true,
            polygonOffset: true,
            polygonOffsetFactor: -1
        });
        const spanGeo = new THREE.PlaneGeometry(38, 0.38);
        const cornerGeo = new THREE.PlaneGeometry(4.0, 0.38);

        const addAO = (geo, x, y, z, rx, ry, rz, span, followFront) => {
            const m = new THREE.Mesh(geo, aoMat);
            m.position.set(x, y, z);
            m.rotation.set(rx, ry, rz);
            m.userData.noShadowCast = true;
            m.userData.noReceiveShadow = true;
            if (span) m.userData.corridorSpan = true;
            if (followFront) m.userData.followFront = true;
            decorGroup.add(m);
        };

        // Еден-қабырға және төбе-қабырға түйістеріндегі қараңғылау жолақтары
        addAO(spanGeo, -1.78, 0.006, -7, -Math.PI / 2, 0, -Math.PI / 2, true, false);
        addAO(spanGeo,  1.78, 0.006, -7, -Math.PI / 2, 0,  Math.PI / 2, true, false);
        addAO(spanGeo, -1.78, 3.994, -7,  Math.PI / 2, 0, -Math.PI / 2, true, false);
        addAO(spanGeo,  1.78, 3.994, -7,  Math.PI / 2, 0,  Math.PI / 2, true, false);

        // Дәліздің 4 тік бұрышы
        addAO(cornerGeo, -1.985, 2, -24.8, 0,  Math.PI / 2,  Math.PI / 2, false, true);
        addAO(cornerGeo,  1.985, 2, -24.8, 0, -Math.PI / 2, -Math.PI / 2, false, true);
        addAO(cornerGeo, -1.985, 2,  10.8, 0,  Math.PI / 2, -Math.PI / 2, false, false);
        addAO(cornerGeo,  1.985, 2,  10.8, 0, -Math.PI / 2,  Math.PI / 2, false, false);
    }

    if (QUALITY.decals > 0) {
        // 512x512 өлшемді 4 дақ түрі бар ортақ атлас
        const atCv = document.createElement('canvas');
        atCv.width = 512; atCv.height = 512;
        const g = atCv.getContext('2d');
        const drawBlotch = (ox, oy, col1, col2, count) => {
            for (let i = 0; i < count; i++) {
                const cx = ox + 55 + Math.random() * 146;
                const cy = oy + 55 + Math.random() * 146;
                const rad = 22 + Math.random() * 44;
                const rg = g.createRadialGradient(cx, cy, 2, cx, cy, rad);
                rg.addColorStop(0, col1);
                rg.addColorStop(1, col2);
                g.fillStyle = rg;
                g.fillRect(ox, oy, 256, 256);
            }
        };
        drawBlotch(0, 0, 'rgba(18,20,14,0.48)', 'rgba(18,20,14,0)', 7);
        drawBlotch(256, 0, 'rgba(30,24,14,0.36)', 'rgba(30,24,14,0)', 4);
        for (let i = 0; i < 6; i++) {
            const x = 290 + Math.random() * 180;
            const len = 80 + Math.random() * 130;
            const lg = g.createLinearGradient(0, 28, 0, 28 + len);
            lg.addColorStop(0, 'rgba(26,20,12,0.42)');
            lg.addColorStop(1, 'rgba(26,20,12,0)');
            g.fillStyle = lg;
            g.fillRect(x, 28, 3 + Math.random() * 6, len);
        }
        g.strokeStyle = 'rgba(15,12,10,0.62)';
        for (let i = 0; i < 9; i++) {
            g.lineWidth = 1.2 + Math.random() * 2;
            g.beginPath();
            const sx = 35 + Math.random() * 185, sy = 290 + Math.random() * 185;
            g.moveTo(sx, sy);
            g.lineTo(sx + (Math.random() - 0.5) * 70, sy + (Math.random() - 0.5) * 70);
            g.stroke();
        }
        drawBlotch(256, 256, 'rgba(46,20,10,0.44)', 'rgba(46,20,10,0)', 7);

        const atlasTex = markSRGB(new THREE.CanvasTexture(atCv));
        const decalMat = new THREE.MeshStandardMaterial({
            map: atlasTex,
            roughness: 0.95,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2
        });

        const quadGeos = [];
        for (let q = 0; q < 4; q++) {
            const qg = new THREE.PlaneGeometry(1, 1);
            const col = q % 2, row = Math.floor(q / 2);
            const u0 = col * 0.5, v0 = (1 - row) * 0.5;
            const uv = qg.attributes.uv;
            for (let k = 0; k < uv.count; k++) {
                uv.setXY(k, u0 + uv.getX(k) * 0.5, v0 + uv.getY(k) * 0.5);
            }
            uv.needsUpdate = true;
            quadGeos.push(qg);
        }

        const avoidWalls = {
            '-1': [
                { y: 2.5, z: -4.0, d: 1.45 }, { y: 2.0, z: -10.0, d: 1.55 }, { y: 2.0, z: -18.0, d: 1.55 },
                { y: 1.75, z: -22.0, d: 1.2 }, { y: 1.62, z: -16.5, d: 1.25 }, { y: 1.32, z: 6.2, d: 1.25 },
                { y: 1.28, z: -6.7, d: 1.2 }, { y: 0.36, z: -11.5, d: 0.85 }, { y: 1.32, z: -3.2, d: 0.85 },
                { y: 0.5, z: -14.0, d: 0.95 }, { y: 0.3, z: 3.0, d: 0.85 }
            ],
            '1': [
                { y: 1.1, z: 2.0, d: 1.25 }, { y: 1.5, z: -8.0, d: 1.15 }, { y: 1.8, z: -15.0, d: 1.15 },
                { y: 1.48, z: -2.5, d: 1.25 }, { y: 1.45, z: -13.1, d: 1.15 }, { y: 0.65, z: -20.8, d: 1.15 },
                { y: 0.36, z: 4.5, d: 0.85 }, { y: 0.5, z: -5.0, d: 0.95 }, { y: 0.4, z: -12.0, d: 0.95 },
                { y: 1.1, z: 4.5, d: 1.35 }
            ]
        };
        const avoidFloor = [
            { x: 1.55, z: -5.0, d: 1.0 }, { x: -1.55, z: -5.0, d: 1.0 }, { x: -1.55, z: -14.0, d: 1.0 },
            { x: 1.55, z: -22.0, d: 1.0 }, { x: -1.66, z: 3.0, d: 0.9 }, { x: 1.62, z: -12.0, d: 0.9 },
            { x: 0.4, z: -3.0, d: 1.1 }
        ];
        const placedWall = { '-1': [], '1': [] };
        const placedFloor = [];
        const decalEntries = [];

        for (let i = 0; i < QUALITY.decals; i++) {
            const onFloor = Math.random() < 0.34;
            const qIdx = Math.floor(Math.random() * 4);
            const sz = 0.65 + Math.random() * 0.75;
            let ok = false;

            for (let tries = 0; tries < 24 && !ok; tries++) {
                if (onFloor) {
                    const x = (Math.random() - 0.5) * 2.9;
                    const z = -19.0 + Math.random() * 27.6;
                    if (z > -14.2 && z < -6.8) continue;
                    if (avoidFloor.some(a => Math.hypot(x - a.x, z - a.z) < a.d)) continue;
                    if (placedFloor.some(p => Math.hypot(x - p.x, z - p.z) < 1.15)) continue;
                    placedFloor.push({ x, z });
                    decalEntries.push({
                        geo: quadGeos[qIdx],
                        px: x, py: 0.007, pz: z,
                        rx: -Math.PI / 2, ry: 0, rz: Math.random() * Math.PI * 2,
                        sx: sz, sy: sz, sz: 1
                    });
                    ok = true;
                } else {
                    const side = Math.random() < 0.5 ? -1 : 1;
                    const y = 0.55 + Math.random() * 2.75;
                    const z = -19.0 + Math.random() * 27.6;
                    if (avoidWalls[side].some(a => Math.hypot(y - a.y, z - a.z) < a.d)) continue;
                    if (placedWall[side].some(p => Math.hypot(y - p.y, z - p.z) < 1.05)) continue;
                    placedWall[side].push({ y, z });
                    decalEntries.push({
                        geo: quadGeos[qIdx],
                        px: side * 1.992, py: y, pz: z,
                        rx: 0, ry: side < 0 ? Math.PI / 2 : -Math.PI / 2, rz: (Math.random() - 0.5) * 0.35,
                        sx: sz, sy: sz * (0.85 + Math.random() * 0.45), sz: 1
                    });
                    ok = true;
                }
            }
        }
        if (decalEntries.length) {
            const decalsMerged = new THREE.Mesh(mergeStaticGeometries(decalEntries), decalMat);
            decalsMerged.userData.noShadowCast = true;
            decalsMerged.userData.ignoreAnomaly = true;
            decorGroup.add(decalsMerged);
        }
        quadGeos.forEach(qg => qg.dispose());
    }
}

// --- createLampGlows.js ---
// Төбе шамдарына арналған жалған glow спрайттары
function createLampGlows() {
    lampGlowSprites = [];
    if (!QUALITY.glow) return;

    const gc = document.createElement('canvas');
    gc.width = 128; gc.height = 128;
    const gg = gc.getContext('2d');
    const rg = gg.createRadialGradient(64, 64, 2, 64, 64, 62);
    rg.addColorStop(0, 'rgba(255,255,255,0.95)');
    rg.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    gg.fillStyle = rg;
    gg.fillRect(0, 0, 128, 128);
    const glowTex = markSRGB(new THREE.CanvasTexture(gc));

    for (let i = 0; i < lampMeshes.length; i++) {
        const mat = new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xffeedd,
            transparent: true,
            opacity: 0.35,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false
        });
        const sp = new THREE.Sprite(mat);
        sp.scale.set(0.95, 0.95, 1);
        sp.position.set(0, -0.07, 0);
        sp.userData.noShadowCast = true;
        lampMeshes[i].add(sp);
        lampGlowSprites.push(sp);
    }
}

// --- setLampLevel.js ---
function setLampLevel(i, level) {
    if (ceilingLights[i]) ceilingLights[i].intensity = 0.6 * level;
    if (lampMeshes[i]) lampMeshes[i].material.emissiveIntensity = 0.8 * level;
    if (lampGlowSprites[i]) {
        lampGlowSprites[i].visible = perfGlowEnabled && level > 0.01;
        lampGlowSprites[i].material.opacity = 0.35 * level;
    }
}

// --- restoreLamps.js ---
function restoreLamps() {
    for (let i = 0; i < ceilingLights.length; i++) {
        if (NA.blackoutOn) setLampLevel(i, i === 0 ? 0.1 : 0);
        else setLampLevel(i, 1);
    }
    menuFlickerLeft = 0;
    menuLampsDirty = false;
}

// --- createFlashlightBeam.js ---
// Қол шамына арналған жалған тозаң-сәуле конусы
function createFlashlightBeam() {
    if (!QUALITY.beam) return;
    const geo = new THREE.ConeGeometry(1.75, 7.5, QUALITY.segs, 1, true);
    geo.translate(0, -3.75, 0);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
            uColor: { value: new THREE.Color(0xfff6dd) },
            uOpacity: { value: 0.08 }
        },
        vertexShader: [
            'varying vec2 vUv;',
            'varying vec3 vNormalView;',
            'varying vec3 vViewPos;',
            'void main() {',
            '    vUv = uv;',
            '    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
            '    vViewPos = -mvPos.xyz;',
            '    vNormalView = normalize(normalMatrix * normal);',
            '    gl_Position = projectionMatrix * mvPos;',
            '}'
        ].join('\n'),
        fragmentShader: [
            'uniform vec3 uColor;',
            'uniform float uOpacity;',
            'varying vec2 vUv;',
            'varying vec3 vNormalView;',
            'varying vec3 vViewPos;',
            'void main() {',
            '    float edge = pow(abs(dot(normalize(vNormalView), normalize(vViewPos))), 1.6);',
            '    float axial = pow(vUv.y, 1.8) * (1.0 - smoothstep(0.88, 1.0, vUv.y));',
            '    gl_FragColor = vec4(uColor, uOpacity * edge * axial);',
            '}'
        ].join('\n')
    });

    flashlightBeam = new THREE.Mesh(geo, mat);
    flashlightBeam.frustumCulled = false;
    flashlightBeam.renderOrder = 2;
    flashlightBeam.userData.noShadowCast = true;
    flashlightBeam.userData.noReceiveShadow = true;
    flashlightBeam.userData.ignoreAnomaly = true;
    scene.add(flashlightBeam);
}

// --- createDustParticles.js ---
function createDustParticles() {
    if (dustPoints) {
        scene.remove(dustPoints);
        disposeNonShared(dustPoints);
        dustPoints = null;
        dustSeeds = null;
    }
    const count = QUALITY.dustCount;
    const pos = new Float32Array(count * 3);
    dustSeeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
        const bx = (Math.random() - 0.5) * 3.6;
        const by = 0.3 + Math.random() * 3.4;
        const bz = -24 + Math.random() * 34;
        const ph = Math.random() * Math.PI * 2;
        dustSeeds[i * 4] = bx; dustSeeds[i * 4 + 1] = by; dustSeeds[i * 4 + 2] = bz; dustSeeds[i * 4 + 3] = ph;
        pos[i * 3] = bx; pos[i * 3 + 1] = by; pos[i * 3 + 2] = bz;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xb9a98f, size: 0.022, transparent: true, opacity: 0.4, depthWrite: false, sizeAttenuation: true });
    dustPoints = new THREE.Points(geo, mat);
    dustPoints.frustumCulled = false;
    scene.add(dustPoints);
}

// --- updateDustParticles.js ---
function updateDustParticles(dt, nowMs) {
    _perfDustAcc += dt;
    if (_perfDustAcc < 1 / 30) return;
    _perfDustAcc = 0;
    if (!dustPoints || !dustSeeds) return;
    const t = (nowMs !== undefined ? nowMs : performance.now()) * 0.001;
    const attr = dustPoints.geometry.attributes.position;
    const arr = attr.array;
    const n = dustSeeds.length / 4;
    for (let i = 0; i < n; i++) {
        const b = i * 4, ph = dustSeeds[b + 3];
        arr[i * 3] = dustSeeds[b] + Math.sin(t * 0.23 + ph) * 0.14;
        arr[i * 3 + 1] = dustSeeds[b + 1] + Math.sin(t * 0.17 + ph * 1.7) * 0.10;
        arr[i * 3 + 2] = dustSeeds[b + 2] + Math.cos(t * 0.19 + ph * 1.3) * 0.18;
    }
    attr.needsUpdate = true;
}
