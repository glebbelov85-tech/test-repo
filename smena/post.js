// «Ночная смена» — постобработка: HDR-кадр, свечение, тональная кривая, зерно, виньетка,
// а для камер — выпуклый кинескоп, строки развёртки, помехи и срыв картинки.
'use strict';
const POST = (() => {
  let R, rt, half1, half2, quar1, quar2, cam, quad, qscene;
  let mBright, mBlur, mFinal, hdr = false, bloom = true, W = 2, H = 2;

  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const FS_BRIGHT = `
    varying vec2 vUv; uniform sampler2D t; uniform float thr;
    void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b));
      float k = smoothstep(thr, thr + 0.6, l); gl_FragColor = vec4(min(c, vec3(8.0)) * k, 1.0); }`;
  const FS_BLUR = `
    varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
    void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227;
      c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316;
      c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.0703;
      gl_FragColor = vec4(c, 1.0); }`;
  const FS_FINAL = `
    varying vec2 vUv;
    uniform sampler2D tScene, tB1, tB2;
    uniform float time, mode, grain, glitch, dust, red, exposure, bloomK, dark, roll;
    uniform vec2 res;
    float hash(vec2 p){ return fract(sin(dot(mod(p, 1024.0), vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main(){
      vec2 uv = vUv; float edge = 1.0;
      if (mode > 0.5) {
        vec2 c = uv - 0.5; float r2 = dot(c, c);
        uv = 0.5 + c * (1.0 + 0.16 * r2 + 0.1 * r2 * r2) * 0.965;          // выпуклый экран
        vec2 e = smoothstep(vec2(0.0), vec2(0.012), uv) * smoothstep(vec2(0.0), vec2(0.012), 1.0 - uv);
        edge = e.x * e.y;
        float line = floor(uv.y * 120.0);
        float tear = step(1.0 - 0.25 * glitch, hash(vec2(line, floor(time * 24.0))));
        uv.x += (hash(vec2(line, time)) - 0.5) * 0.2 * tear;               // срыв строк
        uv.x += sin(uv.y * 40.0 + time * 7.0) * 0.0009;
        uv.y = fract(uv.y + roll);
      }
      vec2 dir = uv - 0.5;
      float ab = (mode > 0.5 ? 0.006 : 0.0014) * (0.3 + dot(dir, dir) * 4.0) + red * 0.012;
      vec3 col;
      col.r = texture2D(tScene, uv + dir * ab).r;
      col.g = texture2D(tScene, uv).g;
      col.b = texture2D(tScene, uv - dir * ab).b;
      vec3 bl = texture2D(tB1, uv).rgb * 0.55 + texture2D(tB2, uv).rgb * 0.9;
      col += bl * bloomK;
      col *= exposure;
      if (mode > 0.5) {
        float l = dot(col, vec3(0.3, 0.59, 0.11));
        col = mix(vec3(l), col, 0.38) * vec3(0.86, 1.0, 0.92);              // выцветшая плёнка
      }
      col = aces(col);
      float lum = dot(col, vec3(0.3, 0.59, 0.11));
      if (mode < 0.5) col *= mix(vec3(0.88, 0.98, 1.12), vec3(1.07, 1.0, 0.9), smoothstep(0.0, 0.55, lum));  // холодные тени, тёплый свет
      col = mix(col, col * col * (3.0 - 2.0 * col), mode > 0.5 ? 0.45 : 0.22);                               // контраст
      float v = dot(dir, dir);
      col *= mode > 0.5 ? mix(1.0, smoothstep(0.78, 0.12, v), 0.9) : mix(1.0, smoothstep(0.62, 0.1, v), 0.9); // виньетка
      float n = hash(gl_FragCoord.xy + fract(time) * 311.0);
      if (mode > 0.5) {
        col *= 0.82 + 0.18 * sin(gl_FragCoord.y * 2.094);                   // строки развёртки
        float band = smoothstep(0.0, 0.05, fract(uv.y * 1.0 - time * 0.11)) ;
        col *= 0.92 + 0.08 * band;
        float st = hash(floor(gl_FragCoord.xy / 2.0) + floor(time * 30.0) * 7.3);
        col = mix(col, vec3(st), clamp(glitch * 0.7 + dark * 0.55, 0.0, 0.95));
        col = mix(col, vec3(0.93, 0.91, 0.86) * (0.9 + 0.1 * n), dust);     // пыль в объектив
        col *= edge;
      }
      col = mix(col, col * vec3(1.25, 0.22, 0.18) + vec3(0.06, 0.0, 0.0), red);
      col = pow(max(col, 0.0), vec3(1.0 / 2.2));
      col += (n - 0.5) * grain * (mode > 0.5 ? edge : 1.0);
      gl_FragColor = vec4(col, 1.0);
    }`;

  function mk(fs, uniforms) {
    return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  }
  function init(renderer) {
    R = renderer;
    const gl = R.getContext(), w2 = R.capabilities.isWebGL2;
    hdr = w2 ? !!gl.getExtension('EXT_color_buffer_float') : !!(gl.getExtension('OES_texture_half_float') && gl.getExtension('EXT_color_buffer_half_float'));
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    qscene = new THREE.Scene();
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); quad.frustumCulled = false; qscene.add(quad);
    mBright = mk(FS_BRIGHT, { t: { value: null }, thr: { value: 1.0 } });
    mBlur = mk(FS_BLUR, { t: { value: null }, d: { value: new THREE.Vector2() } });
    mFinal = mk(FS_FINAL, {
      tScene: { value: null }, tB1: { value: null }, tB2: { value: null }, time: { value: 0 }, mode: { value: 0 },
      grain: { value: 0.05 }, glitch: { value: 0 }, dust: { value: 0 }, red: { value: 0 }, exposure: { value: 1 }, bloomK: { value: 1 },
      dark: { value: 0 }, roll: { value: 0 }, res: { value: new THREE.Vector2(2, 2) },
    });
  }
  function target(w, h, depth, ms) {
    const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: depth, stencilBuffer: false };
    if (ms && R.capabilities.isWebGL2) { const t = new THREE.WebGLMultisampleRenderTarget(w, h, o); t.samples = 4; return t; }
    return new THREE.WebGLRenderTarget(w, h, o);
  }
  function setSize(w, h, quality) {
    W = Math.max(2, Math.floor(w)); H = Math.max(2, Math.floor(h));
    [rt, half1, half2, quar1, quar2].forEach(t => t && t.dispose());
    rt = target(W, H, true, quality > 0);
    half1 = target(W >> 1, H >> 1); half2 = target(W >> 1, H >> 1);
    quar1 = target(W >> 3, H >> 3); quar2 = target(W >> 3, H >> 3);
    mFinal.uniforms.res.value.set(W, H);
    bloom = quality > 0;
  }
  function pass(mat, to) { quad.material = mat; R.setRenderTarget(to); R.render(qscene, cam); }
  function blur(src, tmp, n) {
    for (let i = 0; i < n; i++) {
      mBlur.uniforms.t.value = src.texture; mBlur.uniforms.d.value.set(1 / src.width, 0); pass(mBlur, tmp);
      mBlur.uniforms.t.value = tmp.texture; mBlur.uniforms.d.value.set(0, 1 / src.height); pass(mBlur, src);
    }
  }
  // o: { mode, time, grain, glitch, dust, red, exposure, dark, roll }
  function render(scene, camera, o) {
    R.setRenderTarget(rt); R.render(scene, camera);
    const u = mFinal.uniforms;
    if (bloom) {
      mBright.uniforms.t.value = rt.texture; mBright.uniforms.thr.value = hdr ? 1.0 : 0.82; pass(mBright, half1);
      blur(half1, half2, 1);
      mBlur.uniforms.t.value = half1.texture; mBlur.uniforms.d.value.set(0, 0); pass(mBlur, quar1);
      blur(quar1, quar2, 2);
    }
    u.tScene.value = rt.texture; u.tB1.value = half1.texture; u.tB2.value = quar1.texture;
    u.bloomK.value = bloom ? (hdr ? 1 : 1.6) : 0;
    u.time.value = o.time % 1000; u.mode.value = o.mode || 0; u.grain.value = o.grain === undefined ? 0.05 : o.grain;
    u.glitch.value = o.glitch || 0; u.dust.value = o.dust || 0; u.red.value = o.red || 0;
    u.exposure.value = o.exposure || 1; u.dark.value = o.dark || 0; u.roll.value = o.roll || 0;
    pass(mFinal, null);
  }
  return { init, setSize, render, get hdr() { return hdr; } };
})();
