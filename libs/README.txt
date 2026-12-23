LIBS FOLDER
===========
Put these files here (index.html loads them from libs/ first, then falls back
to a CDN if they are missing). Using local files makes the game work offline
and is REQUIRED for Steam / mobile / desktop builds:

  three.min.js                 (three.js r128)
  CopyShader.js
  GammaCorrectionShader.js
  VignetteShader.js
  FilmShader.js
  EffectComposer.js
  RenderPass.js
  MaskPass.js
  ShaderPass.js
  LuminosityHighPassShader.js
  UnrealBloomPass.js
  FilmPass.js

Download (examples/js files must be from the SAME version, r128):
  https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js
  https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/shaders/CopyShader.js
  https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/EffectComposer.js
  ... (same pattern for the other files; exact URLs are in index.html)

Do NOT delete the license comment at the top of these files.
The MIT license text is included here: LICENSE-three.js.txt
