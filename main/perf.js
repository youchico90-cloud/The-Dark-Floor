// --- perfFlashMode.js ---
function perfFlashMode() {
    return userFlashShadow !== 'auto' ? userFlashShadow : (perfFlashShadowOverride || QUALITY.flashShadow);
}

// --- perfEl.js ---
function perfEl(id) {
    return Object.prototype.hasOwnProperty.call(_perfElCache, id)
        ? _perfElCache[id]
        : (_perfElCache[id] = document.getElementById(id));
}

// --- perfDebugTick.js ---
function perfDebugTick(delta) {
    if (!DEBUG_PERF) { if (_perfDbgEl) _perfDbgEl.style.display = 'none'; return; }
    if (!_perfDbgEl) {
        _perfDbgEl = document.createElement('div');
        _perfDbgEl.style.cssText = 'position:fixed;top:0;left:0;z-index:9999;font:12px monospace;color:#0f0;background:rgba(0,0,0,.6);padding:4px 6px;pointer-events:none';
        document.body.appendChild(_perfDbgEl);
        document.addEventListener('keydown', (e) => {
            if (e.code === 'F2') {
                _perfDbgShown = !_perfDbgShown;
                _perfDbgEl.style.display = _perfDbgShown ? 'block' : 'none';
            }
        });
    }
    _perfDbgEl.style.display = _perfDbgShown ? 'block' : 'none';
    _perfDbgAcc += Math.min(delta, 0.5);
    _perfDbgFrames++;
    if (_perfDbgAcc >= 0.5) {
        const ms = (_perfDbgAcc / _perfDbgFrames) * 1000;
        const fps = _perfDbgFrames / _perfDbgAcc;
        const info = renderer.info.render;
        _perfDbgEl.textContent = `FPS:${fps.toFixed(0)} ${ms.toFixed(1)}ms | calls:${info.calls} tris:${info.triangles} | DPR:${perfPixelRatio.toFixed(2)} (${QUALITY.level})`;
        _perfDbgAcc = 0;
        _perfDbgFrames = 0;
    }
}

// --- perfSetFilm.js ---
function perfSetFilm(on) {
    if (!filmPass) return;
    const last = gammaPass || vignettePass;
    if (on) {
        filmPass.enabled = true;
        filmPass.renderToScreen = true;
        if (last) last.renderToScreen = false;
    } else {
        filmPass.enabled = false;
        filmPass.renderToScreen = false;
        if (last) last.renderToScreen = true;
    }
}

// --- shouldUseComposer.js ---
function shouldUseComposer() {
    if (!composer) return false;
    const bloomOn = !!(bloomPass && bloomPass.enabled);
    const filmOn = !!(filmPass && filmPass.enabled);
    return bloomOn || filmOn;
}

// --- perfApplyPostQuality.js ---
function perfApplyPostQuality() {
    if (!QUALITY.film && filmPass) {
        filmPass.enabled = false;
        filmPass.renderToScreen = false;
        const lastPass = gammaPass || vignettePass;
        if (lastPass) lastPass.renderToScreen = true;
        if (gammaPass && vignettePass) vignettePass.renderToScreen = false;
    }
}

