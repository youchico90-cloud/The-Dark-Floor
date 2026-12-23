// --- disposeObject3D.js ---
function disposeObject3D(root) {
    if (!root) return;
    const geos = new Set();
    const mats = new Set();
    const texs = new Set();
    root.traverse(obj => {
        if (obj.isLight && typeof obj.dispose === 'function') {
            obj.dispose();
        }
        if (obj.geometry && !geos.has(obj.geometry)) {
            geos.add(obj.geometry);
            obj.geometry.dispose();
        }
        if (obj.material) {
            const list = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (let i = 0; i < list.length; i++) {
                const m = list[i];
                if (!m || mats.has(m)) continue;
                mats.add(m);
                ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap'].forEach(function (k) {
                    const tex = m[k];
                    if (tex && !(tex.userData && tex.userData.shared) && !texs.has(tex)) {
                        texs.add(tex);
                        tex.dispose();
                    }
                });
                m.dispose();
            }
        }
    });
}

// --- stopPreviewLoop.js ---
function stopPreviewLoop() {
    if (previewRafId !== null) {
        cancelAnimationFrame(previewRafId);
        previewRafId = null;
    }
    previewLastTime = 0;
}

// --- startPreviewLoop.js ---
function startPreviewLoop() {
    if (previewRafId !== null || !previewRenderer || !previewMesh) return;
    previewLastTime = 0;
    previewRafId = requestAnimationFrame(previewAnimate);
}

// --- handlePreviewResize.js ---
function handlePreviewResize() {
    if (!previewRenderer || !previewCamera) return;
    const wrap = document.getElementById('char-preview-wrap');
    const w = (wrap && wrap.clientWidth) ? wrap.clientWidth : 240;
    const h = (wrap && wrap.clientHeight) ? wrap.clientHeight : 280;
    if (w <= 0 || h <= 0) return;

    previewCamera.aspect = w / h;
    previewCamera.updateProjectionMatrix();
    previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    previewRenderer.setSize(w, h, false);
}

// --- bindPreviewResize.js ---
function bindPreviewResize(bind) {
    if (bind && !previewResizeBound) {
        window.addEventListener('resize', handlePreviewResize);
        previewResizeBound = true;
    } else if (!bind && previewResizeBound) {
        window.removeEventListener('resize', handlePreviewResize);
        previewResizeBound = false;
    }
}

// --- initPreviewRenderer.js ---
function initPreviewRenderer() {
    if (previewRenderer) return true;
    const canvas = document.getElementById('char-preview-canvas');
    if (!canvas || typeof THREE === 'undefined') return false;

    const wrap = document.getElementById('char-preview-wrap');
    const w = (wrap && wrap.clientWidth) ? wrap.clientWidth : 240;
    const h = (wrap && wrap.clientHeight) ? wrap.clientHeight : 280;

    try {
        previewRenderer = new THREE.WebGLRenderer({
            canvas: canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'low-power'
        });
        previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        previewRenderer.setSize(w, h, false);
        previewRenderer.outputEncoding = THREE.sRGBEncoding;

        previewScene = new THREE.Scene();

        previewCamera = new THREE.PerspectiveCamera(36, w / h, 0.1, 20);
        previewCamera.position.set(0, 0.98, 3.35);
        previewCamera.lookAt(0, 0.88, 0);

        const hemi = new THREE.HemisphereLight(0xd0dff2, 0x211b18, 0.95);
        previewScene.add(hemi);

        const keyLight = new THREE.DirectionalLight(0xfff0d8, 1.45);
        keyLight.position.set(2.4, 3.2, 3.0);
        previewScene.add(keyLight);

        const fillLight = new THREE.DirectionalLight(0x7c9ec4, 0.55);
        fillLight.position.set(-2.5, 1.6, 2.2);
        previewScene.add(fillLight);

        const rimLight = new THREE.DirectionalLight(0xc82e28, 0.65);
        rimLight.position.set(-2.0, 2.1, -2.5);
        previewScene.add(rimLight);

        // Жіңішке қара көлеңке табаны (дәліз еденіне үйлеседі)
        const shadowMat = new THREE.MeshBasicMaterial({
            color: 0x030304,
            transparent: true,
            opacity: 0.58,
            depthWrite: false
        });
        const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.52, 36), shadowMat);
        shadowDisc.rotation.x = -Math.PI / 2;
        shadowDisc.position.set(0, 0.002, 0);
        shadowDisc.userData.isPedestal = true;
        previewScene.add(shadowDisc);

        const ringMat = new THREE.MeshBasicMaterial({
            color: 0x8f2222,
            transparent: true,
            opacity: 0.36,
            depthWrite: false
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.49, 40), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(0, 0.004, 0);
        ring.userData.isPedestal = true;
        previewScene.add(ring);

        // Кейіпкерді тышқанмен / саусақпен айналдыру
        let dragging = false;
        let lastX = 0;
        canvas.style.cursor = 'grab';
        canvas.onpointerdown = function (e) {
            dragging = true;
            lastX = e.clientX;
            window._previewDragActive = true;
            window._previewDragPauseUntil = performance.now() + 2600;
            canvas.style.cursor = 'grabbing';
            try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        };
        canvas.onpointermove = function (e) {
            if (!dragging || !previewMesh) return;
            const dx = e.clientX - lastX;
            lastX = e.clientX;
            previewMesh.rotation.y += dx * 0.011;
            window._previewDragPauseUntil = performance.now() + 2600;
        };
        function endDrag() {
            dragging = false;
            window._previewDragActive = false;
            canvas.style.cursor = 'grab';
        }
        canvas.onpointerup = endDrag;
        canvas.onpointercancel = endDrag;

        return true;
    } catch (e) {
        previewRenderer = null;
        return false;
    }
}

