// Photoreal lighting and rendering for the council room.
// Hooks in through initLighting(scene, renderer, camera) from scene.js.
import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Pass, FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

const HDRI_URL = new URL('./hdri/wooden_lounge_1k.hdr', import.meta.url).href;
const FOCUS_POINT = new T.Vector3(0, 1.08, -0.35);

const SSAO_SHADER = {
 uniforms: {
  tDepth: {value: null},
  resolution: {value: new T.Vector2(1, 1)},
  cameraNear: {value: 0.1},
  cameraFar: {value: 40},
  projectionMatrix: {value: new T.Matrix4()},
  inverseProjectionMatrix: {value: new T.Matrix4()},
  intensity: {value: 0.38},
  radius: {value: 0.22},
  bias: {value: 0.025}
 },
 vertexShader: /* glsl */`
  varying vec2 vUv;
  void main() {
   vUv = uv;
   gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`,
 fragmentShader: /* glsl */`
  #include <packing>
  uniform sampler2D tDepth;
  uniform vec2 resolution;
  uniform float cameraNear;
  uniform float cameraFar;
  uniform mat4 projectionMatrix;
  uniform mat4 inverseProjectionMatrix;
  uniform float intensity;
  uniform float radius;
  uniform float bias;
  varying vec2 vUv;

  float readDepth(vec2 uv) {
   return unpackRGBAToDepth(texture2D(tDepth, uv));
  }

  vec3 viewPos(vec2 uv) {
   float z = readDepth(uv) * 2.0 - 1.0;
   vec4 clip = vec4(uv * 2.0 - 1.0, z, 1.0);
   vec4 view = inverseProjectionMatrix * clip;
   return view.xyz / max(view.w, 1e-6);
  }

  void main() {
   float depth = readDepth(vUv);
   if (depth >= 0.9995) {
    gl_FragColor = vec4(1.0);
    return;
   }
   vec3 origin = viewPos(vUv);
   vec3 px = viewPos(vUv + vec2(1.0 / resolution.x, 0.0));
   vec3 py = viewPos(vUv + vec2(0.0, 1.0 / resolution.y));
   vec3 normal = normalize(cross(px - origin, py - origin));
   if (dot(normal, normal) < 0.1) {
    gl_FragColor = vec4(1.0);
    return;
   }
   float occ = 0.0;
   const int SAMPLES = 12;
   for (int i = 0; i < SAMPLES; i++) {
    float fi = float(i);
    float ang = fi * 2.399963;
    float dist = radius * (0.28 + 0.72 * (fi + 0.5) / float(SAMPLES));
    vec3 rnd = vec3(cos(ang), sin(ang), 0.35 + 0.2 * sin(fi * 1.7));
    vec3 tangent = normalize(rnd - normal * dot(rnd, normal));
    vec3 bitangent = cross(normal, tangent);
    vec3 sampleDir = tangent * cos(ang) + bitangent * sin(ang) + normal * 0.55;
    vec3 samplePos = origin + normalize(sampleDir) * dist;
    vec4 clip = projectionMatrix * vec4(samplePos, 1.0);
    vec2 suv = clip.xy / max(clip.w, 1e-6) * 0.5 + 0.5;
    if (suv.x <= 0.0 || suv.x >= 1.0 || suv.y <= 0.0 || suv.y >= 1.0) continue;
    vec3 occPos = viewPos(suv);
    float range = smoothstep(0.0, 1.0, radius / max(abs(origin.z - occPos.z), 1e-4));
    occ += (occPos.z >= samplePos.z + bias ? 1.0 : 0.0) * range;
   }
   float ao = 1.0 - intensity * (occ / float(SAMPLES));
   gl_FragColor = vec4(vec3(clamp(ao, 0.55, 1.0)), 1.0);
  }`
};

const MULTIPLY_SHADER = {
 uniforms: {
  tDiffuse: {value: null},
  tAO: {value: null}
 },
 vertexShader: /* glsl */`
  varying vec2 vUv;
  void main() {
   vUv = uv;
   gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`,
 fragmentShader: /* glsl */`
  uniform sampler2D tDiffuse;
  uniform sampler2D tAO;
  varying vec2 vUv;
  void main() {
   vec4 color = texture2D(tDiffuse, vUv);
   float ao = texture2D(tAO, vUv).r;
   gl_FragColor = vec4(color.rgb * ao, color.a);
  }`
};

