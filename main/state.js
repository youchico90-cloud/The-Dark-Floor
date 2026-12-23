let scene, camera, renderer;
let composer, bloomPass, vignettePass, gammaPass, filmPass;
const PLAYER_BODY_CFG = {
    backOffsetStanding: 0.14,
    backOffsetCrouching: 0.28,
    floorY: 0,
    animSpeedMult: 1.0,
    baseFov: 75,
    sprintFov: 82
};
const _flashAnchorPos = new THREE.Vector3();
const playerBodyAnim = {
    phase: 0,
    idleTime: 0,
    moveBlend: 0,
    sprintBlend: 0,
    crouchBlend: 0,
    backOffset: PLAYER_BODY_CFG.backOffsetStanding
};
let playerBody = null;
let playerBodyModel = null;
let playerBodyParts = null;
let decorGroup = null;
let lampGlowSprites = [];
let flashlightBeam = null;

// Көрініс жарықтығы мен атмосфера константалары
const LOOK = {
    exposure: 1.0,
    ambient: 0.75,
    flashlight: 4.0,
    fogDensity: 0.11
};

// textures/ қалтасындағы күтілетін PBR файл аттары
const PBR_NAMES = ['concrete', 'floor', 'wood'];
const pbrNormalEntries = [];
const PBR_BUNDLES = Object.create(null);
let pbrWallMats = [];
let _loadedPbrTier = '';
let _propTexturesLoaded = false;
const PROP_TEX_MATS = {};
let moveForward = false, moveBackward = false, moveLeft = false, moveRight = false;
let isSprinting = false, isCrouching = false;
let prevTime = performance.now();

let isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches);
let joyTouchId = null, lookTouchId = null;
let joyX = 0, joyY = 0;
let lastLookX = 0, lastLookY = 0;
let mobileSprint = false;

let isTransitioning = false;
let pendingPause = false;
let transitionToken = 0;
let _choiceTimerA = null, _choiceTimerB = null;
let _pitTimerA = null, _pitTimerB = null;

let floorMesh, rightWallMesh, frontDoorMesh, backDoorMesh, frontDoorGroup, backDoorGroup;
let doorAnimTarget = null;
let brickTex = null, concreteTex = null, woodTex = null;
let ceilingLights = [];
let lampMeshes = [];
let specialPainting, specialPaintingCanvas;
let specialPlant, specialPlantCollider;
let extinguisherBodyGroup, extinguisherCollider;
let poster0Mesh, poster0NormalTex;
let stageSignMesh;
let dustPoints = null;
let dustSeeds = null;

let flashlight, flashlightTarget;
let flashlightOn = true;
const FLASHLIGHT_BASE_INTENSITY = LOOK.flashlight;
let flickerCooldown = 8 + Math.random() * 12;
let flickerTimeLeft = 0;
let flickerStep = 0;
let flickerType = 'stutter';

let gameStarted = false;
let mouseSensitivity = 1.0;
let inMenu = true;
let menuFlickerCooldown = 3 + Math.random() * 4;
let menuFlickerLeft = 0;
let menuFlickerStep = 0;
let menuFlickerLamp = 2;
let menuLampsDirty = false;
let heartbeatTimer = 0;
let heartbeatPulse = 0;
let panicLevel = 0;
let creakCooldown = 8 + Math.random() * 10;
let playTime = 0;
let mistakes = 0;
let footstepTimer = 0;
let stamina = 1.0;
let sprintExhausted = false;
let stageHintTimer = 0;
const shakeOffset = new THREE.Vector3();

