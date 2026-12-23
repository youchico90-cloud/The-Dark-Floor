// --- loadPBR.js ---
// PBR текстураларын fallback-пен жүктеу (textures/*_color.jpg қараңғы тонды болуы керек)
function _registerPbrNormal(mat, normalTex) {
    let found = false;
    for (let i = 0; i < pbrNormalEntries.length; i++) {
        if (pbrNormalEntries[i].mat === mat) {
            pbrNormalEntries[i].normalMap = normalTex;
            found = true;
            break;
        }
    }
    if (!found) pbrNormalEntries.push({ mat: mat, normalMap: normalTex });
}

function _applyPbrClone(tex, mat, slot, rx, ry, isColor) {
    if (!tex || !mat) return;
    const t = tex.clone();
    if (isColor) markSRGB(t);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = tex.anisotropy || 1;
    t.needsUpdate = true;
    if (slot === 'map') mat.map = t;
    else if (slot === 'normalMap') {
        _registerPbrNormal(mat, t);
        mat.normalMap = (_perfEffectLevel >= 5 || !QUALITY.normalMaps) ? null : t;
        if (mat.normalScale) mat.normalScale.set(0.8, 0.8);
    } else if (slot === 'roughnessMap') {
        mat.roughnessMap = t;
    }
    mat.needsUpdate = true;
}

function addPBRTarget(name, mat, repeatX, repeatY) {
    if (!name || !mat) return;
    let bundle = PBR_BUNDLES[name];
    if (!bundle) {
        bundle = { map: null, normalMap: null, roughnessMap: null, extraTargets: [] };
        PBR_BUNDLES[name] = bundle;
    }
    bundle.extraTargets.push({ mat: mat, rx: repeatX, ry: repeatY });
    if (bundle.map) _applyPbrClone(bundle.map, mat, 'map', repeatX, repeatY, true);
    if (bundle.normalMap) _applyPbrClone(bundle.normalMap, mat, 'normalMap', repeatX, repeatY, false);
    if (bundle.roughnessMap) _applyPbrClone(bundle.roughnessMap, mat, 'roughnessMap', repeatX, repeatY, false);
}