const BLUR_SHADER = {
 uniforms: {
  tDiffuse: {value: null},
  direction: {value: new T.Vector2(1, 0)},
  resolution: {value: new T.Vector2(1, 1)}
 },
 vertexShader: /* glsl */`
  varying vec2 vUv;
  void main() {
   vUv = uv;
   gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`,
 fragmentShader: /* glsl */`
  uniform sampler2D tDiffuse;
  uniform vec2 direction;
  uniform vec2 resolution;
  varying vec2 vUv;
  void main() {
   vec2 step = direction / resolution;
   vec4 c = texture2D(tDiffuse, vUv) * 0.227027;
   c += texture2D(tDiffuse, vUv + step * 1.384615) * 0.316216;
   c += texture2D(tDiffuse, vUv - step * 1.384615) * 0.316216;
   c += texture2D(tDiffuse, vUv + step * 3.230769) * 0.070270;
   c += texture2D(tDiffuse, vUv - step * 3.230769) * 0.070270;
   gl_FragColor = c;
  }`
};

class SSAOPass extends Pass {
 constructor(scene, camera) {
  super();
  this.scene = scene;
  this.camera = camera;
  this.needsSwap = true;
  this.depthTarget = new T.WebGLRenderTarget(1, 1, {
   minFilter: T.NearestFilter,
   magFilter: T.NearestFilter
  });
  this.depthMaterial = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking});
  this.ssaoMaterial = new T.ShaderMaterial({
   uniforms: T.UniformsUtils.clone(SSAO_SHADER.uniforms),
   vertexShader: SSAO_SHADER.vertexShader,
   fragmentShader: SSAO_SHADER.fragmentShader,
   depthTest: false,
   depthWrite: false
  });
  this.blurMaterial = new T.ShaderMaterial({
   uniforms: T.UniformsUtils.clone(BLUR_SHADER.uniforms),
   vertexShader: BLUR_SHADER.vertexShader,
   fragmentShader: BLUR_SHADER.fragmentShader,
   depthTest: false,
   depthWrite: false
  });
  this.multiplyMaterial = new T.ShaderMaterial({
   uniforms: T.UniformsUtils.clone(MULTIPLY_SHADER.uniforms),
   vertexShader: MULTIPLY_SHADER.vertexShader,
   fragmentShader: MULTIPLY_SHADER.fragmentShader,
   depthTest: false,
   depthWrite: false
  });
  this.ssaoTarget = new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, depthBuffer: false});
  this.blurTarget = new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, depthBuffer: false});
  this.quad = new FullScreenQuad(this.ssaoMaterial);
  this.intensity = 0.38;
 }

 setSize(width, height) {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  this.depthTarget.setSize(w, h);
  this.ssaoTarget.setSize(w, h);
  this.blurTarget.setSize(w, h);
  this.ssaoMaterial.uniforms.resolution.value.set(w, h);
  this.blurMaterial.uniforms.resolution.value.set(w, h);
 }

 render(renderer, writeBuffer, readBuffer) {
  const oldOverride = this.scene.overrideMaterial;
  const oldAutoClear = renderer.autoClear;
  const oldClear = new T.Color();
  renderer.getClearColor(oldClear);
  const oldAlpha = renderer.getClearAlpha();
  renderer.autoClear = true;
  this.scene.overrideMaterial = this.depthMaterial;
  renderer.setClearColor(0xffffff, 1);
  renderer.setRenderTarget(this.depthTarget);
  renderer.clear();
  renderer.render(this.scene, this.camera);
  this.scene.overrideMaterial = oldOverride;
  renderer.setClearColor(oldClear, oldAlpha);

  const u = this.ssaoMaterial.uniforms;
  u.tDepth.value = this.depthTarget.texture;
  u.cameraNear.value = this.camera.near;
  u.cameraFar.value = this.camera.far;
  u.projectionMatrix.value.copy(this.camera.projectionMatrix);
  u.inverseProjectionMatrix.value.copy(this.camera.projectionMatrixInverse);
  u.intensity.value = this.intensity;

  this.quad.material = this.ssaoMaterial;
  renderer.setRenderTarget(this.ssaoTarget);
  renderer.clear();
  this.quad.render(renderer);

  this.quad.material = this.blurMaterial;
  this.blurMaterial.uniforms.tDiffuse.value = this.ssaoTarget.texture;
  this.blurMaterial.uniforms.direction.value.set(1, 0);
  renderer.setRenderTarget(this.blurTarget);
  renderer.clear();
  this.quad.render(renderer);

  this.blurMaterial.uniforms.tDiffuse.value = this.blurTarget.texture;
  this.blurMaterial.uniforms.direction.value.set(0, 1);
  renderer.setRenderTarget(this.ssaoTarget);
  renderer.clear();
  this.quad.render(renderer);

  this.quad.material = this.multiplyMaterial;
  this.multiplyMaterial.uniforms.tDiffuse.value = readBuffer.texture;
  this.multiplyMaterial.uniforms.tAO.value = this.ssaoTarget.texture;
  renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
  if (this.clear) renderer.clear();
  this.quad.render(renderer);
  renderer.autoClear = oldAutoClear;
 }

 dispose() {
  this.depthTarget.dispose();
  this.ssaoTarget.dispose();
  this.blurTarget.dispose();
  this.depthMaterial.dispose();
  this.ssaoMaterial.dispose();
  this.blurMaterial.dispose();
  this.multiplyMaterial.dispose();
  this.quad.dispose();
 }
}