// --- perfApplyShadowQuality.js ---
function perfApplyShadowQuality() {
    const fShadow = QUALITY.level === 'high' ? (isMobile ? 512 : 1024) : (QUALITY.level === 'medium' ? 512 : 256);
    const cShadow = QUALITY.level === 'high' ? (isMobile ? 256 : 512) : (QUALITY.level === 'medium' ? 256 : 128);

    if (flashlight && flashlight.shadow) {
        if (flashlight.shadow.mapSize.x !== fShadow || flashlight.shadow.mapSize.y !== fShadow) {
            flashlight.shadow.mapSize.set(fShadow, fShadow);
            if (flashlight.shadow.map) {
                flashlight.shadow.map.dispose();
                flashlight.shadow.map = null;
            }
        }
    }

    let anyShadow = false;
    for (let i = 0; i < ceilingLights.length; i++) {
        const l = ceilingLights[i];
        l.castShadow = QUALITY.lampShadows.includes(i);
        if (l.castShadow) anyShadow = true;
        if (l.shadow) {
            if (l.shadow.mapSize.x !== cShadow || l.shadow.mapSize.y !== cShadow) {
                l.shadow.mapSize.set(cShadow, cShadow);
                if (l.shadow.map) {
                    l.shadow.map.dispose();
                    l.shadow.map = null;
                }
            }
            l.shadow.needsUpdate = true;
        }
    }

    const flashMode = perfFlashMode();
    if (flashMode === 'off') {
        flashlight.castShadow = false;
        if (renderer && renderer.shadowMap) {
            renderer.shadowMap.autoUpdate = false;
            renderer.shadowMap.needsUpdate = true;
        }
    } else if (flashMode === 'half') {
        flashlight.castShadow = true;
        anyShadow = true;
        if (renderer && renderer.shadowMap) {
            renderer.shadowMap.autoUpdate = false;
            renderer.shadowMap.needsUpdate = true;
        }
    } else {
        flashlight.castShadow = true;
        anyShadow = true;
        if (renderer && renderer.shadowMap) {
            renderer.shadowMap.autoUpdate = true;
        }
    }

    if (renderer && renderer.shadowMap) {
        const wantType = QUALITY.level === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
        const typeChanged = renderer.shadowMap.type !== wantType;
        const enabledChanged = renderer.shadowMap.enabled !== anyShadow;
        renderer.shadowMap.enabled = anyShadow;
        renderer.shadowMap.type = wantType;
        renderer.shadowMap.needsUpdate = true;

        if ((typeChanged || enabledChanged) && scene) {
            const seen = new Set();
            scene.traverse(o => {
                if (!o.isMesh || !o.material) return;
                const mats = Array.isArray(o.material) ? o.material : [o.material];
                for (let k = 0; k < mats.length; k++) {
                    if (mats[k] && !seen.has(mats[k])) {
                        seen.add(mats[k]);
                        mats[k].needsUpdate = true;
                    }
                }
            });
        }
    }

    if (playerBody) {
        if (playerBody.userData.builtLowDetail !== (QUALITY.level === 'low')) {
            syncInGamePlayerBody();
        } else {
            const allowBodyShadow = (QUALITY.level === 'high' || QUALITY.level === 'medium');
            playerBody.traverse(obj => {
                if (obj.isMesh) {
                    obj.receiveShadow = allowBodyShadow;
                    obj.castShadow = false;
                }
            });
        }
    }
}

// --- perfFlashShadowTick.js ---
function perfFlashShadowTick() {
    const flashMode = perfFlashMode();
    if (flashMode === 'half' && renderer && renderer.shadowMap) {
        perfFlashFrame++;
        if (perfFlashFrame % 2 === 0) renderer.shadowMap.needsUpdate = true;
    }
}

// --- perfAdaptResolution.js ---
function perfAdaptResolution(delta) {
    if (!perfAutoRes) return;
    if (!gameStarted || inMenu || document.hidden) return;
    if (delta > 0.25) return;
    _perfWinTime += delta;
    _perfWinFrames++;
    if (_perfWinTime < 1.8) return;

    const avgFps = _perfWinFrames / _perfWinTime;
    _perfWinTime = 0;
    _perfWinFrames = 0;

    const now = performance.now();
    if (now - _perfLastAdapt < 3500) return;

    const step = Math.max(0.05, Math.min(0.10, perfPixelRatioCap * 0.08));
    const minRatio = Math.min(0.6, perfPixelRatioCap);

    if (avgFps < 45) {
        const next = Math.max(minRatio, Math.round((perfPixelRatio - step) * 100) / 100);
        _perfLastAdapt = now;
        if (next < perfPixelRatio - 0.005) {
            perfPixelRatio = next;
            applyRendererResolution();
        } else {
            // pixelRatio 0.6 шегіне жеткенде эффекттерді кезекпен өшіру
            perfDowngradeNextEffect();
        }
    } else if (avgFps > 55 && perfPixelRatio < perfPixelRatioCap - 0.005) {
        const next = Math.min(perfPixelRatioCap, Math.round((perfPixelRatio + step) * 100) / 100);
        if (next > perfPixelRatio + 0.005) {
            perfPixelRatio = next;
            _perfLastAdapt = now;
            applyRendererResolution();
        }
    }
}

