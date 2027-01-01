/* Flat-nosed Cab-Over-Engine Indian Truck 3D Model (Generic, no real brand logos) */
(function () {
  'use strict';

  function createIndianTruck(initialThemeId) {
    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);

    const texSet = window.TruckTextures.buildThemeSet(initialThemeId || 'vermilion');
    let currentTheme = texSet.theme;

    // Distinct linear roughness maps (Three.js: 0 = mirror/black, 1 = matte/white)
    const paintRoughMap = window.TruckTextures.buildPaintRoughnessMap();
    const rubberRoughMap = window.TruckTextures.buildRubberRoughnessMap();
    const glassRoughMap = window.TruckTextures.buildGlassRoughnessMap();
    const metalRoughMap = window.TruckTextures.buildMetalRoughnessMap();

    const makePaintMat = (opts) => new THREE.MeshPhysicalMaterial(Object.assign({
      roughness: 1.0,
      roughnessMap: paintRoughMap,
      metalness: 0.08,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.9
    }, opts));

    // Shared materials updated dynamically when switching garage themes or quality tiers
    // Paint, glass, rubber, and metal stay strictly separate materials
    const mats = {
      cabPaint: makePaintMat({ color: currentTheme.primary }),
      cabAccent: makePaintMat({ color: currentTheme.accent }),
      cabGold: makePaintMat({ color: currentTheme.secondary, metalness: 0.22 }),
      crownFront: makePaintMat({ map: texSet.crown }),
      frontCab: makePaintMat({ map: texSet.frontCab }),
      doorSide: makePaintMat({ map: texSet.doorSide }),
      cargoSide: makePaintMat({ map: texSet.cargoSide }),
      rearPanel: makePaintMat({ map: texSet.rearPanel }),
      wheelHub: makePaintMat({ map: texSet.wheelHub, metalness: 0.16 }),
      quilt: new THREE.MeshLambertMaterial({ map: texSet.quilt }),
      deity0: new THREE.MeshBasicMaterial({ map: texSet.deity0 }),
      deity1: new THREE.MeshBasicMaterial({ map: texSet.deity1 }),
      curtain: new THREE.MeshLambertMaterial({ color: currentTheme.curtain, side: THREE.DoubleSide }),
      chrome: new THREE.MeshStandardMaterial({
        color: 0xe6eaef,
        metalness: 0.92,
        roughness: 1.0,
        roughnessMap: metalRoughMap,
        envMapIntensity: 1.25
      }),
      darkMetal: new THREE.MeshStandardMaterial({
        color: 0x262a31,
        metalness: 0.72,
        roughness: 0.52,
        roughnessMap: metalRoughMap,
        envMapIntensity: 0.8
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: 0x191b1f,
        metalness: 0.0,
        roughness: 1.0,
        roughnessMap: rubberRoughMap,
        envMapIntensity: 0.42
      }),
      tasselBlack: new THREE.MeshStandardMaterial({
        color: 0x141418,
        metalness: 0.0,
        roughness: 0.94,
        envMapIntensity: 0.35
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: 0x6ea8cc,
        transparent: true,
        opacity: 0.28,
        metalness: 0.05,
        roughness: 1.0,
        roughnessMap: glassRoughMap,
        reflectivity: 0.9,
        envMapIntensity: 1.35,
        side: THREE.DoubleSide
      }),
      woodDeck: new THREE.MeshStandardMaterial({ color: 0x4e342e, metalness: 0.0, roughness: 0.86, envMapIntensity: 0.35 }),
      tarp: new THREE.MeshStandardMaterial({ color: 0x2f5a78, metalness: 0.0, roughness: 0.84, envMapIntensity: 0.4 }),
      headlightLens: new THREE.MeshBasicMaterial({ color: 0xfff6c4 }),
      taillightLens: new THREE.MeshBasicMaterial({ color: 0xaa1111 }),
      brakeLightLens: new THREE.MeshBasicMaterial({ color: 0x880000 }),
      dashBg: new THREE.MeshStandardMaterial({ color: 0x26211e, metalness: 0.0, roughness: 0.78, envMapIntensity: 0.4 })
    };

    const paintMaterials = [
      mats.cabPaint,
      mats.cabAccent,
      mats.cabGold,
      mats.crownFront,
      mats.frontCab,
      mats.doorSide,
      mats.cargoSide,
      mats.rearPanel,
      mats.wheelHub
    ];

    // Phase C: Baked contact AO shadows under chassis, cabin, and tyres (all tiers, 0 extra passes!)
    const contactAOTex = window.TruckTextures.buildContactAOTexture();
    const tyreAOTex = window.TruckTextures.buildTyreContactTexture();
    const chassisAOMat = new THREE.MeshBasicMaterial({
      map: contactAOTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const cabAOMat = new THREE.MeshBasicMaterial({
      map: contactAOTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const tyreAOMat = new THREE.MeshBasicMaterial({
      map: tyreAOTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3
    });

    const chassisAO = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 8.9), chassisAOMat);
    chassisAO.rotation.x = -Math.PI / 2;
    chassisAO.position.set(0, 0.032, 0.45);
    chassisAO.userData.skipDepthPass = true;
    root.add(chassisAO);

    const cabAO = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 3.15), cabAOMat);
    cabAO.rotation.x = -Math.PI / 2;
    cabAO.position.set(0, 0.036, -2.72);
    cabAO.userData.skipDepthPass = true;
    root.add(cabAO);

    const tyreContactGeo = new THREE.PlaneGeometry(0.95, 1.85);
    const rearDualContactGeo = new THREE.PlaneGeometry(1.45, 2.05);
    const frontTyreAOs = [];
    [-1.14, 1.14].forEach((tx) => {
      const fDecal = new THREE.Mesh(tyreContactGeo, tyreAOMat);
      fDecal.rotation.x = -Math.PI / 2;
      fDecal.position.set(tx, 0.042, -2.65);
      fDecal.userData.skipDepthPass = true;
      root.add(fDecal);
      frontTyreAOs.push(fDecal);
    });
    [-0.96, 0.96].forEach((tx) => {
      const rDecal = new THREE.Mesh(rearDualContactGeo, tyreAOMat);
      rDecal.rotation.x = -Math.PI / 2;
      rDecal.position.set(tx, 0.042, 1.9);
      rDecal.userData.skipDepthPass = true;
      root.add(rDecal);
    });

    // Steel ladder chassis frame (z: forward is -Z so truck drives into -Z!)
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 8.2), mats.darkMetal);
    frame.position.set(0, 0.85, 0.15);
    chassis.add(frame);

    // Fuel tank & battery box along chassis sides
    const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.35, 10), mats.darkMetal);
    fuelTank.rotation.x = Math.PI / 2;
    fuelTank.position.set(-1.02, 0.84, -0.35);
    chassis.add(fuelTank);

    const airTank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 10), mats.cabAccent);
    airTank.rotation.x = Math.PI / 2;
    airTank.position.set(1.02, 0.84, -0.35);
    chassis.add(airTank);

    // Vertical exhaust pipe stack behind cab (left side)
    const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 2.95, 8), mats.chrome);
    exhaustPipe.position.set(-1.12, 2.35, -1.68);
    chassis.add(exhaustPipe);
    const exhaustTip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.22, 8), mats.darkMetal);
    exhaustTip.position.set(-1.18, 3.84, -1.68);
    exhaustTip.rotation.z = 0.5;
    chassis.add(exhaustTip);

    // --- FLAT-NOSED CAB-OVER-ENGINE (COE) CAB ---
    // Built hollow enough so Cabin Camera sits cleanly inside looking out!
    const cabGroup = new THREE.Group();
    cabGroup.position.set(0, 1.02, -2.75);
    chassis.add(cabGroup);

    // Cab floor & rear wall
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.18, 2.15), mats.darkMetal);
    cabFloor.position.set(0, 0.09, 0);
    cabGroup.add(cabFloor);

    const cabBackWall = new THREE.Mesh(new THREE.BoxGeometry(2.42, 2.28, 0.14), mats.cabPaint);
    cabBackWall.position.set(0, 1.24, 1.04);
    cabGroup.add(cabBackWall);

    // Lower front flat nose fascia (below windshield)
    const cabFrontLower = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.18, 0.16), [
      mats.cabPaint, mats.cabPaint, mats.cabPaint, mats.cabPaint, mats.cabPaint, mats.frontCab
    ]);
    cabFrontLower.position.set(0, 0.68, -1.04);
    cabGroup.add(cabFrontLower);

    // Front A-pillars & roof header
    const aPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.12, 0.18), mats.cabPaint);
    aPillarL.position.set(-1.14, 1.78, -1.02);
    cabGroup.add(aPillarL);
    const aPillarR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.12, 0.18), mats.cabPaint);
    aPillarR.position.set(1.14, 1.78, -1.02);
    cabGroup.add(aPillarR);
    const centerMullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.08, 0.1), mats.chrome);
    centerMullion.position.set(0, 1.78, -1.02);
    cabGroup.add(centerMullion);

    // Windshield glass
    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.02), mats.glass);
    windshield.position.set(0, 1.78, -1.04);
    windshield.rotation.y = Math.PI;
    cabGroup.add(windshield);

    // Dual Windshield Wipers (visible in cabin view, sweep during rain!)
    const wiperMat = new THREE.MeshLambertMaterial({ color: 0x16181d });
    const wiperPivots = [];
    [-0.56, 0.42].forEach((wx) => {
      const wp = new THREE.Group();
      wp.position.set(wx, 1.32, -1.01);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.56, 0.025), wiperMat);
      arm.position.y = 0.28;
      wp.add(arm);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.44, 0.02), wiperMat);
      blade.position.y = 0.42;
      wp.add(blade);
      wp.rotation.z = -0.35;
      cabGroup.add(wp);
      wiperPivots.push(wp);
    });

    // Cab roof
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.16, 2.2), mats.cabGold);
    cabRoof.position.set(0, 2.38, 0);
    cabGroup.add(cabRoof);

    // Cab doors (left & right lower + rear upper pillar)
    const doorGeo = new THREE.BoxGeometry(0.12, 1.24, 2.1);
    const doorL = new THREE.Mesh(doorGeo, [
      mats.doorSide, mats.doorSide, mats.cabPaint, mats.cabPaint, mats.cabPaint, mats.cabPaint
    ]);
    doorL.position.set(-1.18, 0.72, 0);
    cabGroup.add(doorL);
    const doorR = new THREE.Mesh(doorGeo, [
      mats.doorSide, mats.doorSide, mats.cabPaint, mats.cabPaint, mats.cabPaint, mats.cabPaint
    ]);
    doorR.position.set(1.18, 0.72, 0);
    cabGroup.add(doorR);

    // Upper side rear panels (sleeper area side walls)
    const sideUpperL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.08, 0.85), mats.cabPaint);
    sideUpperL.position.set(-1.18, 1.82, 0.62);
    cabGroup.add(sideUpperL);
    const sideUpperR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.08, 0.85), mats.cabPaint);
    sideUpperR.position.set(1.18, 1.82, 0.62);
    cabGroup.add(sideUpperR);

    // Painted decorative side window sun visors
    const sideGlassGeo = new THREE.PlaneGeometry(1.12, 0.96);
    const winL = new THREE.Mesh(sideGlassGeo, mats.glass);
    winL.position.set(-1.19, 1.82, -0.34);
    winL.rotation.y = -Math.PI / 2;
    cabGroup.add(winL);
    const winR = new THREE.Mesh(sideGlassGeo, mats.glass);
    winR.position.set(1.19, 1.82, -0.34);
    winR.rotation.y = Math.PI / 2;
    cabGroup.add(winR);

    // Ornate curved Painted Crown ("Taj") above the cab (grouped so "Bigger Crown" scales existing meshes!)
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 2.38, -0.88);
    const crownBoard = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.94, 0.16), [
      mats.cabGold, mats.cabGold, mats.cabGold, mats.cabGold, mats.cabPaint, mats.crownFront
    ]);
    crownBoard.position.set(0, 0.48, 0);
    crownGroup.add(crownBoard);

    // Scalloped golden crown crest finials along top edge
    for (let i = -3; i <= 3; i++) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(i === 0 ? 0.19 : 0.11, i === 0 ? 0.42 : 0.25, 6),
        i === 0 ? mats.cabGold : mats.cabPaint
      );
      spike.position.set(i * 0.34, 1.06 + (i === 0 ? 0.08 : 0), 0);
      crownGroup.add(spike);
    }
    cabGroup.add(crownGroup);

    // Slanted windshield visor strip
    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.1, 0.42), mats.cabAccent);
    visor.position.set(0, 2.34, -1.2);
    visor.rotation.x = 0.28;
    cabGroup.add(visor);

    // --- HEAVY BUMPER, GRILLE, DECORATED HEADLIGHT GRILLES & TASSELS ---
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.42, 0.38), mats.chrome);
    bumper.position.set(0, -0.02, -1.16);
    cabGroup.add(bumper);

    // Vertical red/yellow painted bullbar guard rods on bumper
    for (let i = -2; i <= 2; i++) {
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.72, 6),
        i === 0 ? mats.cabGold : mats.cabPaint
      );
      bar.position.set(i * 0.48, 0.38, -1.28);
      cabGroup.add(bar);
    }
    const bullTopBar = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.06, 0.06), mats.chrome);
    bullTopBar.position.set(0, 0.72, -1.28);
    cabGroup.add(bullTopBar);

    // Front radiator grille with horizontal chrome slats
    const grilleBg = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.46, 0.06), mats.darkMetal);
    grilleBg.position.set(0, 0.44, -1.14);
    cabGroup.add(grilleBg);
    for (let g = 0; g < 4; g++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 0.08), mats.chrome);
      slat.position.set(0, 0.28 + g * 0.11, -1.15);
      cabGroup.add(slat);
    }

    // Decorated round twin Headlights + wire mesh grilles
    const headlightPositions = [-0.94, -0.72, 0.72, 0.94];
    headlightPositions.forEach((hx) => {
      const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), mats.cabGold);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(hx, 0.46, -1.14);
      cabGroup.add(bezel);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 10), mats.headlightLens);
      lens.position.set(hx, 0.46, -1.195);
      lens.rotation.y = Math.PI;
      cabGroup.add(lens);
      // Protective wire grille bars across headlight
      const gH = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.02), mats.chrome);
      gH.position.set(hx, 0.46, -1.21);
      cabGroup.add(gH);
      const gV = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), mats.chrome);
      gV.position.set(hx, 0.46, -1.21);
      cabGroup.add(gV);
    });

    // Hanging BLACK TASSELS (paranda) & CHAINS under bumper & mirrors (animated!)
    const swingItems = [];
    for (let t = -5; t <= 5; t++) {
      const pivot = new THREE.Group();
      pivot.position.set(t * 0.22, -0.22, -1.3);
      // Alternating black tassel and hanging metallic chain link
      if (t % 2 === 0) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 4), mats.tasselBlack);
        cord.position.y = -0.09;
        pivot.add(cord);
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 6), mats.tasselBlack);
        tuft.position.y = -0.24;
        pivot.add(tuft);
      } else {
        for (let l = 0; l < 3; l++) {
          const link = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 4, 8), mats.chrome);
          link.position.y = -0.06 - l * 0.07;
          if (l % 2 === 1) link.rotation.y = Math.PI / 2;
          pivot.add(link);
        }
      }
      cabGroup.add(pivot);
      swingItems.push({ pivot, phase: t * 0.7, amp: 1.0 });
    }

    // Optional Extra Tassels cosmetic (reuses shared low-poly geometry & black tassel material!)
    const extraTasselsGroup = new THREE.Group();
    const sharedCordGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.22, 4);
    const sharedTuftGeo = new THREE.ConeGeometry(0.072, 0.28, 6);
    [-1.24, -1.04, -0.78, -0.35, 0.35, 0.78, 1.04, 1.24].forEach((tx, idx) => {
      const ep = new THREE.Group();
      ep.position.set(tx, idx < 2 || idx >= 6 ? 2.28 : -0.22, -1.32);
      const ec = new THREE.Mesh(sharedCordGeo, mats.tasselBlack);
      ec.position.y = -0.11;
      const et = new THREE.Mesh(sharedTuftGeo, mats.tasselBlack);
      et.position.y = -0.28;
      ep.add(ec, et);
      extraTasselsGroup.add(ep);
      swingItems.push({ pivot: ep, phase: idx * 0.9, amp: 1.15 });
    });
    extraTasselsGroup.visible = false;
    cabGroup.add(extraTasselsGroup);

    // Side wing mirrors & vertical pompom antenna rods on bumper
    [-1, 1].forEach((side) => {
      const armTop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.035, 0.035), mats.chrome);
      armTop.position.set(side * 1.38, 2.02, -0.78);
      cabGroup.add(armTop);
      const armBot = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.035, 0.035), mats.chrome);
      armBot.position.set(side * 1.38, 1.44, -0.78);
      cabGroup.add(armBot);
      const mirrorBox = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.24), mats.darkMetal);
      mirrorBox.position.set(side * 1.58, 1.72, -0.78);
      cabGroup.add(mirrorBox);
      const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.48), mats.chrome);
      mirrorGlass.rotation.y = Math.PI / 2 * side;
      mirrorGlass.position.set(side * 1.58, 1.72, -0.65);
      cabGroup.add(mirrorGlass);

      // Front bumper corner clearance rods with red/yellow pompoms
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.85, 5), mats.chrome);
      pole.position.set(side * 1.24, 0.58, -1.32);
      cabGroup.add(pole);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), side < 0 ? mats.cabPaint : mats.cabGold);
      pom.position.set(side * 1.24, 1.02, -1.32);
      cabGroup.add(pom);
    });

    // --- CABIN INTERIOR (Right-Hand Drive, Authentic Indian Decor) ---
    // Dashboard shelf
    const dashboard = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.52, 0.56), mats.dashBg);
    dashboard.position.set(0, 1.08, -0.72);
    cabGroup.add(dashboard);

    // Glowing instrument cluster panel inside cab
    const clusterGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, 0.22),
      new THREE.MeshBasicMaterial({ color: 0x16241b })
    );
    clusterGlow.position.set(0.56, 1.28, -0.43);
    clusterGlow.rotation.x = -0.25;
    cabGroup.add(clusterGlow);

    // Steering wheel column & animated steering wheel (Right-hand drive!)
    const steerPivot = new THREE.Group();
    steerPivot.position.set(0.56, 1.26, -0.28);
    steerPivot.rotation.x = 0.52;
    const steerRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 18), mats.cabGold);
    steerPivot.add(steerRim);
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.03), mats.darkMetal);
      spoke.position.y = -0.11;
      spoke.rotation.z = (s * Math.PI * 2) / 3;
      steerPivot.add(spoke);
    }
    cabGroup.add(steerPivot);

    // Small framed DEITY PHOTOS on the dashboard!
    const photo0 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), mats.deity0);
    photo0.position.set(0.04, 1.49, -0.78);
    cabGroup.add(photo0);
    const photo1 = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.25), mats.deity1);
    photo1.position.set(-0.24, 1.46, -0.74);
    photo1.rotation.y = 0.18;
    cabGroup.add(photo1);

    // Coloured FAIRY LIGHTS strung across top of windshield (glow brightly at night!)
    const fairyLights = [];
    const fairyColors = [0xff1744, 0xffd600, 0x00e676, 0x00e5ff, 0xff6d00, 0xd500f9];
    for (let f = 0; f < 13; f++) {
      const t = f / 12;
      const fx = -1.02 + t * 2.04;
      const fy = 2.18 - Math.sin(t * Math.PI) * 0.1;
      const col = fairyColors[f % fairyColors.length];
      const bMat = new THREE.MeshBasicMaterial({ color: col });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), bMat);
      bulb.position.set(fx, fy, -0.92);
      cabGroup.add(bulb);
      fairyLights.push({ mesh: bulb, mat: bMat, baseCol: new THREE.Color(col), idx: f });
    }

    // Optional Extra Fairy Lights cosmetic (reuses SphereGeometry & twinkle loop!)
    const extraFairyGroup = new THREE.Group();
    const sharedBulbGeo = new THREE.SphereGeometry(0.042, 6, 6);
    for (let e = 0; e < 12; e++) {
      const t = e / 11;
      const col = fairyColors[(e + 2) % fairyColors.length];
      const bMat = new THREE.MeshBasicMaterial({ color: col });
      const bulb = new THREE.Mesh(sharedBulbGeo, bMat);
      bulb.position.set(-1.18 + t * 2.36, 2.38, -1.24);
      extraFairyGroup.add(bulb);
      fairyLights.push({ mesh: bulb, mat: bMat, baseCol: new THREE.Color(col), idx: e + 13 });
    }
    extraFairyGroup.visible = false;
    cabGroup.add(extraFairyGroup);

    // Hanging TOYS (nimbu-mirchi charm & red plush heart/tassel) swinging inside windshield
    const toyPivot = new THREE.Group();
    toyPivot.position.set(0.02, 2.14, -0.84);
    const toyCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 4), mats.darkMetal);
    toyCord.position.y = -0.12;
    toyPivot.add(toyCord);
    const lemon = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), new THREE.MeshLambertMaterial({ color: 0xffe600 }));
    lemon.position.y = -0.26;
    toyPivot.add(lemon);
    for (let ch = 0; ch < 3; ch++) {
      const chilli = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.09, 5), new THREE.MeshLambertMaterial({ color: 0x2e7d32 }));
      chilli.position.set((ch - 1) * 0.025, -0.34, 0);
      chilli.rotation.z = Math.PI + (ch - 1) * 0.25;
      toyPivot.add(chilli);
    }
    cabGroup.add(toyPivot);
    swingItems.push({ pivot: toyPivot, phase: 0.3, amp: 1.8 });

    // Pleated Fabric Curtains flanking the interior windshield & side windows
    const curtainValance = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.14, 0.06), mats.curtain);
    curtainValance.position.set(0, 2.26, -0.93);
    cabGroup.add(curtainValance);
    [-1, 1].forEach((side) => {
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 0.08), mats.curtain);
      drape.position.set(side * 0.99, 1.82, -0.88);
      cabGroup.add(drape);
    });

    // High Driver Seat (Right) + Co-driver Seat (Left)
    [0.56, -0.58].forEach((sx) => {
      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.56), mats.darkMetal);
      seatBase.position.set(sx, 0.38, 0.12);
      cabGroup.add(seatBase);
      const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.58), mats.cabAccent);
      seatCushion.position.set(sx, 0.64, 0.12);
      cabGroup.add(seatCushion);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.14), mats.cabAccent);
      seatBack.position.set(sx, 1.04, 0.38);
      cabGroup.add(seatBack);
    });

    // Sleeping Berth behind the seats (classic Indian highway sleeper bunk!)
    const berthBase = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.16, 0.62), mats.woodDeck);
    berthBase.position.set(0, 0.72, 0.72);
    cabGroup.add(berthBase);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.18, 0.58), mats.quilt);
    mattress.position.set(0, 0.88, 0.72);
    cabGroup.add(mattress);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.34), mats.cabGold);
    pillow.position.set(-0.74, 1.02, 0.72);
    cabGroup.add(pillow);

    // --- REAR HIGH-WALL CARGO BODY (Two-Box silhouette) ---
    const cargoGroup = new THREE.Group();
    cargoGroup.position.set(0, 1.05, 1.38);
    chassis.add(cargoGroup);

    const cargoMaterials = [
      mats.cargoSide, // +X right
      mats.cargoSide, // -X left
      mats.tarp,      // +Y top (blue canvas tarpaulin)
      mats.woodDeck,  // -Y bottom
      mats.rearPanel, // +Z rear ("HORN OK PLEASE" & "USE DIPPER AT NIGHT"!)
      mats.cabPaint   // -Z front facing cab
    ];
    const cargoBody = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.75, 5.75), cargoMaterials);
    cargoBody.position.set(0, 1.38, 0);
    cargoGroup.add(cargoBody);

    // Rope-tied arched tarpaulin crown on top of cargo load
    const tarpArch = new THREE.Mesh(
      new THREE.CylinderGeometry(1.26, 1.26, 5.7, 10, 1, false, 0, Math.PI),
      mats.tarp
    );
    tarpArch.rotation.z = Math.PI / 2;
    tarpArch.rotation.y = Math.PI / 2;
    tarpArch.scale.set(1, 0.34, 1);
    tarpArch.position.set(0, 2.74, 0);
    cargoGroup.add(tarpArch);

    // Rear heavy bumper + Decorated Taillight Grilles + Hanging Mudflap Chains
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.28, 0.22), mats.cabGold);
    rearBumper.position.set(0, -0.22, 2.86);
    cargoGroup.add(rearBumper);

    [-0.95, 0.95].forEach((tx) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.1), mats.darkMetal);
      box.position.set(tx, -0.02, 2.92);
      cargoGroup.add(box);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.04), mats.brakeLightLens);
      lens.position.set(tx, -0.02, 2.97);
      cargoGroup.add(lens);
      // Protective taillight grille bars
      const tg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.02), mats.chrome);
      tg.position.set(tx, -0.02, 3.0);
      cargoGroup.add(tg);
    });

    // Rear hanging black tassel mudflaps
    [-1.02, 1.02].forEach((mx) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.04), mats.tasselBlack);
      flap.position.set(mx, -0.46, 2.74);
      cargoGroup.add(flap);
    });

    // --- 6 ARTICULATED WHEELS (2 Front Steerable, 4 Rear Dual) ---
    const wheelRadius = 0.56;
    const wheelMeshes = [];
    const frontSteerPivots = [];

    function buildWheel(x, z, isFront, isDualInner) {
      const pivot = new THREE.Group();
      pivot.position.set(x, wheelRadius, z);
      const wGroup = new THREE.Group();
      const tyre = new THREE.Mesh(
        new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.32, 14),
        mats.rubber
      );
      tyre.rotation.z = Math.PI / 2;
      wGroup.add(tyre);

      if (!isDualInner) {
        const cap = new THREE.Mesh(new THREE.CircleGeometry(0.39, 14), mats.wheelHub);
        cap.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
        cap.position.x = x > 0 ? 0.165 : -0.165;
        wGroup.add(cap);
      }
      pivot.add(wGroup);
      root.add(pivot);
      wheelMeshes.push(wGroup);
      if (isFront) frontSteerPivots.push(pivot);
      return pivot;
    }

    buildWheel(-1.14, -2.65, true, false);
    buildWheel(1.14, -2.65, true, false);
    buildWheel(-1.14, 1.9, false, false);
    buildWheel(-0.78, 1.9, false, true);
    buildWheel(1.14, 1.9, false, false);
    buildWheel(0.78, 1.9, false, true);

    // --- HEADLIGHT VOLUMETRIC CONES & DYNAMIC SPOTLIGHT ---
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const beamGeo = new THREE.ConeGeometry(2.6, 16, 10, 1, true);
    beamGeo.translate(0, -8, 0);
    beamGeo.rotateX(Math.PI / 2);

    const beamL = new THREE.Mesh(beamGeo, beamMat);
    beamL.position.set(-0.84, 1.48, -3.95);
    beamL.userData.skipDepthPass = true;
    chassis.add(beamL);
    const beamR = new THREE.Mesh(beamGeo, beamMat);
    beamR.position.set(0.84, 1.48, -3.95);
    beamR.userData.skipDepthPass = true;
    chassis.add(beamR);

    const headLightSpot = new THREE.SpotLight(0xfff0b3, 0, 55, Math.PI / 4.2, 0.55, 1.2);
    headLightSpot.position.set(0, 1.65, -3.9);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, 0.2, -22);
    chassis.add(spotTarget);
    headLightSpot.target = spotTarget;
    chassis.add(headLightSpot);

    // Low-mounted Amber Fog Lights (auto-illuminate during fog or heavy rain)
    const fogLensMat = new THREE.MeshBasicMaterial({ color: 0x664d11 });
    const fogBeamMat = new THREE.MeshBasicMaterial({
      color: 0xffc400,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const fogBeamGeo = new THREE.ConeGeometry(1.75, 10.5, 10, 1, true);
    fogBeamGeo.translate(0, -5.25, 0);
    fogBeamGeo.rotateX(Math.PI / 2);
    [-0.78, 0.78].forEach((fx) => {
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 8), mats.darkMetal);
      housing.rotation.x = Math.PI / 2;
      housing.position.set(fx, 0.92, -3.86);
      chassis.add(housing);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.09, 10), fogLensMat);
      lens.rotation.y = Math.PI;
      lens.position.set(fx, 0.92, -3.92);
      chassis.add(lens);
      const fBeam = new THREE.Mesh(fogBeamGeo, fogBeamMat);
      fBeam.position.set(fx, 0.92, -3.94);
      fBeam.rotation.x = -0.18;
      fBeam.userData.skipDepthPass = true;
      chassis.add(fBeam);
    });

    function applyTheme(themeId) {
      const next = window.TruckTextures.buildThemeSet(themeId);
      currentTheme = next.theme;
      mats.cabPaint.color.set(currentTheme.primary);
      mats.cabAccent.color.set(currentTheme.accent);
      mats.cabGold.color.set(currentTheme.secondary);
      mats.curtain.color.set(currentTheme.curtain);

      const swap = (mat, tex) => {
        if (mat.map && mat.map.dispose) mat.map.dispose();
        mat.map = tex;
        mat.needsUpdate = true;
      };
      swap(mats.crownFront, next.crown);
      swap(mats.frontCab, next.frontCab);
      swap(mats.doorSide, next.doorSide);
      swap(mats.cargoSide, next.cargoSide);
      swap(mats.rearPanel, next.rearPanel);
      swap(mats.wheelHub, next.wheelHub);
      swap(mats.quilt, next.quilt);
      swap(mats.deity0, next.deity0);
      swap(mats.deity1, next.deity1);
    }

    function updateVisuals(state, timeSec) {
      // Wheel spin & steering angle
      const wheelRot = -state.wheelAngle;
      for (let i = 0; i < wheelMeshes.length; i++) {
        wheelMeshes[i].rotation.x = wheelRot;
      }
      for (let i = 0; i < frontSteerPivots.length; i++) {
        frontSteerPivots[i].rotation.y = state.steerAngle * 0.58;
        if (frontTyreAOs[i]) {
          frontTyreAOs[i].rotation.z = state.steerAngle * 0.58;
        }
      }
      steerPivot.rotation.z = state.steerAngle * 2.3;

      // Suspension bounce, pitch (weight transfer) & roll
      chassis.position.y = state.suspBounce;
      chassis.rotation.x = state.pitchRad;
      chassis.rotation.z = state.rollRad;
      // Modulate chassis/cab contact AO subtly with suspension height & night darkness
      const bounceDim = Math.max(0.65, Math.min(1.0, 0.92 - state.suspBounce * 2.5));
      chassisAOMat.opacity = 0.88 * bounceDim;
      cabAOMat.opacity = 0.78 * bounceDim;

      // Swing tassels, chains & cabin nimbu-mirchi toy
      const speedFactor = Math.min(1, Math.abs(state.speedMs) / 18);
      for (let i = 0; i < swingItems.length; i++) {
        const s = swingItems[i];
        s.pivot.rotation.x =
          state.pitchRad * 2.4 +
          speedFactor * 0.28 +
          Math.sin(timeSec * (3.2 + speedFactor * 6) + s.phase) * 0.1 * (0.3 + speedFactor) * s.amp;
        s.pivot.rotation.z =
          -state.rollRad * 2.8 +
          Math.cos(timeSec * 2.5 + s.phase) * 0.08 * (0.2 + speedFactor) * s.amp;
      }

      // Brake lights flare strongly when braking
      if (state.braking) {
        mats.brakeLightLens.color.setHex(0xff1744);
      } else if (state.headlightMode > 0 || state.nightFactor > 0.35) {
        mats.brakeLightLens.color.setHex(0xb71c1c);
      } else {
        mats.brakeLightLens.color.setHex(0x6e0d0d);
      }

      // Headlights low / high dipper + volumetric cones
      const effectiveMode = state.headlightMode;
      const nightGlow = 0.25 + state.nightFactor * 0.95;
      if (effectiveMode === 0) {
        headLightSpot.intensity = 0;
        beamMat.opacity = 0;
        mats.headlightLens.color.setHex(0xc8c2a8);
      } else if (effectiveMode === 1) {
        headLightSpot.intensity = 1.6 * nightGlow;
        spotTarget.position.set(0, -0.4, -18);
        beamL.rotation.x = -0.14;
        beamR.rotation.x = -0.14;
        beamL.scale.set(0.9, 0.9, 0.9);
        beamR.scale.set(0.9, 0.9, 0.9);
        beamMat.opacity = 0.09 * nightGlow;
        mats.headlightLens.color.setHex(0xfff5c0);
      } else {
        headLightSpot.intensity = 2.8 * nightGlow;
        spotTarget.position.set(0, 0.5, -34);
        beamL.rotation.x = -0.02;
        beamR.rotation.x = -0.02;
        beamL.scale.set(1.25, 1.25, 1.45);
        beamR.scale.set(1.25, 1.25, 1.45);
        beamMat.opacity = 0.16 * nightGlow;
        mats.headlightLens.color.setHex(0xffffff);
      }

      // Twinkling fairy lights inside cab
      for (let i = 0; i < fairyLights.length; i++) {
        const fl = fairyLights[i];
        const pulse = 0.45 + 0.55 * Math.sin(timeSec * 5.0 + fl.idx * 0.85);
        const mult = 0.55 + state.nightFactor * 0.75 * pulse;
        fl.mat.color.copy(fl.baseCol).multiplyScalar(mult);
      }

      // Windshield wipers sweep in rain
      const rainAmt = state.rainIntensity || 0;
      const wiperAngle = rainAmt > 0.08
        ? -0.35 + Math.sin(timeSec * (4.2 + rainAmt * 3.8)) * 0.72 + 0.35
        : -0.35;
      for (let i = 0; i < wiperPivots.length; i++) {
        wiperPivots[i].rotation.z = wiperAngle;
      }

      // Amber fog lights auto-on during fog or moderate/heavy rain
      const fogAmt = state.fogIntensity || 0;
      const fogLightStrength = Math.max(fogAmt, rainAmt * 0.75);
      if (fogLightStrength > 0.12) {
        fogLensMat.color.setHex(0xffd54f);
        fogBeamMat.opacity = Math.min(0.22, fogLightStrength * 0.2);
      } else {
        fogLensMat.color.setHex(0x664d11);
        fogBeamMat.opacity = 0;
      }
    }

    function applyCosmetics(cosmetics) {
      if (!cosmetics) return;
      extraTasselsGroup.visible = Boolean(cosmetics.extraTassels);
      extraFairyGroup.visible = Boolean(cosmetics.moreFairyLights);
      if (cosmetics.bigCrown) {
        crownGroup.scale.set(1.16, 1.38, 1.15);
      } else {
        crownGroup.scale.set(1.0, 1.0, 1.0);
      }
    }

    function applyQualityTier(tierConfig) {
      if (!tierConfig) return;
      const cc = typeof tierConfig.clearcoat === 'number' ? tierConfig.clearcoat : 0.55;
      const ccr = typeof tierConfig.clearcoatRoughness === 'number' ? tierConfig.clearcoatRoughness : 0.22;
      const wantCC = cc > 0;
      for (let i = 0; i < paintMaterials.length; i++) {
        const pm = paintMaterials[i];
        const hadCC = pm.clearcoat > 0;
        pm.clearcoat = cc;
        pm.clearcoatRoughness = ccr;
        if (hadCC !== wantCC) pm.needsUpdate = true;
      }
      const glassHadCC = mats.glass.clearcoat > 0;
      mats.glass.clearcoat = wantCC ? 0.5 : 0.0;
      if (glassHadCC !== wantCC) mats.glass.needsUpdate = true;
    }

    function setEnvIntensity(intensity) {
      const base = Math.max(0.25, Number(intensity) || 0.9);
      for (let i = 0; i < paintMaterials.length; i++) {
        paintMaterials[i].envMapIntensity = base * 0.92;
      }
      mats.chrome.envMapIntensity = base * 1.32;
      mats.darkMetal.envMapIntensity = base * 0.85;
      mats.glass.envMapIntensity = base * 1.38;
      mats.rubber.envMapIntensity = base * 0.42;
      mats.tasselBlack.envMapIntensity = base * 0.35;
    }

    return {
      root,
      chassis,
      cabGroup,
      applyTheme,
      applyCosmetics,
      applyQualityTier,
      setEnvIntensity,
      updateVisuals,
      dispose: function () {
        if (window.GraphicsQuality && window.GraphicsQuality.disposeObjectTree) {
          return window.GraphicsQuality.disposeObjectTree(root);
        }
        return { geometries: 0, materials: 0, textures: 0 };
      },
      getCabinCameraPos: function () {
        // Right-hand drive elevated Indian driver eye position
        return new THREE.Vector3(0.54, 2.74, -2.55);
      }
    };
  }

  window.IndianTruck = { createIndianTruck };
})();