function detectTier() {
 const mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 720;
 const cores = navigator.hardwareConcurrency || 8;
 const mem = navigator.deviceMemory || 8;
 if (mobile || cores <= 2 || mem <= 2) return 'low';
 if (cores <= 4 || mem <= 4 || devicePixelRatio > 2) return 'medium';
 return 'high';
}

function shadowSize(tier) {
 return tier === 'high' ? 2048 : tier === 'medium' ? 1024 : 512;
}

function tuneLights(scene, renderer, tier) {
 const size = shadowSize(tier);
 renderer.shadowMap.enabled = true;
 renderer.shadowMap.type = tier === 'low' ? T.PCFShadowMap : T.VSMShadowMap;
 scene.traverse((obj) => {
  if (!obj.isLight) return;
  if (obj.isSpotLight || obj.isDirectionalLight || obj.isPointLight) {
   if (obj.castShadow) {
    if (obj.shadow.mapSize.x !== size) {
     obj.shadow.mapSize.set(size, size);
     if (obj.shadow.map) {
      obj.shadow.map.dispose();
      obj.shadow.map = null;
     }
    }
    obj.shadow.bias = tier === 'low' ? -0.00025 : -0.00012;
    obj.shadow.normalBias = 0.03;
    obj.shadow.radius = tier === 'low' ? 2.4 : 7;
    obj.shadow.blurSamples = tier === 'high' ? 16 : 8;
    if (obj.shadow.camera) {
     obj.shadow.camera.near = Math.max(0.35, obj.shadow.camera.near || 0.5);
     obj.shadow.camera.far = Math.min(14, Math.max(obj.shadow.camera.far || 10, 10));
     obj.shadow.camera.updateProjectionMatrix?.();
    }
   } else if (tier === 'high' && obj.isDirectionalLight) {
    obj.castShadow = true;
    obj.shadow.mapSize.set(1024, 1024);
    obj.shadow.bias = -0.00015;
    obj.shadow.normalBias = 0.03;
    obj.shadow.radius = 5;
    obj.shadow.blurSamples = 8;
    obj.shadow.camera.near = 0.5;
    obj.shadow.camera.far = 16;
    obj.shadow.camera.left = -5;
    obj.shadow.camera.right = 5;
    obj.shadow.camera.top = 5;
    obj.shadow.camera.bottom = -5;
    obj.shadow.camera.updateProjectionMatrix();
   }
  }
 });
}

async function loadHdri(renderer, scene) {
 const loader = new HDRLoader();
 const hdr = await loader.loadAsync(HDRI_URL);
 hdr.mapping = T.EquirectangularReflectionMapping;
 hdr.colorSpace = T.LinearSRGBColorSpace;
 const pmrem = new T.PMREMGenerator(renderer);
 pmrem.compileEquirectangularShader();
 const env = pmrem.fromEquirectangular(hdr).texture;
 hdr.dispose();
 pmrem.dispose();
 const previous = scene.environment;
 scene.environment = env;
 scene.environmentIntensity = 0.62;
 scene.environmentRotation.set(0, Math.PI * 0.08, 0);
 if (previous && previous !== env) previous.dispose?.();
 return env;
}

