/* Phase B: Offline Pre-Filtered Procedural HDRI Environment Maps (512-1024px) via PMREMGenerator */
(function () {
  'use strict';

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColorRGB(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t))
    ];
  }

  function rgbStr(c, alpha) {
    if (alpha !== undefined) {
      return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')';
    }
    return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
  }

  const SKY_PALETTES = {
    day: {
      zenith: [62, 128, 212],
      midSky: [148, 198, 240],
      horizon: [242, 232, 210],
      ground: [112, 92, 68],
      nadir: [56, 46, 36],
      sunCol: [255, 246, 214],
      sunAlpha: 0.95,
      sunY: 0.24,
      sunX: 0.34,
      sunRadius: 0.085,
      hazeCol: [255, 240, 206],
      hazeAlpha: 0.28,
      bandCol: [255, 250, 235],
      bandAlpha: 0.16
    },
    sunset: {
      zenith: [46, 56, 108],
      midSky: [158, 92, 88],
      horizon: [245, 146, 72],
      ground: [84, 58, 42],
      nadir: [34, 24, 20],
      sunCol: [255, 204, 118],
      sunAlpha: 1.0,
      sunY: 0.43,
      sunX: 0.26,
      sunRadius: 0.12,
      hazeCol: [255, 124, 48],
      hazeAlpha: 0.42,
      bandCol: [255, 196, 128],
      bandAlpha: 0.24
    },
    night: {
      zenith: [10, 16, 36],
      midSky: [20, 32, 64],
      horizon: [44, 58, 92],
      ground: [22, 24, 30],
      nadir: [10, 12, 16],
      sunCol: [188, 214, 255],
      sunAlpha: 0.72,
      sunY: 0.26,
      sunX: 0.72,
      sunRadius: 0.07,
      hazeCol: [255, 190, 96], // soft distant highway sodium glow near horizon
      hazeAlpha: 0.22,
      bandCol: [110, 146, 212],
      bandAlpha: 0.14
    }
  };

  function blendPalette(pA, pB, t) {
    return {
      zenith: lerpColorRGB(pA.zenith, pB.zenith, t),
      midSky: lerpColorRGB(pA.midSky, pB.midSky, t),
      horizon: lerpColorRGB(pA.horizon, pB.horizon, t),
      ground: lerpColorRGB(pA.ground, pB.ground, t),
      nadir: lerpColorRGB(pA.nadir, pB.nadir, t),
      sunCol: lerpColorRGB(pA.sunCol, pB.sunCol, t),
      sunAlpha: lerp(pA.sunAlpha, pB.sunAlpha, t),
      sunY: lerp(pA.sunY, pB.sunY, t),
      sunX: lerp(pA.sunX, pB.sunX, t),
      sunRadius: lerp(pA.sunRadius, pB.sunRadius, t),
      hazeCol: lerpColorRGB(pA.hazeCol, pB.hazeCol, t),
      hazeAlpha: lerp(pA.hazeAlpha, pB.hazeAlpha, t),
      bandCol: lerpColorRGB(pA.bandCol, pB.bandCol, t),
      bandAlpha: lerp(pA.bandAlpha, pB.bandAlpha, t)
    };
  }

  function renderEquirectCanvas(palette, width) {
    const height = Math.round(width / 2);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Vertical sky-to-ground gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0.0, rgbStr(palette.zenith));
    skyGrad.addColorStop(0.32, rgbStr(palette.midSky));
    skyGrad.addColorStop(0.495, rgbStr(palette.horizon));
    skyGrad.addColorStop(0.515, rgbStr(palette.ground));
    skyGrad.addColorStop(1.0, rgbStr(palette.nadir));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Horizon warm/cool atmospheric haze band
    const hazeGrad = ctx.createLinearGradient(0, height * 0.34, 0, height * 0.62);
    hazeGrad.addColorStop(0.0, rgbStr(palette.hazeCol, 0));
    hazeGrad.addColorStop(0.52, rgbStr(palette.hazeCol, palette.hazeAlpha));
    hazeGrad.addColorStop(1.0, rgbStr(palette.hazeCol, 0));
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, height * 0.34, width, height * 0.28);

    // Subtle specular reflection strip across upper sky (gives crisp clearcoat ribbon on cab & hood)
    const bandGrad = ctx.createLinearGradient(0, height * 0.14, 0, height * 0.32);
    bandGrad.addColorStop(0.0, rgbStr(palette.bandCol, 0));
    bandGrad.addColorStop(0.5, rgbStr(palette.bandCol, palette.bandAlpha));
    bandGrad.addColorStop(1.0, rgbStr(palette.bandCol, 0));
    ctx.fillStyle = bandGrad;
    ctx.fillRect(0, height * 0.14, width, height * 0.18);

    // Primary sun/moon specular highlight lobe (equirectangular bright core for crisp paint/chrome specular)
    const sx = width * palette.sunX;
    const sy = height * palette.sunY;
    const sr = width * palette.sunRadius;
    const sunGrad = ctx.createRadialGradient(sx, sy, sr * 0.06, sx, sy, sr);
    sunGrad.addColorStop(0.0, rgbStr([255, 255, 250], palette.sunAlpha));
    sunGrad.addColorStop(0.25, rgbStr(palette.sunCol, palette.sunAlpha * 0.85));
    sunGrad.addColorStop(0.6, rgbStr(palette.hazeCol, palette.sunAlpha * 0.28));
    sunGrad.addColorStop(1.0, rgbStr(palette.hazeCol, 0));
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, height);

    // Soft secondary fill lobe opposite the sun for balanced roadside reflections
    const fx = width * ((palette.sunX + 0.5) % 1.0);
    const fy = height * 0.34;
    const fr = width * 0.18;
    const fillGrad = ctx.createRadialGradient(fx, fy, 4, fx, fy, fr);
    fillGrad.addColorStop(0.0, rgbStr(palette.midSky, 0.32));
    fillGrad.addColorStop(1.0, rgbStr(palette.midSky, 0));
    ctx.fillStyle = fillGrad;
    ctx.fillRect(0, 0, width, height);

    return canvas;
  }

  function createEnvLighting(renderer, initialTier) {
    let pmremGen = new THREE.PMREMGenerator(renderer);
    pmremGen.compileEquirectangularShader();

    let targets = {};
    let currentKey = 'day';
    let builtSize = 0;
    let builtSteps = 0;

    function bakeKey(key, palette, width) {
      const canvas = renderEquirectCanvas(palette, width);
      const tex = new THREE.CanvasTexture(canvas);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.encoding = THREE.sRGBEncoding;
      tex.needsUpdate = true;
      const rt = pmremGen.fromEquirectangular(tex);
      tex.dispose();
      return rt;
    }

    function disposeTargets() {
      Object.keys(targets).forEach(function (k) {
        if (targets[k] && typeof targets[k].dispose === 'function') {
          targets[k].dispose();
        }
      });
      targets = {};
    }

    function build(tierConfig) {
      const size = Math.max(512, Math.min(1024, (tierConfig && tierConfig.envSize) || 512));
      const steps = (tierConfig && tierConfig.envSteps) || 3;
      if (size === builtSize && steps === builtSteps && targets.day) return;

      disposeTargets();
      builtSize = size;
      builtSteps = steps;

      // Always bake primary 3 pre-filtered environment maps
      targets.day = bakeKey('day', SKY_PALETTES.day, size);
      targets.sunset = bakeKey('sunset', SKY_PALETTES.sunset, size);
      targets.night = bakeKey('night', SKY_PALETTES.night, size);

      // High & Ultra add 2 pre-baked transition states for smoother blending with zero runtime stalls
      if (steps >= 5) {
        targets.daySunset = bakeKey('daySunset', blendPalette(SKY_PALETTES.day, SKY_PALETTES.sunset, 0.5), size);
        targets.sunsetNight = bakeKey('sunsetNight', blendPalette(SKY_PALETTES.sunset, SKY_PALETTES.night, 0.5), size);
      }
      currentKey = '';
    }

    function chooseEnvKey(nightFactor, sunsetFactor) {
      if (builtSteps >= 5 && targets.daySunset && targets.sunsetNight) {
        if (nightFactor >= 0.72) return 'night';
        if (nightFactor >= 0.34) return 'sunsetNight';
        if (sunsetFactor >= 0.62) return 'sunset';
        if (sunsetFactor >= 0.28) return 'daySunset';
        return 'day';
      }
      // Balanced: 3 clean pre-filtered maps (day / sunset / night)
      if (nightFactor >= 0.52) return 'night';
      if (sunsetFactor >= 0.42) return 'sunset';
      return 'day';
    }

    function update(scene, nightFactor, sunsetFactor, rainIntensity, fogIntensity, tierConfig) {
      if (!targets.day) build(tierConfig);
      const nextKey = chooseEnvKey(nightFactor || 0, sunsetFactor || 0);
      if (nextKey !== currentKey && targets[nextKey]) {
        currentKey = nextKey;
        scene.environment = targets[nextKey].texture;
      }

      // Compute continuous env intensity multiplier so reflections adapt smoothly between swaps
      const baseInt = (tierConfig && tierConfig.envIntensity) || 0.9;
      const weatherMute = 1.0 - (rainIntensity || 0) * 0.22 - (fogIntensity || 0) * 0.28;
      const nightBoost = 0.68 + (1 - (nightFactor || 0)) * 0.32;
      return {
        envKey: currentKey,
        envLabel: currentKey.toUpperCase(),
        envIntensity: Math.max(0.28, baseInt * weatherMute * nightBoost)
      };
    }

    function rebuildForContextRestore(tierConfig) {
      builtSize = 0;
      builtSteps = 0;
      disposeTargets();
      if (pmremGen) {
        try { pmremGen.dispose(); } catch (e) {}
      }
      pmremGen = new THREE.PMREMGenerator(renderer);
      pmremGen.compileEquirectangularShader();
      build(tierConfig);
    }

    function dispose() {
      disposeTargets();
      if (pmremGen) {
        try { pmremGen.dispose(); } catch (e) {}
        pmremGen = null;
      }
    }

    build(initialTier);

    return {
      build,
      update,
      rebuildForContextRestore,
      dispose
    };
  }

  window.EnvLighting = { createEnvLighting };
})();
