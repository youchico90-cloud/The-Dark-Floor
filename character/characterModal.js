function _charModalLang() {
    const l = (typeof currentLang === 'string' && currentLang)
        || (document.documentElement && document.documentElement.lang)
        || 'kk';
    return (l === 'ru' || l === 'en') ? l : 'kk';
}

function _charModalUiText(key) {
    const dict = {
        kk: {
            subtitle: 'АНОМАЛИЯ КӨРІНІСІ // КЕЙІПКЕР ТАҢДАУ',
            locked: 'ҚҰЛЫПТАУЛЫ'
        },
        ru: {
            subtitle: 'ВИДЕНИЕ АНОМАЛИИ // ВЫБОР ПЕРСОНАЖА',
            locked: 'ЗАБЛОКИРОВАНО'
        },
        en: {
            subtitle: 'ANOMALY SIGHT // SELECT CHARACTER',
            locked: 'LOCKED'
        }
    };
    const l = _charModalLang();
    return (dict[l] && dict[l][key]) || dict.kk[key] || '';
}

function _charSilhouetteSvg(kind) {
    if (kind === 'guard') {
        return '<svg viewBox="0 0 120 140" class="char-svg-sil" aria-hidden="true">'
            + '<path d="M26 52 Q60 28 94 52 L88 64 L32 64 Z" fill="#1d2430"/>'
            + '<path d="M36 60 Q60 52 84 60 L82 68 Q60 62 38 68 Z" fill="#0f131a"/>'
            + '<circle cx="60" cy="78" r="22" fill="#8d6e5a"/>'
            + '<path d="M24 140 Q28 106 60 104 Q92 106 96 140 Z" fill="#1b2028"/>'
            + '</svg>';
    }
    if (kind === 'ghost') {
        return '<svg viewBox="0 0 120 140" class="char-svg-sil char-svg-ghost" aria-hidden="true">'
            + '<circle cx="60" cy="52" r="22" fill="none" stroke="rgba(220,220,220,0.45)" stroke-width="2" stroke-dasharray="5 4"/>'
            + '<path d="M24 134 Q28 90 60 88 Q92 90 96 134" fill="none" stroke="rgba(220,220,220,0.42)" stroke-width="2" stroke-dasharray="5 4"/>'
            + '</svg>';
    }
    const bodyPath = kind === 'female'
        ? '<path d="M38 56 Q40 24 60 24 Q80 24 82 56 Q86 84 78 96 L72 92 Q78 82 76 74 L44 74 Q42 82 48 92 L42 96 Q34 84 38 56 Z" fill="#0b0c0f"/><path d="M24 140 Q32 102 60 100 Q88 102 96 140 Z" fill="#0b0c0f"/>'
        : '<circle cx="60" cy="50" r="22" fill="#0b0c0f"/><path d="M20 140 Q24 98 60 94 Q96 98 100 140 Z" fill="#0b0c0f"/>';
    return '<svg viewBox="0 0 120 140" class="char-svg-sil" aria-hidden="true">' + bodyPath + '</svg>';
}

function renderCharacterGrid() {
    const grid = document.getElementById('char-grid');
    if (!grid) return;

    const sub = document.getElementById('char-subtitle');
    if (sub) sub.textContent = _charModalUiText('subtitle');

    const lockIcon = '<svg viewBox="0 0 16 16" class="char-lock-ico" aria-hidden="true">'
        + '<path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2h1a1 1 0 0 1 1 1v5.5a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h1zm1.5 0h4V5a2 2 0 1 0-4 0v2z" fill="currentColor"/></svg>';

    grid.innerHTML = '';
    const totalSlots = Math.max(4, CHARACTERS.length);
    for (let i = 0; i < totalSlots; i++) {
        if (i < CHARACTERS.length) {
            const ch = CHARACTERS[i];
            const isPreviewed = (i === charPreviewIndex);
            const isSelected = (window.selectedCharacterId === ch.id);

            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'char-card'
                + (isPreviewed ? ' is-active' : '')
                + (isSelected ? ' is-selected' : '');

            let thumbHtml = '';
            if (ch.id === 'guard' && window._guardPortraitDataUrl) {
                thumbHtml = '<img class="char-card-img" src="' + window._guardPortraitDataUrl + '" alt="">';
            } else if (ch.id === 'guard') {
                thumbHtml = _charSilhouetteSvg('guard');
            } else {
                thumbHtml = _charSilhouetteSvg('ghost');
            }

            card.innerHTML = '<div class="char-card-thumb">'
                + thumbHtml
                + (isSelected ? '<span class="char-card-check" aria-hidden="true">✓</span>' : '')
                + '</div>'
                + '<div class="char-card-label"></div>';

            card.querySelector('.char-card-label').textContent = ch.name;
            card.onclick = function () {
                if (charPreviewIndex === i) return;
                charPreviewIndex = i;
                renderPreviewCharacter();
            };
            grid.appendChild(card);
        } else {
            const locked = document.createElement('div');
            locked.className = 'char-card is-locked';
            locked.setAttribute('aria-disabled', 'true');
            locked.innerHTML = '<div class="char-card-thumb">'
                + _charSilhouetteSvg(i === 2 ? 'female' : 'male')
                + '<span class="char-card-q" aria-hidden="true">?</span>'
                + '</div>'
                + '<div class="char-card-label">' + lockIcon + '<span>' + _charModalUiText('locked') + '</span></div>';
            grid.appendChild(locked);
        }
    }
}

// --- updateCharacterModalUI.js ---
function updateCharacterModalUI(ch) {
    const nameEl = document.getElementById('char-name');
    const descEl = document.getElementById('char-desc');
    const statusEl = document.getElementById('char-status');
    const selectBtn = document.getElementById('char-select-btn');

    if (nameEl) nameEl.textContent = ch.name;
    if (descEl) descEl.textContent = ch.description;

    const isSelected = (window.selectedCharacterId === ch.id);
    if (statusEl) {
        statusEl.textContent = isSelected ? t('char.statusSelected') : t('char.statusNot');
        statusEl.classList.toggle('is-selected', isSelected);
    }
    if (selectBtn) {
        selectBtn.textContent = isSelected ? t('char.selected') : t('char.select');
        selectBtn.disabled = isSelected;
    }

    renderCharacterGrid();
}

// --- openCharacterModal.js ---
function openCharacterModal() {
    const modal = document.getElementById('character-modal');
    if (!modal) return;

    const mainMenu = document.getElementById('main-menu');
    if (mainMenu) mainMenu.style.visibility = 'hidden';

    const idx = CHARACTERS.findIndex(c => c.id === window.selectedCharacterId);
    charPreviewIndex = idx >= 0 ? idx : 0;

    modal.style.display = 'flex';
    cleanupPreviewRenderer();
    bindPreviewResize(true);
    renderPreviewCharacter();
}

// --- closeCharacterModal.js ---
function closeCharacterModal() {
    bindPreviewResize(false);
    cleanupPreviewRenderer();
    const modal = document.getElementById('character-modal');
    if (modal) modal.style.display = 'none';

    const mainMenu = document.getElementById('main-menu');
    if (mainMenu) mainMenu.style.visibility = '';
}

// --- prevCharacter.js ---
function prevCharacter() {
    charPreviewIndex = (charPreviewIndex - 1 + CHARACTERS.length) % CHARACTERS.length;
    renderPreviewCharacter();
}

// --- nextCharacter.js ---
function nextCharacter() {
    charPreviewIndex = (charPreviewIndex + 1) % CHARACTERS.length;
    renderPreviewCharacter();
}
