// ================= КЕЙІПКЕРЛЕР ЖҮЙЕСІ =================

const CHARACTERS = [
    {
        id: 'guard',
        get name() { return t('char.guard.name'); },
        get description() { return t('char.guard.desc'); },
        build: function (options) {
            return (typeof buildGuardGlbOrFallback === 'function')
                ? buildGuardGlbOrFallback(options)
                : buildGuardCharacter(options);
        }
    },
    {
        id: 'default',
        get name() { return t('char.default.name'); },
        get description() { return t('char.default.desc'); },
        build: function () { return null; }
    }
];

const CHARACTER_STORAGE_KEY = 'selectedCharacterId';

// ================= 3D ПРЕВЬЮ МОДАЛЫ =================
let charPreviewIndex = 0;
let previewRenderer = null;
let previewScene = null;
let previewCamera = null;
let previewMesh = null;
let previewRafId = null;
let previewLastTime = 0;
let previewResizeBound = false;
