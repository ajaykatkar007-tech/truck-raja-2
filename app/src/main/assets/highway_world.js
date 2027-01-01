/* Endless Parametric Indian Highway World with curves, hills/slopes, day/night cycle, LOD props & AI traffic */
(function () {
  'use strict';

  const ROAD_WIDTH = 12.6;
  const SEG_LEN = 12.0;
  const NUM_SEGS = 44; // ~528m visible road ribbon

  // Smooth continuous highway center X(s) and elevation Y(s)
  function roadX(s) {
    return Math.sin(s * 0.0042) * 34 + Math.sin(s * 0.0017) * 58 + Math.cos(s * 0.0085) * 11;
  }

  function roadY(s) {
    return Math.sin(s * 0.0056) * 8.5 + Math.cos(s * 0.0023) * 14.0 + Math.sin(s * 0.011) * 2.2;
  }

  function roadHeading(s) {
    const eps = 1.0;
    const dx = roadX(s + eps) - roadX(s - eps);
    const dz = -2 * eps;
    return Math.atan2(-dx, -dz); // matches Three.js Y-rotation of (0,0,-1) forward vector
  }

  function roadSlope(s) {
    const eps = 1.0;
    const dy = roadY(s + eps) - roadY(s - eps);
    const horiz = Math.sqrt(Math.pow(roadX(s + eps) - roadX(s - eps), 2) + 4);
    return Math.atan2(dy, horiz);
  }

  function createHighwayWorld(scene) {
    const roadTex = window.TruckTextures.buildRoadTexture();
    const roadRoughMap = window.TruckTextures.buildRoadRoughnessMap();
    const roadNormalMap = window.TruckTextures.buildRoadNormalMap
      ? window.TruckTextures.buildRoadNormalMap()
      : null;
    const tyreDecalTex = window.TruckTextures.buildTyreDecalTexture
      ? window.TruckTextures.buildTyreDecalTexture()
      : null;
    let roadNormalStrength = 0.85;
    let terrainLodMode = 'high';
    const lastEnvState = { nightFactor: 0, sunsetFactor: 0, rainIntensity: 0, fogIntensity: 0 };

    // Dynamic lighting & sky dome
    const hemiLight = new THREE.HemisphereLight(0xd9eeff, 0x5c4734, 0.9);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1cc, 1.15);
    sunLight.position.set(60, 110, 40);
    scene.add(sunLight);
    scene.add(sunLight.target);

    const fog = new THREE.FogExp2(0xd9e8f5, 0.0036);
    scene.fog = fog;
    scene.background = new THREE.Color(0x9bc9f2);

    // Sun & Moon glowing discs
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(18, 20),
      new THREE.MeshBasicMaterial({ color: 0xffe082, fog: false })
    );
    sunDisc.userData.skipDepthPass = true;
    scene.add(sunDisc);

    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(11, 16),
      new THREE.MeshBasicMaterial({ color: 0xeef4ff, fog: false })
    );
    moonDisc.userData.skipDepthPass = true;
    scene.add(moonDisc);

    // Stars visible during dusk/night
    const starGeo = new THREE.BufferGeometry();
    const starCount = 160;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const elev = 0.25 + Math.random() * 1.1;
      const r = 340;
      starPos[i * 3] = Math.cos(ang) * Math.cos(elev) * r;
      starPos[i * 3 + 1] = Math.sin(elev) * r;
      starPos[i * 3 + 2] = Math.sin(ang) * Math.cos(elev) * r;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, transparent: true, opacity: 0, fog: false });
    const stars = new THREE.Points(starGeo, starMat);
    stars.userData.skipDepthPass = true;
    scene.add(stars);

    // Distant Western Ghats displaced low-poly hill rings with 2-level LOD (moves with truck!)
    const hillGroup = new THREE.Group();
    const hillMat = new THREE.MeshLambertMaterial({ color: 0x5c6e58, flatShading: true });
    const farHillMat = new THREE.MeshLambertMaterial({ color: 0x697c6d, flatShading: true });
    const nearRidges = new THREE.Group();
    const farPeaks = new THREE.Group();

    function bakeDisplacedCone(radius, height, radialSegs, heightSegs, seed) {
      const geo = new THREE.ConeGeometry(radius, height, radialSegs, heightSegs);
      const pos = geo.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const vx = pos.getX(k);
        const vy = pos.getY(k);
        const vz = pos.getZ(k);
        const hNorm = (vy + height * 0.5) / Math.max(1, height);
        const n = Math.sin(vx * 0.08 + seed * 1.7) * Math.cos(vz * 0.07 - seed * 1.1);
        const disp = (1.0 - Math.abs(hNorm - 0.5) * 1.4) * (0.14 + 0.1 * n);
        pos.setX(k, vx * (1.0 + disp));
        pos.setZ(k, vz * (1.0 + disp));
        if (hNorm > 0.15 && hNorm < 0.96) {
          pos.setY(k, vy + n * height * 0.085);
        }
      }
      geo.computeVertexNormals();
      return geo;
    }

    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const h = 42 + (i % 4) * 19;
      const w = 66 + (i % 3) * 26;
      const ridge = new THREE.Mesh(bakeDisplacedCone(w, h, 8, 2, i * 2.3), hillMat);
      ridge.position.set(Math.cos(ang) * 245, h * 0.32 - 15, Math.sin(ang) * 245);
      nearRidges.add(ridge);
    }
    for (let i = 0; i < 10; i++) {
      const ang = ((i + 0.45) / 10) * Math.PI * 2;
      const h = 68 + (i % 3) * 24;
      const w = 96 + (i % 2) * 32;
      const peak = new THREE.Mesh(bakeDisplacedCone(w, h, 5, 1, 19.0 + i * 3.1), farHillMat);
      peak.position.set(Math.cos(ang) * 315, h * 0.34 - 18, Math.sin(ang) * 315);
      farPeaks.add(peak);
    }
    hillGroup.add(nearRidges);
    hillGroup.add(farPeaks);
    scene.add(hillGroup);

    // --- RECYCLING ROAD + SHOULDER + GUARDRAIL RIBBON ---
    // PBR asphalt: normal map + roughness map (ZERO extra road vertices added)
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughnessMap: roadRoughMap,
      normalMap: roadNormalMap,
      normalScale: new THREE.Vector2(roadNormalStrength, roadNormalStrength),
      roughness: 1.0,
      metalness: 0.04,
      color: new THREE.Color(0xffffff),
      envMapIntensity: 0.45,
      side: THREE.DoubleSide
    });
    const groundMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide });
    const railMat = new THREE.MeshLambertMaterial({ color: 0xc9c9c9 });
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x3b3d40 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd54f });

    // Preallocate recycled dynamic vertex buffers for highway
    const roadVerts = new Float32Array((NUM_SEGS + 1) * 2 * 3);
    const roadUVs = new Float32Array((NUM_SEGS + 1) * 2 * 2);
    const roadIdx = [];
    for (let i = 0; i < NUM_SEGS; i++) {
      const a = i * 2;
      roadIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.BufferAttribute(roadVerts, 3));
    roadGeo.setAttribute('uv', new THREE.BufferAttribute(roadUVs, 2));
    roadGeo.setIndex(roadIdx);
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.frustumCulled = false;
    scene.add(roadMesh);

    // Low-poly displaced roadside terrain ribbon (7 columns, inner cols hug road beneath asphalt)
    const EARTH_OFFSETS = [-54.0, -22.0, -7.2, 0.0, 7.2, 22.0, 54.0];
    const EARTH_COLS = EARTH_OFFSETS.length;
    const earthVerts = new Float32Array((NUM_SEGS + 1) * EARTH_COLS * 3);
    const earthColors = new Float32Array((NUM_SEGS + 1) * EARTH_COLS * 3);
    const earthIdx = [];
    for (let i = 0; i < NUM_SEGS; i++) {
      for (let c = 0; c < EARTH_COLS - 1; c++) {
        const a = i * EARTH_COLS + c;
        const b = a + 1;
        const d = a + EARTH_COLS;
        const e = d + 1;
        earthIdx.push(a, b, d, b, e, d);
      }
    }
    const earthGeo = new THREE.BufferGeometry();
    earthGeo.setAttribute('position', new THREE.BufferAttribute(earthVerts, 3));
    earthGeo.setAttribute('color', new THREE.BufferAttribute(earthColors, 3));
    earthGeo.setIndex(earthIdx);
    const earthMesh = new THREE.Mesh(earthGeo, groundMat);
    earthMesh.frustumCulled = false;
    scene.add(earthMesh);

    // Recycled flat tyre-track decals projected onto road curves via polygonOffset (no extra road verts)
    const tyreTrackDecals = [];
    if (tyreDecalTex) {
      const decalGeo = new THREE.PlaneGeometry(2.8, 15.0);
      const decalMat = new THREE.MeshBasicMaterial({
        map: tyreDecalTex,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      for (let d = 0; d < 4; d++) {
        const dm = new THREE.Mesh(decalGeo, decalMat);
        dm.rotation.order = 'YXZ';
        dm.userData.skipDepthPass = true;
        dm.frustumCulled = false;
        scene.add(dm);
        tyreTrackDecals.push(dm);
      }
    }

    // --- POOLED LOW-POLY ROADSIDE PROPS (Trees, Streetlights, Milestones, Dhabas, Gantries) ---
    const propsGroup = new THREE.Group();
    scene.add(propsGroup);

    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5d4037 });
    const leafMat1 = new THREE.MeshLambertMaterial({ color: 0x2e7d32 });
    const leafMat2 = new THREE.MeshLambertMaterial({ color: 0x558b2f });
    const milestoneMat = new THREE.MeshLambertMaterial({ color: 0xfff8e1 });
    const milestoneCapMat = new THREE.MeshLambertMaterial({ color: 0xffb300 });
    const dhabaMat = new THREE.MeshLambertMaterial({ color: 0xd84315 });
    const dhabaRoofMat = new THREE.MeshLambertMaterial({ color: 0x2e7d32 });
    const gantrySignTex = window.TruckTextures.buildSignTexture('MUMBAI 84 KM', 'NH-48  •  PUNE 142 KM', '#1B5E20', '#FFFFFF');
    const gantryMat = new THREE.MeshBasicMaterial({ map: gantrySignTex });

    function makeTree(isPalm) {
      const g = new THREE.Group();
      if (isPalm) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 7.2, 5), trunkMat);
        trunk.position.y = 3.6;
        g.add(trunk);
        for (let i = 0; i < 5; i++) {
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.2, 4), leafMat2);
          frond.position.y = 7.1;
          frond.rotation.z = 1.2;
          frond.rotation.y = (i / 5) * Math.PI * 2;
          g.add(frond);
        }
      } else {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 3.5, 5), trunkMat);
        trunk.position.y = 1.75;
        g.add(trunk);
        const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), leafMat1);
        canopy.position.y = 4.6;
        g.add(canopy);
      }
      return g;
    }

    function makeStreetLight() {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 5), poleMat);
      post.position.y = 3.1;
      g.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), poleMat);
      arm.position.set(0.75, 6.1, 0);
      g.add(arm);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.25), bulbMat);
      lamp.position.set(1.38, 6.0, 0);
      g.add(lamp);
      return g;
    }

    function makeDhaba() {
      const g = new THREE.Group();
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.2, 5.2), dhabaMat);
      wall.position.y = 1.6;
      g.add(wall);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 1.8, 4), dhabaRoofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.0;
      g.add(roof);
      const signTex = window.TruckTextures.buildSignTexture('SHER-E-PUNJAB', 'DHABA  •  TEA & DIESEL', '#C62828', '#FFE082');
      const board = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.5), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
      board.position.set(0, 3.4, -2.75);
      g.add(board);
      return g;
    }

    function makeGantry() {
      const g = new THREE.Group();
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 7.6, 6), railMat);
      legL.position.set(-ROAD_WIDTH * 0.56, 3.8, 0);
      g.add(legL);
      const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 7.6, 6), railMat);
      legR.position.set(ROAD_WIDTH * 0.56, 3.8, 0);
      g.add(legR);
      const truss = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH * 1.18, 0.55, 0.35), railMat);
      truss.position.set(0, 7.3, 0);
      g.add(truss);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 2.3), gantryMat);
      board.position.set(0, 7.3, 0.25);
      g.add(board);
      return g;
    }

    function makeMilestone() {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 0.3), milestoneMat);
      base.position.y = 0.36;
      g.add(base);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.32, 0.32), milestoneCapMat);
      top.position.y = 0.86;
      g.add(top);
      return g;
    }

    const propSlots = [];
    const propSpacing = 22;
    const totalPropSlots = 28;
    for (let i = 0; i < totalPropSlots; i++) {
      const leftTree = makeTree(i % 2 === 0);
      const rightTree = makeTree(i % 3 === 0);
      const lamp = makeStreetLight();
      const mile = makeMilestone();
      propsGroup.add(leftTree, rightTree, lamp, mile);
      propSlots.push({ leftTree, rightTree, lamp, mile });
    }
    const dhabaMesh = makeDhaba();
    const gantryMesh = makeGantry();
    propsGroup.add(dhabaMesh, gantryMesh);

    // --- DESTINATION DELIVERY ZONE ARCH (Visible during active missions) ---
    const destGroup = new THREE.Group();
    const destPillarMat = new THREE.MeshBasicMaterial({ color: 0x00e676 });
    const destPadMat = new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
    const dLegL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 8.2, 0.65), destPillarMat);
    dLegL.position.set(-ROAD_WIDTH * 0.54, 4.1, 0);
    const dLegR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 8.2, 0.65), destPillarMat);
    dLegR.position.set(ROAD_WIDTH * 0.54, 4.1, 0);
    const destBannerTex = window.TruckTextures.buildSignTexture('DELIVERY POINT', 'STOP INSIDE ZONE', '#00695C', '#FFE082');
    const dBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH * 1.05, 2.4),
      new THREE.MeshBasicMaterial({ map: destBannerTex, side: THREE.DoubleSide })
    );
    dBanner.position.set(0, 7.2, 0);
    const dPad = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH * 0.92, 54), destPadMat);
    dPad.rotation.x = -Math.PI / 2;
    dPad.position.set(0, 0.09, 0);
    dPad.userData.skipDepthPass = true;
    destGroup.add(dLegL, dLegR, dBanner, dPad);
    destGroup.visible = false;
    scene.add(destGroup);

    // --- OVERHEAD HIGHWAY TRAFFIC SIGNAL (Standalone red/green cycle; AI traffic unchanged) ---
    const signalGroup = new THREE.Group();
    const sigBarL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 7.5, 6), poleMat);
    sigBarL.position.set(-ROAD_WIDTH * 0.55, 3.75, 0);
    const sigBarR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 7.5, 6), poleMat);
    sigBarR.position.set(ROAD_WIDTH * 0.55, 3.75, 0);
    const sigBeam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH * 1.15, 0.45, 0.35), poleMat);
    sigBeam.position.set(0, 7.3, 0);
    const sigHousing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.55), new THREE.MeshLambertMaterial({ color: 0x16181d }));
    sigHousing.position.set(-2.8, 6.75, 0.15);
    const sigRedMat = new THREE.MeshBasicMaterial({ color: 0x330000 });
    const sigGreenMat = new THREE.MeshBasicMaterial({ color: 0x00e676 });
    const sigRedLamp = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), sigRedMat);
    sigRedLamp.position.set(-2.8, 7.2, 0.45);
    const sigGreenLamp = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), sigGreenMat);
    sigGreenLamp.position.set(-2.8, 6.3, 0.45);
    // Stop line painted across highway beneath signal
    const sigStopLine = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH * 0.94, 1.3),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    sigStopLine.rotation.x = -Math.PI / 2;
    sigStopLine.position.set(0, 0.08, 0);
    signalGroup.add(sigBarL, sigBarR, sigBeam, sigHousing, sigRedLamp, sigGreenLamp, sigStopLine);
    signalGroup.visible = false;
    scene.add(signalGroup);

    // --- POOLED TOLL PLAZA (Reused every ~300m ≈ 40-60 km highway scale) ---
    const TOLL_SPACING = 300;
    const tollGroup = new THREE.Group();
    const tollCanopyMat = new THREE.MeshLambertMaterial({ color: 0x1565c0 });
    const tollRoofTrimMat = new THREE.MeshLambertMaterial({ color: 0xffca28 });
    const tollBoothMat = new THREE.MeshLambertMaterial({ color: 0xf5f5f5 });
    const tollWinMat = new THREE.MeshBasicMaterial({ color: 0xfff59d });
    const tollPillarMat = new THREE.MeshLambertMaterial({ color: 0xcfd8dc });
    const tollBarRedMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
    const tollBarWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const tollCanopyW = ROAD_WIDTH + 6.4;

    // Overhead canopy + highway toll sign
    const tCanopy = new THREE.Mesh(new THREE.BoxGeometry(tollCanopyW, 0.85, 7.6), tollCanopyMat);
    tCanopy.position.set(0, 6.9, 0);
    tollGroup.add(tCanopy);
    const tTrim = new THREE.Mesh(new THREE.BoxGeometry(tollCanopyW + 0.2, 0.25, 7.8), tollRoofTrimMat);
    tTrim.position.set(0, 7.45, 0);
    tollGroup.add(tTrim);
    const tollSignTex = window.TruckTextures.buildSignTexture('NHAI TOLL PLAZA', 'SLOW DOWN  •  STOP & PAY', '#0D47A1', '#FFD54F');
    const tSign = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 2.1),
      new THREE.MeshBasicMaterial({ map: tollSignTex, side: THREE.DoubleSide })
    );
    tSign.position.set(0, 8.7, 3.85);
    tollGroup.add(tSign);

    // 4 Support pillars + 3 Booth islands + 3 Animated Boom Barriers
    const tollBarriers = [];
    const islandXs = [-6.2, -1.2, 3.2, 6.8];
    for (let i = 0; i < islandXs.length; i++) {
      const ix = islandXs[i];
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.6, 0.55), tollPillarMat);
      pil.position.set(ix, 3.3, 0);
      tollGroup.add(pil);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 6.8), tollRoofTrimMat);
      curb.position.set(ix, 0.18, 0);
      tollGroup.add(curb);
      if (i < 3) {
        const booth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.8, 2.6), tollBoothMat);
        booth.position.set(ix, 1.55, 0);
        tollGroup.add(booth);
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 1.4), tollWinMat);
        win.position.set(ix, 2.15, 0.15);
        tollGroup.add(win);

        // Hinged red-and-white striped boom barrier arm across each lane
        const pivot = new THREE.Group();
        pivot.position.set(ix + 0.55, 1.25, 1.65);
        const barW = (islandXs[i + 1] - ix) - 1.0;
        const bar1 = new THREE.Mesh(new THREE.BoxGeometry(barW * 0.52, 0.14, 0.12), tollBarRedMat);
        bar1.position.set(barW * 0.26, 0, 0);
        const bar2 = new THREE.Mesh(new THREE.BoxGeometry(barW * 0.48, 0.14, 0.12), tollBarWhiteMat);
        bar2.position.set(barW * 0.76, 0, 0);
        pivot.add(bar1, bar2);
        tollGroup.add(pivot);
        tollBarriers.push(pivot);
      }
    }

    // Stop pad painted across player approach lanes
    const tollPadMat = new THREE.MeshBasicMaterial({
      color: 0xffd54f,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const tPad = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH * 0.95, 12), tollPadMat);
    tPad.rotation.x = -Math.PI / 2;
    tPad.position.set(0, 0.08, 4.5);
    tPad.userData.skipDepthPass = true;
    tollGroup.add(tPad);

    // Queue of waiting vehicles in adjacent right-hand lanes (reused static low-poly meshes)
    const queueBoxGeo = new THREE.BoxGeometry(1.8, 0.85, 3.6);
    const queueTopGeo = new THREE.BoxGeometry(1.5, 0.62, 1.9);
    const queueColors = [0xe53935, 0xfdd835, 0x00acc1];
    [
      { x: 1.0, z: 6.0, c: 0 },
      { x: 1.0, z: 12.2, c: 1 },
      { x: 5.0, z: 7.5, c: 2 }
    ].forEach((qc) => {
      const qCar = new THREE.Group();
      const body = new THREE.Mesh(queueBoxGeo, new THREE.MeshLambertMaterial({ color: queueColors[qc.c] }));
      body.position.y = 0.62;
      const top = new THREE.Mesh(queueTopGeo, new THREE.MeshLambertMaterial({ color: 0x263238 }));
      top.position.set(0, 1.32, -0.1);
      qCar.add(body, top);
      qCar.position.set(qc.x, 0, qc.z);
      tollGroup.add(qCar);
    });
    tollGroup.visible = false;
    scene.add(tollGroup);
    let currentBarrierAngle = 0;

    // --- POOLED PETROL PUMP (Reused every ~210m ≈ 30 km highway scale, left-hand pull-in bay) ---
    const PUMP_SPACING = 210;
    const pumpGroup = new THREE.Group();
    const pumpBlueMat = new THREE.MeshLambertMaterial({ color: 0x0d47a1 });
    const pumpOrangeMat = new THREE.MeshLambertMaterial({ color: 0xff6f00 });
    const pumpWhiteMat = new THREE.MeshLambertMaterial({ color: 0xfafafa });

    // Concrete pull-in bay apron adjacent to left lane
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 26),
      new THREE.MeshLambertMaterial({ color: 0x454a52, side: THREE.DoubleSide })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(-10.2, 0.05, 0);
    pumpGroup.add(apron);

    // Highlighted stop zone glow pad inside bay & inner left lane shoulder
    const pumpPadMat = new THREE.MeshBasicMaterial({
      color: 0xff9800,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const pPad = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 16), pumpPadMat);
    pPad.rotation.x = -Math.PI / 2;
    pPad.position.set(-7.6, 0.08, 0);
    pPad.userData.skipDepthPass = true;
    pumpGroup.add(pPad);

    // Fuel station canopy & pillars
    const pCanopy = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.65, 13.5), pumpBlueMat);
    pCanopy.position.set(-10.8, 5.4, 0);
    pumpGroup.add(pCanopy);
    const pFascia = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.38, 13.7), pumpOrangeMat);
    pFascia.position.set(-10.8, 5.8, 0);
    pumpGroup.add(pFascia);
    [-13.5, -8.2].forEach((px) => {
      [-4.6, 4.6].forEach((pz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 5.3, 6), pumpWhiteMat);
        col.position.set(px, 2.65, pz);
        pumpGroup.add(col);
      });
    });

    // Two fuel dispenser islands
    [-2.5, 2.5].forEach((dz) => {
      const disp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.85, 0.85), pumpOrangeMat);
      disp.position.set(-11.2, 0.95, dz);
      pumpGroup.add(disp);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.9), new THREE.MeshBasicMaterial({ color: 0xe0f7fa }));
      screen.position.set(-11.2, 1.4, dz);
      pumpGroup.add(screen);
    });

    // Tall illuminated highway pylon sign visible from far away!
    const pylonPole = new THREE.Mesh(new THREE.BoxGeometry(0.65, 11.2, 0.45), pumpBlueMat);
    pylonPole.position.set(-8.0, 5.6, 9.8);
    pumpGroup.add(pylonPole);
    const pumpSignTex = window.TruckTextures.buildSignTexture('PETROL & DIESEL', 'Rs 96/L  •  24x7 BAY', '#E65100', '#FFFFFF');
    const pylonBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.5),
      new THREE.MeshBasicMaterial({ map: pumpSignTex, side: THREE.DoubleSide })
    );
    pylonBoard.position.set(-8.0, 10.6, 9.8);
    pumpGroup.add(pylonBoard);
    pumpGroup.visible = false;
    scene.add(pumpGroup);

    // Rain streaks now managed by the zero-allocation pooled ParticleSystem (tier-capped, single draw call)

    // --- SIMPLE LOW-POLY AI HIGHWAY TRAFFIC (with shared baked contact AO shadows!) ---
    const trafficAOTex = window.TruckTextures.buildContactAOTexture();
    const trafficAOMat = new THREE.MeshBasicMaterial({
      map: trafficAOTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const carAOGeo = new THREE.PlaneGeometry(2.35, 4.4);
    const autoAOGeo = new THREE.PlaneGeometry(1.75, 2.75);

    const trafficCars = [];
    const carColors = [0xffffff, 0xffca28, 0x00897b, 0x1e88e5, 0xe53935];
    for (let i = 0; i < 6; i++) {
      const isAuto = i % 3 === 1;
      const g = new THREE.Group();
      const shadowDecal = new THREE.Mesh(isAuto ? autoAOGeo : carAOGeo, trafficAOMat);
      shadowDecal.rotation.x = -Math.PI / 2;
      shadowDecal.position.y = 0.032;
      shadowDecal.userData.skipDepthPass = true;
      g.add(shadowDecal);
      if (isAuto) {
        // Classic green/yellow Indian auto-rickshaw!
        const lower = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 2.2), new THREE.MeshLambertMaterial({ color: 0x2e7d32 }));
        lower.position.y = 0.65;
        g.add(lower);
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.78, 1.8), new THREE.MeshLambertMaterial({ color: 0xffd600 }));
        top.position.y = 1.42;
        g.add(top);
      } else {
        const col = carColors[i % carColors.length];
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.72, 3.85), new THREE.MeshLambertMaterial({ color: col }));
        body.position.y = 0.62;
        g.add(body);
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.58, 2.05), new THREE.MeshLambertMaterial({ color: 0x2c363f }));
        cabin.position.set(0, 1.24, -0.15);
        g.add(cabin);
      }
      // Small glowing headlights & taillights
      const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff5c0 });
      const tlMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
      [-0.52, 0.52].forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.06), hlMat);
        hl.position.set(lx, 0.62, -1.94);
        g.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), tlMat);
        tl.position.set(lx, 0.62, 1.94);
        g.add(tl);
      });

      scene.add(g);
      const oncoming = i < 3;
      trafficCars.push({
        mesh: g,
        s: 60 + i * 72,
        laneOffset: oncoming ? -3.15 : 3.25,
        speed: oncoming ? -11 - i * 1.5 : 8.5 + (i % 3) * 2.2,
        oncoming,
        nudge: 0
      });
    }

    // Update road geometry ribbon around player's distance s
    let lastSnap = -99999;
    function updateRoad(playerS) {
      const startS = Math.floor(playerS / SEG_LEN) * SEG_LEN - SEG_LEN * 8;
      if (Math.abs(startS - lastSnap) < 0.01) return;
      lastSnap = startS;

      for (let i = 0; i <= NUM_SEGS; i++) {
        const s = startS + i * SEG_LEN;
        const cx = roadX(s);
        const cy = roadY(s);
        const cz = -s;
        const hdg = roadHeading(s);
        const nx = Math.cos(hdg);
        const nz = -Math.sin(hdg);
        const halfW = ROAD_WIDTH * 0.5;
        const earthW = 46.0;

        const vIdx = i * 2 * 3;
        roadVerts[vIdx] = cx - nx * halfW;
        roadVerts[vIdx + 1] = cy;
        roadVerts[vIdx + 2] = cz - nz * halfW;
        roadVerts[vIdx + 3] = cx + nx * halfW;
        roadVerts[vIdx + 4] = cy;
        roadVerts[vIdx + 5] = cz + nz * halfW;

        const uvIdx = i * 2 * 2;
        const vCoord = s / (SEG_LEN * 2.5);
        roadUVs[uvIdx] = 0;
        roadUVs[uvIdx + 1] = vCoord;
        roadUVs[uvIdx + 2] = 1;
        roadUVs[uvIdx + 3] = vCoord;

        // Displaced 7-column low-poly roadside terrain (inner columns stay flat under asphalt)
        const baseE = i * EARTH_COLS * 3;
        const lodRelief = terrainLodMode === 'low' ? 0.55 : (terrainLodMode === 'mid' ? 0.85 : 1.0);
        for (let c = 0; c < EARTH_COLS; c++) {
          const lat = EARTH_OFFSETS[c];
          const eIdx = baseE + c * 3;
          let yOff = -0.14;
          let cr = 0.48, cg = 0.42, cb = 0.27; // earthen shoulder dirt
          if (c === 1 || c === 5) {
            // Mid berm / grassy embankment
            const berm = (Math.sin(s * 0.021 + c * 1.9) * 1.85 + Math.cos(s * 0.009 - c * 0.7) * 1.65) * lodRelief;
            yOff = -0.22 + Math.max(-0.85, berm);
            cr = 0.36; cg = 0.41; cb = 0.22;
          } else if (c === 0 || c === 6) {
            // Outer rolling terrain ridge
            const ridge = (3.4 + Math.sin(s * 0.014 + c * 2.4) * 5.2 + Math.cos(s * 0.029 + c) * 2.8) * lodRelief;
            yOff = Math.max(0.2, ridge);
            const gTint = Math.min(1, yOff / 10.5);
            cr = 0.33 + gTint * 0.08;
            cg = 0.39 - gTint * 0.04;
            cb = 0.24 + gTint * 0.06;
          }
          earthVerts[eIdx] = cx + nx * lat;
          earthVerts[eIdx + 1] = cy + yOff;
          earthVerts[eIdx + 2] = cz + nz * lat;
          earthColors[eIdx] = cr;
          earthColors[eIdx + 1] = cg;
          earthColors[eIdx + 2] = cb;
        }
      }
      roadGeo.attributes.position.needsUpdate = true;
      roadGeo.attributes.uv.needsUpdate = true;
      roadGeo.computeVertexNormals();
      earthGeo.attributes.position.needsUpdate = true;
      earthGeo.attributes.color.needsUpdate = true;
      earthGeo.computeVertexNormals();

      // Recycle 4 flat worn tyre-track decals along upcoming highway lanes
      if (tyreTrackDecals.length > 0) {
        const decalSpacing = 62.0;
        const baseDecal = Math.floor(playerS / decalSpacing);
        for (let d = 0; d < tyreTrackDecals.length; d++) {
          const slot = baseDecal + d;
          const ds = slot * decalSpacing + 24.0;
          const dcx = roadX(ds);
          const dcy = roadY(ds) + 0.022;
          const dhdg = roadHeading(ds);
          const dslp = roadSlope(ds);
          const dnx = Math.cos(dhdg);
          const dnz = -Math.sin(dhdg);
          const lane = (Math.abs(slot) % 2 === 0) ? -2.95 : 2.95;
          const dm = tyreTrackDecals[d];
          dm.position.set(dcx + dnx * lane, dcy, -ds + dnz * lane);
          dm.rotation.y = dhdg;
          dm.rotation.x = -Math.PI * 0.5 + dslp;
        }
      }

      // Recycle props with distance-based placement & LOD visibility
      const baseSlot = Math.floor(playerS / propSpacing) - 4;
      for (let i = 0; i < totalPropSlots; i++) {
        const slotIdx = baseSlot + i;
        const s = slotIdx * propSpacing;
        const cx = roadX(s);
        const cy = roadY(s);
        const hdg = roadHeading(s);
        const nx = Math.cos(hdg);
        const nz = -Math.sin(hdg);
        const slot = propSlots[i];

        const dist = s - playerS;
        const farLOD = dist > 260;

        slot.leftTree.position.set(cx - nx * (11.5 + (Math.abs(slotIdx) % 4) * 3.2), cy - 0.15, -s - nz * (11.5 + (Math.abs(slotIdx) % 4) * 3.2));
        slot.rightTree.position.set(cx + nx * (12.0 + (Math.abs(slotIdx + 2) % 4) * 3.5), cy - 0.15, -s + nz * (12.0 + (Math.abs(slotIdx + 2) % 4) * 3.5));
        slot.leftTree.visible = !farLOD;
        slot.rightTree.visible = !farLOD;

        const showLamp = Math.abs(slotIdx) % 2 === 0;
        slot.lamp.visible = showLamp && dist > -30 && dist < 240;
        if (slot.lamp.visible) {
          slot.lamp.position.set(cx - nx * (ROAD_WIDTH * 0.5 + 1.1), cy, -s - nz * (ROAD_WIDTH * 0.5 + 1.1));
          slot.lamp.rotation.y = hdg;
        }

        const showMile = Math.abs(slotIdx) % 4 === 0;
        slot.mile.visible = showMile && !farLOD;
        if (slot.mile.visible) {
          slot.mile.position.set(cx + nx * (ROAD_WIDTH * 0.5 + 1.2), cy, -s + nz * (ROAD_WIDTH * 0.5 + 1.2));
          slot.mile.rotation.y = hdg;
        }
      }

      // Recycle dhaba every 360m & overhead gantry every 280m
      const dhabaS = Math.ceil((playerS - 20) / 360) * 360 + 90;
      const dhX = roadX(dhabaS);
      const dhY = roadY(dhabaS);
      const dhH = roadHeading(dhabaS);
      dhabaMesh.position.set(dhX + Math.cos(dhH) * 14.5, dhY - 0.1, -dhabaS - Math.sin(dhH) * 14.5);
      dhabaMesh.rotation.y = dhH;

      const ganS = Math.ceil((playerS - 20) / 280) * 280 + 140;
      gantryMesh.position.set(roadX(ganS), roadY(ganS), -ganS);
      gantryMesh.rotation.y = roadHeading(ganS);

      // Move distant hills smoothly with truck
      hillGroup.position.set(roadX(playerS), roadY(playerS) - 2, -playerS);
    }

    function updateTraffic(dt, playerS, playerLane, hornActive, weatherSpeedMult) {
      const speedMult = typeof weatherSpeedMult === 'number' ? weatherSpeedMult : 1.0;
      for (let i = 0; i < trafficCars.length; i++) {
        const c = trafficCars[i];
        c.s += c.speed * speedMult * dt;
        // Recycle cars ahead/behind player
        if (c.s < playerS - 45) c.s = playerS + 260 + i * 35;
        if (c.s > playerS + 340) c.s = playerS + 240;

        // Respond gently to Indian air horn!
        const dist = c.s - playerS;
        if (hornActive && dist > 6 && dist < 55) {
          c.nudge = Math.min(1, c.nudge + dt * 2.5);
        } else {
          c.nudge = Math.max(0, c.nudge - dt * 1.1);
        }

        const lat = c.laneOffset + (c.oncoming ? -c.nudge * 0.9 : c.nudge * 1.0);
        const hdg = roadHeading(c.s);
        const slp = roadSlope(c.s);
        const nx = Math.cos(hdg);
        const nz = -Math.sin(hdg);

        c.mesh.position.set(roadX(c.s) + nx * lat, roadY(c.s), -c.s + nz * lat);
        c.mesh.rotation.y = c.oncoming ? hdg + Math.PI : hdg;
        c.mesh.rotation.x = c.oncoming ? -slp : slp;

        // Simple collision / bump feedback with player truck
        if (Math.abs(dist) < 5.6 && Math.abs(lat - playerLane) < 2.2) {
          return true;
        }
      }
      return false;
    }

    // Dynamic Day/Night Cycle (hour: 0..24)
    const cDaySky = new THREE.Color(0x8bc3f5);
    const cSunsetSky = new THREE.Color(0xf27d3b);
    const cNightSky = new THREE.Color(0x0b1024);
    const cTmp = new THREE.Color();

    const cFogDay = new THREE.Color(0xc2ced6);
    const cFogNight = new THREE.Color(0x1f2836);
    const cRainSky = new THREE.Color(0x4b5c6e);

    function updateDayNight(hour, centerS, rainIntensity, fogIntensity) {
      const rainAmt = rainIntensity || 0;
      const fogAmt = fogIntensity || 0;
      const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
      const sunElev = Math.sin(sunAngle); // +1 noon, 0 sunrise/sunset, -1 midnight
      const nightFactor = THREE.MathUtils.clamp((-sunElev + 0.12) / 0.52, 0, 1);
      const sunsetFactor = THREE.MathUtils.clamp(1 - Math.abs(sunElev) / 0.34, 0, 1);

      // Blend sky color smoothly with time of day + weather overcast/fog
      cTmp.copy(cDaySky).lerp(cSunsetSky, sunsetFactor * 0.85).lerp(cNightSky, nightFactor);
      if (rainAmt > 0.01) {
        cTmp.lerp(cRainSky, rainAmt * (0.65 - nightFactor * 0.35));
      }
      if (fogAmt > 0.01) {
        const fogTarget = cFogDay.clone().lerp(cFogNight, nightFactor);
        cTmp.lerp(fogTarget, fogAmt * 0.82);
      }
      scene.background.copy(cTmp);
      fog.color.copy(cTmp);
      fog.density = 0.0028 + nightFactor * 0.0018 + rainAmt * 0.0042 + fogAmt * 0.0165;

      // PBR wet asphalt: less rough, darker diffuse, normal softened under puddles, stronger reflection
      roadMat.roughness = 1.0 - rainAmt * 0.74; // dry 1.0 (0.80-0.96 map) -> wet 0.26 (0.14-0.25 slick)
      roadMat.metalness = 0.04 + rainAmt * 0.14;
      const wetShade = 1.0 - rainAmt * 0.44; // dry 1.0 -> wet 0.56 darker asphalt
      roadMat.color.setRGB(wetShade, wetShade * (1.0 + rainAmt * 0.03), wetShade * (1.0 + rainAmt * 0.07));
      roadMat.envMapIntensity = 0.45 + rainAmt * 0.95;
      if (roadMat.normalMap) {
        const effNorm = roadNormalStrength * (1.0 - rainAmt * 0.42);
        roadMat.normalScale.set(effNorm, effNorm);
      }

      lastEnvState.nightFactor = nightFactor;
      lastEnvState.sunsetFactor = sunsetFactor;
      lastEnvState.rainIntensity = rainAmt;
      lastEnvState.fogIntensity = fogAmt;

      // Update light intensities & tints
      const weatherDim = 1.0 - rainAmt * 0.36 - fogAmt * 0.25;
      sunLight.intensity = Math.max(0.14, (sunElev * 1.15 + 0.35) * weatherDim);
      sunLight.color.setHex(0xfff1cc).lerp(new THREE.Color(0xff7d3a), sunsetFactor * 0.7).lerp(new THREE.Color(0x809fff), nightFactor * 0.75);
      const px = roadX(centerS);
      const py = roadY(centerS);
      const pz = -centerS;
      sunLight.position.set(px + Math.cos(sunAngle) * 80, py + Math.max(18, sunElev * 120), pz + 35);
      sunLight.target.position.set(px, py, pz);

      hemiLight.intensity = (0.34 + (1 - nightFactor) * 0.62) * (0.78 + weatherDim * 0.22);
      hemiLight.color.copy(cTmp).lerp(new THREE.Color(0xffffff), 0.35);

      // Update visible sun, moon, and stars (obscured by heavy fog/rain)
      const clearSky = 1.0 - Math.max(rainAmt * 0.85, fogAmt * 0.9);
      sunDisc.position.set(px + Math.cos(sunAngle) * 240, py + sunElev * 180, pz - 260);
      sunDisc.visible = sunElev > -0.15 && clearSky > 0.25;
      moonDisc.position.set(px - Math.cos(sunAngle) * 240, py - sunElev * 170, pz - 260);
      moonDisc.visible = sunElev < 0.15 && clearSky > 0.25;
      stars.position.set(px, py, pz);
      starMat.opacity = nightFactor * 0.9 * clearSky;

      // Streetlights glow brightly at dusk/night or poor visibility
      bulbMat.color.setHex(nightFactor > 0.2 || fogAmt > 0.35 || rainAmt > 0.45 ? 0xffe082 : 0x777777);
      groundMat.color.setHex(0xffffff).lerp(new THREE.Color(0x404438), nightFactor * 0.72);
      hillMat.color.setHex(0x5c6e58).lerp(new THREE.Color(0x161b29), nightFactor * 0.8);
      farHillMat.color.setHex(0x697c6d).lerp(new THREE.Color(0x1a2133), nightFactor * 0.82);

      return nightFactor;
    }

    function updateRainParticles() {
      // No-op: rain is updated inside ParticleSystem with tier caps and wind slant
    }

    function updateRoadFacilities(playerS, playerLane, targetS, paidTollS, timeSec, dt) {
      // --- TOLL PLAZA (spawned only near player, reused) ---
      let tollS = Math.max(TOLL_SPACING, Math.ceil((playerS - 32) / TOLL_SPACING) * TOLL_SPACING);
      if (targetS > 0 && Math.abs(tollS - targetS) < 95) {
        tollS += TOLL_SPACING; // keep clear of delivery arch
      }
      const tollDistM = tollS - playerS;
      const tollVisible = tollDistM > -55 && tollDistM < 340;
      tollGroup.visible = tollVisible;
      const isTollPaid = paidTollS === tollS;
      if (tollVisible) {
        tollGroup.position.set(roadX(tollS), roadY(tollS), -tollS);
        tollGroup.rotation.y = roadHeading(tollS);
        tollPadMat.opacity = isTollPaid ? 0.14 : (0.28 + 0.14 * Math.sin(timeSec * 4.0));
        // Smoothly lift all boom barriers once toll is paid
        const targetBarAngle = isTollPaid ? 1.38 : 0.0;
        currentBarrierAngle += (targetBarAngle - currentBarrierAngle) * Math.min(1, dt * 4.5);
        for (let i = 0; i < tollBarriers.length; i++) {
          tollBarriers[i].rotation.z = currentBarrierAngle;
        }
      } else {
        currentBarrierAngle = 0;
      }
      const inTollZone = tollVisible && tollDistM >= -10 && tollDistM <= 16;

      // --- PETROL PUMP (spawned only near player, reused) ---
      let pumpS = Math.max(185, Math.ceil((playerS - 28) / PUMP_SPACING) * PUMP_SPACING + 185);
      // Avoid overlapping with toll plaza or delivery arch
      if (Math.abs(pumpS - tollS) < 85) {
        pumpS += 105;
      }
      if (targetS > 0 && Math.abs(pumpS - targetS) < 70) {
        pumpS += 100;
      }
      const pumpDistM = pumpS - playerS;
      const pumpVisible = pumpDistM > -50 && pumpDistM < 320;
      pumpGroup.visible = pumpVisible;
      if (pumpVisible) {
        pumpGroup.position.set(roadX(pumpS), roadY(pumpS), -pumpS);
        pumpGroup.rotation.y = roadHeading(pumpS);
        pumpPadMat.opacity = 0.25 + 0.15 * Math.sin(timeSec * 3.6);
      }
      // Player pulls onto left lane / forecourt apron to refuel
      const inPumpZone = pumpVisible && pumpDistM >= -12 && pumpDistM <= 16 && playerLane <= -1.4;

      return {
        tollS: tollVisible ? tollS : -1,
        tollDistM: tollVisible ? Math.round(tollDistM) : 999,
        inTollZone,
        tollPaid: isTollPaid,
        pumpS: pumpVisible ? pumpS : -1,
        pumpDistM: pumpVisible ? Math.round(pumpDistM) : 999,
        inPumpZone
      };
    }

    function updateMissionMarkers(playerS, targetS, timeSec) {
      // Destination gate & stop pad
      if (targetS > 0) {
        const distToDest = targetS - playerS;
        destGroup.visible = distToDest > -60 && distToDest < 420;
        if (destGroup.visible) {
          destGroup.position.set(roadX(targetS), roadY(targetS), -targetS);
          destGroup.rotation.y = roadHeading(targetS);
          destPadMat.opacity = 0.28 + 0.18 * Math.sin(timeSec * 4.5);
        }
      } else {
        destGroup.visible = false;
      }

      // Standalone overhead traffic signal cycling every 14.5s (9s GREEN, 5.5s RED)
      if (targetS > 0) {
        const sigSpacing = 340;
        const sigS = Math.max(sigSpacing, Math.ceil((playerS - 18) / sigSpacing) * sigSpacing);
        const nearDest = Math.abs(sigS - targetS) < 85;
        const distToSig = sigS - playerS;
        if (!nearDest && distToSig > -35 && distToSig < 260) {
          signalGroup.visible = true;
          signalGroup.position.set(roadX(sigS), roadY(sigS), -sigS);
          signalGroup.rotation.y = roadHeading(sigS);
          const cycle = (timeSec + (sigS * 0.01)) % 14.5;
          const isRed = cycle >= 9.0;
          sigRedMat.color.setHex(isRed ? 0xff1744 : 0x330000);
          sigGreenMat.color.setHex(isRed ? 0x003318 : 0x00e676);
          return {
            signalState: isRed ? 'RED' : 'GREEN',
            signalDistM: Math.round(distToSig),
            signalS: sigS
          };
        }
      }
      signalGroup.visible = false;
      return { signalState: 'NONE', signalDistM: 999, signalS: -1 };
    }

    function getDestinationBearingDeg(playerS, playerHeading, targetS) {
      if (targetS <= 0) return 0;
      const dx = roadX(targetS) - roadX(playerS);
      const dz = -targetS - (-playerS);
      const cosH = Math.cos(playerHeading);
      const sinH = Math.sin(playerHeading);
      const rx = dx * cosH - dz * sinH;
      const rz = dx * sinH + dz * cosH;
      return Math.round((Math.atan2(rx, -rz) * 180) / Math.PI);
    }

    function getMiniMapSamples(playerS, playerHeading) {
      const pts = [];
      const baseX = roadX(playerS);
      const baseZ = -playerS;
      const cosH = Math.cos(playerHeading);
      const sinH = Math.sin(playerHeading);
      for (let i = 0; i <= 14; i++) {
        const s = playerS + i * 16;
        const dx = roadX(s) - baseX;
        const dz = -s - baseZ;
        // Rotate relative to truck heading so forward is straight UP on the mini-map
        const rx = dx * cosH - dz * sinH;
        const rz = dx * sinH + dz * cosH;
        pts.push(Math.round(rx * 10) / 10, Math.round(rz * 10) / 10);
      }
      return pts;
    }

    return {
      roadX,
      roadY,
      roadHeading,
      roadSlope,
      roadWidth: ROAD_WIDTH,
      updateRoad,
      updateTraffic,
      updateDayNight,
      updateRainParticles,
      updateRoadFacilities,
      updateMissionMarkers,
      getDestinationBearingDeg,
      getMiniMapSamples,
      getEnvState: function () { return lastEnvState; },
      getRoadMaterial: function () { return roadMat; },
      getReflectionSkipMeshes: function () {
        return [roadMesh, earthMesh].concat(tyreTrackDecals);
      },
      setTerrainLod: function (lod) {
        const next = String(lod || 'high').toLowerCase();
        terrainLodMode = (next === 'low' || next === 'mid') ? next : 'high';
        farPeaks.visible = terrainLodMode !== 'low';
        // Force ribbon refresh on next updateRoad tick
        lastSnap = -99999;
      },
      setRoadNormalStrength: function (strength) {
        roadNormalStrength = Math.max(0.1, Math.min(1.5, Number(strength) || 0.85));
        if (roadMat.normalMap) {
          const eff = roadNormalStrength * (1.0 - (lastEnvState.rainIntensity || 0) * 0.42);
          roadMat.normalScale.set(eff, eff);
        }
      },
      setAnisotropy: function (maxAniso) {
        if (window.GraphicsQuality && window.GraphicsQuality.applyAnisotropyToTree) {
          window.GraphicsQuality.applyAnisotropyToTree(scene, maxAniso);
        }
      },
      dispose: function () {
        if (window.GraphicsQuality && window.GraphicsQuality.disposeObjectTree) {
          return window.GraphicsQuality.disposeObjectTree(scene);
        }
        return { geometries: 0, materials: 0, textures: 0 };
      }
    };
  }

  window.HighwayWorld = { createHighwayWorld };
})();