function loadPBR(name, repeatX, repeatY, targets, maxAniso, onProgress) {
    if (!QUALITY.pbr) return Promise.resolve(null);
    const aniso = maxAniso || Math.min(isMobile ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
    const loader = new THREE.TextureLoader();
    const prev = PBR_BUNDLES[name];
    const bundle = {
        map: null,
        normalMap: null,
        roughnessMap: null,
        extraTargets: prev && prev.extraTargets ? prev.extraTargets : []
    };
    PBR_BUNDLES[name] = bundle;
    const mats = targets || [];

    const prepTex = (tex, isColor) => {
        if (isColor) markSRGB(tex);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.anisotropy = aniso;
        tex.needsUpdate = true;
        return tex;
    };

    const applySlot = (slot, tex) => {
        bundle[slot] = tex;
        for (let i = 0; i < mats.length; i++) {
            const mat = mats[i];
            if (!mat) continue;
            if (slot === 'map') mat.map = tex;
            else if (slot === 'normalMap') {
                _registerPbrNormal(mat, tex);
                mat.normalMap = (_perfEffectLevel >= 5 || !QUALITY.normalMaps) ? null : tex;
                if (mat.normalScale) mat.normalScale.set(0.8, 0.8);
            } else if (slot === 'roughnessMap') {
                mat.roughnessMap = tex;
            }
            mat.needsUpdate = true;
        }
        const isColor = slot === 'map';
        for (let j = 0; j < bundle.extraTargets.length; j++) {
            const et = bundle.extraTargets[j];
            _applyPbrClone(tex, et.mat, slot, et.rx, et.ry, isColor);
        }
    };

    const loadSlot = (url, slot, isColor) => new Promise(resolve => {
        let finished = false;
        const done = () => {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            if (typeof onProgress === 'function') onProgress();
            resolve();
        };
        const timer = setTimeout(done, 4000);
        loader.load(
            url,
            tex => {
                if (!finished) applySlot(slot, prepTex(tex, isColor));
                done();
            },
            undefined,
            done
        );
    });

    const base = 'textures/' + name + '_' + QUALITY.pbr;
    const jobs = [
        loadSlot(base + '_color.jpg', 'map', true),
        loadSlot(base + '_rough.jpg', 'roughnessMap', false)
    ];
    if (QUALITY.normalMaps) {
        jobs.push(loadSlot(base + '_normal.jpg', 'normalMap', false));
    }
    return Promise.all(jobs).then(() => bundle);
}

// --- applyTextures.js ---
function applyTextures() {
    const maxAniso = Math.min(isMobile ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
    const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const rnd = (a, b) => a + Math.random() * (b - a);
    function grain(g, w, h, amp) {
        const img = g.getImageData(0, 0, w, h), d = img.data;
        for (let i = 0; i < d.length; i += 4) {
            const n = (Math.random() - 0.5) * amp;
            d[i] += n; d[i + 1] += n; d[i + 2] += n;
        }
        g.putImageData(img, 0, 0);
    }
    function blotches(g, count, a) {
        for (let i = 0; i < count; i++) {
            const x = rnd(80, 430), y = rnd(80, 430), r = rnd(30, 70);
            const gr = g.createRadialGradient(x, y, 1, x, y, r);
            const dark = Math.random() < 0.7;
            gr.addColorStop(0, dark ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + (a * 0.7) + ')');
            gr.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
        }
    }

    function brickTexture() {
        const c = mkCanvas(512, 512), g = c.getContext('2d');
        g.fillStyle = '#8a8580'; g.fillRect(0, 0, 512, 512);
        for (let r = 0; r < 8; r++) {
            const off = (r % 2) * 64;
            for (let b = -1; b < 5; b++) {
                const x = b * 128 + off + 2, y = r * 64 + 2, v = rnd(205, 255);
                g.fillStyle = 'rgb(' + (v | 0) + ',' + ((v * 0.9) | 0) + ',' + ((v * 0.85) | 0) + ')';
                g.fillRect(x, y, 124, 60);
                g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, y, 124, 3);
                g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, y + 57, 124, 3);
            }
        }
        blotches(g, 8, 0.22);
        grain(g, 512, 512, 30);
        return new THREE.CanvasTexture(c);
    }

    function concreteTexture() {
        const c = mkCanvas(512, 512), g = c.getContext('2d');
        g.fillStyle = 'rgb(225,225,225)'; g.fillRect(0, 0, 512, 512);
        blotches(g, 14, 0.12);
        grain(g, 512, 512, 28);
        g.fillStyle = 'rgba(30,30,30,0.45)';
        for (let i = 0; i < 120; i++) g.fillRect(rnd(0, 510), rnd(0, 510), rnd(1, 3), rnd(1, 3));
        g.strokeStyle = 'rgba(40,40,40,0.4)'; g.lineWidth = 1.2;
        for (let k = 0; k < 3; k++) {
            g.beginPath();
            let x = rnd(60, 450), y = rnd(60, 450);
            g.moveTo(x, y);
            for (let i = 0; i < 8; i++) { x += rnd(-30, 30); y += rnd(10, 35); g.lineTo(Math.min(470, Math.max(40, x)), Math.min(470, y)); }
            g.stroke();
        }
        g.strokeStyle = 'rgba(30,30,30,0.75)'; g.lineWidth = 6; g.strokeRect(0, 0, 512, 512);
        return new THREE.CanvasTexture(c);
    }

    function woodTexture() {
        const W = 256, H = 512, c = mkCanvas(W, H), g = c.getContext('2d');
        const pw = W / 5;
        for (let i = 0; i < 5; i++) {
            const v = rnd(222, 250);
            g.fillStyle = 'rgb(' + (v | 0) + ',' + ((v * 0.96) | 0) + ',' + ((v * 0.9) | 0) + ')';
            g.fillRect(i * pw, 0, pw, H);
            for (let k = 0; k < 22; k++) {
                const x0 = i * pw + rnd(2, pw - 2), amp = rnd(0.5, 2.5), ph = rnd(0, 6);
                g.strokeStyle = 'rgba(90,60,30,' + rnd(0.1, 0.32) + ')';
                g.lineWidth = rnd(0.5, 1.4);
                g.beginPath();
                for (let y = 0; y <= H; y += 16) {
                    const x = x0 + Math.sin(y * 0.02 + ph) * amp;
                    if (y === 0) g.moveTo(x, y); else g.lineTo(x, y);
                }
                g.stroke();
            }
        }
        for (let k = 0; k < 3; k++) {
            const x = rnd(30, W - 30), y = rnd(60, H - 60);
            const gr = g.createRadialGradient(x, y, 1, x, y, 14);
            gr.addColorStop(0, 'rgba(60,35,15,0.7)'); gr.addColorStop(1, 'rgba(60,35,15,0)');
            g.fillStyle = gr; g.fillRect(x - 14, y - 14, 28, 28);
        }
        g.fillStyle = 'rgba(20,10,5,0.9)';
        for (let i = 1; i < 5; i++) g.fillRect(i * pw - 1.5, 0, 3, H);
        [90, 410].forEach(y => {
            g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, y, W, 30);
            g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, y, W, 2); g.fillRect(0, y + 29, W, 2);
        });
        grain(g, W, H, 20);
        return new THREE.CanvasTexture(c);
    }

    const prep = (t, rx, ry) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rx, ry);
        t.anisotropy = maxAniso;
        return t;
    };
    brickTex = prep(markSRGB(brickTexture()), 38, 4);
    concreteTex = prep(markSRGB(concreteTexture()), 4, 38);
    woodTex = markSRGB(woodTexture()); woodTex.anisotropy = maxAniso;

    const wallMats = [rightWallMesh.material];
    const setMap = (mat, tex) => { mat.map = tex; mat.needsUpdate = true; };
    setMap(rightWallMesh.material, brickTex);
    setMap(frontDoorMesh.material, woodTex);
    setMap(backDoorMesh.material, woodTex);
    scene.traverse(o => {
        if (!o.isMesh || o.geometry.type !== 'PlaneGeometry') return;
        const gp = o.geometry.parameters;
        if (gp.width === 4 && gp.height === 38) setMap(o.material, concreteTex);
        else if (gp.width === 38 && gp.height === 4 && o !== rightWallMesh) {
            setMap(o.material, brickTex);
            wallMats.push(o.material);
        }
    });
    pbrWallMats = wallMats;

    // Fallback дайын болған соң PBR және декор текстураларын фондық түрде жүктеу
    ensureQualityTextures();
}

