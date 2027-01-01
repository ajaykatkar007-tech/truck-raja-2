/* Phase C: Optional Half-Resolution Depth-Only SSAO Pass (Ultra Tier Only, zero WebGL extensions required) */
(function () {
  'use strict';

  const SSAO_VERT = [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = vec4(position.xy, 0.0, 1.0);',
    '}'
  ].join('\n');

  // Lightweight 8-tap rotated Poisson hemisphere depth-difference AO with distance fade-out
  const SSAO_FRAG = [
    'precision mediump float;',
    'uniform sampler2D tDepth;',
    'uniform vec2 uTexelSize;',
    'uniform float uNear;',
    'uniform float uFar;',
    'uniform float uRadius;',
    'uniform float uBias;',
    'varying vec2 vUv;',
    'float unpackDepth(vec4 rgba) {',
    '  const vec4 bitShift = vec4(1.0 / (256.0 * 256.0 * 256.0), 1.0 / (256.0 * 256.0), 1.0 / 256.0, 1.0);',
    '  return dot(rgba, bitShift);',
    '}',
    'float linearizeDepth(float d) {',
    '  float z = d * 2.0 - 1.0;',
    '  return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - z * (uFar - uNear)));',
    '}',
    'void main() {',
    '  float rawCenter = unpackDepth(texture2D(tDepth, vUv));',
    '  if (rawCenter >= 0.998) {',
    '    gl_FragColor = vec4(1.0);',
    '    return;',
    '  }',
    '  float centerDist = linearizeDepth(rawCenter);',
    '  float distFade = 1.0 - smoothstep(26.0, 68.0, centerDist);',
    '  if (distFade <= 0.01) {',
    '    gl_FragColor = vec4(1.0);',
    '    return;',
    '  }',
    '  float ang = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.28318;',
    '  float ca = cos(ang);',
    '  float sa = sin(ang);',
    '  mat2 rot = mat2(ca, -sa, sa, ca);',
    '  float sampleScale = clamp(uRadius / max(1.5, centerDist), 0.75, 4.2);',
    '  vec2 offsets[8];',
    '  offsets[0] = vec2( 0.35,  0.18);',
    '  offsets[1] = vec2(-0.32,  0.22);',
    '  offsets[2] = vec2( 0.14, -0.38);',
    '  offsets[3] = vec2(-0.18, -0.34);',
    '  offsets[4] = vec2( 0.78, -0.26);',
    '  offsets[5] = vec2(-0.74,  0.28);',
    '  offsets[6] = vec2( 0.28,  0.76);',
    '  offsets[7] = vec2(-0.26, -0.78);',
    '  float occ = 0.0;',
    '  for (int i = 0; i < 8; i++) {',
    '    vec2 uv = vUv + (rot * offsets[i]) * uTexelSize * sampleScale;',
    '    float sampleDist = linearizeDepth(unpackDepth(texture2D(tDepth, uv)));',
    '    float delta = centerDist - sampleDist;',
    '    if (delta > uBias && delta < 3.6) {',
    '      occ += 1.0 - smoothstep(0.6, 3.6, delta);',
    '    }',
    '  }',
    '  float ao = 1.0 - (occ / 8.0) * 0.85 * distFade;',
    '  gl_FragColor = vec4(vec3(clamp(ao, 0.32, 1.0)), 1.0);',
    '}'
  ].join('\n');

  function createSsaoPass(renderer) {
    const depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking
    });
    const quadScene = new THREE.Scene();
    const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMat = new THREE.ShaderMaterial({
      vertexShader: SSAO_VERT,
      fragmentShader: SSAO_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDepth: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / 320, 1 / 240) },
        uNear: { value: 0.25 },
        uFar: { value: 460.0 },
        uRadius: { value: 18.0 },
        uBias: { value: 0.14 }
      }
    });
    const quadMesh = new THREE.Mesh(quadGeo, quadMat);
    quadMesh.frustumCulled = false;
    quadScene.add(quadMesh);

    const drawSize = new THREE.Vector2();
    const whiteBg = new THREE.Color(0xffffff);
    const hiddenNodes = [];
    let depthRT = null;
    let aoRT = null;
    let lastW = 0;
    let lastH = 0;

    function ensureTargets() {
      renderer.getDrawingBufferSize(drawSize);
      // Half-resolution for mobile GPU budget
      const w = Math.max(64, Math.floor(drawSize.x * 0.5));
      const h = Math.max(64, Math.floor(drawSize.y * 0.5));
      if (depthRT && aoRT && w === lastW && h === lastH) return;
      if (depthRT) depthRT.dispose();
      if (aoRT) aoRT.dispose();
      lastW = w;
      lastH = h;
      const rtOpts = {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
        depthBuffer: true,
        stencilBuffer: false
      };
      depthRT = new THREE.WebGLRenderTarget(w, h, rtOpts);
      aoRT = new THREE.WebGLRenderTarget(w, h, Object.assign({}, rtOpts, { depthBuffer: false }));
      quadMat.uniforms.uTexelSize.value.set(1 / w, 1 / h);
    }

    function render(scene, camera) {
      ensureTargets();
      hiddenNodes.length = 0;
      scene.traverse(function (obj) {
        if (obj.visible && obj.userData && obj.userData.skipDepthPass) {
          obj.visible = false;
          hiddenNodes.push(obj);
        }
      });

      const prevOverride = scene.overrideMaterial;
      const prevBg = scene.background;
      const prevFog = scene.fog;
      const prevTone = renderer.toneMapping;
      const prevEnc = renderer.outputEncoding;

      scene.overrideMaterial = depthMat;
      scene.background = whiteBg;
      scene.fog = null;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.outputEncoding = THREE.LinearEncoding;

      renderer.setRenderTarget(depthRT);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);

      scene.overrideMaterial = prevOverride;
      scene.background = prevBg;
      scene.fog = prevFog;

      for (let i = 0; i < hiddenNodes.length; i++) {
        hiddenNodes[i].visible = true;
      }
      hiddenNodes.length = 0;

      quadMat.uniforms.tDepth.value = depthRT.texture;
      quadMat.uniforms.uNear.value = camera.near;
      quadMat.uniforms.uFar.value = camera.far;
      renderer.setRenderTarget(aoRT);
      renderer.render(quadScene, quadCamera);

      renderer.toneMapping = prevTone;
      renderer.outputEncoding = prevEnc;
      renderer.setRenderTarget(null);
      return aoRT.texture;
    }

    function resize() {
      lastW = 0;
      lastH = 0;
    }

    function onContextRestored() {
      lastW = 0;
      lastH = 0;
      if (depthRT) { try { depthRT.dispose(); } catch (e) {} depthRT = null; }
      if (aoRT) { try { aoRT.dispose(); } catch (e) {} aoRT = null; }
      quadMat.needsUpdate = true;
      depthMat.needsUpdate = true;
    }

    function dispose() {
      if (depthRT) { depthRT.dispose(); depthRT = null; }
      if (aoRT) { aoRT.dispose(); aoRT = null; }
      quadGeo.dispose();
      quadMat.dispose();
      depthMat.dispose();
    }

    return {
      render,
      resize,
      onContextRestored,
      dispose
    };
  }

  window.SsaoPass = { createSsaoPass };
})();
