/* Phase C: Analytical Height + Distance Volumetric-Style Fog (No ray marching) */
(function () {
  'use strict';

  const FOG_CACHE_KEY = 'height_fog_v1';

  const FOG_PARS_VERT = [
    '#ifdef USE_FOG',
    '  varying float vFogDepth;',
    '  varying float vFogWorldY;',
    '#endif'
  ].join('\n');

  const FOG_VERT = [
    '#ifdef USE_FOG',
    '  vFogDepth = - mvPosition.z;',
    '  vec4 _hfWp = vec4( transformed, 1.0 );',
    '  #ifdef USE_INSTANCING',
    '    _hfWp = instanceMatrix * _hfWp;',
    '  #endif',
    '  _hfWp = modelMatrix * _hfWp;',
    '  vFogWorldY = _hfWp.y;',
    '#endif'
  ].join('\n');

  const FOG_PARS_FRAG = [
    '#ifdef USE_FOG',
    '  uniform vec3 fogColor;',
    '  uniform float uFogBaseY;',
    '  uniform float uFogHeightFalloff;',
    '  uniform float uFogHeightDensity;',
    '  uniform vec3 uFogScatterColor;',
    '  uniform float uFogScatterStrength;',
    '  varying float vFogDepth;',
    '  varying float vFogWorldY;',
    '  #ifdef FOG_EXP2',
    '    uniform float fogDensity;',
    '  #else',
    '    uniform float fogNear;',
    '    uniform float fogFar;',
    '  #endif',
    '#endif'
  ].join('\n');

  const FOG_FRAG = [
    '#ifdef USE_FOG',
    '  #ifdef FOG_EXP2',
    '    float distFog = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
    '  #else',
    '    float distFog = smoothstep( fogNear, fogFar, vFogDepth );',
    '  #endif',
    '  float hDelta = max( 0.0, vFogWorldY - uFogBaseY );',
    '  float heightMask = exp( - hDelta * uFogHeightFalloff );',
    '  float nearFade = smoothstep( 10.0, 52.0, vFogDepth );',
    '  float heightFog = ( 1.0 - exp( - uFogHeightDensity * vFogDepth ) ) * heightMask * nearFade;',
    '  float fogFactor = clamp( max( distFog, distFog * 0.65 + heightFog * 0.85 ), 0.0, 1.0 );',
    '  vec3 finalFogColor = mix( fogColor, uFogScatterColor, clamp( heightFog * uFogScatterStrength, 0.0, 0.42 ) );',
    '  gl_FragColor.rgb = mix( gl_FragColor.rgb, finalFogColor, fogFactor );',
    '#endif'
  ].join('\n');

  function createHeightFog() {
    const uniforms = {
      uFogBaseY: { value: 0.0 },
      uFogHeightFalloff: { value: 0.085 },
      uFogHeightDensity: { value: 0.0022 },
      uFogScatterColor: { value: new THREE.Color(0xfff0cc) },
      uFogScatterStrength: { value: 0.25 }
    };

    const cDayScatter = new THREE.Color(0xfff2d2);
    const cSunsetScatter = new THREE.Color(0xff9f59);
    const cNightScatter = new THREE.Color(0x3a4f78);
    const cFogScatter = new THREE.Color(0xd5dee4);
    const cRainScatter = new THREE.Color(0x6d7f92);
    const cTmp = new THREE.Color();

    const patchedMaterials = new WeakSet();
    let enabled = true;

    function applyToMaterial(mat) {
      if (!mat || patchedMaterials.has(mat)) return;
      if (mat.fog === false || mat.isShaderMaterial || mat.isPointsMaterial) return;
      patchedMaterials.add(mat);

      const prevCacheKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : null;
      mat.customProgramCacheKey = function () {
        return (prevCacheKey ? prevCacheKey() : '') + '_' + FOG_CACHE_KEY;
      };

      const prevCompile = mat.onBeforeCompile;
      mat.onBeforeCompile = function (shader, renderer) {
        if (typeof prevCompile === 'function') {
          prevCompile(shader, renderer);
        }
        if (
          shader.vertexShader.indexOf('#include <fog_vertex>') === -1 ||
          shader.fragmentShader.indexOf('#include <fog_fragment>') === -1
        ) {
          return;
        }
        shader.uniforms.uFogBaseY = uniforms.uFogBaseY;
        shader.uniforms.uFogHeightFalloff = uniforms.uFogHeightFalloff;
        shader.uniforms.uFogHeightDensity = uniforms.uFogHeightDensity;
        shader.uniforms.uFogScatterColor = uniforms.uFogScatterColor;
        shader.uniforms.uFogScatterStrength = uniforms.uFogScatterStrength;

        shader.vertexShader = shader.vertexShader
          .replace('#include <fog_pars_vertex>', FOG_PARS_VERT)
          .replace('#include <fog_vertex>', FOG_VERT);

        shader.fragmentShader = shader.fragmentShader
          .replace('#include <fog_pars_fragment>', FOG_PARS_FRAG)
          .replace('#include <fog_fragment>', FOG_FRAG);
      };
      mat.needsUpdate = true;
    }

    function applyToScene(root) {
      if (!root) return;
      root.traverse(function (obj) {
        if (!obj.material) return;
        if (Array.isArray(obj.material)) {
          for (let i = 0; i < obj.material.length; i++) {
            applyToMaterial(obj.material[i]);
          }
        } else {
          applyToMaterial(obj.material);
        }
      });
    }

    function update(roadBaseY, envState, weatherName) {
      if (!enabled) {
        uniforms.uFogHeightDensity.value = 0.0;
        uniforms.uFogScatterStrength.value = 0.0;
        return 'OFF';
      }
      const rain = envState.rainIntensity || 0;
      const fogAmt = envState.fogIntensity || 0;
      const night = envState.nightFactor || 0;
      const sunset = envState.sunsetFactor || 0;

      // Anchor ground mist slightly above road elevation so valley floor feels enveloped on slopes
      uniforms.uFogBaseY.value = (roadBaseY || 0) - 2.0;

      // Clear: light low mist | Rain: moderate overcast haze | Fog: dense tall valley fog
      uniforms.uFogHeightDensity.value =
        0.0018 + night * 0.0012 + rain * 0.0056 + fogAmt * 0.0155;
      // Smaller falloff in fog/rain lets mist rise higher across hills & trees
      uniforms.uFogHeightFalloff.value =
        Math.max(0.032, 0.095 - rain * 0.025 - fogAmt * 0.056);

      // Analytical horizon scatter tint (subtle warm glow at golden sunset, cool slate in rain/night)
      cTmp.copy(cDayScatter).lerp(cSunsetScatter, sunset * 0.85).lerp(cNightScatter, night);
      if (rain > 0.01) cTmp.lerp(cRainScatter, rain * 0.65);
      if (fogAmt > 0.01) cTmp.lerp(cFogScatter, fogAmt * (0.75 - night * 0.35));
      uniforms.uFogScatterColor.value.copy(cTmp);
      uniforms.uFogScatterStrength.value =
        0.22 + sunset * 0.24 + fogAmt * 0.14 - night * 0.14;

      if (fogAmt > 0.35) return 'FOG';
      if (rain > 0.35) return 'RAIN';
      return weatherName === 'CLEAR' ? 'MIST' : String(weatherName || 'MIST');
    }

    function setEnabled(flag) {
      enabled = Boolean(flag);
    }

    return {
      uniforms,
      applyToMaterial,
      applyToScene,
      update,
      setEnabled
    };
  }

  window.HeightFog = { createHeightFog };
})();
