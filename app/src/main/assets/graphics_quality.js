/* Highway Raja Phase A: WebGL Capability Detection, Quality Tiers, Dynamic Resolution & Resource Disposal */
(function () {
  'use strict';

  const TIER_ORDER = ['balanced', 'high', 'ultra'];

  const TIERS = {
    balanced: {
      id: 'balanced',
      label: 'Balanced',
      targetFps: 30,
      baseDprCap: 1.25,
      minScale: 0.65,
      maxScale: 1.0,
      maxAnisotropy: 2,
      shadowMapSize: 0, // Reserved for Phase C real shadows
      targetFrameMs: 33.3,
      downshiftMs: 38.5,
      upshiftMs: 22.0,
      // Phase B settings
      envSize: 512,
      envSteps: 3, // day, sunset, night
      envIntensity: 0.72,
      clearcoat: 0.0,
      clearcoatRoughness: 0.35,
      useColorGradingPass: false, // ACES + light tint only on Balanced (zero extra offscreen pass)
      gradingVignette: 0.0,
      useHalfFloatRT: false,
      // Phase C settings
      ssaoAllowed: false,
      ssaoStrength: 0.0,
      heightFogEnabled: true,
      particleCaps: { exhaust: 24, dust: 48, spray: 48, rain: 220 },
      // Phase D settings
      terrainLod: 'low',
      planarReflectionAllowed: false,
      planarInterval: 3,
      planarFallbackMs: 36.0,
      roadNormalStrength: 0.55
    },
    high: {
      id: 'high',
      label: 'High',
      targetFps: 45,
      baseDprCap: 1.75,
      minScale: 0.72,
      maxScale: 1.0,
      maxAnisotropy: 4,
      shadowMapSize: 1024, // Reserved for Phase C real shadows
      targetFrameMs: 22.2,
      downshiftMs: 27.0,
      upshiftMs: 17.5,
      // Phase B settings
      envSize: 512,
      envSteps: 5, // day, daySunset, sunset, sunsetNight, night
      envIntensity: 0.92,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
      useColorGradingPass: true,
      gradingVignette: 0.10,
      useHalfFloatRT: true,
      // Phase C settings
      ssaoAllowed: false,
      ssaoStrength: 0.0,
      heightFogEnabled: true,
      particleCaps: { exhaust: 40, dust: 80, spray: 80, rain: 420 },
      // Phase D settings
      terrainLod: 'mid',
      planarReflectionAllowed: false,
      planarInterval: 3,
      planarFallbackMs: 28.0,
      roadNormalStrength: 0.85
    },
    ultra: {
      id: 'ultra',
      label: 'Ultra',
      targetFps: 60,
      baseDprCap: 2.25,
      minScale: 0.75,
      maxScale: 1.0,
      maxAnisotropy: 8,
      shadowMapSize: 2048, // Reserved for Phase C real shadows
      targetFrameMs: 16.6,
      downshiftMs: 21.5,
      upshiftMs: 14.0,
      // Phase B settings
      envSize: 1024,
      envSteps: 5, // day, daySunset, sunset, sunsetNight, night
      envIntensity: 1.08,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      useColorGradingPass: true,
      gradingVignette: 0.14,
      useHalfFloatRT: true,
      // Phase C settings
      ssaoAllowed: true,
      ssaoStrength: 0.58,
      heightFogEnabled: true,
      particleCaps: { exhaust: 64, dust: 120, spray: 120, rain: 650 },
      // Phase D settings
      terrainLod: 'high',
      planarReflectionAllowed: true,
      planarInterval: 2, // updates every 2nd frame (3rd frame when warm)
      planarFallbackMs: 23.0,
      roadNormalStrength: 1.05
    }
  };

  const TEXTURE_SLOTS = [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'aoMap',
    'bumpMap',
    'displacementMap',
    'emissiveMap',
    'envMap',
    'alphaMap',
    'lightMap',
    'clearcoatNormalMap',
    'clearcoatRoughnessMap',
    'specularMap'
  ];

  let caps = {
    isWebGL2: false,
    rendererName: 'Unknown GPU',
    vendor: 'Unknown',
    maxTextureSize: 2048,
    maxAnisotropy: 1,
    maxSamples: 0,
    floatTextures: false,
    halfFloatTextures: false,
    depthTexture: false,
    highPrecision: false,
    deviceMemory: 0,
    hardwareConcurrency: 0,
    isSoftware: false,
    recommendedTier: 'high'
  };

  let activeTierId = 'ultra';
  let autoMode = true;
  let dynamicResEnabled = true;
  let renderScale = 1.0;
  let effectiveDpr = 1.0;
  let contextLost = false;
  let lastAppliedDpr = -1;
  let phaseBStatus = { envLabel: 'DAY', gradingMode: 'ACES', exposure: 1.0 };
  let ssaoUserEnabled = false;
  let ssaoFallbackActive = false;
  let ssaoSlowStreak = 0;
  let phaseCStatus = { activeParticles: 0, fogLabel: 'CLEAR' };
  let motionBlurUserEnabled = false;
  let planarFallbackActive = false;
  let planarSlowStreak = 0;
  let phaseDStatus = { planarState: 'OFF', motionBlurPct: 0, terrainLod: 'LOW' };

  // Frame-time sampling (rolling ring buffer + EMA to avoid GC spike thrashing)
  const SAMPLE_COUNT = 24;
  const frameSamples = new Float32Array(SAMPLE_COUNT);
  let sampleIdx = 0;
  let sampleFilled = 0;
  let avgFrameMs = 16.6;
  let emaFps = 60;
  let lastScaleAdjustMs = 0;
  let lastTierDropMs = 0;
  let slowFramesStreak = 0;
  let fastFramesStreak = 0;

  function detectCapabilities(renderer) {
    try {
      const gl = renderer.getContext();
      const rc = renderer.capabilities || {};
      const isWebGL2 = Boolean(rc.isWebGL2);
      let rendererName = 'Unknown GPU';
      let vendor = 'Unknown';
      try {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          rendererName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || rendererName);
          vendor = String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || vendor);
        } else {
          rendererName = String(gl.getParameter(gl.RENDERER) || rendererName);
          vendor = String(gl.getParameter(gl.VENDOR) || vendor);
        }
      } catch (e) {
        rendererName = String(gl.getParameter(gl.RENDERER) || rendererName);
      }

      const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 2048;
      const maxAnisotropy = typeof rc.getMaxAnisotropy === 'function' ? Number(rc.getMaxAnisotropy()) || 1 : 1;
      const maxSamples = isWebGL2 ? (Number(gl.getParameter(gl.MAX_SAMPLES)) || 0) : 0;
      const floatTextures = Boolean(
        gl.getExtension('EXT_color_buffer_float') || gl.getExtension('OES_texture_float')
      );
      const halfFloatTextures = Boolean(
        isWebGL2 ||
        gl.getExtension('EXT_color_buffer_half_float') ||
        gl.getExtension('OES_texture_half_float')
      );
      const depthTexture = Boolean(isWebGL2 || gl.getExtension('WEBGL_depth_texture'));
      const highPrecision = rc.precision === 'highp';
      const deviceMemory = Number(navigator.deviceMemory) || 0;
      const hardwareConcurrency = Number(navigator.hardwareConcurrency) || 0;

      const lowerGpu = rendererName.toLowerCase();
      const isSoftware =
        lowerGpu.indexOf('swiftshader') !== -1 ||
        lowerGpu.indexOf('llvmpipe') !== -1 ||
        lowerGpu.indexOf('software') !== -1;

      // Primary target is a high-end Android phone: default to Ultra when capabilities confirm support
      let recommendedTier = 'balanced';
      if (
        !isSoftware &&
        isWebGL2 &&
        maxTextureSize >= 4096 &&
        maxAnisotropy >= 4 &&
        halfFloatTextures &&
        highPrecision &&
        (deviceMemory === 0 || deviceMemory >= 4)
      ) {
        recommendedTier = 'ultra';
      } else if (!isSoftware && maxTextureSize >= 2048 && (isWebGL2 || maxAnisotropy >= 2)) {
        recommendedTier = 'high';
      }

      caps = {
        isWebGL2,
        rendererName,
        vendor,
        maxTextureSize,
        maxAnisotropy,
        maxSamples,
        floatTextures,
        halfFloatTextures,
        depthTexture,
        highPrecision,
        deviceMemory,
        hardwareConcurrency,
        isSoftware,
        recommendedTier
      };

      if (autoMode) {
        activeTierId = recommendedTier;
      }
      return caps;
    } catch (e) {
      caps.recommendedTier = 'balanced';
      if (autoMode) activeTierId = 'balanced';
      return caps;
    }
  }

  function getTierConfig(tierId) {
    return TIERS[tierId] || TIERS.balanced;
  }

  function computeEffectiveDpr(tier) {
    const nativeDpr = Math.max(1, window.devicePixelRatio || 1);
    const capped = Math.min(nativeDpr, tier.baseDprCap);
    return Math.max(0.75, Math.round(capped * renderScale * 100) / 100);
  }

  function applyRenderResolution(renderer, force) {
    if (!renderer || contextLost) return effectiveDpr;
    const tier = getTierConfig(activeTierId);
    effectiveDpr = computeEffectiveDpr(tier);
    if (force || Math.abs(effectiveDpr - lastAppliedDpr) >= 0.03) {
      lastAppliedDpr = effectiveDpr;
      renderer.setPixelRatio(effectiveDpr);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      const canvas = renderer.domElement;
      if (canvas) {
        canvas.style.width = '100%';
        canvas.style.height = '100%';
      }
    }
    return effectiveDpr;
  }

  function setTier(tierId, isAuto, renderer) {
    autoMode = Boolean(isAuto);
    if (autoMode) {
      activeTierId = caps.recommendedTier || 'high';
    } else if (TIERS[tierId]) {
      activeTierId = tierId;
    }
    renderScale = 1.0;
    slowFramesStreak = 0;
    fastFramesStreak = 0;
    if (activeTierId !== 'ultra') {
      ssaoSlowStreak = 0;
      planarSlowStreak = 0;
    } else {
      planarFallbackActive = false;
    }
    applyRenderResolution(renderer, true);
    return getTierConfig(activeTierId);
  }

  function setDynamicResolution(enabled, renderer) {
    dynamicResEnabled = Boolean(enabled);
    if (!dynamicResEnabled) {
      renderScale = 1.0;
      slowFramesStreak = 0;
      fastFramesStreak = 0;
      applyRenderResolution(renderer, true);
    }
  }

  function setContextLost(lost) {
    contextLost = Boolean(lost);
  }

  function getMaxAnisotropyForActiveTier() {
    const tier = getTierConfig(activeTierId);
    return Math.max(1, Math.min(caps.maxAnisotropy || 1, tier.maxAnisotropy));
  }

  function updateFrameTiming(rawFrameMs, nowMs, renderer, onTierChanged) {
    if (contextLost || !Number.isFinite(rawFrameMs) || rawFrameMs <= 0 || rawFrameMs > 250) {
      return;
    }
    frameSamples[sampleIdx] = rawFrameMs;
    sampleIdx = (sampleIdx + 1) % SAMPLE_COUNT;
    if (sampleFilled < SAMPLE_COUNT) sampleFilled++;

    let sum = 0;
    for (let i = 0; i < sampleFilled; i++) {
      sum += frameSamples[i];
    }
    avgFrameMs = sum / Math.max(1, sampleFilled);
    const instantFps = 1000 / Math.max(1, avgFrameMs);
    emaFps = emaFps * 0.85 + instantFps * 0.15;

    if (!dynamicResEnabled || sampleFilled < SAMPLE_COUNT) return;

    const tier = getTierConfig(activeTierId);

    // Optional Ultra SSAO automatic FPS fallback: disable smoothly if sustained frame time drops below ~37 FPS
    if (tier.ssaoAllowed && ssaoUserEnabled && !ssaoFallbackActive) {
      if (avgFrameMs > 27.0) {
        ssaoSlowStreak++;
        if (ssaoSlowStreak >= 22) {
          ssaoFallbackActive = true;
          ssaoSlowStreak = 0;
          if (typeof onTierChanged === 'function') {
            onTierChanged(tier);
          }
        }
      } else {
        ssaoSlowStreak = Math.max(0, ssaoSlowStreak - 1);
      }
    }

    // Ultra wet-road Planar Reflection automatic FPS fallback
    if (tier.planarReflectionAllowed && !planarFallbackActive) {
      if (avgFrameMs > tier.planarFallbackMs) {
        planarSlowStreak++;
        if (planarSlowStreak >= 24) {
          planarFallbackActive = true;
          planarSlowStreak = 0;
          if (typeof onTierChanged === 'function') {
            onTierChanged(tier);
          }
        }
      } else {
        planarSlowStreak = Math.max(0, planarSlowStreak - 1);
      }
    }

    if (avgFrameMs > tier.downshiftMs) {
      slowFramesStreak++;
      fastFramesStreak = 0;
    } else if (avgFrameMs < tier.upshiftMs) {
      fastFramesStreak++;
      slowFramesStreak = 0;
    } else {
      slowFramesStreak = Math.max(0, slowFramesStreak - 1);
      fastFramesStreak = Math.max(0, fastFramesStreak - 1);
    }

    // Dynamic render resolution step-down / step-up with hysteresis
    if (slowFramesStreak >= 18 && nowMs - lastScaleAdjustMs > 1500) {
      slowFramesStreak = 0;
      if (renderScale > tier.minScale + 0.01) {
        renderScale = Math.max(tier.minScale, Math.round((renderScale - 0.08) * 100) / 100);
        lastScaleAdjustMs = nowMs;
        applyRenderResolution(renderer, false);
      } else if (autoMode && nowMs - lastTierDropMs > 4000) {
        const idx = TIER_ORDER.indexOf(activeTierId);
        if (idx > 0) {
          activeTierId = TIER_ORDER[idx - 1];
          renderScale = 0.92;
          lastTierDropMs = nowMs;
          lastScaleAdjustMs = nowMs;
          applyRenderResolution(renderer, true);
          if (typeof onTierChanged === 'function') {
            onTierChanged(getTierConfig(activeTierId));
          }
        }
      }
    } else if (fastFramesStreak >= 45 && renderScale < tier.maxScale - 0.01 && nowMs - lastScaleAdjustMs > 2200) {
      fastFramesStreak = 0;
      renderScale = Math.min(tier.maxScale, Math.round((renderScale + 0.05) * 100) / 100);
      lastScaleAdjustMs = nowMs;
      applyRenderResolution(renderer, false);
    }
  }

  function applyAnisotropyToTree(root, maxAniso) {
    if (!root || !maxAniso) return;
    const seen = new Set();
    root.traverse(function (obj) {
      if (!obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (let i = 0; i < mats.length; i++) {
        const mat = mats[i];
        if (!mat || seen.has(mat)) continue;
        seen.add(mat);
        for (let s = 0; s < TEXTURE_SLOTS.length; s++) {
          const tex = mat[TEXTURE_SLOTS[s]];
          if (tex && tex.isTexture && tex.anisotropy !== maxAniso) {
            tex.anisotropy = maxAniso;
            tex.needsUpdate = true;
          }
        }
      }
    });
  }

  function markMaterialsDirty(root) {
    if (!root) return;
    const seenMat = new Set();
    const seenTex = new Set();
    root.traverse(function (obj) {
      if (!obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (let i = 0; i < mats.length; i++) {
        const mat = mats[i];
        if (!mat || seenMat.has(mat)) continue;
        seenMat.add(mat);
        mat.needsUpdate = true;
        for (let s = 0; s < TEXTURE_SLOTS.length; s++) {
          const tex = mat[TEXTURE_SLOTS[s]];
          if (tex && tex.isTexture && !seenTex.has(tex)) {
            seenTex.add(tex);
            tex.needsUpdate = true;
          }
        }
      }
    });
  }

  function disposeObjectTree(root) {
    if (!root) return { geometries: 0, materials: 0, textures: 0 };
    const seenGeo = new Set();
    const seenMat = new Set();
    const seenTex = new Set();
    let geoCount = 0;
    let matCount = 0;
    let texCount = 0;

    root.traverse(function (obj) {
      if (obj.geometry && !seenGeo.has(obj.geometry)) {
        seenGeo.add(obj.geometry);
        if (typeof obj.geometry.dispose === 'function') {
          obj.geometry.dispose();
          geoCount++;
        }
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (let i = 0; i < mats.length; i++) {
          const mat = mats[i];
          if (!mat || seenMat.has(mat)) continue;
          seenMat.add(mat);
          for (let s = 0; s < TEXTURE_SLOTS.length; s++) {
            const tex = mat[TEXTURE_SLOTS[s]];
            if (tex && tex.isTexture && !seenTex.has(tex)) {
              seenTex.add(tex);
              if (typeof tex.dispose === 'function') {
                tex.dispose();
                texCount++;
              }
            }
          }
          if (typeof mat.dispose === 'function') {
            mat.dispose();
            matCount++;
          }
        }
      }
    });

    return { geometries: geoCount, materials: matCount, textures: texCount };
  }

  function setPhaseBStatus(envLabel, gradingMode, exposure) {
    phaseBStatus.envLabel = String(envLabel || 'DAY');
    phaseBStatus.gradingMode = String(gradingMode || 'ACES');
    phaseBStatus.exposure = Math.round((Number(exposure) || 1.0) * 100) / 100;
  }

  function setSsaoEnabled(enabled) {
    ssaoUserEnabled = Boolean(enabled);
    ssaoFallbackActive = false;
    ssaoSlowStreak = 0;
  }

  function isSsaoEffectivelyActive() {
    const tierCfg = getTierConfig(activeTierId);
    return Boolean(tierCfg.ssaoAllowed && ssaoUserEnabled && !ssaoFallbackActive && !contextLost);
  }

  function getSsaoStatusLabel() {
    const tierCfg = getTierConfig(activeTierId);
    if (!tierCfg.ssaoAllowed) return 'ULTRA ONLY';
    if (!ssaoUserEnabled) return 'OFF';
    if (ssaoFallbackActive) return 'AUTO-OFF';
    return 'ON';
  }

  function setPhaseCStatus(activeParticles, fogLabel) {
    phaseCStatus.activeParticles = Math.max(0, Math.round(Number(activeParticles) || 0));
    phaseCStatus.fogLabel = String(fogLabel || 'CLEAR');
  }

  function setMotionBlurEnabled(enabled) {
    motionBlurUserEnabled = Boolean(enabled);
  }

  function isMotionBlurEnabled() {
    return motionBlurUserEnabled;
  }

  function isPlanarEffectivelyActive(rainIntensity) {
    const tierCfg = getTierConfig(activeTierId);
    return Boolean(
      tierCfg.planarReflectionAllowed &&
      !planarFallbackActive &&
      !contextLost &&
      (rainIntensity || 0) > 0.08
    );
  }

  function getPlanarStatusLabel(rainIntensity) {
    const tierCfg = getTierConfig(activeTierId);
    if (!tierCfg.planarReflectionAllowed) return 'ULTRA';
    if (planarFallbackActive) return 'AUTO-OFF';
    if ((rainIntensity || 0) <= 0.08) return 'DRY';
    return 'ON';
  }

  function getPlanarFrameInterval() {
    const tierCfg = getTierConfig(activeTierId);
    if (avgFrameMs > 18.5) return 3;
    return tierCfg.planarInterval || 2;
  }

  function setPhaseDStatus(planarState, motionBlurPct, terrainLod) {
    phaseDStatus.planarState = String(planarState || 'OFF');
    phaseDStatus.motionBlurPct = Math.max(0, Math.min(100, Math.round(Number(motionBlurPct) || 0)));
    phaseDStatus.terrainLod = String(terrainLod || 'LOW').toUpperCase();
  }

  function getDebugStats(renderer) {
    const info = renderer && renderer.info ? renderer.info : null;
    const tierCfg = getTierConfig(activeTierId);
    const shortGpu = caps.rendererName.replace(/^ANGLE\s*\(/i, '').replace(/\)$/, '').slice(0, 42);
    return {
      fps: Math.round(emaFps),
      frameMs: Math.round(avgFrameMs * 10) / 10,
      tier: activeTierId,
      recommendedTier: caps.recommendedTier,
      autoMode,
      renderScale: Math.round(renderScale * 100) / 100,
      effectiveDpr,
      drawCalls: info && info.render ? info.render.calls : 0,
      triangles: info && info.render ? info.render.triangles : 0,
      textures: info && info.memory ? info.memory.textures : 0,
      geometries: info && info.memory ? info.memory.geometries : 0,
      contextLost,
      dynamicResEnabled,
      gpuSummary: shortGpu,
      webgl2: caps.isWebGL2,
      maxTextureSize: caps.maxTextureSize,
      maxAnisotropy: caps.maxAnisotropy,
      envLabel: phaseBStatus.envLabel,
      gradingMode: phaseBStatus.gradingMode,
      clearcoat: tierCfg.clearcoat,
      exposure: phaseBStatus.exposure,
      ssaoEnabled: ssaoUserEnabled,
      ssaoStatus: getSsaoStatusLabel(),
      particles: phaseCStatus.activeParticles,
      fogLabel: phaseCStatus.fogLabel,
      motionBlurEnabled: motionBlurUserEnabled,
      motionBlurPct: phaseDStatus.motionBlurPct,
      planarStatus: phaseDStatus.planarState,
      terrainLod: phaseDStatus.terrainLod
    };
  }

  function getCapabilities() {
    return Object.assign({}, caps);
  }

  window.GraphicsQuality = {
    TIERS,
    detectCapabilities,
    getCapabilities,
    getTierConfig: function () { return getTierConfig(activeTierId); },
    getActiveTierId: function () { return activeTierId; },
    isAutoMode: function () { return autoMode; },
    isDynamicResEnabled: function () { return dynamicResEnabled; },
    getMaxAnisotropyForActiveTier,
    setTier,
    setDynamicResolution,
    setContextLost,
    applyRenderResolution,
    updateFrameTiming,
    applyAnisotropyToTree,
    markMaterialsDirty,
    disposeObjectTree,
    setPhaseBStatus,
    setSsaoEnabled,
    isSsaoEffectivelyActive,
    getSsaoStatusLabel,
    setPhaseCStatus,
    setMotionBlurEnabled,
    isMotionBlurEnabled,
    isPlanarEffectivelyActive,
    getPlanarStatusLabel,
    getPlanarFrameInterval,
    setPhaseDStatus,
    getDebugStats
  };
})();
