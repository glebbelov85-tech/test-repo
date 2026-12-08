// Обработка картинки: мягкие тени в углах (AO по глубине), свечение ярких мест, виньетка, цвет, зерно.
// Включается на высокой графике. Если что-то не поддерживается, игра рисует как раньше.
(function () {
  'use strict';
  const T = THREE;
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  window.POST = function (renderer) {
    const gl2 = renderer.capabilities.isWebGL2;
    if (!gl2 && !renderer.extensions.get('WEBGL_depth_texture')) return null;
    const P = { ok: true, ao: 1, bloom: 1, glare: 0 };
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new T.Scene();
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); quad.frustumCulled = false; qs.add(quad);
    const opt = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, depthBuffer: false, stencilBuffer: false };
    const mk = () => new T.WebGLRenderTarget(4, 4, opt);

    let rtA;
    function makeMain(msaa) {
      const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, stencilBuffer: false };
      const r = msaa ? new T.WebGLMultisampleRenderTarget(4, 4, o) : new T.WebGLRenderTarget(4, 4, o);
      if (msaa) r.samples = 4;
      r.texture.encoding = T.sRGBEncoding;
      r.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
      r.depthTexture.minFilter = r.depthTexture.magFilter = T.NearestFilter;
      return r;
    }
    P.msaa = gl2;
    rtA = makeMain(P.msaa);
    const rtAO = mk(), rtB1 = mk(), rtB2 = mk(), rtC1 = mk(), rtC2 = mk();

    const mAO = new T.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { tD: { value: null }, px: { value: new T.Vector2() }, proj: { value: new T.Vector2() }, near: { value: 0.03 }, far: { value: 2500 } },
      vertexShader: VS,
      fragmentShader: [
        'precision highp float; varying vec2 vUv; uniform sampler2D tD; uniform vec2 px; uniform vec2 proj; uniform float near; uniform float far;',
        'float lin(float d){ float z = d*2.0-1.0; return 2.0*near*far/(far+near-z*(far-near)); }',
        'vec3 vp(vec2 uv){ float z = lin(texture2D(tD,uv).x); return vec3((uv*2.0-1.0)*proj*z, -z); }',
        'void main(){',
        ' float d0 = texture2D(tD,vUv).x; if(d0 > 0.99995){ gl_FragColor = vec4(1.0); return; }',
        ' vec3 p = vp(vUv);',
        ' vec3 x1 = vp(vUv+vec2(px.x,0.0)), x0 = vp(vUv-vec2(px.x,0.0)), y1 = vp(vUv+vec2(0.0,px.y)), y0 = vp(vUv-vec2(0.0,px.y));',
        ' vec3 dx = abs(x1.z-p.z) < abs(p.z-x0.z) ? x1-p : p-x0;',
        ' vec3 dy = abs(y1.z-p.z) < abs(p.z-y0.z) ? y1-p : p-y0;',
        ' vec3 n = normalize(cross(dx,dy));',
        ' float z = -p.z;',
        ' float rad = clamp(0.10+0.05*z, 0.12, 1.3);',
        ' vec2 ruv = min(vec2(0.11), rad/z/proj*0.5);',
        ' float ang = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715))))*6.2832;',
        ' float occ = 0.0;',
        ' for(int i=0;i<12;i++){',
        '  float t = (float(i)+0.5)/12.0; float a = ang+float(i)*2.39996;',
        '  vec3 q = vp(vUv+vec2(cos(a),sin(a))*sqrt(t)*ruv);',
        '  vec3 v = q-p; float l = length(v)+1e-5;',
        '  occ += max(0.0, dot(n,v)/l-0.14)*(1.0-smoothstep(rad*0.55,rad*1.5,l));',
        ' }',
        ' float ao = clamp(1.0-occ/12.0*2.1, 0.0, 1.0);',
        ' ao = mix(ao, 1.0, smoothstep(40.0,110.0,z));',
        ' gl_FragColor = vec4(ao,ao,ao,1.0);',
        '}'].join('\n'),
    });
    const mBright = new T.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, px: { value: new T.Vector2() } }, vertexShader: VS,
      fragmentShader: 'precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c = (texture2D(tC,vUv+px*vec2(-1.0,-1.0)).rgb+texture2D(tC,vUv+px*vec2(1.0,-1.0)).rgb+texture2D(tC,vUv+px*vec2(-1.0,1.0)).rgb+texture2D(tC,vUv+px*vec2(1.0,1.0)).rgb)*0.25; float l = max(c.r,max(c.g,c.b)); float k = smoothstep(0.84,1.0,l); gl_FragColor = vec4(c*k*k,1.0); }',
    });
    const mBlur = new T.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, dir: { value: new T.Vector2() } }, vertexShader: VS,
      fragmentShader: 'precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform vec2 dir; void main(){ vec3 c = texture2D(tC,vUv).rgb*0.227; c += (texture2D(tC,vUv+dir*1.385).rgb+texture2D(tC,vUv-dir*1.385).rgb)*0.316; c += (texture2D(tC,vUv+dir*3.231).rgb+texture2D(tC,vUv-dir*3.231).rgb)*0.0703; gl_FragColor = vec4(c,1.0); }',
    });
    const mOut = new T.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { tC: { value: null }, tAO: { value: null }, tB: { value: null }, tB2: { value: null }, apx: { value: new T.Vector2() }, ao: { value: 1 }, bloom: { value: 1 }, time: { value: 0 }, dark: { value: 0 } },
      vertexShader: VS,
      fragmentShader: [
        'precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform sampler2D tAO; uniform sampler2D tB; uniform sampler2D tB2; uniform vec2 apx; uniform float ao; uniform float bloom; uniform float time; uniform float dark;',
        'float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }',
        'void main(){',
        ' vec3 c = texture2D(tC,vUv).rgb;',
        ' float a = (texture2D(tAO,vUv+apx*vec2(-1.0,-1.0)).r+texture2D(tAO,vUv+apx*vec2(1.0,-1.0)).r+texture2D(tAO,vUv+apx*vec2(-1.0,1.0)).r+texture2D(tAO,vUv+apx*vec2(1.0,1.0)).r)*0.25;',
        ' a = mix(1.0, a, ao);',
        ' c *= mix(vec3(0.07,0.08,0.11), vec3(1.0), a);',
        ' vec3 b = texture2D(tB,vUv).rgb*0.55+texture2D(tB2,vUv).rgb*0.75;',
        ' c += b*bloom*(0.5+0.6*dark);',
        ' float l = dot(c, vec3(0.299,0.587,0.114));',
        ' c = mix(vec3(l), c, 1.07);',
        ' c = clamp(c, 0.0, 1.0); c = mix(c, c*c*(3.0-2.0*c), 0.22);',
        ' c += vec3(0.012,0.004,-0.012)*smoothstep(0.35,0.95,l) + vec3(-0.008,0.0,0.014)*(1.0-smoothstep(0.0,0.4,l));',
        ' vec2 q = vUv-0.5; float v = 1.0-dot(q,q)*0.42; c *= mix(1.0, v*v, 0.75);',
        ' c += (h(vUv*913.0+time)-0.5)*0.022;',
        ' gl_FragColor = vec4(c,1.0);',
        '}'].join('\n'),
    });

    let W = 0, H = 0;
    P.setSize = function (w, h) {
      w = Math.max(8, Math.floor(w)); h = Math.max(8, Math.floor(h));
      if (w === W && h === H) return; W = w; H = h;
      rtA.setSize(w, h);
      const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2), qw = Math.ceil(w / 4), qh = Math.ceil(h / 4), ew = Math.ceil(w / 8), eh = Math.ceil(h / 8);
      rtAO.setSize(hw, hh); rtB1.setSize(qw, qh); rtB2.setSize(qw, qh); rtC1.setSize(ew, eh); rtC2.setSize(ew, eh);
      mAO.uniforms.px.value.set(1 / hw, 1 / hh); mOut.uniforms.apx.value.set(0.5 / hw, 0.5 / hh); mBright.uniforms.px.value.set(1 / w, 1 / h);
    };
    function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qs, cam); }
    P.render = function (scene, camera, time, dark) {
      renderer.setRenderTarget(rtA); renderer.render(scene, camera);
      const u = mAO.uniforms;
      u.tD.value = rtA.depthTexture; u.near.value = camera.near; u.far.value = camera.far;
      const th = Math.tan((camera.fov * Math.PI) / 360); u.proj.value.set(th * camera.aspect, th);
      if (P.ao > 0) pass(mAO, rtAO);
      mBright.uniforms.tC.value = rtA.texture; pass(mBright, rtB1);
      mBlur.uniforms.tC.value = rtB1.texture; mBlur.uniforms.dir.value.set(1 / rtB1.width, 0); pass(mBlur, rtB2);
      mBlur.uniforms.tC.value = rtB2.texture; mBlur.uniforms.dir.value.set(0, 1 / rtB1.height); pass(mBlur, rtB1);
      mBlur.uniforms.tC.value = rtB1.texture; mBlur.uniforms.dir.value.set(1 / rtC1.width, 0); pass(mBlur, rtC1);
      mBlur.uniforms.tC.value = rtC1.texture; mBlur.uniforms.dir.value.set(0, 1 / rtC1.height); pass(mBlur, rtC2);
      mBlur.uniforms.tC.value = rtC2.texture; mBlur.uniforms.dir.value.set(1.6 / rtC1.width, 0); pass(mBlur, rtC1);
      mBlur.uniforms.tC.value = rtC1.texture; mBlur.uniforms.dir.value.set(0, 1.6 / rtC1.height); pass(mBlur, rtC2);
      const o = mOut.uniforms;
      o.tC.value = rtA.texture; o.tAO.value = rtAO.texture; o.tB.value = rtB1.texture; o.tB2.value = rtC2.texture;
      o.ao.value = P.ao; o.bloom.value = P.bloom; o.time.value = time % 10; o.dark.value = dark || 0;
      pass(mOut, null);
    };
    // проверка: если размножение сглаживания с глубиной не заработало, собираем цель без него
    P.selfTest = function () {
      const gl = renderer.getContext();
      try {
        P.setSize(16, 16);
        const s = new T.Scene(), c = new T.PerspectiveCamera(60, 1, 0.1, 10);
        while (gl.getError() !== gl.NO_ERROR) { /* clear */ }
        renderer.setRenderTarget(rtA); renderer.render(s, c); renderer.setRenderTarget(null);
        pass(mAO, rtAO); renderer.setRenderTarget(null);
        const e = gl.getError();
        if (e !== gl.NO_ERROR && P.msaa) { P.msaa = false; rtA.dispose(); rtA = makeMain(false); W = H = 0; P.setSize(16, 16); }
      } catch (err) { P.ok = false; }
      W = H = 0;
      return P.ok;
    };
    return P;
  };
})();