let _texturesReadyPromise = null;
let _texTotalCount = 0;
let _texLoadedCount = 0;
let _texProgressListeners = [];

function _notifyTexProgress() {
    for (let i = 0; i < _texProgressListeners.length; i++) {
        try { _texProgressListeners[i](_texLoadedCount, _texTotalCount); } catch (e) {}
    }
}

function ensureQualityTextures(onProgress) {
    if (typeof onProgress === 'function') {
        _texProgressListeners.push(onProgress);
    }

    if (!QUALITY.pbr || !renderer) {
        if (typeof onProgress === 'function') {
            try { onProgress(1, 1); } catch (e) {}
            _texProgressListeners = _texProgressListeners.filter(fn => fn !== onProgress);
        }
        return Promise.resolve();
    }

    const maxAniso = Math.min(isMobile ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
    const needPbr = _loadedPbrTier !== QUALITY.pbr;
    const needProps = !_propTexturesLoaded;

    if (!needPbr && !needProps) {
        if (typeof onProgress === 'function') {
            try {
                onProgress(_texTotalCount > 0 ? _texLoadedCount : 1, _texTotalCount > 0 ? _texTotalCount : 1);
            } catch (e) {}
        }
        const existing = _texturesReadyPromise || Promise.resolve();
        if (typeof onProgress === 'function') {
            return existing.then(() => {
                _texProgressListeners = _texProgressListeners.filter(fn => fn !== onProgress);
            });
        }
        return existing;
    }

    const tasks = [];
    const tickProgress = () => {
        _texLoadedCount++;
        _notifyTexProgress();
    };

    if (needPbr) {
        _loadedPbrTier = QUALITY.pbr;
        const pbrSlots = QUALITY.normalMaps ? 3 : 2;
        _texTotalCount += pbrSlots;
        tasks.push(loadPBR(PBR_NAMES[0], 38, 4, pbrWallMats, maxAniso, tickProgress));
        if (floorMesh) {
            _texTotalCount += pbrSlots;
            tasks.push(loadPBR(PBR_NAMES[1], 4, 38, [floorMesh.material], maxAniso, tickProgress));
        }
        if (frontDoorMesh && backDoorMesh) {
            _texTotalCount += pbrSlots;
            tasks.push(loadPBR(PBR_NAMES[2], 1, 1, [frontDoorMesh.material, backDoorMesh.material], maxAniso, tickProgress));
        }
    }

    if (needProps) {
        _propTexturesLoaded = true;
        const loader = new THREE.TextureLoader();
        const propFiles = {
            elec_box: 'elec_box_color.jpg',
            extinguisher: 'extinguisher_color.jpg',
            frame_wood: 'frame_wood_color.jpg',
            galvanized_metal: 'galvanized_metal_color.jpg',
            lamp_glass: 'lamp_glass_color.jpg',
            lamp_metal: 'lamp_metal_color.jpg',
            plant_leaf: 'plant_leaf_color.jpg',
            plant_pot: 'plant_pot_color.jpg'
        };
        Object.keys(propFiles).forEach(key => {
            const entries = PROP_TEX_MATS[key];
            if (!entries || !entries.length) return;
            _texTotalCount++;
            tasks.push(new Promise(resolve => {
                let finished = false;
                const done = () => {
                    if (finished) return;
                    finished = true;
                    clearTimeout(timer);
                    tickProgress();
                    resolve();
                };
                const timer = setTimeout(done, 4000);
                loader.load('textures/' + propFiles[key], baseTex => {
                    if (!finished) {
                        markSRGB(baseTex);
                        baseTex.wrapS = baseTex.wrapT = THREE.RepeatWrapping;
                        baseTex.anisotropy = maxAniso;
                        const byRepeat = Object.create(null);
                        for (let i = 0; i < entries.length; i++) {
                            const e = entries[i];
                            if (!e || !e.mat) continue;
                            const rx = e.rx || 1, ry = e.ry || 1;
                            const rKey = rx + 'x' + ry;
                            let tex = byRepeat[rKey];
                            if (!tex) {
                                tex = (i === 0 || Object.keys(byRepeat).length === 0) ? baseTex : baseTex.clone();
                                tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
                                tex.repeat.set(rx, ry);
                                tex.anisotropy = maxAniso;
                                markSRGB(tex);
                                tex.needsUpdate = true;
                                byRepeat[rKey] = tex;
                            }
                            e.mat.map = tex;
                            if (e.emissiveMap) e.mat.emissiveMap = tex;
                            if (e.color !== undefined) e.mat.color.setHex(e.color);
                            e.mat.needsUpdate = true;
                        }
                    }
                    done();
                }, undefined, done);
            }));
        });
    }

    _notifyTexProgress();
    const batchPromise = tasks.length ? Promise.all(tasks).then(() => {
        _texProgressListeners = [];
    }) : Promise.resolve();
    _texturesReadyPromise = batchPromise;
    return _texturesReadyPromise;
}

// --- setupPostProcessing.js ---
function setupPostProcessing() {
    if (!THREE.EffectComposer || !THREE.RenderPass || !THREE.ShaderPass || !THREE.CopyShader || !THREE.VignetteShader || !THREE.FilmPass || !THREE.FilmShader) {
        console.warn('Post-processing модульдері жүктелмеді');
        return;
    }

    try {
        let target = undefined;
        if (!isMobile && QUALITY.level === 'high' && renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget) {
            target = new THREE.WebGLMultisampleRenderTarget(
                Math.max(1, Math.floor(window.innerWidth * perfPixelRatio)),
                Math.max(1, Math.floor(window.innerHeight * perfPixelRatio))
            );
        }
        composer = new THREE.EffectComposer(renderer, target);
        if (composer.setPixelRatio) composer.setPixelRatio(renderer.getPixelRatio());

        composer.addPass(new THREE.RenderPass(scene, camera));

        if (THREE.UnrealBloomPass && THREE.LuminosityHighPassShader) {
            const bloomScale = isMobile ? 0.35 : 0.5;
            const bw = Math.max(1, Math.floor(window.innerWidth * perfPixelRatio * bloomScale));
            const bh = Math.max(1, Math.floor(window.innerHeight * perfPixelRatio * bloomScale));
            bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(bw, bh), 0.35, 0.6, 0.85);
            bloomPass.enabled = !!QUALITY.bloom;
            composer.addPass(bloomPass);
        } else {
            bloomPass = null;
        }

        vignettePass = new THREE.ShaderPass(THREE.VignetteShader);
        vignettePass.uniforms['offset'].value = 1.0;
        vignettePass.uniforms['darkness'].value = 1.4;
        composer.addPass(vignettePass);

        // Көрініс екі рет гамма түзетілмейді: composer мақсаттары линейлік, sRGB тек gammaPass-та (не тікелей renderer-де) орындалады
        gammaPass = new THREE.ShaderPass(THREE.GammaCorrectionShader || GAMMA_FALLBACK_SHADER);
        composer.addPass(gammaPass);

        filmPass = new THREE.FilmPass(0.35, 0.05, 648, false);
        filmPass.renderToScreen = true;
        composer.addPass(filmPass);
        // Composer ішінде RenderPass toneMapping қолданбайтындықтан, байпас кезінде де түс/жарықтық бірдей болуы үшін теңестіру
        renderer.toneMapping = THREE.NoToneMapping;
        perfApplyPostQuality();
    } catch (e) {
        console.warn('Post-processing модульдері жүктелмеді', e);
        composer = null;
        bloomPass = null;
        vignettePass = null;
        gammaPass = null;
        filmPass = null;
    }
}

