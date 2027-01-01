/* Phase C: Zero-Allocation Pooled Particle System (Exhaust Smoke, Dry Dust, Wet Spray & Rain) */
(function () {
  'use strict';

  const MAX_CAPS = {
    exhaust: 64,
    dust: 120,
    spray: 120,
    rain: 650
  };

  const PUFF_VERT = [
    'attribute float aSize;',
    'attribute float aAlpha;',
    'uniform float uPixelScale;',
    'varying float vAlpha;',
    'void main() {',
    '  vAlpha = aAlpha;',
    '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
    '  float dist = max(1.0, -mvPosition.z);',
    '  gl_PointSize = clamp(aSize * uPixelScale / dist, 1.0, 96.0);',
    '  gl_Position = projectionMatrix * mvPosition;',
    '}'
  ].join('\n');

  const PUFF_FRAG = [
    'precision mediump float;',
    'uniform sampler2D uMap;',
    'uniform vec3 uColor;',
    'varying float vAlpha;',
    'void main() {',
    '  if (vAlpha <= 0.005) discard;',
    '  vec4 tex = texture2D(uMap, gl_PointCoord);',
    '  gl_FragColor = vec4(uColor, tex.a * vAlpha);',
    '}'
  ].join('\n');

  function makePuffLayer(maxCount, texture, colorHex, blending) {
    const pos = new Float32Array(maxCount * 3);
    const vel = new Float32Array(maxCount * 3);
    const age = new Float32Array(maxCount);
    const maxAge = new Float32Array(maxCount);
    const size = new Float32Array(maxCount);
    const alpha = new Float32Array(maxCount);
    const baseSize = new Float32Array(maxCount);
    const peakAlpha = new Float32Array(maxCount);

    for (let i = 0; i < maxCount; i++) {
      age[i] = 999;
      maxAge[i] = 1;
      pos[i * 3 + 1] = -999;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(pos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const sizeAttr = new THREE.BufferAttribute(size, 1);
    sizeAttr.setUsage(THREE.DynamicDrawUsage);
    const alphaAttr = new THREE.BufferAttribute(alpha, 1);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('position', posAttr);
    geo.setAttribute('aSize', sizeAttr);
    geo.setAttribute('aAlpha', alphaAttr);

    const mat = new THREE.ShaderMaterial({
      vertexShader: PUFF_VERT,
      fragmentShader: PUFF_FRAG,
      transparent: true,
      depthWrite: false,
      blending: blending || THREE.NormalBlending,
      uniforms: {
        uMap: { value: texture },
        uColor: { value: new THREE.Color(colorHex) },
        uPixelScale: { value: 360.0 }
      }
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.userData.skipDepthPass = true;

    return {
      maxCount,
      activeCap: maxCount,
      cursor: 0,
      pos, vel, age, maxAge, size, alpha, baseSize, peakAlpha,
      posAttr, sizeAttr, alphaAttr,
      geo, mat, points,
      spawn: function (x, y, z, vx, vy, vz, s0, life, maxA) {
        const cap = this.activeCap;
        if (cap <= 0) return;
        const i = this.cursor % cap;
        this.cursor = (this.cursor + 1) % cap;
        const i3 = i * 3;
        this.pos[i3] = x;
        this.pos[i3 + 1] = y;
        this.pos[i3 + 2] = z;
        this.vel[i3] = vx;
        this.vel[i3 + 1] = vy;
        this.vel[i3 + 2] = vz;
        this.age[i] = 0;
        this.maxAge[i] = life;
        this.baseSize[i] = s0;
        this.size[i] = s0;
        this.peakAlpha[i] = maxA;
        this.alpha[i] = maxA;
      },
      step: function (dt, drag, riseAccel, growRate) {
        const cap = this.activeCap;
        let alive = 0;
        const damp = Math.max(0, 1 - drag * dt);
        for (let i = 0; i < cap; i++) {
          if (this.age[i] >= this.maxAge[i]) {
            this.alpha[i] = 0;
            continue;
          }
          this.age[i] += dt;
          if (this.age[i] >= this.maxAge[i]) {
            this.alpha[i] = 0;
            this.pos[i * 3 + 1] = -999;
            continue;
          }
          alive++;
          const i3 = i * 3;
          this.vel[i3] *= damp;
          this.vel[i3 + 1] += riseAccel * dt;
          this.vel[i3 + 2] *= damp;
          this.pos[i3] += this.vel[i3] * dt;
          this.pos[i3 + 1] += this.vel[i3 + 1] * dt;
          this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
          const t = this.age[i] / this.maxAge[i];
          this.size[i] = this.baseSize[i] * (1.0 + t * growRate);
          // Smooth fade-in then fade-out without allocating anything
          const fade = t < 0.14 ? (t / 0.14) : (1.0 - (t - 0.14) / 0.86);
          this.alpha[i] = this.peakAlpha[i] * fade;
        }
        this.geo.setDrawRange(0, cap);
        this.posAttr.needsUpdate = true;
        this.sizeAttr.needsUpdate = true;
        this.alphaAttr.needsUpdate = true;
        return alive;
      },
      dispose: function () {
        this.geo.dispose();
        this.mat.dispose();
      }
    };
  }

  function createParticleSystem(scene) {
    const softTex = window.TruckTextures.buildParticleSoftTexture();
    const rainTex = window.TruckTextures.buildRainStreakTexture();

    const exhaust = makePuffLayer(MAX_CAPS.exhaust, softTex, 0x3b3d42, THREE.NormalBlending);
    const dust = makePuffLayer(MAX_CAPS.dust, softTex, 0xb89b6e, THREE.NormalBlending);
    const spray = makePuffLayer(MAX_CAPS.spray, softTex, 0xd4e6f5, THREE.NormalBlending);

    // Rain droplet streak layer (single draw call, dynamic wind slant & tier cap)
    const rainPos = new Float32Array(MAX_CAPS.rain * 3);
    const rainSpeedMult = new Float32Array(MAX_CAPS.rain);
    for (let i = 0; i < MAX_CAPS.rain; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 44;
      rainPos[i * 3 + 1] = Math.random() * 24;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 52;
      rainSpeedMult[i] = 0.82 + Math.random() * 0.42;
    }
    const rainGeo = new THREE.BufferGeometry();
    const rainPosAttr = new THREE.BufferAttribute(rainPos, 3);
    rainPosAttr.setUsage(THREE.DynamicDrawUsage);
    rainGeo.setAttribute('position', rainPosAttr);
    const rainMat = new THREE.PointsMaterial({
      map: rainTex,
      color: 0xd8eeff,
      size: 1.05,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      sizeAttenuation: true
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.frustumCulled = false;
    rainPoints.visible = false;
    rainPoints.userData.skipDepthPass = true;

    scene.add(exhaust.points);
    scene.add(dust.points);
    scene.add(spray.points);
    scene.add(rainPoints);

    let rainCap = MAX_CAPS.rain;
    let exhaustTimer = 0;
    let wheelTimer = 0;
    let lastActiveCount = 0;

    // Preallocated scratch vectors & wheel contact offsets (zero per-frame GC allocations!)
    const exhaustLocal = new THREE.Vector3(-1.22, 3.9, -1.68);
    const tmpPos = new THREE.Vector3();
    const tmpBack = new THREE.Vector3();
    const wheelOffsets = [
      new THREE.Vector3(-1.14, 0.16, -2.15),
      new THREE.Vector3(1.14, 0.16, -2.15),
      new THREE.Vector3(-1.02, 0.16, 2.45),
      new THREE.Vector3(1.02, 0.16, 2.45)
    ];

    function applyTier(tierConfig, renderer) {
      const caps = (tierConfig && tierConfig.particleCaps) || MAX_CAPS;
      exhaust.activeCap = Math.min(MAX_CAPS.exhaust, caps.exhaust || 24);
      dust.activeCap = Math.min(MAX_CAPS.dust, caps.dust || 48);
      spray.activeCap = Math.min(MAX_CAPS.spray, caps.spray || 48);
      rainCap = Math.min(MAX_CAPS.rain, caps.rain || 220);

      // Keep apparent point size consistent across dynamic DPR scales
      const dpr = renderer ? renderer.getPixelRatio() : 1.0;
      const scale = 290.0 * Math.max(0.85, dpr);
      exhaust.mat.uniforms.uPixelScale.value = scale;
      dust.mat.uniforms.uPixelScale.value = scale;
      spray.mat.uniforms.uPixelScale.value = scale;
      rainGeo.setDrawRange(0, rainCap);
    }

    function update(dt, truck, mode, throttle, speedMs, rainIntensity, outOfFuel) {
      const absSpeed = Math.abs(speedMs);
      const rainAmt = rainIntensity || 0;
      const dryAmt = Math.max(0, 1.0 - rainAmt * 1.4);

      // --- 1. Exhaust smoke puff emission (scales darker & faster with throttle) ---
      exhaustTimer += dt;
      const exhRate = mode === 'driving' ? (throttle > 0.25 ? 0.045 : 0.16) : 0.28;
      if (!outOfFuel && exhaustTimer >= exhRate && truck && truck.chassis) {
        exhaustTimer = 0;
        tmpPos.copy(exhaustLocal).applyMatrix4(truck.chassis.matrixWorld);
        const shade = 0.24 - Math.min(0.11, throttle * 0.10);
        exhaust.mat.uniforms.uColor.value.setRGB(shade, shade, shade + 0.02);
        exhaust.spawn(
          tmpPos.x,
          tmpPos.y,
          tmpPos.z,
          (Math.random() - 0.5) * 0.55,
          1.9 + throttle * 1.6 + Math.random() * 0.8,
          (Math.random() - 0.5) * 0.55,
          0.52 + throttle * 0.42,
          1.15 + Math.random() * 0.55,
          0.34 + throttle * 0.28
        );
      }

      // --- 2. Dry-road tyre dust & wet-road tyre spray behind the 4 wheel groups ---
      wheelTimer += dt;
      if (mode === 'driving' && absSpeed > 2.2 && truck && truck.root) {
        const speedNorm = Math.min(1.0, absSpeed / 22.0);
        const emitInterval = Math.max(0.028, 0.095 - speedNorm * 0.062);
        if (wheelTimer >= emitInterval) {
          wheelTimer = 0;
          // Truck forward is local -Z, so trailing wake velocity points along +Z
          tmpBack.set(0, 0, 1).applyQuaternion(truck.root.quaternion);
          const wakeSpeed = Math.min(5.5, absSpeed * 0.28);
          for (let w = 0; w < 4; w++) {
            tmpPos.copy(wheelOffsets[w]).applyMatrix4(truck.root.matrixWorld);
            const jx = (Math.random() - 0.5) * 0.35;
            const jz = (Math.random() - 0.5) * 0.35;
            if (dryAmt > 0.15) {
              dust.spawn(
                tmpPos.x + jx,
                tmpPos.y + Math.random() * 0.08,
                tmpPos.z + jz,
                tmpBack.x * wakeSpeed + (Math.random() - 0.5) * 0.85,
                0.45 + speedNorm * 0.65 + Math.random() * 0.3,
                tmpBack.z * wakeSpeed + (Math.random() - 0.5) * 0.85,
                0.68 + speedNorm * 0.62,
                0.85 + Math.random() * 0.55,
                (0.22 + speedNorm * 0.24) * dryAmt
              );
            }
            if (rainAmt > 0.12) {
              spray.spawn(
                tmpPos.x + jx,
                tmpPos.y + 0.08 + Math.random() * 0.12,
                tmpPos.z + jz,
                tmpBack.x * (wakeSpeed * 1.3) + (Math.random() - 0.5) * 1.15,
                0.95 + speedNorm * 1.2 + Math.random() * 0.45,
                tmpBack.z * (wakeSpeed * 1.3) + (Math.random() - 0.5) * 1.15,
                0.56 + speedNorm * 0.58,
                0.52 + Math.random() * 0.32,
                (0.26 + speedNorm * 0.26) * rainAmt
              );
            }
          }
        }
      }

      const aliveExh = exhaust.step(dt, 0.7, 0.65, 2.35);
      const aliveDust = dust.step(dt, 1.35, 0.28, 2.15);
      const aliveSpray = spray.step(dt, 1.1, -2.4, 1.45);

      // --- 3. Rain droplet streaks centered around truck ---
      let aliveRain = 0;
      if (rainAmt > 0.04 && truck && truck.root) {
        rainPoints.visible = true;
        rainMat.opacity = Math.min(0.72, rainAmt * 0.78);
        rainPoints.position.set(truck.root.position.x, truck.root.position.y, truck.root.position.z);
        const fallSpeed = 24 + rainAmt * 15;
        const driftZ = Math.min(18, absSpeed * 0.42);
        for (let i = 0; i < rainCap; i++) {
          const i3 = i * 3;
          rainPos[i3 + 1] -= fallSpeed * rainSpeedMult[i] * dt;
          rainPos[i3 + 2] += driftZ * dt;
          if (rainPos[i3 + 1] < -2) {
            rainPos[i3 + 1] = 22 + (i & 3);
            rainPos[i3] = ((i * 37) % 44) - 22;
          }
          if (rainPos[i3 + 2] > 26) {
            rainPos[i3 + 2] -= 52;
          }
        }
        rainGeo.setDrawRange(0, rainCap);
        rainPosAttr.needsUpdate = true;
        aliveRain = rainCap;
      } else {
        rainPoints.visible = false;
      }

      lastActiveCount = aliveExh + aliveDust + aliveSpray + aliveRain;
      return lastActiveCount;
    }

    function setDepthPassVisibility(visible) {
      exhaust.points.visible = visible;
      dust.points.visible = visible;
      spray.points.visible = visible;
      if (!visible) rainPoints.visible = false;
    }

    function getActiveCount() {
      return lastActiveCount;
    }

    function dispose() {
      scene.remove(exhaust.points);
      scene.remove(dust.points);
      scene.remove(spray.points);
      scene.remove(rainPoints);
      exhaust.dispose();
      dust.dispose();
      spray.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      softTex.dispose();
      rainTex.dispose();
    }

    return {
      applyTier,
      update,
      setDepthPassVisibility,
      getActiveCount,
      dispose
    };
  }

  window.ParticleSystem = { createParticleSystem };
})();
