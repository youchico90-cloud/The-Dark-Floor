// --- makeGuardPlateTexture.js ---
function makeGuardPlateTexture(text, bgColor, textColor, borderColor) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = bgColor;
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = borderColor;
    g.lineWidth = 4;
    g.strokeRect(3, 3, c.width - 6, c.height - 6);
    g.fillStyle = textColor;
    g.font = 'bold 26px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, c.height / 2 + 2, c.width - 20);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
}

// --- makeGuardBadgeTexture.js ---
function makeGuardBadgeTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#e8eaee';
    g.fillRect(0, 0, 128, 96);
    g.strokeStyle = '#3b4252';
    g.lineWidth = 4;
    g.strokeRect(2, 2, 124, 92);
    g.fillStyle = '#2563eb';
    g.fillRect(12, 16, 36, 48);
    g.fillStyle = '#d1b096';
    g.beginPath();
    g.arc(30, 32, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1f2937';
    g.fillRect(18, 44, 24, 18);
    g.fillStyle = '#374151';
    g.fillRect(58, 22, 54, 8);
    g.fillRect(58, 38, 48, 6);
    g.fillRect(58, 52, 40, 6);
    g.fillStyle = '#b91c1c';
    g.fillRect(12, 74, 104, 8);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
}

// --- Gemini текстураларын қосқанда true қыл ---
const USE_EXTERNAL_GUARD_TEXTURES = false;
const _guardExtTexCache = {};

function _loadSharedGuardTex(url, isColor, repX, repY) {
    if (_guardExtTexCache[url]) return _guardExtTexCache[url];
    const loader = new THREE.TextureLoader();
    const tex = loader.load(url);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.encoding = isColor ? THREE.sRGBEncoding : THREE.LinearEncoding;
    tex.userData.shared = true;
    _guardExtTexCache[url] = tex;
    return tex;
}

function _makeNoiseCanvasTex(baseRgb, grainAmp, weaveStep, repX, repY, isColor) {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    const d = img.data;
    let seed = (baseRgb[0] * 73 + baseRgb[1] * 151 + baseRgb[2] * 283 + weaveStep * 97) | 0;
    function rnd() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4;
            const n = (rnd() - 0.5) * grainAmp;
            let w = 0;
            if (weaveStep > 0) {
                const wx = (x % weaveStep === 0) ? 1 : 0;
                const wy = (y % weaveStep === 0) ? 1 : 0;
                w = (wx ^ wy) ? -6 : (((x + y) % (weaveStep * 2) === 0) ? 4 : 0);
            }
            d[idx]     = Math.max(0, Math.min(255, baseRgb[0] + n + w));
            d[idx + 1] = Math.max(0, Math.min(255, baseRgb[1] + n + w));
            d[idx + 2] = Math.max(0, Math.min(255, baseRgb[2] + n + w));
            d[idx + 3] = 255;
        }
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.encoding = isColor ? THREE.sRGBEncoding : THREE.LinearEncoding;
    return tex;
}

function createGuardMaterialMaps() {
    if (USE_EXTERNAL_GUARD_TEXTURES) {
        return {
            jacketMap:  _loadSharedGuardTex('textures/guard/jacket.jpg',  true,  2, 2),
            jacketBump: _loadSharedGuardTex('textures/guard/jacket.jpg',  false, 2, 2),
            pantsMap:   _loadSharedGuardTex('textures/guard/pants.jpg',   true,  2, 2),
            pantsBump:  _loadSharedGuardTex('textures/guard/pants.jpg',   false, 2, 2),
            leatherMap: _loadSharedGuardTex('textures/guard/leather.jpg', true,  1.5, 1.5),
            leatherBump:_loadSharedGuardTex('textures/guard/leather.jpg', false, 1.5, 1.5),
            skinMap:    _loadSharedGuardTex('textures/guard/skin.jpg',    true,  1, 1)
        };
    }
    return {
        jacketMap:   _makeNoiseCanvasTex([56, 62, 72], 18, 4, 2, 2, true),
        jacketBump:  _makeNoiseCanvasTex([128, 128, 128], 42, 4, 2, 2, false),
        pantsMap:    _makeNoiseCanvasTex([44, 48, 56], 16, 4, 2, 2, true),
        pantsBump:   _makeNoiseCanvasTex([128, 128, 128], 36, 4, 2, 2, false),
        leatherMap:  _makeNoiseCanvasTex([34, 32, 34], 20, 0, 1.5, 1.5, true),
        leatherBump: _makeNoiseCanvasTex([128, 128, 128], 48, 0, 1.5, 1.5, false),
        skinMap:     _makeNoiseCanvasTex([182, 142, 116], 12, 0, 1, 1, true)
    };
}
