function buildGuardCharacter(options) {
    const lowDetail = !!(options && options.lowDetail);
    const cylSegs = lowDetail ? 6 : 10;
    // Домалақ, адамға ұқсас пішіндер үшін көмекші функциялар
    const bodySegs = lowDetail ? 8 : 16;
    const sphW = lowDetail ? 8 : 16, sphH = lowDetail ? 6 : 12;
    const TORSO_Z = 0.56; // кеуде қимасының ені мен тереңдігінің қатынасы (эллипс)
    function ellipsoid(rx, ry, rz, mat) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, sphW, sphH), mat);
        m.scale.set(rx, ry, rz);
        return m;
    }
    function taper(rTop, rBot, h, mat, zScale) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, bodySegs), mat);
        if (zScale && zScale !== 1) m.scale.z = zScale;
        return m;
    }
    function torsoR(y) {
        if (y > 0.3975) {
            return 0.232 - 0.050 * Math.min(1, (y - 0.3975) / 0.135);
        }
        return 0.196 + 0.032 * Math.min(1, Math.max(0, (y - 0.01) / 0.39));
    }
    // Жалпақ бөлшекті (рация сияқты көлемді зат) кеуде бетіне бұрып жабыстыру
    function placeOnTorso(mesh, x, y, off, back) {
        const rx = torsoR(y), rz = rx * TORSO_Z;
        const k = Math.min(0.98, Math.abs(x) / rx);
        let z = rz * Math.sqrt(1 - k * k);
        const nx = x / (rx * rx), nz = z / (rz * rz), len = Math.hypot(nx, nz);
        let ux = nx / len, uz = nz / len;
        if (back) { z = -z; uz = -uz; }
        mesh.position.set(x + ux * off, y, z + uz * off);
        mesh.rotation.y = Math.atan2(ux, uz);
    }
    // Эллипс кеуде қисығын дәл қайталайтын жапсырма/қалта геометриясы
    function makeCurvedTorsoPlate(w, h, depth, xCenter, yCenter, off, back, mat) {
        const segs = Math.max(4, Math.min(10, Math.round(w * 36)));
        const geo = new THREE.BoxGeometry(w, h, depth, segs, 1, 1);
        const pos = geo.attributes.position;
        const rx0 = torsoR(yCenter);
        const baseAng = Math.asin(Math.max(-0.92, Math.min(0.92, xCenter / rx0)));
        for (let i = 0; i < pos.count; i++) {
            const vx = pos.getX(i);
            const vy = pos.getY(i);
            const vz = pos.getZ(i);
            const wy = yCenter + vy;
            const rx = torsoR(wy);
            const rz = rx * TORSO_Z;
            const ang = back ? (-(vx / rx) - baseAng) : (baseAng + vx / rx);
            const px = rx * Math.sin(ang);
            const pz = (back ? -1 : 1) * rz * Math.cos(ang);
            const nx = Math.sin(ang) / rx;
            const nz = (back ? -1 : 1) * Math.cos(ang) / rz;
            const len = Math.hypot(nx, nz) || 1;
            const disp = off + vz;
            pos.setXYZ(i, px + (nx / len) * disp, wy, pz + (nz / len) * disp);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
        return new THREE.Mesh(geo, mat);
    }

    const root = new THREE.Group();
    root.name = 'GuardCharacter';

    const maps = (typeof createGuardMaterialMaps === 'function') ? createGuardMaterialMaps() : {};

    const jacketMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: maps.jacketMap || null,
        bumpMap: maps.jacketBump || null,
        bumpScale: 0.008,
        roughness: 0.88,
        metalness: 0.06
    });
    if (!maps.jacketMap) jacketMat.color.setHex(0x363b45);

    const pantsMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: maps.pantsMap || null,
        bumpMap: maps.pantsBump || null,
        bumpScale: 0.007,
        roughness: 0.90,
        metalness: 0.04
    });
    if (!maps.pantsMap) pantsMat.color.setHex(0x2a2e36);

    const darkMat = new THREE.MeshStandardMaterial({
        color: 0x1d2026,
        bumpMap: maps.leatherBump || null,
        bumpScale: 0.005,
        roughness: 0.84,
        metalness: 0.10
    });
    const capMat = new THREE.MeshStandardMaterial({
        color: 0x22262e,
        bumpMap: maps.jacketBump || null,
        bumpScale: 0.005,
        roughness: 0.88,
        metalness: 0.05
    });
    const bootMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: maps.leatherMap || null,
        bumpMap: maps.leatherBump || null,
        bumpScale: 0.009,
        roughness: 0.56,
        metalness: 0.16
    });
    if (!maps.leatherMap) bootMat.color.setHex(0x18181c);
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0f, roughness: 0.94, metalness: 0.05 });
    const orangeMat = new THREE.MeshStandardMaterial({
        color: 0xe65328,
        bumpMap: maps.jacketBump || null,
        bumpScale: 0.006,
        roughness: 0.72,
        metalness: 0.05
    });
    const silverMat = new THREE.MeshStandardMaterial({
        color: 0xcbd2dc,
        emissive: 0x22262e,
        emissiveIntensity: 0.25,
        roughness: 0.34,
        metalness: 0.62
    });
    const skinMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: maps.skinMap || null,
        roughness: 0.80,
        metalness: 0.02
    });
    if (!maps.skinMap) skinMat.color.setHex(0xb58d72);
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 0.95 });
    const lipMat = new THREE.MeshStandardMaterial({ color: 0x80564b, roughness: 0.85 });
    const faceShadowMat = new THREE.MeshStandardMaterial({ color: 0x141214, roughness: 0.92 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd1ab47, roughness: 0.36, metalness: 0.78 });
    const flashBodyMat = new THREE.MeshStandardMaterial({ color: 0x2a2e36, roughness: 0.42, metalness: 0.58 });
    const flashLensMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfff7dc,
        emissiveIntensity: 1.0,
        roughness: 0.2
    });
    const ledGreenMat = new THREE.MeshStandardMaterial({
        color: 0x33dd66,
        emissive: 0x22cc55,
        emissiveIntensity: 0.9
    });

    // Жамбас тірегі (тұрған кезде y = 0.86 м)
    const bodyPivot = new THREE.Group();
    bodyPivot.position.set(0, 0.86, 0);
    root.add(bodyPivot);

    // --- АЯҚ, ТІЗЕ ЖӘНЕ БЕРЦ ЕТІК (иерархиялық бүгілу үшін) ---
    function buildLeg(sideX) {
        const legPivot = new THREE.Group();
        legPivot.position.set(sideX, 0, 0);

        const thigh = taper(0.074, 0.058, 0.44, pantsMat, 1.05);
        thigh.position.set(0, -0.215, 0);
        legPivot.add(thigh);

        const kneePivot = new THREE.Group();
        kneePivot.position.set(0, -0.43, 0);
        legPivot.add(kneePivot);

        const knee = ellipsoid(0.059, 0.058, 0.062, pantsMat);
        kneePivot.add(knee);

        // HL2 стиліндегі тізе қорғағышы
        const kneePad = ellipsoid(0.054, 0.062, 0.026, darkMat);
        kneePad.position.set(0, 0.0, 0.052);
        kneePivot.add(kneePad);

        const shinPants = taper(0.058, 0.056, 0.10, pantsMat, 1.05);
        shinPants.position.set(0, -0.04, 0);
        kneePivot.add(shinPants);

        const bootCuff = taper(0.061, 0.059, 0.028, darkMat, 1.12);
        bootCuff.position.set(0, -0.082, -0.004);
        kneePivot.add(bootCuff);

        const shaft = taper(0.058, 0.050, 0.275, bootMat, 1.12);
        shaft.position.set(0, -0.21, -0.005);
        kneePivot.add(shaft);

        if (!lowDetail) {
            for (let i = 0; i < 4; i++) {
                const ly = -0.305 + i * 0.048;
                const tL = (ly + 0.3475) / 0.275;
                const rz = (0.050 + 0.008 * tL) * 1.12;
                const lace = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.011, 0.010), soleMat);
                lace.position.set(0, ly, -0.005 + rz + 0.001);
                kneePivot.add(lace);
            }
        }

        const anklePivot = new THREE.Group();
        anklePivot.position.set(0, -0.345, 0);
        kneePivot.add(anklePivot);

        // Өкшесі мен қалың табаны бар әскери етік (табан түбі y = -0.085)
        const heel = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.022, 0.078), soleMat);
        heel.position.set(0, -0.074, -0.028);
        anklePivot.add(heel);

        const frontSole = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.018, 0.148), soleMat);
        frontSole.position.set(0, -0.076, 0.076);
        anklePivot.add(frontSole);

        const vamp = ellipsoid(0.052, 0.040, 0.098, bootMat);
        vamp.position.set(0, -0.036, 0.038);
        anklePivot.add(vamp);

        const toeCap = ellipsoid(0.048, 0.032, 0.062, bootMat);
        toeCap.position.set(0, -0.044, 0.098);
        anklePivot.add(toeCap);

        return { legPivot, kneePivot, anklePivot };
    }

    const legRight = buildLeg(-0.105);
    const legLeft = buildLeg(0.105);
    bodyPivot.add(legRight.legPivot);
    bodyPivot.add(legLeft.legPivot);

    // Жамбас және белдік
    const pelvis = taper(0.198, 0.20, 0.10, pantsMat, TORSO_Z);
    pelvis.position.set(0, 0.01, 0);
    bodyPivot.add(pelvis);

    const belt = taper(0.208, 0.208, 0.050, bootMat, TORSO_Z);
    belt.position.set(0, 0.045, 0);
    bodyPivot.add(belt);

    if (!lowDetail) {
        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.050, 0.014), silverMat);
        buckle.position.set(0, 0.045, 0.120);
        bodyPivot.add(buckle);

        // Белдіктегі тактикалық қалталар
        [-1, 1].forEach(sx => {
            const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.078, 0.044), darkMat);
            pouch.position.set(sx * 0.175, 0.038, 0.052);
            pouch.rotation.y = sx * 0.85;
            bodyPivot.add(pouch);
            const flap = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.022, 0.048), bootMat);
            flap.position.set(sx * 0.175, 0.068, 0.052);
            flap.rotation.y = sx * 0.85;
            bodyPivot.add(flap);
        });
        const rearPouch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.068, 0.042), darkMat);
        rearPouch.position.set(0, 0.042, -0.124);
        bodyPivot.add(rearPouch);
    }

    // --- ЖОҒАРҒЫ ДЕНЕ / КҮРТЕШЕ (y = 0.91 -> 1.45 м) ---
    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.05, 0);
    bodyPivot.add(torsoPivot);

    const torsoLower = taper(0.228, 0.196, 0.39, jacketMat, TORSO_Z);
    torsoLower.position.set(0, 0.205, 0);
    torsoPivot.add(torsoLower);

    // Иық пен жоғарғы кеудедегі қорғаныс бөлігі
    const torsoYoke = taper(0.182, 0.232, 0.135, orangeMat, TORSO_Z);
    torsoYoke.position.set(0, 0.465, 0);
    torsoPivot.add(torsoYoke);

    // Трапеция тәрізді иық қисығы
    const shoulderCap = ellipsoid(0.198, 0.038, 0.112, orangeMat);
    shoulderCap.position.set(0, 0.518, 0);
    torsoPivot.add(shoulderCap);

    // Жаға
    const collar = taper(0.076, 0.088, 0.056, darkMat, 1.0);
    collar.position.set(0, 0.548, 0);
    torsoPivot.add(collar);

    // Ортаңғы сыдырма (кеуде еңісіне дәл бейімделген) және қисық қалталар
    if (!lowDetail) {
        const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.37, 0.008), darkMat);
        zipper.position.set(0, 0.215, 0.120);
        zipper.rotation.x = -0.046;
        torsoPivot.add(zipper);

        [-0.115, 0.115].forEach(px => {
            torsoPivot.add(makeCurvedTorsoPlate(0.102, 0.024, 0.012, px, 0.145, 0.006, false, darkMat));
        });
    }

    // Күміс шағылыстырғыш жолақ (жапсырмамен қиылыспау үшін y = 0.395)
    const chestReflectBack = taper(0.235, 0.231, 0.024, silverMat, TORSO_Z);
    chestReflectBack.position.set(0, 0.395, 0);
    torsoPivot.add(chestReflectBack);

    // Арқадағы "КҮЗЕТ ҚЫЗМЕТІ" қисық жапсырмасы
    const backPlateTex = makeGuardPlateTexture(t('char.plate'), '#202229', '#e5e7eb', '#7b8494');
    const backPlateMat = new THREE.MeshStandardMaterial({ map: backPlateTex, roughness: 0.78 });
    torsoPivot.add(makeCurvedTorsoPlate(0.26, 0.064, 0.006, 0, 0.312, 0.005, true,
        [darkMat, darkMat, darkMat, darkMat, backPlateMat, darkMat]));

    // Алдыңғы оң жақ кеудедегі қисық жапсырма
    const frontPatchTex = makeGuardPlateTexture(t('char.plate'), '#1d1f26', '#e5e7eb', '#7b8494');
    const frontPatchMat = new THREE.MeshStandardMaterial({ map: frontPatchTex, roughness: 0.78 });
    torsoPivot.add(makeCurvedTorsoPlate(0.114, 0.032, 0.006, -0.112, 0.312, 0.005, false,
        [darkMat, darkMat, darkMat, darkMat, frontPatchMat, darkMat]));

    // Сол жақ кеудедегі рация
    const radioGroup = new THREE.Group();
    const radioBody = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.100, 0.034), darkMat);
    radioGroup.add(radioBody);
    if (!lowDetail) {
        const radioGrille = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.040, 0.007), jacketMat);
        radioGrille.position.set(0, 0.012, 0.017);
        radioGroup.add(radioGrille);
        const radioLed = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, 0.007), ledGreenMat);
        radioLed.position.set(-0.013, 0.038, 0.017);
        radioGroup.add(radioLed);
    }
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.088, 6), darkMat);
    antenna.position.set(0.015, 0.09, 0);
    radioGroup.add(antenna);
    placeOnTorso(radioGroup, 0.118, 0.425, 0.019, false);
    torsoPivot.add(radioGroup);

    // Сол жақ кеудедегі қисық бейдж
    const badgeTex = makeGuardBadgeTexture();
    const badgeMat = new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.58 });
    torsoPivot.add(makeCurvedTorsoPlate(0.072, 0.054, 0.006, 0.115, 0.285, 0.005, false,
        [darkMat, darkMat, darkMat, darkMat, badgeMat, darkMat]));

    // Мойындағы бау (кеуде еңісіне сай) және кілт
    if (!lowDetail) {
        const lanyardL = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.215, 0.006), darkMat);
        lanyardL.position.set(-0.042, 0.428, 0.123);
        lanyardL.rotation.set(0.175, 0, -0.34);
        torsoPivot.add(lanyardL);

        const lanyardR = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.215, 0.006), darkMat);
        lanyardR.position.set(0.042, 0.428, 0.123);
        lanyardR.rotation.set(0.175, 0, 0.34);
        torsoPivot.add(lanyardR);
    }

    const keyGroup = new THREE.Group();
    const keyHead = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.006), goldMat);
    keyHead.position.set(0, 0.018, 0);
    keyGroup.add(keyHead);
    const keyShaft = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.044, 0.005), goldMat);
    keyShaft.position.set(0, -0.015, 0);
    keyGroup.add(keyShaft);
    if (!lowDetail) {
        const keyTooth = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.013, 0.005), goldMat);
        keyTooth.position.set(0.008, -0.026, 0);
        keyGroup.add(keyTooth);
    }
    keyGroup.position.set(0, 0.305, 0.130);
    torsoPivot.add(keyGroup);

    // --- ҚОЛДАР (ШЫНТАҚ БУЫНЫ + ҚОЛҒАП) ЖӘНЕ ФОНАРИК ---
    let flashlightGroup = null;
    let flashlightLensAnchor = null;
    let flashlightLensMesh = null;

    function buildArm(side) {
        // side: -1 = оң қол (фонарикпен), +1 = сол қол
        const armPivot = new THREE.Group();
        armPivot.position.set(side * 0.258, 0.468, 0);

        const sleeveTop = ellipsoid(0.084, 0.072, 0.074, orangeMat);
        sleeveTop.position.set(side * -0.008, -0.010, 0);
        armPivot.add(sleeveTop);

        if (!lowDetail) {
            const epaulette = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.014, 0.044), darkMat);
            epaulette.position.set(side * -0.022, 0.054, 0);
            epaulette.rotation.z = side * -0.22;
            armPivot.add(epaulette);
        }

        // Жоғарғы қол (білекке қарай жіңішкеруі)
        const upperArm = taper(0.066, 0.058, 0.24, jacketMat, 1.05);
        upperArm.position.set(0, -0.14, 0);
        armPivot.add(upperArm);

        const upperStripe = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.19, 0.042), orangeMat);
        upperStripe.position.set(side * 0.060, -0.135, 0);
        upperStripe.rotation.z = side * -0.033;
        armPivot.add(upperStripe);

        const upperRef = taper(0.064, 0.062, 0.032, silverMat, 1.05);
        upperRef.position.set(0, -0.185, 0);
        armPivot.add(upperRef);

        // Шынтақ буыны және білек
        const forearmPivot = new THREE.Group();
        forearmPivot.position.set(0, -0.255, 0);
        armPivot.add(forearmPivot);

        const elbowCap = ellipsoid(0.057, 0.054, 0.060, darkMat);
        forearmPivot.add(elbowCap);

        const forearm = taper(0.056, 0.047, 0.225, jacketMat, 1.04);
        forearm.position.set(0, -0.11, 0);
        forearmPivot.add(forearm);

        const lowerStripe = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.17, 0.036), orangeMat);
        lowerStripe.position.set(side * 0.050, -0.11, 0);
        lowerStripe.rotation.z = side * -0.040;
        forearmPivot.add(lowerStripe);

        const lowerRef = taper(0.053, 0.051, 0.030, silverMat, 1.04);
        lowerRef.position.set(0, -0.145, 0);
        forearmPivot.add(lowerRef);

        // Қолғап манжеті мен тактикалық қол басы
        const cuff = taper(0.050, 0.046, 0.038, bootMat, 1.08);
        cuff.position.set(0, -0.218, 0);
        forearmPivot.add(cuff);

        const handGroup = new THREE.Group();
        handGroup.position.set(0, -0.252, 0.006);
        forearmPivot.add(handGroup);

        const palm = ellipsoid(0.032, 0.040, 0.040, bootMat);
        handGroup.add(palm);

        const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.020, 0.060), darkMat);
        knuckle.position.set(side * 0.022, -0.018, 0.002);
        handGroup.add(knuckle);

        const thumb = ellipsoid(0.015, 0.024, 0.016, bootMat);
        thumb.position.set(side * -0.014, -0.014, 0.034);
        thumb.rotation.x = 0.5;
        handGroup.add(thumb);

        const fingers = ellipsoid(0.022, 0.028, 0.036, bootMat);
        fingers.position.set(side * 0.006, -0.038, 0.004);
        fingers.rotation.z = side * -0.45;
        handGroup.add(fingers);

        if (side === -1) {
            armPivot.rotation.z = -0.08;
            armPivot.rotation.x = -0.34;
            forearmPivot.rotation.x = -0.38;

            // Фонарик қолдың ішіне дәл қысылады
            const flash = new THREE.Group();
            const fBody = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.020, 0.175, cylSegs), flashBodyMat);
            fBody.rotation.x = Math.PI / 2;
            flash.add(fBody);

            const fHead = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.024, 0.048, cylSegs), flashBodyMat);
            fHead.rotation.x = Math.PI / 2;
            fHead.position.set(0, 0, 0.10);
            flash.add(fHead);

            const fBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.035, 0.012, cylSegs), silverMat);
            fBezel.rotation.x = Math.PI / 2;
            fBezel.position.set(0, 0, 0.120);
            flash.add(fBezel);

            const fLens = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.010, cylSegs), flashLensMat);
            fLens.rotation.x = Math.PI / 2;
            fLens.position.set(0, 0, 0.125);
            flash.add(fLens);

            const lensAnchor = new THREE.Object3D();
            lensAnchor.position.set(0, 0, 0.145);
            flash.add(lensAnchor);

            flash.position.set(-0.008, -0.274, 0.038);
            flash.rotation.x = 0.72;
            forearmPivot.add(flash);

            // SpotLight сәулесін бөгемеу үшін фонарик қолын белгілеу
            armPivot.traverse(obj => {
                obj.userData.noFlashShadow = true;
            });

            flashlightGroup = flash;
            flashlightLensAnchor = lensAnchor;
            flashlightLensMesh = fLens;
        } else {
            armPivot.rotation.z = 0.10;
            armPivot.rotation.x = -0.08;
            forearmPivot.rotation.x = -0.22;
        }

        return { armPivot, forearmPivot };
    }

    const armRight = buildArm(-1);
    const armLeft = buildArm(1);
    const armRightPivot = armRight.armPivot;
    const armLeftPivot = armLeft.armPivot;
    torsoPivot.add(armRightPivot);
    torsoPivot.add(armLeftPivot);

    // --- БАС ЖӘНЕ КЕПКА (1.45 -> 1.80 м) ---
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.54, 0);
    torsoPivot.add(headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.090, cylSegs), skinMat);
    neck.position.set(0, 0.032, 0);
    headGroup.add(neck);

    const head = ellipsoid(0.089, 0.110, 0.099, skinMat);
    head.position.set(0, 0.162, 0);
    headGroup.add(head);

    // Иек, жақ, шаш шеті, қырлы мұрын
    const jaw = taper(0.074, 0.048, 0.065, skinMat, 1.05);
    jaw.position.set(0, 0.104, 0.014);
    headGroup.add(jaw);

    const chin = ellipsoid(0.036, 0.024, 0.032, skinMat);
    chin.position.set(0, 0.068, 0.048);
    headGroup.add(chin);

    const hairBack = ellipsoid(0.090, 0.072, 0.086, hairMat);
    hairBack.position.set(0, 0.168, -0.022);
    headGroup.add(hairBack);

    [-1, 1].forEach(sx => {
        const ear = ellipsoid(0.013, 0.029, 0.020, skinMat);
        ear.position.set(sx * 0.092, 0.160, -0.005);
        headGroup.add(ear);
    });

    const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.042, 0.024), skinMat);
    noseBridge.position.set(0, 0.150, 0.096);
    noseBridge.rotation.x = -0.22;
    headGroup.add(noseBridge);

    const noseTip = ellipsoid(0.014, 0.011, 0.014, skinMat);
    noseTip.position.set(0, 0.132, 0.104);
    headGroup.add(noseTip);

    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xdedad2, roughness: 0.52 });
    [-1, 1].forEach(sx => {
        const brow = ellipsoid(0.018, 0.0045, 0.007, hairMat);
        brow.position.set(sx * 0.036, 0.186, 0.091);
        brow.rotation.z = sx * -0.10;
        headGroup.add(brow);
        if (!lowDetail) {
            const eye = ellipsoid(0.012, 0.0085, 0.006, eyeWhiteMat);
            eye.position.set(sx * 0.036, 0.171, 0.091);
            headGroup.add(eye);
            const pupil = ellipsoid(0.006, 0.006, 0.004, faceShadowMat);
            pupil.position.set(sx * 0.036, 0.171, 0.095);
            headGroup.add(pupil);
        }
    });
    const mouth = ellipsoid(0.026, 0.0045, 0.006, lipMat);
    mouth.position.set(0, 0.096, 0.082);
    headGroup.add(mouth);

    // Басқа дәл қондырылған патруль кепкасы (бос саңылаусыз)
    const capBand = taper(0.089, 0.093, 0.028, capMat, 1.08);
    capBand.position.set(0, 0.214, -0.004);
    capBand.rotation.x = -0.10;
    headGroup.add(capBand);

    const capCrown = new THREE.Mesh(new THREE.SphereGeometry(1, sphW, sphH, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
    capCrown.scale.set(0.091, 0.074, 0.101);
    capCrown.position.set(0, 0.222, -0.005);
    capCrown.rotation.x = -0.10;
    headGroup.add(capCrown);

    const capTop = ellipsoid(0.011, 0.008, 0.011, darkMat);
    capTop.position.set(0, 0.296, -0.012);
    headGroup.add(capTop);

    const capEmblem = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.006), silverMat);
    capEmblem.position.set(0, 0.244, 0.092);
    capEmblem.rotation.x = -0.34;
    headGroup.add(capEmblem);

    // Қайқы күнқағар (визор)
    const visorGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.008, lowDetail ? 10 : 18, 1, false, -Math.PI * 0.44, Math.PI * 0.88);
    const vPos = visorGeo.attributes.position;
    for (let i = 0; i < vPos.count; i++) {
        const vx = vPos.getX(i);
        const vy = vPos.getY(i);
        const vz = vPos.getZ(i);
        vPos.setXYZ(i, vx * 1.04, vy - vx * vx * 2.2, vz * 1.14);
    }
    vPos.needsUpdate = true;
    visorGeo.computeVertexNormals();
    const capVisor = new THREE.Mesh(visorGeo, capMat);
    capVisor.position.set(0, 0.214, 0.068);
    capVisor.rotation.x = 0.08;
    headGroup.add(capVisor);

    const capStrap = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.022, 0.012), darkMat);
    capStrap.position.set(0, 0.214, -0.104);
    capStrap.rotation.x = -0.10;
    headGroup.add(capStrap);

    // 2-қадамда анимация мен бірінші жақтан басқару үшін буын сілтемелері
    root.userData.parts = {
        bodyPivot,
        torsoPivot,
        collar,
        headGroup,
        armLeftPivot,
        armRightPivot,
        forearmLeftPivot: armLeft.forearmPivot,
        forearmRightPivot: armRight.forearmPivot,
        legLeftPivot: legLeft.legPivot,
        kneeLeftPivot: legLeft.kneePivot,
        ankleLeftPivot: legLeft.anklePivot,
        legRightPivot: legRight.legPivot,
        kneeRightPivot: legRight.kneePivot,
        ankleRightPivot: legRight.anklePivot,
        flashlightGroup,
        flashlightLensAnchor,
        flashlightLensMesh
    };

    return root;
}
