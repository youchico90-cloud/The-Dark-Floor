// --- userGet.js ---
// ===== Қолданушы параметрлері (localStorage-та сақталады) =====
function userGet(key, def) {
    try { const v = localStorage.getItem(key); return v === null ? def : v; } catch (e) { return def; }
}

// --- userSet.js ---
function userSet(key, val) {
    try { localStorage.setItem(key, String(val)); } catch (e) {}
}
