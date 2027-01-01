/* Phase D: Ultra-Only Half-Resolution Throttled Planar Reflection for Wet Road & Puddles */
(function () {
  'use strict';

  const REFL_CACHE_KEY = 'planar_refl_v1';

  function createPlanarReflection(renderer) {
    const drawSize = new THREE.Vector2();
    const reflCam = new THREE.PerspectiveCamera(62, 1, 0.25, 460);
    const camDir = new THREE.Vector3();
    const camTarget = new THREE.Vector3();
    const reflMatrix = new THREE.Matrix4();
    const fallbackTex = new THREE.DataTexture(new Uint8Array([128, 128, 140, 255]), 1, 1, THREE.RGBAFormat);
    fallbackTex.needsUpdate = true;

    const uniforms = {
      tPlanarRefl: { value: fallbackTex },
      uPlanarStrength: { value: 0.0 },
      uReflMatrix: { value: reflMatrix }
    };

    let renderTarget = null;
    let lastW = 0;
    let lastH = 0;
    let frameCounter = 0;
    let hasValidCapture = false;
    const hiddenNodes = [];

    function ensureTarget() {
      renderer.getDrawingBufferSize(drawSize);
      // Half-resolution planar reflection budget for high-end Android phones
      const w = Math.max(64, Math.floor(drawSize.x * 0.5));
      const h = Math.max(64, Math.floor(drawSize.y * 0.5));
      if (renderTarget && w === lastW && h === lastH) return renderTarget;
      if (renderTarget) renderTarget.dispose();
      lastW = w;
      lastH = h;
      hasValidCapture = false;
      renderTarget = new THREE.WebGLRenderTarget(w, h, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
        depthBuffer: true,
        stencilBuffer: false
      });
      return renderTarget;
    }

    function applyToRoadMaterial(roadMat) {
      if (!roadMat || roadMat.userData.planarPatched) return;
      roadMat.userData.planarPatched = true;

      const prevCacheKey = roadMat.customProgramCacheKey ? roadMat.customProgramCacheKey.bind(roadMat) : null;
      roadMat.customProgramCacheKey = function () {
        return (prevCacheKey ? prevCacheKey() : '') + '_' + REFL_CACHE_KEY;
      };

      const prevCompile = roadMat.onBeforeCompile;
      roadMat.onBeforeCompile = function (shader, r) {
        if (typeof prevCompile === 'function') {
          prevCompile(shader, r);
        }
        shader.uniforms.tPlanarRefl = uniforms.tPlanarRefl;
        shader.uniforms.uPlanarStrength = uniforms.uPlanarStrength;
        shader.uniforms.uReflMatrix = uniforms.uReflMatrix;

        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform mat4 uReflMatrix;\nvarying vec4 vReflClip;'
          )
          .replace(
            '#include <fog_vertex>',
            '#include <fog_vertex>\nvReflClip = uReflMatrix * modelMatrix * vec4( transformed, 1.0 );'
          );

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform sampler2D tPlanarRefl;\nuniform float uPlanarStrength;\nvarying vec4 vReflClip;'
          )
          .replace(
            '#include <output_fragment>',
            [
              'if ( uPlanarStrength > 0.005 ) {',
              '  vec2 _rUv = ( vReflClip.xy / max( 0.0001, vReflClip.w ) ) * 0.5 + 0.5;',
              '  if ( _rUv.x >= 0.0 && _rUv.x <= 1.0 && _rUv.y >= 0.0 && _rUv.y <= 1.0 ) {',
              '    vec2 _distOff = normal.xy * ( 0.015 + roughnessFactor * 0.028 );',
              '    vec3 _reflCol = texture2D( tPlanarRefl, clamp( _rUv + _distOff, 0.002, 0.998 ) ).rgb;',
              '    float _wetMask = smoothstep( 0.56, 0.14, roughnessFactor );',
              '    vec3 _V = normalize( vViewPosition );',
              '    float _fres = pow( clamp( 1.0 - max( 0.0, dot( normalize( normal ), _V ) ), 0.0, 1.0 ), 2.6 );',
              '    float _mixA = clamp( _wetMask * ( 0.16 + _fres * 0.58 ) * uPlanarStrength, 0.0, 0.62 );',
              '    outgoingLight = mix( outgoingLight, _reflCol, _mixA );',
              '  }',
              '}',
              '#include <output_fragment>'
            ].join('\n')
          );
      };
      roadMat.needsUpdate = true;
    }

    function updateAndRender(scene, camera, planeY, rainIntensity, active, frameInterval, skipMeshes) {
      if (!active || (rainIntensity || 0) <= 0.08) {
        uniforms.uPlanarStrength.value = 0.0;
        uniforms.tPlanarRefl.value = fallbackTex;
        return;
      }

      const rt = ensureTarget();
      const interval = Math.max(2, Math.min(3, frameInterval || 2));
      frameCounter = (frameCounter + 1) % interval;
      const shouldCapture = !hasValidCapture || frameCounter === 0;

      if (shouldCapture) {
        // Mirror main camera across horizontal wet-road plane at truck elevation
        camera.getWorldDirection(camDir);
        camTarget.copy(camera.position).addScaledVector(camDir, 40.0);

        reflCam.fov = camera.fov;
        reflCam.aspect = camera.aspect;
        reflCam.near = camera.near;
        reflCam.far = camera.far;
        reflCam.position.set(camera.position.x, 2.0 * planeY - camera.position.y, camera.position.z);
        reflCam.up.set(0, 1, 0);
        reflCam.lookAt(camTarget.x, 2.0 * planeY - camTarget.y, camTarget.z);
        reflCam.updateProjectionMatrix();
        reflCam.updateMatrixWorld(true);

        reflMatrix.multiplyMatrices(reflCam.projectionMatrix, reflCam.matrixWorldInverse);

        hiddenNodes.length = 0;
        if (skipMeshes) {
          for (let i = 0; i < skipMeshes.length; i++) {
            const m = skipMeshes[i];
            if (m && m.visible) {
              m.visible = false;
              hiddenNodes.push(m);
            }
          }
        }

        const prevTone = renderer.toneMapping;
        const prevEnc = renderer.outputEncoding;
        const prevTarget = renderer.getRenderTarget();

        renderer.toneMapping = THREE.NoToneMapping;
        renderer.outputEncoding = THREE.LinearEncoding;
        renderer.setRenderTarget(rt);
        renderer.clear(true, true, false);
        renderer.render(scene, reflCam);

        renderer.setRenderTarget(prevTarget);
        renderer.toneMapping = prevTone;
        renderer.outputEncoding = prevEnc;

        for (let i = 0; i < hiddenNodes.length; i++) {
          hiddenNodes[i].visible = true;
        }
        hiddenNodes.length = 0;
        hasValidCapture = true;
      }

      uniforms.tPlanarRefl.value = rt.texture;
      // Smooth fade-in as road becomes wet
      uniforms.uPlanarStrength.value = Math.min(0.82, Math.max(0.0, (rainIntensity - 0.08) * 1.15));
    }

    function resize() {
      lastW = 0;
      lastH = 0;
      hasValidCapture = false;
    }

    function onContextRestored() {
      lastW = 0;
      lastH = 0;
      hasValidCapture = false;
      if (renderTarget) {
        try { renderTarget.dispose(); } catch (e) {}
        renderTarget = null;
      }
      fallbackTex.needsUpdate = true;
    }

    function dispose() {
      if (renderTarget) {
        renderTarget.dispose();
        renderTarget = null;
      }
      fallbackTex.dispose();
    }

    return {
      applyToRoadMaterial,
      updateAndRender,
      resize,
      onContextRestored,
      dispose
    };
  }

  window.PlanarReflection = { createPlanarReflection };
})();