// --- renderPreviewCharacter.js ---
function renderPreviewCharacter() {
    const ch = CHARACTERS[charPreviewIndex];
    if (!ch) return;

    updateCharacterModalUI(ch);
    const emptyEl = document.getElementById('char-empty-label');

    if (previewMesh && previewScene) {
        previewScene.remove(previewMesh);
        disposeObject3D(previewMesh);
        previewMesh = null;
    }

    const built = typeof ch.build === 'function' ? ch.build({ lowDetail: false }) : null;
    if (!built) {
        if (emptyEl) emptyEl.style.display = 'flex';
        cleanupPreviewRenderer();
        return;
    }

    if (emptyEl) emptyEl.style.display = 'none';
    if (!initPreviewRenderer() || !previewScene) {
        disposeObject3D(built);
        stopPreviewLoop();
        return;
    }

    previewMesh = built;
    previewScene.add(previewMesh);

    // 1 рет 3D портрет кадрын түсіріп, сол жақ карточкаға салу
    if (ch.id === 'guard' && !window._guardPortraitDataUrl) {
        try {
            const pCanvas = document.getElementById('char-preview-canvas');
            const prevFov = previewCamera.fov;
            previewCamera.fov = 30;
            previewCamera.position.set(0.14, 1.54, 0.88);
            previewCamera.lookAt(0, 1.49, 0);
            previewCamera.updateProjectionMatrix();
            previewMesh.rotation.y = -0.16;
            previewRenderer.render(previewScene, previewCamera);
            if (pCanvas) {
                window._guardPortraitDataUrl = pCanvas.toDataURL('image/png');
            }
            previewCamera.fov = prevFov;
            previewCamera.position.set(0, 0.98, 3.35);
            previewCamera.lookAt(0, 0.88, 0);
            previewCamera.updateProjectionMatrix();
            if (typeof renderCharacterGrid === 'function') renderCharacterGrid();
        } catch (e) {
            previewCamera.position.set(0, 0.98, 3.35);
            previewCamera.lookAt(0, 0.88, 0);
        }
    }

    previewMesh.rotation.y = -0.22;
    previewRenderer.render(previewScene, previewCamera);
    startPreviewLoop();
}

// --- previewAnimate.js ---
function previewAnimate(now) {
    if (!previewRenderer || !previewScene || !previewCamera || !previewMesh) {
        previewRafId = null;
        return;
    }
    previewRafId = requestAnimationFrame(previewAnimate);
    if (document.hidden) {
        previewLastTime = now;
        return;
    }

    const dt = previewLastTime ? Math.min((now - previewLastTime) / 1000, 0.1) : 0.016;
    previewLastTime = now;

    if (!window._previewDragActive && performance.now() > (window._previewDragPauseUntil || 0)) {
        previewMesh.rotation.y += dt * 0.32;
    }
    previewRenderer.render(previewScene, previewCamera);
}

// --- cleanupPreviewRenderer.js ---
function cleanupPreviewRenderer() {
    stopPreviewLoop();

    if (previewMesh && previewScene) {
        previewScene.remove(previewMesh);
        disposeObject3D(previewMesh);
        previewMesh = null;
    }
    if (previewScene) {
        disposeObject3D(previewScene);
        previewScene = null;
    }
    previewCamera = null;

    if (previewRenderer) {
        try { previewRenderer.dispose(); } catch (e) {}
        try { previewRenderer.forceContextLoss(); } catch (e) {}
        previewRenderer = null;
    }

    // WebGL контекстін толық босату үшін canvas элементін жаңасымен алмастыру
    const oldCanvas = document.getElementById('char-preview-canvas');
    if (oldCanvas && oldCanvas.parentNode) {
        const freshCanvas = document.createElement('canvas');
        freshCanvas.id = 'char-preview-canvas';
        oldCanvas.parentNode.replaceChild(freshCanvas, oldCanvas);
    }
}
