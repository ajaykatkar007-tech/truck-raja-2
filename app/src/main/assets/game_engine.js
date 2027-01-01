/* Highway Raja 3D Game Engine: Physics, Audio, Exhaust Particles, Cameras & Android Bridge */
(function () {
  'use strict';

  // --- REALISTIC HEAVY INDIAN TRUCK PHYSICS CONSTANTS ---
  const MASS_KG = 12000; // 5500 kg chassis/cab + 6500 kg heavy cargo
  const GRAVITY = 9.81;
  const WHEEL_RADIUS = 0.56;
  const FINAL_DRIVE = 4.35;
  const GEAR_RATIOS = {
    '-1': -4.1,
    '0': 0.0,
    '1': 6.45,
    '2': 4.15,
    '3': 2.65,
    '4': 1.72,
    '5': 1.18,
    '6': 0.86
  };
  const IDLE_RPM = 720;
  const MAX_RPM = 2650;
  const DRAG_COEFF = 3.2; // bluff COE flat-nose aero drag
  const ROLL_RESIST = 0.011;
  const MAX_BRAKE_FORCE = 88000;
  const BASE_FUEL_TANK_LITERS = 220;
  let FUEL_TANK_LITERS = BASE_FUEL_TANK_LITERS;

  let scene, camera, renderer, world, truck;
  let envLighting = null;
  let colorGrading = null;
  let heightFog = null;
  let particleSystem = null;
  let ssaoPass = null;
  let planarReflection = null;
  let reflSkipMeshes = [];
  let rafId = null;
  let isDisposed = false;
  let isContextLost = false;
  let lastRawNow = 0;
  let resizeHandler = null;
  let onContextLostHandler = null;
  let onContextRestoredHandler = null;

  // Game & Control State
  const state = {
    mode: 'garage', // 'garage' | 'driving'
    cameraMode: 'third', // 'third' | 'cabin'
    themeId: 'vermilion',
    // Inputs from Compose HUD / Tilt
    throttle: 0, // 0..1
    brake: 0, // 0..1
    steerInput: 0, // -1 (left) .. +1 (right)
    keyThrottle: 0, // ArrowUp / W fallback
    keyBrake: 0, // ArrowDown / S fallback
    keySteer: 0, // ArrowLeft/A, ArrowRight/D fallback
    handbrake: false,
    hornHeld: false,
    headlightMode: 1, // 0 OFF, 1 LOW, 2 HIGH
    // Physics variables
    s: 0, // distance along highway centerline (meters)
    laneOffset: 2.6, // India left-hand drive: left lane is negative/positive? Left of -Z is -X! Wait let's keep right-hand clear view: left lane = -3.0!
    speedMs: 0,
    rpm: IDLE_RPM,
    gear: 1,
    fuelLiters: FUEL_TANK_LITERS,
    steerAngle: 0,
    wheelAngle: 0,
    suspBounce: 0,
    suspVel: 0,
    pitchRad: 0,
    rollRad: 0,
    lastAccel: 0,
    // World time
    timeOfDay: 16.4, // Starts at gorgeous golden Indian late afternoon!
    nightFactor: 0,
    // Garage turntable orbit
    orbitAngle: 2.45,
    orbitPitch: 0.24,
    orbitDragging: false,
    orbitLastX: 0,
    orbitLastY: 0,
    // Misc
    outOfFuel: false,
    bumpFlash: 0,
    telemetryTimer: 0,
    // Mission tracking (no physics/control changes)
    missionTargetS: 0,
    cargoWeightTons: 8,
    lastSignalS: -1,
    signalState: 'NONE',
    signalDistM: 999,
    lastRedCrossedS: -1,
    // Toll plazas, petrol pumps & dynamic weather
    paidTollS: -1,
    lastTollViolatedS: -1,
    tollS: -1,
    tollDistM: 999,
    inTollZone: false,
    tollPaid: false,
    pumpS: -1,
    pumpDistM: 999,
    inPumpZone: false,
    weather: 'CLEAR', // 'CLEAR' | 'RAIN' | 'FOG'
    weatherTimer: 32,
    rainIntensity: 0,
    fogIntensity: 0,
    // Upgrades (level 1..5) & Cosmetics
    upgrades: { engine: 1, tyres: 1, fuelTank: 1, suspension: 1, brakes: 1 },
    cosmetics: { extraTassels: false, bigCrown: false, moreFairyLights: false, hornPack: false }
  };
  state.laneOffset = -2.85; // Drive on India's authentic left side!

  // Smooth spring-damper camera targets
  const camCurrentPos = new THREE.Vector3(0, 6, 12);
  const camCurrentLook = new THREE.Vector3(0, 2, 0);

  // --- WEB AUDIO SYNTHESIZER (Diesel Engine + Indian Air Horn + Air Brake + Gear Shift) ---
  let audioCtx = null;
  let engineOsc1 = null;
  let engineOsc2 = null;
  let engineGain = null;
  let engineFilter = null;
  let hornTimer = null;
  let rainGain = null;
  let rainSource = null;

  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      engineOsc1 = audioCtx.createOscillator();
      engineOsc2 = audioCtx.createOscillator();
      engineFilter = audioCtx.createBiquadFilter();
      engineGain = audioCtx.createGain();

      engineOsc1.type = 'sawtooth';
      engineOsc2.type = 'triangle';
      engineOsc1.frequency.value = 36;
      engineOsc2.frequency.value = 18;
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 160;
      engineGain.gain.value = 0.0;

      engineOsc1.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(audioCtx.destination);
      engineOsc1.start();
      engineOsc2.start();

      // Lightweight filtered white-noise loop for ambient rain audio
      const bufSize = Math.floor(audioCtx.sampleRate * 1.5);
      const noiseBuf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.06 * white) / 1.06;
        lastOut = data[i];
        data[i] *= 2.4;
      }
      rainSource = audioCtx.createBufferSource();
      rainSource.buffer = noiseBuf;
      rainSource.loop = true;
      const rainFilter = audioCtx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1150;
      rainFilter.Q.value = 0.65;
      rainGain = audioCtx.createGain();
      rainGain.gain.value = 0.0;
      rainSource.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(audioCtx.destination);
      rainSource.start();
    } catch (e) {
      audioCtx = null;
    }
  }

  function updateEngineAudio() {
    if (!audioCtx || !engineGain) return;
    if (state.mode !== 'driving' || state.outOfFuel) {
      engineGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.12);
      return;
    }
    const rpmNorm = Math.max(0, (state.rpm - IDLE_RPM) / (MAX_RPM - IDLE_RPM));
    const baseFreq = 26 + rpmNorm * 62;
    engineOsc1.frequency.setTargetAtTime(baseFreq, audioCtx.currentTime, 0.06);
    engineOsc2.frequency.setTargetAtTime(baseFreq * 0.5, audioCtx.currentTime, 0.06);
    engineFilter.frequency.setTargetAtTime(125 + rpmNorm * 320 + state.throttle * 140, audioCtx.currentTime, 0.07);
    engineGain.gain.setTargetAtTime(0.045 + state.throttle * 0.04 + rpmNorm * 0.03, audioCtx.currentTime, 0.08);
    if (rainGain) {
      const targetRainGain = state.mode === 'driving' ? state.rainIntensity * 0.065 : 0.0;
      rainGain.gain.setTargetAtTime(targetRainGain, audioCtx.currentTime, 0.25);
    }
  }

  function playIndianAirHorn() {
    ensureAudio();
    if (!audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      // Classic dual-tone horn, or festive 5-note melody with Horn Sound Pack!
      const notes = state.cosmetics.hornPack
        ? [
            { t: 0.0, d: 0.13, f1: 392, f2: 494 },
            { t: 0.14, d: 0.13, f1: 440, f2: 554 },
            { t: 0.28, d: 0.13, f1: 523, f2: 659 },
            { t: 0.42, d: 0.13, f1: 587, f2: 740 },
            { t: 0.56, d: 0.34, f1: 659, f2: 831 }
          ]
        : [
            { t: 0.0, d: 0.16, f1: 392, f2: 494 },
            { t: 0.19, d: 0.14, f1: 440, f2: 554 },
            { t: 0.36, d: 0.32, f1: 523, f2: 659 }
          ];
      notes.forEach(function (n) {
        [n.f1, n.f2].forEach(function (freq) {
          const o = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          const flt = audioCtx.createBiquadFilter();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(freq, now + n.t);
          flt.type = 'bandpass';
          flt.frequency.value = freq * 1.8;
          flt.Q.value = 1.4;
          g.gain.setValueAtTime(0.001, now + n.t);
          g.gain.exponentialRampToValueAtTime(0.085, now + n.t + 0.025);
          g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
          o.connect(flt);
          flt.connect(g);
          g.connect(audioCtx.destination);
          o.start(now + n.t);
          o.stop(now + n.t + n.d + 0.04);
        });
      });
    } catch (e) {}
  }

  function playGearClunk() {
    ensureAudio();
    if (!audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(140, now);
      o.frequency.exponentialRampToValueAtTime(52, now + 0.09);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(now);
      o.stop(now + 0.11);
    } catch (e) {}
  }

  // Exhaust smoke, dry-road dust, wet tyre spray & rain streaks are managed by window.ParticleSystem

  // --- REALISTIC ENGINE TORQUE CURVE (Nm for heavy 6-cylinder diesel) ---
  function engineTorqueNm(rpm) {
    const r = Math.max(IDLE_RPM, Math.min(MAX_RPM, rpm));
    // Peaks strongly at ~1450 RPM (1050 Nm), tapers smoothly toward redline
    const peak = 1080;
    const norm = (r - 1450) / 1150;
    return Math.max(220, peak * (1 - 0.42 * norm * norm));
  }

  function stepPhysics(dt) {
    const slopeRad = world.roadSlope(state.s);
    const roadHdg = world.roadHeading(state.s);

    // Smooth steering wheel response & speed-sensitive maximum angle
    const rawSteer = state.keySteer !== 0 ? state.keySteer : state.steerInput;
    const maxSteer = 0.65 / (1 + Math.abs(state.speedMs) * 0.045);
    const targetSteer = -rawSteer * maxSteer;
    state.steerAngle += (targetSteer - state.steerAngle) * Math.min(1, dt * 8.5);

    const ratio = GEAR_RATIOS[String(state.gear)] || 0;
    const totalRatio = ratio * FINAL_DRIVE;
    const effectiveThrottle = state.outOfFuel ? 0 : Math.max(state.throttle, state.keyThrottle);
    let effectiveBrake = Math.max(state.brake, state.keyBrake);

    // Release brake and handbrake whenever throttle is applied
    if (effectiveThrottle > 0) {
      state.handbrake = false;
      effectiveBrake = 0;
    }

    // Calculate drive force from engine torque & current gear
    let driveForce = 0;
    if (ratio !== 0 && !state.outOfFuel) {
      const wheelRpm = (state.speedMs / (2 * Math.PI * WHEEL_RADIUS)) * 60;
      const coupledRpm = Math.abs(wheelRpm * totalRatio);
      // Automatic slip clutch below ~1050 RPM so truck launches smoothly without stalling
      const targetRpm = Math.max(IDLE_RPM + effectiveThrottle * 920, coupledRpm);
      state.rpm += (Math.min(MAX_RPM, targetRpm) - state.rpm) * Math.min(1, dt * 9.0);

      const engMult = 1.0 + (state.upgrades.engine - 1) * 0.11;
      const torque = engineTorqueNm(state.rpm) * effectiveThrottle * engMult;
      driveForce = (torque * totalRatio * 0.86) / WHEEL_RADIUS;

      // Soft rev limiter near MAX_RPM
      if (coupledRpm > MAX_RPM - 120) {
        driveForce *= Math.max(0, (MAX_RPM - coupledRpm) / 180);
      }

      // Natural diesel engine braking when off-throttle
      if (effectiveThrottle < 0.05 && Math.abs(state.speedMs) > 0.6) {
        const engBrake = Math.sign(state.speedMs) * Math.abs(totalRatio) * 195;
        driveForce -= engBrake;
      }
    } else {
      const targetNeutralRpm = IDLE_RPM + effectiveThrottle * 1450;
      state.rpm += (targetNeutralRpm - state.rpm) * Math.min(1, dt * 6.0);
    }

    // Slope gravity, rolling resistance, aerodynamic drag
    const slopeForce = -MASS_KG * GRAVITY * Math.sin(slopeRad);
    const aeroDrag = -0.5 * 1.225 * DRAG_COEFF * state.speedMs * Math.abs(state.speedMs);
    const rollForce = Math.abs(state.speedMs) > 0.05 ? -Math.sign(state.speedMs) * MASS_KG * GRAVITY * ROLL_RESIST : 0;

    // Air brake & handbrake force (brakes & tyres upgrades improve stopping & wet grip)
    const tyreLvl = state.upgrades.tyres - 1;
    const brakeMult = 1.0 + (state.upgrades.brakes - 1) * 0.13;
    const rainPenalty = Math.max(0.05, 0.28 - tyreLvl * 0.058);
    const gripFactor = 1.0 - state.rainIntensity * rainPenalty;
    let brakeForce = 0;
    const brakeAmount = state.handbrake ? 1.0 : effectiveBrake;
    if (brakeAmount > 0.02) {
      if (Math.abs(state.speedMs) > 0.25) {
        brakeForce = -Math.sign(state.speedMs) * brakeAmount * MAX_BRAKE_FORCE * brakeMult * gripFactor;
      } else {
        state.speedMs = 0;
      }
    }

    const totalForce = driveForce + slopeForce + aeroDrag + rollForce + brakeForce;
    const accel = totalForce / MASS_KG;
    state.lastAccel = state.lastAccel * 0.8 + accel * 0.2;

    state.speedMs += accel * dt;
    // Clamp top highway speed scaled by engine upgrade level
    const maxForwardMs = 26.5 + (state.upgrades.engine - 1) * 2.6;
    state.speedMs = Math.max(-5.8, Math.min(maxForwardMs, state.speedMs));
    if (Math.abs(state.speedMs) < 0.08 && Math.abs(effectiveThrottle) < 0.05) {
      state.speedMs = 0;
    }

    // Advance along road distance s & lateral lane offset with tyre grip curve factor
    state.s += state.speedMs * dt;
    if (state.s < 0) {
      state.s = 0;
      state.speedMs = Math.max(0, state.speedMs);
    }

    // Lateral velocity based on steering + subtle outward centrifugal push on tight curves
    const nextHdg = world.roadHeading(state.s + 4.0);
    const curvature = (nextHdg - roadHdg) / 4.0;
    const rainSlip = Math.max(0.02, 0.12 - tyreLvl * 0.025);
    const centrifugal = state.speedMs * state.speedMs * curvature * (Math.max(0.14, 0.22 - tyreLvl * 0.02) + state.rainIntensity * rainSlip);
    const steerLatVel = -state.steerAngle * state.speedMs * (0.72 * (1.0 - state.rainIntensity * Math.max(0.03, 0.18 - tyreLvl * 0.038)));
    state.laneOffset += (steerLatVel + centrifugal * dt) * dt;

    // Keep truck gently inside road shoulders with bump feedback
    const halfLimit = world.roadWidth * 0.5 - 1.35;
    if (state.laneOffset < -halfLimit) {
      state.laneOffset = -halfLimit;
      state.speedMs *= 0.96;
      state.suspVel += 0.2;
    } else if (state.laneOffset > halfLimit) {
      state.laneOffset = halfLimit;
      state.speedMs *= 0.96;
      state.suspVel += 0.2;
    }

    // Wheel spin angle
    state.wheelAngle += (state.speedMs / WHEEL_RADIUS) * dt;

    // Realistic heavy suspension spring-damper + road bumps
    const roadBump = Math.sin(state.s * 0.43) * 0.025 + Math.cos(state.s * 1.15) * 0.015;
    const targetBounce = roadBump * Math.min(1, Math.abs(state.speedMs) / 8);
    const kSpring = 46;
    const kDamp = 6.5;
    const springF = (targetBounce - state.suspBounce) * kSpring - state.suspVel * kDamp;
    state.suspVel += springF * dt;
    state.suspBounce += state.suspVel * dt;

    // Weight transfer pitch (nose dives under braking, squats under accel) & corner roll
    const targetPitch = THREE.MathUtils.clamp(state.lastAccel * 0.014, -0.055, 0.042);
    const targetRoll = THREE.MathUtils.clamp((steerLatVel * 0.016) + centrifugal * 0.008, -0.075, 0.075);
    state.pitchRad += (targetPitch - state.pitchRad) * Math.min(1, dt * 6.0);
    state.rollRad += (targetRoll - state.rollRad) * Math.min(1, dt * 5.5);

    // Fuel consumption scaled by speed, throttle, slope, and loaded cargo weight
    if (!state.outOfFuel && state.mode === 'driving') {
      const uphillFactor = slopeRad > 0 ? 1 + slopeRad * 8 : 0.7;
      const weightFactor = 0.75 + (state.cargoWeightTons / 10) * 0.55;
      const speedFactor = 0.5 + Math.min(1.4, Math.abs(state.speedMs) / 16);
      const burnRate = (0.04 + effectiveThrottle * 0.14 * (state.rpm / 1600)) * uphillFactor * weightFactor * speedFactor;
      state.fuelLiters = Math.max(0, state.fuelLiters - burnRate * dt);
      if (state.fuelLiters <= 0.05) {
        state.fuelLiters = 0;
        state.outOfFuel = true;
      }
    }

    // Traffic update + gentle collision bounce (vehicles slow down in rain & fog)
    const weatherSpeedMult = Math.max(0.5, 1.0 - state.rainIntensity * 0.30 - state.fogIntensity * 0.38);
    const bumped = world.updateTraffic(dt, state.s, state.laneOffset, state.hornHeld, weatherSpeedMult);
    if (bumped && state.bumpFlash <= 0) {
      state.speedMs *= 0.62;
      state.suspVel += 0.85;
      state.bumpFlash = 0.6;
      if (window.AndroidBridge && window.AndroidBridge.onBump) {
        window.AndroidBridge.onBump();
      }
    }
    if (state.bumpFlash > 0) state.bumpFlash -= dt;

    // Advance smooth day/night cycle (1 full day every ~3 minutes of driving!)
    state.timeOfDay = (state.timeOfDay + dt * 0.13) % 24;
  }

  function placeTruckOnHighway() {
    const cx = world.roadX(state.s);
    const cy = world.roadY(state.s);
    const hdg = world.roadHeading(state.s);
    const slp = world.roadSlope(state.s);
    const nx = Math.cos(hdg);
    const nz = -Math.sin(hdg);
    truck.root.position.set(cx + nx * state.laneOffset, cy, -state.s + nz * state.laneOffset);
    truck.root.rotation.order = 'YXZ';
    truck.root.rotation.y = hdg - state.steerAngle * 0.12;
    truck.root.rotation.x = slp;
  }

  function updateCameras(dt) {
    if (state.mode === 'garage') {
      if (!state.orbitDragging) {
        state.orbitAngle += dt * 0.24;
      }
      const radius = 9.4;
      const target = truck.root.position.clone().add(new THREE.Vector3(0, 2.15, 0));
      const desired = new THREE.Vector3(
        target.x + Math.sin(state.orbitAngle) * Math.cos(state.orbitPitch) * radius,
        target.y + Math.sin(state.orbitPitch) * radius + 0.35,
        target.z + Math.cos(state.orbitAngle) * Math.cos(state.orbitPitch) * radius
      );
      camCurrentPos.lerp(desired, Math.min(1, dt * 8));
      camCurrentLook.lerp(target, Math.min(1, dt * 8));
      camera.position.copy(camCurrentPos);
      camera.lookAt(camCurrentLook);
      return;
    }

    if (state.cameraMode === 'cabin') {
      // Elevated right-hand drive Indian cabin view looking past deity photos, fairy lights & curtains!
      const eyeLocal = truck.getCabinCameraPos();
      const lookLocal = new THREE.Vector3(0.18, 2.38, -28.0);
      truck.chassis.updateMatrixWorld();
      eyeLocal.applyMatrix4(truck.chassis.matrixWorld);
      lookLocal.applyMatrix4(truck.chassis.matrixWorld);
      camera.position.copy(eyeLocal);
      camera.lookAt(lookLocal);
    } else {
      // Dynamic Third-Person chase camera with subtle lag behind truck rear ("HORN OK PLEASE" hero view!)
      const hdg = world.roadHeading(state.s);
      const back = new THREE.Vector3(Math.sin(hdg) * 11.8, 4.95, Math.cos(hdg) * 11.8);
      const desired = truck.root.position.clone().add(back);
      desired.y += Math.max(0, -world.roadSlope(state.s) * 2.5);
      const lookAhead = truck.root.position.clone().add(new THREE.Vector3(-Math.sin(hdg) * 10, 2.35, -Math.cos(hdg) * 10));
      camCurrentPos.lerp(desired, Math.min(1, dt * 6.5));
      camCurrentLook.lerp(lookAhead, Math.min(1, dt * 8.0));
      camera.position.copy(camCurrentPos);
      camera.lookAt(camCurrentLook);
    }
  }

  function pushTelemetry() {
    if (!window.AndroidBridge || !window.AndroidBridge.onTelemetry) return;
    const hdg = world.roadHeading(state.s);
    const liveThrottle = state.outOfFuel ? 0 : Math.max(state.throttle, state.keyThrottle);
    const liveBrake = liveThrottle > 0 ? 0 : Math.max(state.brake, state.keyBrake);
    const payload = {
      speedKmh: Math.round(Math.abs(state.speedMs) * 3.6),
      rpm: Math.round(state.rpm),
      maxRpm: MAX_RPM,
      gear: state.gear,
      fuelPct: Math.round((state.fuelLiters / FUEL_TANK_LITERS) * 100),
      fuelLiters: Math.round(state.fuelLiters * 10) / 10,
      distanceKm: Math.round((state.s / 1000) * 100) / 100,
      distanceMeters: Math.round(state.s * 10) / 10,
      timeOfDay: Math.round(state.timeOfDay * 100) / 100,
      slopeDeg: Math.round((world.roadSlope(state.s) * 180) / Math.PI),
      headlightMode: state.headlightMode,
      isOutOfFuel: state.outOfFuel,
      nightFactor: Math.round(state.nightFactor * 100) / 100,
      pitchDeg: Math.round((state.pitchRad * 180) / Math.PI),
      rollDeg: Math.round((state.rollRad * 180) / Math.PI),
      throttle: Math.round(liveThrottle * 100) / 100,
      brake: Math.round(liveBrake * 100) / 100,
      handbrake: state.handbrake,
      signalState: state.signalState,
      signalDistM: state.signalDistM,
      tollS: state.tollS,
      tollDistM: state.tollDistM,
      inTollZone: state.inTollZone,
      tollPaid: state.tollPaid,
      pumpS: state.pumpS,
      pumpDistM: state.pumpDistM,
      inPumpZone: state.inPumpZone,
      weather: state.weather,
      rainIntensity: Math.round(state.rainIntensity * 100) / 100,
      fogIntensity: Math.round(state.fogIntensity * 100) / 100,
      destBearingDeg: world.getDestinationBearingDeg(state.s, hdg, state.missionTargetS),
      miniMap: world.getMiniMapSamples(state.s, hdg),
      gfx: window.GraphicsQuality ? window.GraphicsQuality.getDebugStats(renderer) : null
    };
    window.AndroidBridge.onTelemetry(JSON.stringify(payload));
  }

  function pushGraphicsInfo() {
    if (!window.AndroidBridge || !window.AndroidBridge.onGraphicsInfo || !window.GraphicsQuality) return;
    try {
      window.AndroidBridge.onGraphicsInfo(JSON.stringify(window.GraphicsQuality.getDebugStats(renderer)));
    } catch (e) {}
  }

  function notifyContextStatus(lost, message) {
    if (window.AndroidBridge && window.AndroidBridge.onContextStatus) {
      try {
        window.AndroidBridge.onContextStatus(Boolean(lost), String(message || ''));
      } catch (e) {}
    }
  }

  // --- MAIN RENDER LOOP (Dynamic resolution & quality scaling via GraphicsQuality) ---
  let lastTime = 0;
  let accum = 0;
  function animate(now) {
    if (isDisposed || isContextLost) {
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(animate);
    const rawFrameMs = lastRawNow > 0 ? now - lastRawNow : 16.6;
    lastRawNow = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000 || 0.016));
    lastTime = now;

    if (state.mode === 'driving') {
      accum += dt;
      const fixedDt = 1 / 60;
      let steps = 0;
      while (accum >= fixedDt && steps < 4) {
        stepPhysics(fixedDt);
        accum -= fixedDt;
        steps++;
      }
    } else {
      // Gentle showcase idle bounce & fairy light twinkle in garage
      state.suspBounce = Math.sin(now * 0.002) * 0.015;
      state.pitchRad = 0;
      state.rollRad = 0;
      state.rpm = IDLE_RPM;
    }

    // Gradual dynamic weather transitions biased gently by day/night cycle
    if (state.mode === 'driving') {
      state.weatherTimer -= dt;
      if (state.weatherTimer <= 0) {
        state.weatherTimer = 28 + Math.random() * 20;
        const r = Math.random();
        const isFogHour = state.timeOfDay < 8.5 || state.timeOfDay > 21.5;
        if (state.weather === 'CLEAR') {
          if (isFogHour) {
            state.weather = r < 0.62 ? 'FOG' : 'RAIN';
          } else {
            state.weather = r < 0.68 ? 'RAIN' : 'FOG';
          }
        } else {
          state.weather = r < 0.58 ? 'CLEAR' : (state.weather === 'RAIN' ? 'FOG' : 'RAIN');
        }
      }
    }
    const targetRain = state.weather === 'RAIN' ? 1.0 : 0.0;
    const targetFog = state.weather === 'FOG' ? 1.0 : 0.0;
    state.rainIntensity += (targetRain - state.rainIntensity) * Math.min(1, dt * 0.42);
    state.fogIntensity += (targetFog - state.fogIntensity) * Math.min(1, dt * 0.36);

    world.updateRoad(state.s);
    const markerInfo = world.updateMissionMarkers(state.s, state.missionTargetS, now / 1000);
    state.signalState = markerInfo.signalState;
    state.signalDistM = markerInfo.signalDistM;
    if (
      state.mode === 'driving' &&
      markerInfo.signalS > 0 &&
      markerInfo.signalState === 'RED' &&
      markerInfo.signalS !== state.lastRedCrossedS &&
      markerInfo.signalDistM <= 2 &&
      markerInfo.signalDistM >= -10 &&
      Math.abs(state.speedMs) > 1.4
    ) {
      state.lastRedCrossedS = markerInfo.signalS;
      if (window.AndroidBridge && window.AndroidBridge.onRedLightViolation) {
        window.AndroidBridge.onRedLightViolation();
      }
    }

    // Toll plazas & petrol pumps (pooled near player)
    const fac = world.updateRoadFacilities(state.s, state.laneOffset, state.missionTargetS, state.paidTollS, now / 1000, dt);
    state.tollS = fac.tollS;
    state.tollDistM = fac.tollDistM;
    state.inTollZone = fac.inTollZone;
    state.tollPaid = fac.tollPaid;
    state.pumpS = fac.pumpS;
    state.pumpDistM = fac.pumpDistM;
    state.inPumpZone = fac.inPumpZone;
    if (
      state.mode === 'driving' &&
      fac.tollS > 0 &&
      !fac.tollPaid &&
      fac.tollS !== state.lastTollViolatedS &&
      fac.tollDistM < -12 &&
      Math.abs(state.speedMs) > 1.0
    ) {
      state.lastTollViolatedS = fac.tollS;
      if (window.AndroidBridge && window.AndroidBridge.onTollViolation) {
        window.AndroidBridge.onTollViolation(fac.tollS);
      }
    }

    state.nightFactor = world.updateDayNight(state.timeOfDay, state.s, state.rainIntensity, state.fogIntensity);
    placeTruckOnHighway();
    truck.updateVisuals({
      wheelAngle: state.wheelAngle,
      steerAngle: state.steerAngle,
      suspBounce: state.suspBounce,
      pitchRad: state.pitchRad,
      rollRad: state.rollRad,
      speedMs: state.speedMs,
      braking: Math.max(state.brake, state.keyBrake) > 0.1 && Math.max(state.throttle, state.keyThrottle) <= 0,
      headlightMode: state.mode === 'garage' ? 1 : state.headlightMode,
      nightFactor: state.nightFactor,
      rainIntensity: state.rainIntensity,
      fogIntensity: state.fogIntensity
    }, now / 1000);
    truck.root.updateMatrixWorld(true);
    let activeParticles = 0;
    if (particleSystem) {
      const liveThr = state.outOfFuel ? 0 : Math.max(state.throttle, state.keyThrottle);
      activeParticles = particleSystem.update(
        dt,
        truck,
        state.mode,
        liveThr,
        state.speedMs,
        state.rainIntensity,
        state.outOfFuel
      );
    }
    updateCameras(dt);
    updateEngineAudio();

    const tierCfg = window.GraphicsQuality ? window.GraphicsQuality.getTierConfig() : null;
    const envState = (world && world.getEnvState)
      ? world.getEnvState()
      : {
          nightFactor: state.nightFactor,
          sunsetFactor: 0,
          rainIntensity: state.rainIntensity,
          fogIntensity: state.fogIntensity
        };
    const fogLabel = heightFog
      ? heightFog.update(world.roadY(state.s), envState, state.weather)
      : state.weather;
    const envInfo = envLighting
      ? envLighting.update(
          scene,
          envState.nightFactor,
          envState.sunsetFactor,
          envState.rainIntensity,
          envState.fogIntensity,
          tierCfg
        )
      : { envLabel: 'OFF', envIntensity: 0.9 };
    if (truck && truck.setEnvIntensity) {
      truck.setEnvIntensity(envInfo.envIntensity);
    }

    // Reset renderer.info once per frame so draw calls & triangles reflect all active passes accurately
    if (renderer.info) {
      renderer.info.autoReset = false;
      renderer.info.reset();
    }

    // Phase D: Ultra-only half-resolution throttled planar reflection on wet road & puddles
    const wantPlanar = Boolean(
      planarReflection &&
      window.GraphicsQuality &&
      window.GraphicsQuality.isPlanarEffectivelyActive &&
      window.GraphicsQuality.isPlanarEffectivelyActive(envState.rainIntensity)
    );
    if (planarReflection) {
      if (wantPlanar && particleSystem) particleSystem.setDepthPassVisibility(false);
      planarReflection.updateAndRender(
        scene,
        camera,
        truck.root.position.y + 0.02,
        envState.rainIntensity,
        wantPlanar,
        window.GraphicsQuality && window.GraphicsQuality.getPlanarFrameInterval
          ? window.GraphicsQuality.getPlanarFrameInterval()
          : 2,
        reflSkipMeshes
      );
      if (wantPlanar && particleSystem) particleSystem.setDepthPassVisibility(true);
    }

    let ssaoTex = null;
    const wantSsao = Boolean(
      ssaoPass &&
      tierCfg &&
      tierCfg.ssaoAllowed &&
      tierCfg.useColorGradingPass &&
      window.GraphicsQuality &&
      window.GraphicsQuality.isSsaoEffectivelyActive()
    );
    if (wantSsao) {
      if (particleSystem) particleSystem.setDepthPassVisibility(false);
      ssaoTex = ssaoPass.render(scene, camera);
      if (particleSystem) particleSystem.setDepthPassVisibility(true);
    }

    // Phase D: Subtle speed-dependent motion blur (off by default on Balanced & High; zero input lag)
    let motionBlurAmt = 0.0;
    if (
      state.mode === 'driving' &&
      window.GraphicsQuality &&
      window.GraphicsQuality.isMotionBlurEnabled &&
      window.GraphicsQuality.isMotionBlurEnabled()
    ) {
      const speedNorm = Math.min(1, Math.abs(state.speedMs) / 26.5);
      if (speedNorm > 0.22) {
        motionBlurAmt = Math.pow((speedNorm - 0.22) / 0.78, 1.35) * 0.0085;
      }
    }
    const blurCenterY = state.cameraMode === 'cabin' ? 0.52 : 0.56;

    let gradeInfo = { mode: 'DIRECT', exposure: 1.0 };
    if (colorGrading) {
      gradeInfo = colorGrading.render(
        scene,
        camera,
        envState,
        tierCfg,
        ssaoTex,
        tierCfg ? tierCfg.ssaoStrength : 0.0,
        motionBlurAmt,
        blurCenterY
      );
    } else {
      renderer.render(scene, camera);
    }

    if (window.GraphicsQuality) {
      if (window.GraphicsQuality.setPhaseBStatus) {
        window.GraphicsQuality.setPhaseBStatus(envInfo.envLabel, gradeInfo.mode, gradeInfo.exposure);
      }
      if (window.GraphicsQuality.setPhaseCStatus) {
        window.GraphicsQuality.setPhaseCStatus(activeParticles, fogLabel);
      }
      if (window.GraphicsQuality.setPhaseDStatus) {
        window.GraphicsQuality.setPhaseDStatus(
          window.GraphicsQuality.getPlanarStatusLabel(envState.rainIntensity),
          Math.round((motionBlurAmt / 0.0085) * 100),
          tierCfg ? tierCfg.terrainLod : 'LOW'
        );
      }
      window.GraphicsQuality.updateFrameTiming(rawFrameMs, now, renderer, function (nextTierCfg) {
        const maxAniso = window.GraphicsQuality.getMaxAnisotropyForActiveTier();
        if (world && world.setAnisotropy) world.setAnisotropy(maxAniso);
        if (world && world.setTerrainLod && nextTierCfg) world.setTerrainLod(nextTierCfg.terrainLod);
        if (world && world.setRoadNormalStrength && nextTierCfg) world.setRoadNormalStrength(nextTierCfg.roadNormalStrength);
        if (truck && window.GraphicsQuality.applyAnisotropyToTree) {
          window.GraphicsQuality.applyAnisotropyToTree(truck.root, maxAniso);
        }
        if (envLighting && nextTierCfg) envLighting.build(nextTierCfg);
        if (truck && truck.applyQualityTier && nextTierCfg) truck.applyQualityTier(nextTierCfg);
        if (particleSystem && nextTierCfg) particleSystem.applyTier(nextTierCfg, renderer);
        if (colorGrading) colorGrading.resize();
        if (ssaoPass) ssaoPass.resize();
        if (planarReflection) planarReflection.resize();
        pushGraphicsInfo();
      });
    }

    state.telemetryTimer += dt;
    if (state.telemetryTimer >= 0.055) {
      state.telemetryTimer = 0;
      pushTelemetry();
    }
  }

  // Touch drag to spin 3D truck in Garage screen
  function bindGarageTouch(canvas) {
    canvas.addEventListener('pointerdown', function (e) {
      if (state.mode !== 'garage') return;
      state.orbitDragging = true;
      state.orbitLastX = e.clientX;
      state.orbitLastY = e.clientY;
    });
    window.addEventListener('pointermove', function (e) {
      if (!state.orbitDragging || state.mode !== 'garage') return;
      const dx = e.clientX - state.orbitLastX;
      const dy = e.clientY - state.orbitLastY;
      state.orbitLastX = e.clientX;
      state.orbitLastY = e.clientY;
      state.orbitAngle -= dx * 0.009;
      state.orbitPitch = Math.max(0.06, Math.min(0.62, state.orbitPitch + dy * 0.005));
    });
    window.addEventListener('pointerup', function () {
      state.orbitDragging = false;
    });
  }

  // Keyboard fallback for testing in browser preview (ArrowUp/W = Gas, ArrowDown/S = Brake, A/D/Left/Right = Steer)
  function bindKeyboardFallback() {
    window.addEventListener('keydown', function (e) {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        state.keyThrottle = 1;
        state.handbrake = false;
        e.preventDefault();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        state.keyBrake = 1;
        e.preventDefault();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        state.keySteer = -1;
        e.preventDefault();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        state.keySteer = 1;
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', function (e) {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        state.keyThrottle = 0;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        state.keyBrake = 0;
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        state.keySteer = 0;
      }
    });
  }

  function createRenderer() {
    try {
      return new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
      return new THREE.WebGLRenderer({ antialias: false, powerPreference: 'default' });
    }
  }

  // Legacy mesh exhaust pool removed in Phase C (replaced by ParticleSystem)

  function disposeAudio() {
    clearTimeout(hornTimer);
    hornTimer = null;
    try {
      if (engineOsc1) engineOsc1.stop();
      if (engineOsc2) engineOsc2.stop();
      if (rainSource) rainSource.stop();
      if (audioCtx && audioCtx.state !== 'closed' && audioCtx.close) {
        audioCtx.close().catch(function () {});
      }
    } catch (e) {}
    engineOsc1 = null;
    engineOsc2 = null;
    engineGain = null;
    engineFilter = null;
    rainSource = null;
    rainGain = null;
    audioCtx = null;
  }

  function disposeAll() {
    if (isDisposed) return;
    isDisposed = true;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler);
      resizeHandler = null;
    }
    if (renderer && renderer.domElement) {
      if (onContextLostHandler) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLostHandler, false);
      }
      if (onContextRestoredHandler) {
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestoredHandler, false);
      }
    }
    disposeAudio();
    if (particleSystem) {
      particleSystem.dispose();
      particleSystem = null;
    }
    if (planarReflection) {
      planarReflection.dispose();
      planarReflection = null;
    }
    reflSkipMeshes = [];
    if (ssaoPass) {
      ssaoPass.dispose();
      ssaoPass = null;
    }
    if (colorGrading) {
      colorGrading.dispose();
      colorGrading = null;
    }
    if (envLighting) {
      envLighting.dispose();
      envLighting = null;
    }
    heightFog = null;
    if (truck && typeof truck.dispose === 'function') truck.dispose();
    if (world && typeof world.dispose === 'function') world.dispose();
    if (scene && window.GraphicsQuality && window.GraphicsQuality.disposeObjectTree) {
      window.GraphicsQuality.disposeObjectTree(scene);
    }
    if (renderer) {
      try {
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
      } catch (e) {}
      renderer = null;
    }
    scene = null;
    camera = null;
    world = null;
    truck = null;
  }

  function init() {
    try {
      const container = document.getElementById('game-root');
      if (!container || renderer) return;
      isDisposed = false;
      isContextLost = false;
      renderer = createRenderer();
      renderer.outputEncoding = THREE.sRGBEncoding;

      if (window.GraphicsQuality) {
        window.GraphicsQuality.detectCapabilities(renderer);
        window.GraphicsQuality.applyRenderResolution(renderer, true);
      } else {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(window.innerWidth, window.innerHeight);
      }

      onContextLostHandler = function (e) {
        e.preventDefault();
        isContextLost = true;
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (window.GraphicsQuality) window.GraphicsQuality.setContextLost(true);
        notifyContextStatus(true, 'WebGL context lost — waiting to restore 3D view');
      };
      onContextRestoredHandler = function () {
        if (isDisposed || !renderer) return;
        isContextLost = false;
        if (window.GraphicsQuality) {
          window.GraphicsQuality.setContextLost(false);
          window.GraphicsQuality.applyRenderResolution(renderer, true);
          window.GraphicsQuality.markMaterialsDirty(scene);
        } else {
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
          renderer.setSize(window.innerWidth, window.innerHeight);
        }
        renderer.outputEncoding = THREE.sRGBEncoding;
        const restoreTierCfg = window.GraphicsQuality ? window.GraphicsQuality.getTierConfig() : null;
        if (envLighting) envLighting.rebuildForContextRestore(restoreTierCfg);
        if (colorGrading) colorGrading.onContextRestored();
        if (ssaoPass) ssaoPass.onContextRestored();
        if (planarReflection) planarReflection.onContextRestored();
        if (world && world.setTerrainLod && restoreTierCfg) world.setTerrainLod(restoreTierCfg.terrainLod);
        if (world && world.setRoadNormalStrength && restoreTierCfg) world.setRoadNormalStrength(restoreTierCfg.roadNormalStrength);
        if (particleSystem && restoreTierCfg) particleSystem.applyTier(restoreTierCfg, renderer);
        if (truck && truck.applyQualityTier && restoreTierCfg) truck.applyQualityTier(restoreTierCfg);
        lastTime = performance.now();
        lastRawNow = lastTime;
        notifyContextStatus(false, '3D graphics restored');
        pushGraphicsInfo();
        if (rafId === null) {
          rafId = requestAnimationFrame(animate);
        }
      };

      renderer.domElement.addEventListener('webglcontextlost', onContextLostHandler, false);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestoredHandler, false);
      container.appendChild(renderer.domElement);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 460);

      world = window.HighwayWorld.createHighwayWorld(scene);
      truck = window.IndianTruck.createIndianTruck(state.themeId);
      scene.add(truck.root);
      reflSkipMeshes = world.getReflectionSkipMeshes ? world.getReflectionSkipMeshes() : [];
      if (window.PlanarReflection) {
        planarReflection = window.PlanarReflection.createPlanarReflection(renderer);
        if (world.getRoadMaterial) {
          planarReflection.applyToRoadMaterial(world.getRoadMaterial());
        }
      }
      if (window.HeightFog) {
        heightFog = window.HeightFog.createHeightFog();
        heightFog.applyToScene(scene);
      }
      if (window.ParticleSystem) {
        particleSystem = window.ParticleSystem.createParticleSystem(scene);
      }
      const initTierCfg = window.GraphicsQuality ? window.GraphicsQuality.getTierConfig() : null;
      if (initTierCfg) {
        if (world.setTerrainLod) world.setTerrainLod(initTierCfg.terrainLod);
        if (world.setRoadNormalStrength) world.setRoadNormalStrength(initTierCfg.roadNormalStrength);
      }
      world.updateRoad(0);
      placeTruckOnHighway();

      if (window.GraphicsQuality) {
        const initAniso = window.GraphicsQuality.getMaxAnisotropyForActiveTier();
        if (world.setAnisotropy) world.setAnisotropy(initAniso);
        if (window.GraphicsQuality.applyAnisotropyToTree) {
          window.GraphicsQuality.applyAnisotropyToTree(truck.root, initAniso);
        }
      }
      if (window.EnvLighting) {
        envLighting = window.EnvLighting.createEnvLighting(renderer, initTierCfg);
      }
      if (window.ColorGrading) {
        colorGrading = window.ColorGrading.createColorGrading(renderer);
      }
      if (window.SsaoPass) {
        ssaoPass = window.SsaoPass.createSsaoPass(renderer);
      }
      if (particleSystem && initTierCfg) {
        particleSystem.applyTier(initTierCfg, renderer);
      }
      if (truck && truck.applyQualityTier && initTierCfg) {
        truck.applyQualityTier(initTierCfg);
      }

      bindGarageTouch(renderer.domElement);
      bindKeyboardFallback();

      resizeHandler = function () {
        if (!renderer || !camera || isDisposed || isContextLost) return;
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        if (window.GraphicsQuality) {
          window.GraphicsQuality.applyRenderResolution(renderer, true);
        } else {
          renderer.setSize(window.innerWidth, window.innerHeight);
        }
        if (colorGrading) colorGrading.resize();
        if (ssaoPass) ssaoPass.resize();
        if (planarReflection) planarReflection.resize();
        if (particleSystem && window.GraphicsQuality) {
          particleSystem.applyTier(window.GraphicsQuality.getTierConfig(), renderer);
        }
      };
      window.addEventListener('resize', resizeHandler);
      window.addEventListener('pagehide', disposeAll);
      window.addEventListener('beforeunload', disposeAll);

      if (window.AndroidBridge && window.AndroidBridge.onReady) {
        window.AndroidBridge.onReady();
      }
      pushGraphicsInfo();
      lastTime = performance.now();
      lastRawNow = lastTime;
      rafId = requestAnimationFrame(animate);
    } catch (err) {
      if (window.AndroidBridge && window.AndroidBridge.onError) {
        window.AndroidBridge.onError(String(err));
      }
    }
  }

  // --- PUBLIC COMMAND API CALLED FROM KOTLIN/COMPOSE ---
  window.TruckGame = {
    setMode: function (mode) {
      state.mode = mode === 'driving' ? 'driving' : 'garage';
      if (state.mode === 'driving') {
        ensureAudio();
      } else {
        state.throttle = 0;
        state.brake = 0;
        state.steerInput = 0;
      }
      pushTelemetry();
    },
    setTheme: function (themeId) {
      state.themeId = themeId;
      if (truck) {
        truck.applyTheme(themeId);
        if (window.GraphicsQuality && window.GraphicsQuality.applyAnisotropyToTree) {
          window.GraphicsQuality.applyAnisotropyToTree(
            truck.root,
            window.GraphicsQuality.getMaxAnisotropyForActiveTier()
          );
        }
      }
    },
    setCameraMode: function (cam) {
      state.cameraMode = cam === 'cabin' ? 'cabin' : 'third';
    },
    setControls: function (throttle, brake, steer) {
      state.throttle = Math.max(0, Math.min(1, Number(throttle) || 0));
      state.brake = Math.max(0, Math.min(1, Number(brake) || 0));
      state.steerInput = Math.max(-1, Math.min(1, Number(steer) || 0));
    },
    setGear: function (g) {
      const next = Math.max(-1, Math.min(6, parseInt(g, 10) || 0));
      if (next !== state.gear) {
        state.gear = next;
        playGearClunk();
      }
    },
    shiftGear: function (delta) {
      const next = Math.max(-1, Math.min(6, state.gear + delta));
      if (next !== state.gear) {
        state.gear = next;
        playGearClunk();
      }
    },
    cycleHeadlights: function () {
      state.headlightMode = (state.headlightMode + 1) % 3;
      pushTelemetry();
    },
    triggerHorn: function () {
      state.hornHeld = true;
      playIndianAirHorn();
      clearTimeout(hornTimer);
      hornTimer = setTimeout(function () { state.hornHeld = false; }, 900);
    },
    setTimeOfDay: function (hour) {
      state.timeOfDay = ((Number(hour) % 24) + 24) % 24;
    },
    refuel: function () {
      state.fuelLiters = FUEL_TANK_LITERS;
      state.outOfFuel = false;
      pushTelemetry();
    },
    restart: function () {
      state.s = 0;
      state.laneOffset = -2.85;
      state.speedMs = 0;
      state.gear = 1;
      state.rpm = IDLE_RPM;
      state.fuelLiters = FUEL_TANK_LITERS;
      state.outOfFuel = false;
      state.steerAngle = 0;
      state.pitchRad = 0;
      state.rollRad = 0;
      state.lastRedCrossedS = -1;
      state.paidTollS = -1;
      state.lastTollViolatedS = -1;
      pushTelemetry();
    },
    startMission: function (targetMeters, cargoWeightTons) {
      state.s = 0;
      state.laneOffset = -2.85;
      state.speedMs = 0;
      state.gear = 1;
      state.rpm = IDLE_RPM;
      state.steerAngle = 0;
      state.pitchRad = 0;
      state.rollRad = 0;
      state.missionTargetS = Math.max(200, Number(targetMeters) || 520);
      state.cargoWeightTons = Math.max(5, Math.min(15, Number(cargoWeightTons) || 8));
      state.lastRedCrossedS = -1;
      state.paidTollS = -1;
      state.lastTollViolatedS = -1;
      state.mode = 'driving';
      state.timeOfDay = 15.8;
      ensureAudio();
      pushTelemetry();
    },
    clearMission: function () {
      state.missionTargetS = 0;
      state.signalState = 'NONE';
      state.signalDistM = 999;
      pushTelemetry();
    },
    setFuelLiters: function (liters) {
      state.fuelLiters = Math.max(0, Math.min(FUEL_TANK_LITERS, Number(liters) || FUEL_TANK_LITERS));
      state.outOfFuel = state.fuelLiters <= 0.05;
      pushTelemetry();
    },
    payToll: function (tollS) {
      state.paidTollS = Number(tollS) || state.tollS;
      state.tollPaid = true;
      pushTelemetry();
    },
    setWeather: function (w) {
      const next = String(w || 'CLEAR').toUpperCase();
      if (next === 'CLEAR' || next === 'RAIN' || next === 'FOG') {
        state.weather = next;
        state.weatherTimer = 36;
        pushTelemetry();
      }
    },
    cycleWeather: function () {
      if (state.weather === 'CLEAR') state.weather = 'RAIN';
      else if (state.weather === 'RAIN') state.weather = 'FOG';
      else state.weather = 'CLEAR';
      state.weatherTimer = 36;
      pushTelemetry();
    },
    setUpgrades: function (engine, tyres, fuelTank, suspension, brakes) {
      state.upgrades.engine = Math.max(1, Math.min(5, parseInt(engine, 10) || 1));
      state.upgrades.tyres = Math.max(1, Math.min(5, parseInt(tyres, 10) || 1));
      state.upgrades.fuelTank = Math.max(1, Math.min(5, parseInt(fuelTank, 10) || 1));
      state.upgrades.suspension = Math.max(1, Math.min(5, parseInt(suspension, 10) || 1));
      state.upgrades.brakes = Math.max(1, Math.min(5, parseInt(brakes, 10) || 1));
      const prevCap = FUEL_TANK_LITERS;
      FUEL_TANK_LITERS = BASE_FUEL_TANK_LITERS + (state.upgrades.fuelTank - 1) * 45;
      if (FUEL_TANK_LITERS > prevCap) {
        state.fuelLiters = Math.min(FUEL_TANK_LITERS, state.fuelLiters + (FUEL_TANK_LITERS - prevCap));
        state.outOfFuel = state.fuelLiters <= 0.05;
      } else {
        state.fuelLiters = Math.min(FUEL_TANK_LITERS, state.fuelLiters);
      }
      pushTelemetry();
    },
    setCosmetics: function (extraTassels, bigCrown, moreFairyLights, hornPack) {
      state.cosmetics.extraTassels = Boolean(extraTassels);
      state.cosmetics.bigCrown = Boolean(bigCrown);
      state.cosmetics.moreFairyLights = Boolean(moreFairyLights);
      state.cosmetics.hornPack = Boolean(hornPack);
      if (truck && truck.applyCosmetics) {
        truck.applyCosmetics(state.cosmetics);
      }
    },
    setQualityTier: function (tierId, autoMode) {
      if (!window.GraphicsQuality || !renderer) return;
      const tierCfg = window.GraphicsQuality.setTier(String(tierId || 'ultra'), Boolean(autoMode), renderer);
      const maxAniso = window.GraphicsQuality.getMaxAnisotropyForActiveTier();
      if (world && world.setAnisotropy) {
        world.setAnisotropy(maxAniso);
      }
      if (world && world.setTerrainLod && tierCfg) {
        world.setTerrainLod(tierCfg.terrainLod);
      }
      if (world && world.setRoadNormalStrength && tierCfg) {
        world.setRoadNormalStrength(tierCfg.roadNormalStrength);
      }
      if (truck && window.GraphicsQuality.applyAnisotropyToTree) {
        window.GraphicsQuality.applyAnisotropyToTree(truck.root, maxAniso);
      }
      if (envLighting && tierCfg) envLighting.build(tierCfg);
      if (truck && truck.applyQualityTier && tierCfg) truck.applyQualityTier(tierCfg);
      if (particleSystem && tierCfg) particleSystem.applyTier(tierCfg, renderer);
      if (colorGrading) colorGrading.resize();
      if (ssaoPass) ssaoPass.resize();
      if (planarReflection) planarReflection.resize();
      pushGraphicsInfo();
      pushTelemetry();
    },
    setDynamicResolution: function (enabled) {
      if (!window.GraphicsQuality || !renderer) return;
      window.GraphicsQuality.setDynamicResolution(Boolean(enabled), renderer);
      if (colorGrading) colorGrading.resize();
      if (ssaoPass) ssaoPass.resize();
      if (planarReflection) planarReflection.resize();
      if (particleSystem) particleSystem.applyTier(window.GraphicsQuality.getTierConfig(), renderer);
      pushGraphicsInfo();
    },
    setSsaoEnabled: function (enabled) {
      if (!window.GraphicsQuality) return;
      window.GraphicsQuality.setSsaoEnabled(Boolean(enabled));
      if (ssaoPass) ssaoPass.resize();
      pushGraphicsInfo();
      pushTelemetry();
    },
    setMotionBlurEnabled: function (enabled) {
      if (!window.GraphicsQuality || !window.GraphicsQuality.setMotionBlurEnabled) return;
      window.GraphicsQuality.setMotionBlurEnabled(Boolean(enabled));
      pushGraphicsInfo();
      pushTelemetry();
    },
    getGraphicsInfo: function () {
      if (!window.GraphicsQuality) return '{}';
      return JSON.stringify(window.GraphicsQuality.getDebugStats(renderer));
    },
    dispose: disposeAll
  };

  if (document.readyState === 'complete') {
    init();
  } else {
    window.addEventListener('load', init);
  }
})();
