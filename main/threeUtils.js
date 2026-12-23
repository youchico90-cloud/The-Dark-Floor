// --- markSRGB.js ---
// Түстік карталарды sRGB кеңістігіне белгілеу
function markSRGB(tex) {
    tex.encoding = THREE.sRGBEncoding;
    return tex;
}

// --- markShared.js ---
function markShared(res) {
    if (res) {
        res.userData = res.userData || {};
        res.userData.shared = true;
    }
    return res;
}

// --- getCachedGeo.js ---
function getCachedGeo(key, factory) {
    if (!RES_CACHE.geo[key]) RES_CACHE.geo[key] = markShared(factory());
    return RES_CACHE.geo[key];
}

// --- getCachedMat.js ---
function getCachedMat(key, factory) {
    if (!RES_CACHE.mat[key]) RES_CACHE.mat[key] = markShared(factory());
    return RES_CACHE.mat[key];
}

// --- getCachedTex.js ---
function getCachedTex(key, factory) {
    if (!RES_CACHE.tex[key]) RES_CACHE.tex[key] = markShared(factory());
    return RES_CACHE.tex[key];
}

// --- disposeNonShared.js ---
function disposeNonShared(root) {
    if (!root) return;
    root.traverse(o => {
        if (o.geometry && !(o.geometry.userData && o.geometry.userData.shared)) {
            o.geometry.dispose();
        }
        if (o.material) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (let i = 0; i < mats.length; i++) {
                const m = mats[i];
                if (!m || (m.userData && m.userData.shared)) continue;
                if (m.map && !(m.map.userData && m.map.userData.shared)) m.map.dispose();
                if (m.emissiveMap && !(m.emissiveMap.userData && m.emissiveMap.userData.shared)) m.emissiveMap.dispose();
                if (m.normalMap && !(m.normalMap.userData && m.normalMap.userData.shared)) m.normalMap.dispose();
                if (m.roughnessMap && !(m.roughnessMap.userData && m.roughnessMap.userData.shared)) m.roughnessMap.dispose();
                m.dispose();
            }
        }
    });
}

// --- mergeStaticGeometries.js ---
function mergeStaticGeometries(entries) {
    const prepared = [];
    let totalVerts = 0;
    const mat4 = new THREE.Matrix4();
    const normMat = new THREE.Matrix3();
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    const dummy = new THREE.Object3D();

    for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const src = e.geo.index ? e.geo.toNonIndexed() : e.geo;
        if (!src.attributes.normal) src.computeVertexNormals();
        const count = src.attributes.position.count;
        totalVerts += count;

        dummy.position.set(e.px || 0, e.py || 0, e.pz || 0);
        dummy.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0);
        dummy.scale.set(e.sx !== undefined ? e.sx : 1, e.sy !== undefined ? e.sy : 1, e.sz !== undefined ? e.sz : 1);
        dummy.updateMatrix();
        mat4.copy(dummy.matrix);
        normMat.getNormalMatrix(mat4);

        prepared.push({ src, own: src !== e.geo, m: mat4.clone(), nm: normMat.clone(), count });
    }

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    let off = 0;

    for (let i = 0; i < prepared.length; i++) {
        const p = prepared[i];
        const sPos = p.src.attributes.position;
        const sNorm = p.src.attributes.normal;
        const sUv = p.src.attributes.uv;
        for (let k = 0; k < p.count; k++) {
            const dst = off + k;
            v.fromBufferAttribute(sPos, k).applyMatrix4(p.m);
            posArr[dst * 3] = v.x; posArr[dst * 3 + 1] = v.y; posArr[dst * 3 + 2] = v.z;

            n.fromBufferAttribute(sNorm, k).applyMatrix3(p.nm).normalize();
            normArr[dst * 3] = n.x; normArr[dst * 3 + 1] = n.y; normArr[dst * 3 + 2] = n.z;

            if (sUv) {
                uvArr[dst * 2] = sUv.getX(k);
                uvArr[dst * 2 + 1] = sUv.getY(k);
            }
        }
        off += p.count;
        if (p.own) p.src.dispose();
    }

    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    out.computeBoundingBox();
    out.computeBoundingSphere();
    return out;
}

// --- makeInstanced.js ---
function makeInstanced(geo, mat, items, opts) {
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(it.px || 0, it.py || 0, it.pz || 0);
        dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
        dummy.scale.set(it.sx !== undefined ? it.sx : 1, it.sy !== undefined ? it.sy : 1, it.sz !== undefined ? it.sz : 1);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    if (opts) {
        if (opts.noShadowCast) im.userData.noShadowCast = true;
        if (opts.noReceiveShadow) im.userData.noReceiveShadow = true;
        if (opts.ignoreAnomaly) im.userData.ignoreAnomaly = true;
    }
    return im;
}

