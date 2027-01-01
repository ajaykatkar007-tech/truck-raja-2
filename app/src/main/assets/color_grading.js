/* Phase B: Tasteful Colour Grading Profiles (Daylight, Golden Sunset, Night, Rain, Fog) */
(function () {
  'use strict';

  // Restrained saturation & contrast so hand-painted Indian truck colors remain natural
  const PROFILES = {
    daylight: {
      exposure: 1.00,
      contrast: 1.02,
      saturation: 1.01,
      gain: [1.02, 1.00, 0.98],
      lift: [0.0, 0.0, 0.0],
      vignette: 0.06
    },
    sunset: {
      exposure: 0.98,
      contrast: 1.04,
      saturation: 1.05,
      gain: [1.07, 0.99, 0.91],
      lift: [0.014, 0.004, -0.003],
      vignette: 0.12
    },
    night: {
      exposure: 0.95,
      contrast: 1.03,
      saturation: 0.92,
      gain: [0.90, 0.95, 1.07],
      lift: [-0.008, -0.002, 0.014],
      vignette: 0.16
    },
    rain: {
      exposure: 0.92,
      contrast: 1.03,
      saturation: 0.88,
      gain: [0.94, 0.98, 1.04],
      lift: [-0.004, 0.0, 0.008],
      vignette: 0.14
    },
    fog: {
      exposure: 0.97,
      contrast: 0.95,
      saturation: 0.84,
      gain: [0.98, 1.00, 1.01],
      lift: [0.016, 0.018, 0.020],
      vignette: 0.09
    }
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function blendProfileInto(out, p, t) {
    out.exposure = lerp(out.exposure, p.exposure, t);
    out.contrast = lerp(out.contrast, p.contrast, t);
    out.saturation = lerp(out.saturation, p.saturation, t);
    out.vignette = lerp(out.vignette, p.vignette, t);
    out.gain[0] = lerp(out.gain[0], p.gain[0], t);
    out.gain[1] = lerp(out.gain[1], p.gain[1], t);
    out.gain[2] = lerp(out.gain[2], p.gain[2], t);
    out.lift[0] = lerp(out.lift[0], p.lift[0], t);
    out.lift[1] = lerp(out.lift[1], p.lift[1], t);
    out.lift[2] = lerp(out.lift[2], p.lift[2], t);
  }

  const GRADE_VERT = [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = vec4(position.xy, 0.0, 1.0);',
    '}'
  ].join('\n');

  // Single-pass ACES Filmic tone mapping + lift/gain + subtle contrast/saturation + soft vignette + sRGB encode
  const GRADE_FRAG = [
    'precision mediump float;',
    'uniform sampler2D tDiffuse;',
    'uniform sampler2D tSsao;',
    'uniform float uSsaoStrength;',
    'uniform float uMotionBlur;',
    'uniform vec2 uBlurCenter;',
    'uniform float uExposure;',
    'uniform float uContrast;',
    'uniform float uSaturation;',
    'uniform vec3 uGain;',
    'uniform vec3 uLift;',
    'uniform float uVignette;',
    'varying vec2 vUv;',
    'vec3 acesFilmic(vec3 x) {',
    '  const float a = 2.51;',
    '  const float b = 0.03;',
    '  const float c = 2.43;',
    '  const float d = 0.59;',
    '  const float e = 0.14;',
    '  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);',
    '}',
    'vec3 linearToSrgb(vec3 c) {',
    '  return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));',
    '}',
    'void main() {',
    '  vec3 col;',
    '  if (uMotionBlur > 0.0005) {',
    '    vec2 dir = vUv - uBlurCenter;',
    '    float edge = smoothstep(0.18, 0.72, length(dir));',
    '    vec2 stepUv = dir * (uMotionBlur * edge);',
    '    col  = texture2D(tDiffuse, vUv).rgb * 0.34;',
    '    col += texture2D(tDiffuse, clamp(vUv - stepUv * 0.35, 0.001, 0.999)).rgb * 0.24;',
    '    col += texture2D(tDiffuse, clamp(vUv - stepUv * 0.72, 0.001, 0.999)).rgb * 0.18;',
    '    col += texture2D(tDiffuse, clamp(vUv - stepUv * 1.15, 0.001, 0.999)).rgb * 0.14;',
    '    col += texture2D(tDiffuse, clamp(vUv - stepUv * 1.55, 0.001, 0.999)).rgb * 0.10;',
    '  } else {',
    '    col = texture2D(tDiffuse, vUv).rgb;',
    '  }',
    '  if (uSsaoStrength > 0.005) {',
    '    float ao = texture2D(tSsao, vUv).r;',
    '    col *= mix(1.0, ao, uSsaoStrength);',
    '  }',
    '  col *= uExposure;',
    '  col = acesFilmic(col);',
    '  col = col * uGain + uLift;',
    '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
    '  col = mix(vec3(luma), col, uSaturation);',
    '  col = (col - 0.5) * uContrast + 0.5;',
    '  vec2 dv = vUv - 0.5;',
    '  float vig = 1.0 - dot(dv, dv) * uVignette * 2.2;',
    '  col *= clamp(vig, 0.65, 1.0);',
    '  gl_FragColor = vec4(linearToSrgb(clamp(col, 0.0, 1.0)), 1.0);',
    '}'
  ].join('\n');

  function createColorGrading(renderer) {
    let renderTarget = null;
    let quadScene = null;
    let quadCamera = null;
    let quadMesh = null;
    let quadMat = null;
    let whiteFallbackTex = null;
    const drawBufSize = new THREE.Vector2();
    let lastW = 0;
    let lastH = 0;
    let lastHalfFloat = false;

    const current = {
      exposure: 1.0,
      contrast: 1.02,
      saturation: 1.01,
      gain: [1.0, 1.0, 1.0],
      lift: [0.0, 0.0, 0.0],
      vignette: 0.06
    };

    function ensurePassObjects() {
      if (quadScene) return;
      whiteFallbackTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
      whiteFallbackTex.needsUpdate = true;
      quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      quadScene = new THREE.Scene();
      const geo = new THREE.PlaneGeometry(2, 2);
      quadMat = new THREE.ShaderMaterial({
        vertexShader: GRADE_VERT,
        fragmentShader: GRADE_FRAG,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tDiffuse: { value: null },
          tSsao: { value: whiteFallbackTex },
          uSsaoStrength: { value: 0.0 },
          uMotionBlur: { value: 0.0 },
          uBlurCenter: { value: new THREE.Vector2(0.5, 0.55) },
          uExposure: { value: 1.0 },
          uContrast: { value: 1.02 },
          uSaturation: { value: 1.01 },
          uGain: { value: new THREE.Vector3(1, 1, 1) },
          uLift: { value: new THREE.Vector3(0, 0, 0) },
          uVignette: { value: 0.08 }
        }
      });
      quadMesh = new THREE.Mesh(geo, quadMat);
      quadMesh.frustumCulled = false;
      quadScene.add(quadMesh);
    }

    function ensureRenderTarget(tierConfig) {
      renderer.getDrawingBufferSize(drawBufSize);
      const w = Math.max(1, Math.floor(drawBufSize.x));
      const h = Math.max(1, Math.floor(drawBufSize.y));
      const caps = window.GraphicsQuality ? window.GraphicsQuality.getCapabilities() : null;
      const wantHalfFloat = Boolean(tierConfig && tierConfig.useHalfFloatRT && caps && caps.halfFloatTextures);

      if (renderTarget && w === lastW && h === lastH && wantHalfFloat === lastHalfFloat) {
        return renderTarget;
      }

      if (renderTarget) {
        renderTarget.dispose();
        renderTarget = null;
      }

      lastW = w;
      lastH = h;
      lastHalfFloat = wantHalfFloat;

      renderTarget = new THREE.WebGLRenderTarget(w, h, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: wantHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
        depthBuffer: true,
        stencilBuffer: false
      });
      return renderTarget;
    }

    function computeBlendedProfile(nightFactor, sunsetFactor, rainIntensity, fogIntensity) {
      current.exposure = PROFILES.daylight.exposure;
      current.contrast = PROFILES.daylight.contrast;
      current.saturation = PROFILES.daylight.saturation;
      current.vignette = PROFILES.daylight.vignette;
      current.gain[0] = PROFILES.daylight.gain[0];
      current.gain[1] = PROFILES.daylight.gain[1];
      current.gain[2] = PROFILES.daylight.gain[2];
      current.lift[0] = PROFILES.daylight.lift[0];
      current.lift[1] = PROFILES.daylight.lift[1];
      current.lift[2] = PROFILES.daylight.lift[2];

      if (sunsetFactor > 0.01) {
        blendProfileInto(current, PROFILES.sunset, Math.min(1, sunsetFactor * 0.85));
      }
      if (nightFactor > 0.01) {
        blendProfileInto(current, PROFILES.night, Math.min(1, nightFactor));
      }
      if (rainIntensity > 0.01) {
        blendProfileInto(current, PROFILES.rain, Math.min(1, rainIntensity * 0.78));
      }
      if (fogIntensity > 0.01) {
        blendProfileInto(current, PROFILES.fog, Math.min(1, fogIntensity * 0.72));
      }
      return current;
    }

    function render(scene, camera, envState, tierConfig, ssaoTex, ssaoStrength, motionBlurAmt, blurCenterY) {
      const profile = computeBlendedProfile(
        envState.nightFactor || 0,
        envState.sunsetFactor || 0,
        envState.rainIntensity || 0,
        envState.fogIntensity || 0
      );

      const mb = Math.max(0.0, Math.min(0.012, motionBlurAmt || 0.0));
      const wantBlurPass = mb > 0.0005;
      const usePostPass = Boolean((tierConfig && tierConfig.useColorGradingPass) || wantBlurPass);
      if (!usePostPass) {
        // Balanced tier (with Motion Blur off): zero extra offscreen pass! Direct ACES Filmic
        renderer.setRenderTarget(null);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = profile.exposure;
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.render(scene, camera);
        return { mode: 'ACES', exposure: profile.exposure };
      }

      // Single lightweight offscreen pass (linear -> optional blur -> optional SSAO -> ACES + grade -> sRGB)
      ensurePassObjects();
      const rt = ensureRenderTarget(tierConfig);

      renderer.toneMapping = THREE.NoToneMapping;
      renderer.outputEncoding = THREE.LinearEncoding;
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);

      const u = quadMat.uniforms;
      u.tDiffuse.value = rt.texture;
      u.tSsao.value = ssaoTex || whiteFallbackTex;
      u.uSsaoStrength.value = ssaoTex ? Math.max(0, Math.min(1, ssaoStrength || 0)) : 0.0;
      u.uMotionBlur.value = mb;
      u.uBlurCenter.value.set(0.5, blurCenterY || 0.55);
      u.uExposure.value = profile.exposure;
      u.uContrast.value = profile.contrast;
      u.uSaturation.value = profile.saturation;
      u.uGain.value.set(profile.gain[0], profile.gain[1], profile.gain[2]);
      u.uLift.value.set(profile.lift[0], profile.lift[1], profile.lift[2]);
      u.uVignette.value = Math.min((tierConfig && tierConfig.gradingVignette) || 0.0, profile.vignette);

      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCamera);
      const tag = ssaoTex ? (wantBlurPass ? 'GRD+AO+MB' : 'GRD+AO') : (wantBlurPass ? 'GRD+MB' : 'GRADE');
      return { mode: tag, exposure: profile.exposure };
    }

    function resize() {
      // Render target resizes lazily on next render() using getDrawingBufferSize()
      lastW = 0;
      lastH = 0;
    }

    function onContextRestored() {
      lastW = 0;
      lastH = 0;
      if (renderTarget) {
        try { renderTarget.dispose(); } catch (e) {}
        renderTarget = null;
      }
      if (whiteFallbackTex) whiteFallbackTex.needsUpdate = true;
      if (quadMat) quadMat.needsUpdate = true;
    }

    function dispose() {
      if (renderTarget) {
        renderTarget.dispose();
        renderTarget = null;
      }
      if (whiteFallbackTex) {
        whiteFallbackTex.dispose();
        whiteFallbackTex = null;
      }
      if (quadMesh && quadMesh.geometry) {
        quadMesh.geometry.dispose();
      }
      if (quadMat) {
        quadMat.dispose();
      }
      quadScene = null;
      quadCamera = null;
      quadMesh = null;
      quadMat = null;
    }

    return {
      render,
      resize,
      onContextRestored,
      dispose
    };
  }

  window.ColorGrading = { createColorGrading, PROFILES };
})();