export async function initLighting(scene, renderer, camera) {
 T.ColorManagement.enabled = true;
 renderer.outputColorSpace = T.SRGBColorSpace;
 renderer.toneMapping = T.AgXToneMapping;
 renderer.toneMappingExposure = 1.02;
 renderer.shadowMap.enabled = true;
 renderer.shadowMap.type = T.VSMShadowMap;
 renderer.shadowMap.autoUpdate = false;

 try {
  await loadHdri(renderer, scene);
 } catch (err) {
  console.warn('lighting hdri', err);
  scene.environmentIntensity = Math.max(scene.environmentIntensity || 0.2, 0.45);
 }

 let tier = detectTier();
 let composer = null;
 let ssao = null;
 let bloom = null;
 let bokeh = null;
 let lastW = 0;
 let lastH = 0;
 let frames = 0;
 let fpsMark = performance.now();
 let lightsTuned = 0;

 const applyTier = () => {
  tuneLights(scene, renderer, tier);
  if (ssao) ssao.enabled = tier !== 'low';
  if (bloom) bloom.enabled = tier !== 'low';
  if (bokeh) bokeh.enabled = tier === 'high';
  if (ssao) ssao.intensity = tier === 'high' ? 0.38 : 0.28;
  if (bloom) {
   bloom.strength = tier === 'high' ? 0.11 : 0.07;
   bloom.threshold = 0.92;
   bloom.radius = 0.28;
  }
 };

 const ensureComposer = () => {
  if (composer || tier === 'low') return;
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  ssao = new SSAOPass(scene, camera);
  composer.addPass(ssao);
  const size = renderer.getSize(new T.Vector2());
  bloom = new UnrealBloomPass(size, 0.11, 0.28, 0.92);
  composer.addPass(bloom);
  bokeh = new BokehPass(scene, camera, {focus: 4.6, aperture: 0.00009, maxblur: 0.0032});
  composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  applyTier();
 };

 const resizeComposer = () => {
  if (!composer) return;
  const size = renderer.getDrawingBufferSize(new T.Vector2());
  if (size.x === lastW && size.y === lastH) return;
  lastW = size.x;
  lastH = size.y;
  composer.setPixelRatio(renderer.getPixelRatio());
  const css = renderer.getSize(new T.Vector2());
  composer.setSize(css.x, css.y);
 };

 ensureComposer();
 applyTier();

 const originalRender = renderer.render.bind(renderer);
 const originalSetSize = renderer.setSize.bind(renderer);
 let composing = false;

 renderer.setSize = (w, h, updateStyle) => {
  originalSetSize(w, h, updateStyle);
  lastW = 0;
  resizeComposer();
 };

 renderer.render = (scn, cam) => {
  if (!composing && scn === scene && cam === camera) {
   const now = performance.now();
   if (lightsTuned < 8) {
    tuneLights(scene, renderer, tier);
    lightsTuned++;
   }
   frames++;
   if (now - fpsMark > 2500) {
    const fps = frames * 1000 / (now - fpsMark);
    frames = 0;
    fpsMark = now;
    if (fps > 0 && fps < 24 && tier !== 'low') {
     tier = tier === 'high' ? 'medium' : 'low';
     if (tier === 'low' && composer) {
      composer.dispose();
      composer = null;
      ssao = bloom = bokeh = null;
     }
     applyTier();
    } else if (fps > 50 && tier === 'medium' && detectTier() === 'high') {
     tier = 'high';
     ensureComposer();
     applyTier();
    }
   }
   if (bokeh?.enabled) {
    bokeh.uniforms.focus.value = camera.position.distanceTo(FOCUS_POINT);
    bokeh.uniforms.nearClip.value = camera.near;
    bokeh.uniforms.farClip.value = camera.far;
   }
   if (composer) {
    resizeComposer();
    composing = true;
    composer.render();
    composing = false;
    return;
   }
  }
  originalRender(scn, cam);
 };
}

export const init = initLighting;