// --- makeBevelBox.js ---
// Дөңгелектелген жиекті қорап геометриясы (low режимінде қарапайым BoxGeometry)
function makeBevelBox(w, h, d, r) {
    if (!QUALITY.bevel) return new THREE.BoxGeometry(w, h, d);
    const b = Math.min(r !== undefined ? r : Math.min(w, h, d) * 0.08, w * 0.3, h * 0.3, d * 0.3);
    if (b <= 0.0005) return new THREE.BoxGeometry(w, h, d);

    const sw = Math.max(0.001, w - b * 2);
    const sh = Math.max(0.001, h - b * 2);
    const sd = Math.max(0.001, d - b * 2);
    const hw = sw * 0.5, hh = sh * 0.5;
    const cr = Math.min(b * 0.5, hw * 0.8, hh * 0.8);

    const shape = new THREE.Shape();
    shape.moveTo(-hw + cr, -hh);
    shape.lineTo(hw - cr, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
    shape.lineTo(hw, hh - cr);
    shape.quadraticCurveTo(hw, hh, hw - cr, hh);
    shape.lineTo(-hw + cr, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
    shape.lineTo(-hw, -hh + cr);
    shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: sd,
        bevelEnabled: true,
        bevelThickness: b,
        bevelSize: b,
        bevelSegments: QUALITY.bevel,
        curveSegments: QUALITY.bevel
    });
    geo.center();

    // UV және 6 жақ тобын BoxGeometry-ге сәйкестендіру
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    const triCount = pos.count / 3;
    const buckets = [[], [], [], [], [], []];
    const invW = 1 / w, invH = 1 / h, invD = 1 / d;

    for (let t = 0; t < triCount; t++) {
        const i = t * 3;
        const x0 = pos.getX(i), y0 = pos.getY(i), z0 = pos.getZ(i);
        const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
        const x2 = pos.getX(i + 2), y2 = pos.getY(i + 2), z2 = pos.getZ(i + 2);
        const nx = (y1 - y0) * (z2 - z0) - (z1 - z0) * (y2 - y0);
        const ny = (z1 - z0) * (x2 - x0) - (x1 - x0) * (z2 - z0);
        const nz = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
        const anx = Math.abs(nx), any = Math.abs(ny), anz = Math.abs(nz);
        const face = (anx >= any && anx >= anz) ? (nx >= 0 ? 0 : 1)
            : (any >= anx && any >= anz) ? (ny >= 0 ? 2 : 3)
            : (nz >= 0 ? 4 : 5);
        buckets[face].push(i);
    }

    const pArr = new Float32Array(pos.count * 3);
    const nArr = new Float32Array(norm.count * 3);
    const uArr = new Float32Array(uv.count * 2);
    geo.clearGroups();
    let cursor = 0;

    for (let f = 0; f < 6; f++) {
        const list = buckets[f];
        if (!list.length) continue;
        const start = cursor;
        for (let m = 0; m < list.length; m++) {
            const base = list[m];
            for (let k = 0; k < 3; k++) {
                const s = base + k, dIdx = cursor++;
                const px = pos.getX(s), py = pos.getY(s), pz = pos.getZ(s);
                pArr[dIdx * 3] = px; pArr[dIdx * 3 + 1] = py; pArr[dIdx * 3 + 2] = pz;
                nArr[dIdx * 3] = norm.getX(s); nArr[dIdx * 3 + 1] = norm.getY(s); nArr[dIdx * 3 + 2] = norm.getZ(s);
                let u = 0, v = 0;
                if (f === 0) { u = 0.5 - pz * invD; v = 0.5 + py * invH; }
                else if (f === 1) { u = 0.5 + pz * invD; v = 0.5 + py * invH; }
                else if (f === 2) { u = 0.5 + px * invW; v = 0.5 - pz * invD; }
                else if (f === 3) { u = 0.5 + px * invW; v = 0.5 + pz * invD; }
                else if (f === 4) { u = 0.5 + px * invW; v = 0.5 + py * invH; }
                else { u = 0.5 - px * invW; v = 0.5 + py * invH; }
                uArr[dIdx * 2] = u; uArr[dIdx * 2 + 1] = v;
            }
        }
        geo.addGroup(start, cursor - start, f);
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nArr, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uArr, 2));
    geo.computeBoundingBox();
    return geo;
}

// --- makeNewsprintTexture.js ---
function makeNewsprintTexture(headlineIdx) {
    return getCachedTex('news_' + headlineIdx, () => {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 192;
        const g = c.getContext('2d');
        const widths = [];
        for (let i = 0; i < 33; i++) widths.push(50 + Math.random() * 20);
        const draw = () => {
            g.fillStyle = '#c9c2ad'; g.fillRect(0, 0, 256, 192);
            g.fillStyle = '#222';
            g.font = 'bold 26px serif';
            g.textAlign = 'center';
            g.fillText(t('news.' + headlineIdx), 128, 34);
            g.fillRect(14, 44, 228, 3);
            for (let col = 0; col < 3; col++) {
                for (let row = 0; row < 11; row++) {
                    g.fillRect(16 + col * 76, 58 + row * 11, widths[col * 11 + row], 3);
                }
            }
            g.fillStyle = '#777'; g.fillRect(16, 100, 66, 44);
        };
        draw();
        const tex = markSRGB(new THREE.CanvasTexture(c));
        registerLocalizedTexture(() => { draw(); tex.needsUpdate = true; });
        return tex;
    });
}
