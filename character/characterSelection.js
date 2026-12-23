// --- loadSelectedCharacterId.js ---
function loadSelectedCharacterId() {
    let saved = null;
    try {
        saved = localStorage.getItem(CHARACTER_STORAGE_KEY);
    } catch (e) {}
    if (saved && CHARACTERS.some(c => c.id === saved)) {
        return saved;
    }
    return 'default';
}

// --- saveSelectedCharacterId.js ---
function saveSelectedCharacterId(id) {
    window.selectedCharacterId = id;
    try {
        localStorage.setItem(CHARACTER_STORAGE_KEY, String(id));
    } catch (e) {}
}

// --- getSelectedCharacter.js ---
function getSelectedCharacter() {
    const id = window.selectedCharacterId || 'default';
    return CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
}

// --- selectPreviewCharacter.js ---
function selectPreviewCharacter() {
    const ch = CHARACTERS[charPreviewIndex];
    if (!ch) return;
    saveSelectedCharacterId(ch.id);
    if (typeof window.syncInGamePlayerBody === 'function') {
        window.syncInGamePlayerBody();
    }
    updateCharacterModalUI(ch);
}
