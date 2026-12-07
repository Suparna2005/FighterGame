// 3D Arena & Seamless Deformable 3D Real Cartoon Character Renderer (Three.js)
import * as THREE from './vendor/three.module.js';

export class Arena3D {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0b1026, 0.014);

    this.camera = new THREE.PerspectiveCamera(44, 1100 / 600, 0.1, 120);
    this.camera.position.set(0, 3.6, 13.5);
    this.camera.lookAt(0, 1.8, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(1100, 600, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.id = 'three-canvas';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';

    container.insertBefore(this.renderer.domElement, container.firstChild);

    this.textureLoader = new THREE.TextureLoader();
    this.stageTextures = {};
    this.charTextures = {};
    this.currentStageId = null;

    this.setupLights();
    this.setupStageGeometry();

    this.rigs = new Map();
    this.pickupMeshes = [];
    this.sparks = [];
  }

  setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0xfffbeb, 0x1e293b, 1.1);
    this.scene.add(this.hemiLight);

    this.mainLight = new THREE.DirectionalLight(0xfff7ed, 1.45);
    this.mainLight.position.set(6, 14, 9);
    this.mainLight.castShadow = true;
    this.mainLight.shadow.mapSize.set(1024, 1024);
    this.mainLight.shadow.camera.near = 1;
    this.mainLight.shadow.camera.far = 35;
    this.mainLight.shadow.camera.left = -12;
    this.mainLight.shadow.camera.right = 12;
    this.mainLight.shadow.camera.top = 10;
    this.mainLight.shadow.camera.bottom = -4;
    this.scene.add(this.mainLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    this.rimLight.position.set(-7, 6, -6);
    this.scene.add(this.rimLight);
  }

  setupStageGeometry() {
    // Raised 3D Arena Stage Floor
    const floorGeo = new THREE.BoxGeometry(22, 1.2, 7.5);
    this.floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
    this.floorMesh = new THREE.Mesh(floorGeo, this.floorMat);
    this.floorMesh.position.set(0, -0.6, 0);
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Glowing Arena Ring Border Trim
    const trimGeo = new THREE.BoxGeometry(22.1, 0.14, 7.6);
    this.trimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x78350f, roughness: 0.35 });
    const trim = new THREE.Mesh(trimGeo, this.trimMat);
    trim.position.set(0, -0.05, 0);
    this.scene.add(trim);

    // Panoramic 3D Stage Backdrop
    const backGeo = new THREE.PlaneGeometry(26, 14.5);
    this.backdropMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.backdropMesh = new THREE.Mesh(backGeo, this.backdropMat);
    this.backdropMesh.position.set(0, 5.8, -5.2);
    this.scene.add(this.backdropMesh);

    // 3D Side Pillars
    const pillarGeo = new THREE.CylinderGeometry(0.32, 0.38, 5.2, 14);
    const pillarMat = new THREE.MeshToonMaterial({ color: 0x92400e });
    const capGeo = new THREE.SphereGeometry(0.45, 14, 12);
    const capMat = new THREE.MeshToonMaterial({ color: 0xfacc15 });

    [-10.2, 10.2].forEach((px) => {
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(px, 2.6, -2.5);
      p.castShadow = true;
      this.scene.add(p);

      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(px, 5.3, -2.5);
      this.scene.add(cap);
    });

    // Night Sky Starfield + Glowing 3D Moon
    const starGeo = new THREE.BufferGeometry();
    const starPts = [];
    for (let i = 0; i < 160; i++) {
      starPts.push((Math.random() - 0.5) * 32, 2 + Math.random() * 11, -4.6);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
    this.starsMesh = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.9 })
    );
    this.starsMesh.visible = false;
    this.scene.add(this.starsMesh);

    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 18, 16),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    this.moonMesh.position.set(8.2, 8.6, -4.4);
    this.moonMesh.visible = false;
    this.scene.add(this.moonMesh);
  }

  setStage(stageId, imgSrc) {
    if (this.currentStageId === stageId) return;
    this.currentStageId = stageId;

    if (!this.stageTextures[stageId]) {
      const tex = this.textureLoader.load(imgSrc);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.stageTextures[stageId] = tex;
    }
    this.backdropMat.map = this.stageTextures[stageId];
    this.backdropMat.needsUpdate = true;
  }

  setAtmosphere(themeMode) {
    if (themeMode === 'night') {
      this.hemiLight.intensity = 0.52;
      this.hemiLight.color.setHex(0x60a5fa);
      this.mainLight.intensity = 0.72;
      this.mainLight.color.setHex(0xbae6fd);
      this.backdropMat.color.setHex(0x475569);
      this.scene.fog.color.setHex(0x03081a);
      this.starsMesh.visible = true;
      this.moonMesh.visible = true;
    } else if (themeMode === 'dark') {
      this.hemiLight.intensity = 0.65;
      this.hemiLight.color.setHex(0xcbd5e1);
      this.mainLight.intensity = 0.95;
      this.mainLight.color.setHex(0xe2e8f0);
      this.backdropMat.color.setHex(0x8892a4);
      this.scene.fog.color.setHex(0x05070e);
      this.starsMesh.visible = false;
      this.moonMesh.visible = false;
    } else {
      this.hemiLight.intensity = 1.1;
      this.hemiLight.color.setHex(0xfffbeb);
      this.mainLight.intensity = 1.45;
      this.mainLight.color.setHex(0xfff7ed);
      this.backdropMat.color.setHex(0xffffff);
      this.scene.fog.color.setHex(0x0b1026);
      this.starsMesh.visible = false;
      this.moonMesh.visible = false;
    }
  }

  getCharTexture(charDef) {
    if (this.charTextures[charDef.id]) return this.charTextures[charDef.id];
    if (!charDef.sprite || !charDef.sprite.ready || !charDef.sprite.canvas) return null;

    const src = charDef.sprite.canvas;
    const tex = new THREE.CanvasTexture(src);
    tex.colorSpace = THREE.SRGBColorSpace;
    const entry = { tex, aspect: src.width / src.height };
    this.charTextures[charDef.id] = entry;
    return entry;
  }

  createFighterRig(charDef) {
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const drawH = (charDef.targetHeight || 165) / 52;

    // Single seamless subdivided 3D plane (zero waist splitting!)
    const geo = new THREE.PlaneGeometry(1, 1, 12, 24);
    // Shift origin from center to feet (y = 0..1)
    geo.translate(0, 0.5, 0);
    const basePos = new Float32Array(geo.attributes.position.array);

    const mat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    bodyGroup.add(mesh);

    // 3D Ground Shadow Disc
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.88, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.36 })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.02;
    root.add(shadowDisc);

    // 3D Block Shield
    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, wireframe: true })
    );
    shield.position.y = drawH * 0.5;
    shield.visible = false;
    root.add(shield);

    // 3D Power Boost Ring
    const boostRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.07, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    boostRing.rotation.x = Math.PI / 2;
    boostRing.position.y = 0.12;
    boostRing.visible = false;
    root.add(boostRing);

    this.scene.add(root);
    return {
      root,
      bodyGroup,
      mesh,
      geo,
      basePos,
      mat,
      shield,
      boostRing,
      shadowDisc,
      drawH,
      drawW: drawH * 0.85,
      texApplied: false
    };
  }

  deformCharacterMesh(rig, params) {
    const pos = rig.geo.attributes.position;
    const base = rig.basePos;
    const {
      leanX = 0,
      twistZ = 0,
      archZ = 0,
      squashY = 1,
      stretchX = 1,
      waveX = 0,
      waveFreq = 1
    } = params;

    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];     // -0.5 .. +0.5
      const by = base[i * 3 + 1]; // 0 (feet) .. 1 (head)
      const bz = base[i * 3 + 2];

      // Smooth S-curve weight anchored at feet (0) -> full motion at upper body (1)
      const w = by * by * (3 - 2 * by);
      const mid = Math.sin(by * Math.PI); // peaks at waist/chest

      const dx = bx * stretchX + leanX * w + waveX * Math.sin(by * Math.PI * waveFreq);
      const dy = by * squashY;
      // 3D volume & depth twist so limbs/shoulders rotate toward/away from camera
      const dz = bz + twistZ * bx * w + archZ * mid;

      pos.setXYZ(i, dx, dy, dz);
    }
    pos.needsUpdate = true;
    rig.geo.computeVertexNormals();
  }

  syncFighter(fighter, t) {
    if (!this.rigs.has(fighter.id)) {
      this.rigs.set(fighter.id, this.createFighterRig(fighter.char));
    }
    const rig = this.rigs.get(fighter.id);

    if (!rig.texApplied) {
      const texData = this.getCharTexture(fighter.char);
      if (texData) {
        rig.mat.map = texData.tex;
        rig.mat.needsUpdate = true;
        rig.drawW = rig.drawH * texData.aspect;
        rig.texApplied = true;
      }
    }

    const wx = (fighter.x - 550) / 56;
    const wy = (fighter.groundY - fighter.y) / 56;
    const wz = fighter.id === 'p1' ? 0.06 : -0.06;
    rig.root.position.set(wx, wy, wz);

    const faceSign = fighter.facing;
    rig.mesh.scale.set(rig.drawW, rig.drawH, 1);
    rig.bodyGroup.scale.set(faceSign, 1, 1);
    rig.bodyGroup.rotation.set(0, faceSign * 0.22, 0);
    rig.bodyGroup.position.set(0, 0, 0);
    rig.mat.color.setHex(0xffffff);

    const st = fighter.state;
    const p = fighter.stateTimer;

    let deform = {};

    if (st === 'idle') {
      const b = Math.sin(t * 4.5);
      deform = {
        leanX: b * 0.02,
        squashY: 1 + b * 0.025,
        stretchX: 1 - b * 0.015,
        twistZ: Math.sin(t * 2.2) * 0.12
      };
    } else if (st === 'walk') {
      const stride = Math.sin(t * 15);
      const bounce = Math.abs(Math.cos(t * 15));
      rig.bodyGroup.position.y = bounce * 0.1;
      rig.bodyGroup.rotation.y = faceSign * (0.24 + stride * 0.08);
      deform = {
        leanX: 0.08,
        waveX: stride * 0.05,
        waveFreq: 1.5,
        twistZ: stride * 0.18,
        archZ: 0.06
      };
    } else if (st === 'jump') {
      const stretch = Math.max(-0.08, Math.min(0.12, -fighter.vy * 0.008));
      deform = {
        squashY: 1 + stretch,
        stretchX: 1 - stretch * 0.5,
        leanX: fighter.vy < 0 ? 0.06 : -0.06,
        archZ: 0.1
      };
    } else if (st === 'block' || st === 'crouch') {
      deform = {
        squashY: 0.84,
        stretchX: 1.07,
        leanX: -0.06,
        twistZ: -0.25,
        archZ: -0.08
      };
    } else if (st === 'dash') {
      const c = Math.sin(Math.min(1, p / 12) * Math.PI);
      deform = {
        leanX: 0.22 * c,
        stretchX: 1 + 0.1 * c,
        twistZ: 0.3 * c
      };
    } else if (st === 'light') {
      const curve = Math.sin(Math.min(1, p / 14) * Math.PI);
      rig.bodyGroup.position.z = 0.25 * curve;
      rig.bodyGroup.rotation.y = faceSign * (0.22 + 0.32 * curve);
      deform = {
        leanX: 0.24 * curve,
        stretchX: 1 + 0.08 * curve,
        twistZ: 0.42 * curve,
        archZ: 0.12 * curve
      };
    } else if (st === 'heavy') {
      const curve = Math.sin(Math.min(1, p / 22) * Math.PI);
      rig.bodyGroup.position.z = 0.38 * curve;
      rig.bodyGroup.rotation.y = faceSign * (0.22 + 0.45 * curve);
      deform = {
        leanX: 0.34 * curve,
        stretchX: 1 + 0.12 * curve,
        squashY: 1 - 0.05 * curve,
        twistZ: 0.55 * curve,
        archZ: 0.18 * curve
      };
    } else if (st === 'sweep') {
      const curve = Math.sin(Math.min(1, p / 22) * Math.PI);
      rig.bodyGroup.rotation.y = faceSign * (0.22 + curve * Math.PI * 1.5);
      deform = {
        squashY: 0.76,
        stretchX: 1.16,
        leanX: 0.18 * curve,
        archZ: 0.15 * curve
      };
    } else if (st === 'grab') {
      const curve = Math.sin(Math.min(1, p / 22) * Math.PI);
      rig.bodyGroup.position.z = 0.32 * curve;
      deform = {
        leanX: 0.28 * curve,
        twistZ: 0.35 * curve,
        archZ: 0.14 * curve
      };
    } else if (st === 'special') {
      const curve = Math.sin(Math.min(1, p / 30) * Math.PI);
      rig.bodyGroup.position.y = 0.28 * curve;
      rig.bodyGroup.position.z = 0.5 * curve;
      rig.bodyGroup.rotation.y = faceSign * (0.22 + curve * Math.PI * 0.4);
      deform = {
        leanX: 0.36 * curve,
        stretchX: 1 + 0.15 * curve,
        squashY: 1 + 0.08 * curve,
        twistZ: 0.6 * curve,
        archZ: 0.24 * curve
      };
    } else if (st === 'hit') {
      const recoil = 1 - Math.min(1, p / 18);
      if (p < 5) rig.mat.color.setHex(0xffb4b4);
      rig.bodyGroup.position.z = -0.22 * recoil;
      deform = {
        leanX: -0.26 * recoil,
        twistZ: -0.4 * recoil,
        archZ: -0.18 * recoil
      };
    } else if (st === 'ko') {
      const fall = Math.min(1, p / 20);
      rig.bodyGroup.rotation.z = (Math.PI / 2) * fall;
      rig.bodyGroup.position.y = 0.28 * fall;
      deform = { squashY: 1, stretchX: 1 };
    } else if (st === 'victory') {
      const jump = Math.abs(Math.sin(t * 7));
      rig.bodyGroup.position.y = jump * 0.36;
      rig.bodyGroup.rotation.y = faceSign * Math.sin(t * 3.5) * 0.35;
      deform = {
        squashY: 1 + jump * 0.06,
        twistZ: Math.sin(t * 7) * 0.22
      };
    }

    this.deformCharacterMesh(rig, deform);

    rig.shadowDisc.position.y = -wy + 0.02;
    const sScale = Math.max(0.45, 1 - wy / 5);
    rig.shadowDisc.scale.setScalar(sScale);

    rig.shield.visible = st === 'block';
    rig.boostRing.visible = fighter.boostTimer > 0;
    if (rig.boostRing.visible) {
      rig.boostRing.rotation.z = t * 5;
    }
    rig.root.visible = true;
  }

  hideFighters() {
    this.rigs.forEach((rig) => {
      rig.root.visible = false;
    });
  }

  resetFighters() {
    this.rigs.forEach((rig) => {
      this.scene.remove(rig.root);
    });
    this.rigs.clear();
  }

  syncPickups(pickups, groundY, t) {
    while (this.pickupMeshes.length < pickups.length) {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, roughness: 0.25 })
      );
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.pickupMeshes.push(mesh);
    }
    this.pickupMeshes.forEach((m, idx) => {
      if (idx < pickups.length) {
        const p = pickups[idx];
        m.visible = true;
        m.position.set((p.x - 550) / 56, 0.55 + Math.sin(t * 5) * 0.15, 0);
        m.rotation.y = t * 3;
        m.material.color.set(p.color);
        m.material.emissive.set(p.color);
      } else {
        m.visible = false;
      }
    });
  }

  spawnSpark3D(x2d, y2d, groundY, colorHex) {
    const wx = (x2d - 550) / 56;
    const wy = (groundY - y2d) / 56;
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 6, 6),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
      mesh.position.set(wx, wy, 0);
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        vx: (Math.random() - 0.5) * 0.22,
        vy: Math.random() * 0.18,
        vz: (Math.random() - 0.5) * 0.18,
        life: 18
      });
    }
  }

  render(f1, f2, shakeAmount, t) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.mesh.position.x += s.vx;
      s.mesh.position.y += s.vy;
      s.mesh.position.z += s.vz;
      s.vy -= 0.012;
      s.life--;
      s.mesh.scale.setScalar(Math.max(0.01, s.life / 18));
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
      }
    }

    let targetX = 0;
    let targetZ = 13.5;
    if (f1 && f2) {
      const x1 = (f1.x - 550) / 56;
      const x2 = (f2.x - 550) / 56;
      targetX = (x1 + x2) * 0.5;
      const sep = Math.abs(x1 - x2);
      targetZ = Math.max(10.5, Math.min(16.5, 9.2 + sep * 0.65));
    }

    this.camera.position.x += (targetX - this.camera.position.x) * 0.12;
    this.camera.position.z += (targetZ - this.camera.position.z) * 0.1;

    const sx = shakeAmount > 0.2 ? (Math.random() - 0.5) * (shakeAmount * 0.04) : 0;
    const sy = shakeAmount > 0.2 ? (Math.random() - 0.5) * (shakeAmount * 0.04) : 0;
    this.camera.position.y = 3.5 + sy;
    this.camera.lookAt(this.camera.position.x + sx, 1.75 + sy, 0);

    this.renderer.render(this.scene, this.camera);
  }
}