// --- perfDowngradeNextEffect.js ---
// FPS төмендегенде эффекттерді бір-бірден өшіру
function perfDowngradeNextEffect() {
    while (_perfEffectLevel < 7) {
        _perfEffectLevel++;
        if (_perfEffectLevel === 1) {
            if (bloomPass && bloomPass.enabled) { bloomPass.enabled = false; return; }
        } else if (_perfEffectLevel === 2) {
            if (perfBeamEnabled && flashlightBeam) { perfBeamEnabled = false; flashlightBeam.visible = false; return; }
        } else if (_perfEffectLevel === 3) {
            if (perfGlowEnabled && lampGlowSprites.length) {
                perfGlowEnabled = false;
                for (let i = 0; i < lampGlowSprites.length; i++) lampGlowSprites[i].visible = false;
                return;
            }
        } else if (_perfEffectLevel === 4) {
            if (decorGroup && decorGroup.visible) { setDecorVisible(false); return; }
        } else if (_perfEffectLevel === 5) {
            let applied = false;
            for (let i = 0; i < pbrNormalEntries.length; i++) {
                const e = pbrNormalEntries[i];
                if (e.mat && e.mat.normalMap) {
                    e.mat.normalMap = null;
                    e.mat.needsUpdate = true;
                    applied = true;
                }
            }
            if (applied) return;
        } else if (_perfEffectLevel === 6) {
            if (userFlashShadow === 'auto' && perfFlashMode() === 'every') {
                perfFlashShadowOverride = 'half';
                perfApplyShadowQuality();
                return;
            }
        } else if (_perfEffectLevel === 7) {
            if (userFlashShadow === 'auto' && perfFlashMode() === 'half') {
                perfFlashShadowOverride = 'off';
                perfApplyShadowQuality();
                return;
            }
        }
    }
}

// --- perfResetEffects.js ---
// Жаңа ойын не мәзір кезінде эффекттерді QUALITY күйіне қайтару
function perfResetEffects() {
    _perfEffectLevel = 0;
    if (bloomPass) bloomPass.enabled = !!QUALITY.bloom && userFx.bloom;
    perfBeamEnabled = !!QUALITY.beam && userFx.beam;
    if (flashlightBeam) {
        flashlightBeam.visible = perfBeamEnabled && flashlightOn && (typeof NA === 'undefined' || !NA.blackoutOn);
    }
    perfGlowEnabled = !!QUALITY.glow && userFx.glow;
    for (let i = 0; i < lampGlowSprites.length; i++) {
        lampGlowSprites[i].visible = perfGlowEnabled;
    }
    setDecorVisible(!!(QUALITY.fakeAO || QUALITY.decals > 0) && userFx.decor);
    perfSetFilm(!!QUALITY.film && userFx.film);
    if (QUALITY.normalMaps) {
        for (let i = 0; i < pbrNormalEntries.length; i++) {
            const e = pbrNormalEntries[i];
            if (e.mat && e.normalMap && e.mat.normalMap !== e.normalMap) {
                e.mat.normalMap = e.normalMap;
                e.mat.needsUpdate = true;
            }
        }
    } else {
        for (let i = 0; i < pbrNormalEntries.length; i++) {
            const e = pbrNormalEntries[i];
            if (e.mat && e.mat.normalMap) {
                e.mat.normalMap = null;
                e.mat.needsUpdate = true;
            }
        }
    }
    perfFlashShadowOverride = null;
    perfApplyShadowQuality();
}

// --- applyRendererResolution.js ---
function applyRendererResolution(force) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!force && w === _lastResizeW && h === _lastResizeH && Math.abs(perfPixelRatio - _lastResizeDpr) < 0.001) return;
    _lastResizeW = w;
    _lastResizeH = h;
    _lastResizeDpr = perfPixelRatio;

    renderer.setPixelRatio(perfPixelRatio);
    renderer.setSize(w, h);
    if (composer) {
        if (composer.setPixelRatio) {
            composer.setPixelRatio(perfPixelRatio);
        } else {
            composer.setSize(w, h);
        }
        if (bloomPass) {
            const bloomScale = isMobile ? 0.35 : 0.5;
            bloomPass.setSize(
                Math.max(1, Math.floor(w * perfPixelRatio * bloomScale)),
                Math.max(1, Math.floor(h * perfPixelRatio * bloomScale))
            );
        }
    }
}

// --- onWindowResize.js ---
function onWindowResize(force) {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    applyRendererResolution(force === true);
    if (mainRafId === null && !document.hidden) renderSceneOnce();
}