const colliders = [];
const PLAYER_RADIUS = 0.25;
const QUALITY_PRESETS = (() => {
    const exp = LOOK.exposure;
    return {
        high:   { level: 'high',   pixelRatioMax: 2,   lampShadows: [0, 1, 2, 3, 4], flashShadow: 'every', film: true,  dustCount: 140, canvasHz: 30, menuFrameMs: 16, tonemap: true,  exposure: exp, segs: 20, bevel: 3, pbr: '1k',  normalMaps: true,  decals: 24, glow: true,  beam: true,  bloom: true,  fakeAO: true  },
        medium: { level: 'medium', pixelRatioMax: 1.5, lampShadows: [0, 2, 4],       flashShadow: 'half',  film: true,  dustCount: 90,  canvasHz: 20, menuFrameMs: 32, tonemap: true,  exposure: exp, segs: 14, bevel: 2, pbr: '1k',  normalMaps: true,  decals: 12, glow: true,  beam: false, bloom: false, fakeAO: true  },
        low:    { level: 'low',    pixelRatioMax: 1,   lampShadows: [1, 3],          flashShadow: 'off',   film: false, dustCount: 50,  canvasHz: 15, menuFrameMs: 32, tonemap: false, exposure: exp, segs: 8,  bevel: 0, pbr: '',    normalMaps: false, decals: 0,  glow: false, beam: false, bloom: false, fakeAO: false }
    };
})();
const AUTO_QUALITY_LEVEL = isMobile ? (((navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3) ? 'low' : 'medium') : 'high';
const QUALITY = (() => {
    let lvl = AUTO_QUALITY_LEVEL;
    try {
        const uq = new URLSearchParams(window.location.search).get('q');
        if (uq && QUALITY_PRESETS[uq]) lvl = uq;
        else {
            const sq = localStorage.getItem('quality');
            if (sq && QUALITY_PRESETS[sq]) lvl = sq;
        }
    } catch (e) {}
    return Object.assign({}, QUALITY_PRESETS[lvl]);
})();
let _perfEffectLevel = 0;
let perfGlowEnabled = QUALITY.glow;
let perfBeamEnabled = QUALITY.beam;
let perfFlashShadowOverride = null;

let userFlashShadow = (() => {
    const v = userGet('flashShadow', 'auto');
    return ['auto', 'every', 'half', 'off'].indexOf(v) >= 0 ? v : 'auto';
})();
const userFx = (() => {
    const d = { bloom: true, film: true, beam: true, glow: true, decor: true };
    try {
        const o = JSON.parse(userGet('gfx', '{}'));
        for (const k in d) if (typeof o[k] === 'boolean') d[k] = o[k];
    } catch (e) {}
    return d;
})();
let perfAutoRes = userGet('autoRes', '1') !== '0';
let perfUserScale = Math.min(1, Math.max(0.4, (parseFloat(userGet('resScale', '100')) || 100) / 100));
let DEBUG_PERF = userGet('showFps', '0') === '1';

let perfPixelRatioBase = Math.min(window.devicePixelRatio || 1, QUALITY.pixelRatioMax);
let perfPixelRatioCap = Math.max(0.3, perfPixelRatioBase * perfUserScale);
let perfPixelRatio = perfPixelRatioCap;
const _perfElCache = {};
let toastTimer = null;

const _animForward = new THREE.Vector3();
const _animRight = new THREE.Vector3();
const _flashOffset = new THREE.Vector3();
const _camDir = new THREE.Vector3();

const RES_CACHE = { geo: Object.create(null), mat: Object.create(null), tex: Object.create(null) };

let _lastLensEmissive = -1;

let _perfDbgEl = null, _perfDbgAcc = 0, _perfDbgFrames = 0, _perfDbgShown = true;

// GammaCorrectionShader жүктелмесе қолданылатын өз sRGB шейдері
const GAMMA_FALLBACK_SHADER = {
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv;\nvoid main() {\n    vUv = uv;\n    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n}',
    fragmentShader: 'uniform sampler2D tDiffuse;\nvarying vec2 vUv;\nvoid main() {\n    vec4 c = texture2D(tDiffuse, vUv);\n    gl_FragColor = vec4(pow(max(c.rgb, vec3(0.0)), vec3(1.0 / 2.2)), c.a);\n}'
};

let perfFlashFrame = 0;

const FX_ROWS = {
    'fx-bloom': { key: 'bloom', avail: () => !!bloomPass && !!QUALITY.bloom },
    'fx-film':  { key: 'film',  avail: () => !!filmPass && !!QUALITY.film },
    'fx-beam':  { key: 'beam',  avail: () => !!flashlightBeam && !!QUALITY.beam },
    'fx-glow':  { key: 'glow',  avail: () => lampGlowSprites.length > 0 && !!QUALITY.glow },
    'fx-decor': { key: 'decor', avail: () => !!decorGroup && (QUALITY.fakeAO || QUALITY.decals > 0) }
};

let _perfStaminaDisp = '', _perfStaminaScale = '', _perfStaminaBg = '', _perfStaminaOrigin = false;

let _perfLastPv = -1;
let _perfLastRender = 0;
let mainRafId = null;

let _perfDustAcc = 0;

let _lastResizeW = 0, _lastResizeH = 0, _lastResizeDpr = 0;

let _perfWinTime = 0, _perfWinFrames = 0, _perfLastAdapt = 0;
