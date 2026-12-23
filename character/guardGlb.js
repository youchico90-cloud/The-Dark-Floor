// ================= HL1 .GLB КҮЗЕТШІ МОДЕЛІ =================
const GUARD_GLB_URL = 'models/guard_hl1.glb';
const SHOW_GUARD_BACK_PLATE = true;
const SHOW_GUARD_FRONT_PATCH = true;

let _guardGlbTemplate = null;
let _guardGlbPromise = null;
let _guardGlbFailed = false;
let _guardKevlarBumpTex = null;

function _getGuardKevlarBump() {
    if (_guardKevlarBumpTex) return _guardKevlarBumpTex;
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    const d = img.data;
    let seed = 133798;
    function rnd() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4;
            const weave = ((x % 4 < 2) ^ (y % 4 < 2)) ? 14 : -14;
            const v = Math.max(0, Math.min(255, 128 + weave + (rnd() - 0.5) * 34));
            d[idx] = d[idx + 1] = d[idx + 2] = v;
            d[idx + 3] = 255;
        }
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.encoding = THREE.LinearEncoding;
    tex.userData = tex.userData || {};
    tex.userData.shared = true;
    _guardKevlarBumpTex = tex;
    return tex;
}

function _markSharedTextures(mat) {
    if (!mat) return;
    const keys = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'bumpMap'];
    for (let i = 0; i < keys.length; i++) {
        const tex = mat[keys[i]];
        if (tex && tex.isTexture) {
            tex.userData = tex.userData || {};
            tex.userData.shared = true;
        }
    }
}

function preloadGuardGlb() {
    if (_guardGlbTemplate) return Promise.resolve(_guardGlbTemplate);
    if (_guardGlbFailed) return Promise.resolve(null);
    if (_guardGlbPromise) return _guardGlbPromise;

    if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
        _guardGlbFailed = true;
        return Promise.resolve(null);
    }

    _guardGlbPromise = new Promise(function (resolve) {
        const loader = new THREE.GLTFLoader();
        loader.load(
            GUARD_GLB_URL,
            function (gltf) {
                const root = gltf.scene.getObjectByName('GuardCharacter') || gltf.scene;
                root.traverse(function (obj) {
                    if (!obj.isMesh || !obj.material) return;
                    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
                    list.forEach(function (m) {
                        _markSharedTextures(m);
                        if (m.map && m.map.encoding !== THREE.sRGBEncoding) {
                            m.map.encoding = THREE.sRGBEncoding;
                            m.map.needsUpdate = true;
                        }
                    });
                });
                _guardGlbTemplate = root;

                // Ойын не превью ашылып тұрса — бірден жаңа .glb-мен ауыстыру
                try {
                    if (typeof window.syncInGamePlayerBody === 'function') window.syncInGamePlayerBody();
                } catch (e) {}
                try {
                    const modal = document.getElementById('character-modal');
                    if (modal && modal.style.display === 'flex' && typeof renderPreviewCharacter === 'function') {
                        renderPreviewCharacter();
                    }
                } catch (e) {}

                resolve(root);
            },
            undefined,
            function (err) {
                console.warn('guard_hl1.glb жүктелмеді, fallback қолданылады:', err);
                _guardGlbFailed = true;
                resolve(null);
            }
        );
    });
    return _guardGlbPromise;
}

function _measureTorsoPlateBounds(torsoPivot, excludeRoots) {
    torsoPivot.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(torsoPivot.matrixWorld).invert();
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    let minZ = Infinity;
    let maxZ = -Infinity;

    function isExcluded(obj) {
        let cur = obj;
        while (cur && cur !== torsoPivot) {
            if (cur.userData && cur.userData.isGuardAddon) return true;
            if (excludeRoots.indexOf(cur) !== -1) return true;
            cur = cur.parent;
        }
        return false;
    }

    torsoPivot.traverse(function (obj) {
        if (!obj.isMesh || !obj.geometry || !obj.geometry.attributes.position) return;
        if (isExcluded(obj)) return;
        const pos = obj.geometry.attributes.position;
        m.multiplyMatrices(inv, obj.matrixWorld);
        for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(m);
            if (Math.abs(v.x) < 0.085 && v.y > 0.16 && v.y < 0.36) {
                if (v.z < minZ) minZ = v.z;
                if (v.z > maxZ) maxZ = v.z;
            }
        }
    });

    if (!isFinite(minZ) || minZ > -0.05 || minZ < -0.35) minZ = -0.12;
    if (!isFinite(maxZ) || maxZ < 0.05 || maxZ > 0.35) maxZ = 0.13;
    return { minZ, maxZ };
}