// --- setupShadows.js ---
function setupShadows() {
    const shadowBias = -0.0005;
    const shadowNormalBias = 0.02;

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = QUALITY.level === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

    const fShadow = isMobile ? 512 : 1024;
    const cShadow = isMobile ? 256 : 512;

    flashlight.castShadow = true;
    flashlight.shadow.mapSize.set(fShadow, fShadow);
    flashlight.shadow.camera.near = 0.1;
    flashlight.shadow.camera.far = 22;
    flashlight.shadow.bias = shadowBias;
    flashlight.shadow.normalBias = shadowNormalBias;

    ceilingLights.forEach(l => {
        l.castShadow = true;
        l.shadow.mapSize.set(cShadow, cShadow);
        l.shadow.camera.near = 0.2;
        l.shadow.camera.far = 9;
        l.shadow.bias = shadowBias;
        l.shadow.normalBias = shadowNormalBias;
        l.shadow.autoUpdate = false;
        l.shadow.needsUpdate = true;
    });

    const skip = new Set(lampMeshes);
    const size = new THREE.Vector3();
    scene.traverse(o => {
        if (!o.isMesh || skip.has(o) || !o.material || !o.material.isMeshStandardMaterial) return;
        o.receiveShadow = !(o.userData && o.userData.noReceiveShadow);
        if (o.userData && o.userData.noShadowCast) return;
        const t = o.geometry.type;
        if (t === 'PlaneGeometry' || t === 'CircleGeometry' || t === 'TubeGeometry') return;
        const pos = o.geometry.attributes && o.geometry.attributes.position;
        if (pos && pos.array) {
            let hasInvalid = false;
            for (let i = 0; i < pos.array.length; i++) {
                if (!Number.isFinite(pos.array[i])) {
                    hasInvalid = true;
                    break;
                }
            }
            if (hasInvalid) return;
        }
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (!o.geometry.boundingBox) return;
        o.geometry.boundingBox.getSize(size);
        if (!Number.isFinite(size.x) || !Number.isFinite(size.y) || !Number.isFinite(size.z)) return;
        if (Math.max(size.x, size.y, size.z) < 0.07) return;
        o.castShadow = true;
    });
    perfApplyShadowQuality();
}

// --- updateStaticShadows.js ---
function updateStaticShadows() {
    ceilingLights.forEach(l => { l.shadow.needsUpdate = true; });
    if (renderer && renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
}