function _attachGuardPlates(torsoPivot, parts) {
    if (!torsoPivot || typeof makeGuardPlateTexture !== 'function') return;
    const label = (typeof t === 'function') ? t('char.plate') : 'SECURITY';
    const exclude = [parts.headGroup, parts.collar, parts.armLeftPivot, parts.armRightPivot].filter(Boolean);
    const { minZ, maxZ } = _measureTorsoPlateBounds(torsoPivot, exclude);
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.88, metalness: 0.05 });

    if (SHOW_GUARD_BACK_PLATE) {
        const backTex = makeGuardPlateTexture(label, '#1c2026', '#d8dee8', '#5f6878');
        const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.80, metalness: 0.04 });
        const backPlate = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.056, 0.005),
            [edgeMat, edgeMat, edgeMat, edgeMat, backMat, edgeMat]
        );
        backPlate.position.set(0, 0.30, minZ - 0.005);
        backPlate.rotation.y = Math.PI;
        backPlate.userData.isGuardAddon = true;
        torsoPivot.add(backPlate);
    }

    if (SHOW_GUARD_FRONT_PATCH) {
        const frontTex = makeGuardPlateTexture(label, '#181c22', '#d2d8e2', '#555e6e');
        const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.82, metalness: 0.04 });
        const frontPatch = new THREE.Mesh(
            new THREE.BoxGeometry(0.145, 0.032, 0.005),
            [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, edgeMat]
        );
        frontPatch.position.set(0, 0.255, maxZ + 0.005);
        frontPatch.userData.isGuardAddon = true;
        torsoPivot.add(frontPatch);
    }
}

function buildGuardFromGlb() {
    if (!_guardGlbTemplate) {
        preloadGuardGlb();
        return null;
    }

    const root = _guardGlbTemplate.clone(true);
    const kevlarBump = _getGuardKevlarBump();
    const matCloneMap = new Map();

    // Превью мен ойындағы дене бірін-бірі бүлдірмеу үшін материалдарды бөлек клондаймыз
    root.traverse(function (obj) {
        if (!obj.isMesh || !obj.material) return;
        const isArr = Array.isArray(obj.material);
        const srcList = isArr ? obj.material : [obj.material];
        const outList = srcList.map(function (src) {
            if (!src) return src;
            if (matCloneMap.has(src)) return matCloneMap.get(src);
            const m = src.clone();
            _markSharedTextures(m);

            // Текстурасыз қара бронежилет/кепка/белдікке жеңіл кевлар bumpMap
            if (!m.map && m.color) {
                const avg = (m.color.r + m.color.g + m.color.b) / 3;
                const isWarmSkin = (m.color.r > m.color.b * 1.4 && m.color.r > 0.18);
                if (isWarmSkin) {
                    m.color.multiplyScalar(0.86);
                    m.bumpMap = kevlarBump;
                    m.bumpScale = 0.0025;
                } else if (avg < 0.14) {
                    m.bumpMap = kevlarBump;
                    m.bumpScale = 0.008;
                    if (typeof m.roughness === 'number') m.roughness = Math.min(m.roughness, 0.80);
                    if (avg < 0.015) m.color.multiplyScalar(1.35);
                }
            }
            matCloneMap.set(src, m);
            return m;
        });
        obj.material = isArr ? outList : outList[0];
    });

    const parts = {
        bodyPivot: root.getObjectByName('bodyPivot') || null,
        torsoPivot: root.getObjectByName('torsoPivot') || null,
        collar: root.getObjectByName('collar') || null,
        headGroup: root.getObjectByName('headGroup') || null,
        armLeftPivot: root.getObjectByName('armLeftPivot') || null,
        armRightPivot: root.getObjectByName('armRightPivot') || null,
        forearmLeftPivot: root.getObjectByName('forearmLeftPivot') || null,
        forearmRightPivot: root.getObjectByName('forearmRightPivot') || null,
        legLeftPivot: root.getObjectByName('legLeftPivot') || null,
        kneeLeftPivot: root.getObjectByName('kneeLeftPivot') || null,
        ankleLeftPivot: root.getObjectByName('ankleLeftPivot') || null,
        legRightPivot: root.getObjectByName('legRightPivot') || null,
        kneeRightPivot: root.getObjectByName('kneeRightPivot') || null,
        ankleRightPivot: root.getObjectByName('ankleRightPivot') || null,
        flashlightGroup: root.getObjectByName('flashlightGroup') || null,
        flashlightLensAnchor: root.getObjectByName('flashlightLensAnchor') || null,
        flashlightLensMesh: null
    };

    if (parts.flashlightGroup) {
        parts.flashlightGroup.traverse(function (obj) {
            if (!parts.flashlightLensMesh && obj.isMesh && obj.material && obj.material.emissive) {
                const em = obj.material.emissive;
                if (em.r + em.g + em.b > 0.8 || /lens/i.test(obj.name || '')) {
                    parts.flashlightLensMesh = obj;
                }
            }
        });
    }
    if (parts.armRightPivot) {
        parts.armRightPivot.traverse(function (obj) {
            obj.userData.noFlashShadow = true;
        });
    }

    _attachGuardPlates(parts.torsoPivot, parts);

    root.userData.isGlbGuard = true;
    root.userData.parts = parts;
    return root;
}

function buildGuardGlbOrFallback(options) {
    const glb = buildGuardFromGlb();
    if (glb) return glb;
    if (typeof buildGuardCharacter === 'function') return buildGuardCharacter(options);
    return null;
}

// DevTools тексеру көмекшісі: Console-да inspectGuardGlb() деп жазуға болады
window.inspectGuardGlb = function () {
    const target = (typeof playerBodyModel !== 'undefined' && playerBodyModel) ? playerBodyModel : _guardGlbTemplate;
    if (!target) return 'GLB әлі жүктелмеді';
    const names = [];
    target.traverse(function (o) {
        if (o.name) names.push(o.name + ' pos=' + o.position.toArray().map(n => n.toFixed(3)).join(',') + ' rot=' + [o.rotation.x, o.rotation.y, o.rotation.z].map(n => n.toFixed(2)).join(','));
    });
    console.log(names.join('\n'));
    return names.length + ' объект табылды';
};