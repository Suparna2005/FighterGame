// 3D Arena & Real Cartoon Character 3D Renderer (Three.js 3D Stage, Lighting, Camera + Articulated Real Cartoon Sprites)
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

  getCharTextures(charDef) {
    if (this.charTextures[charDef.id]) return this.charTextures[charDef.id];
    if (!charDef.sprite || !charDef.sprite.ready || !charDef.sprite.canvas) return null;

    const src = charDef.sprite.canvas;
    const w = src.width;
    const h = src.height;
    const splitY = Math.round(h * 0.56);

    // Lower body texture (legs & feet)
    const lowerC = document.createElement('canvas');
    lowerC.width = w;
    lowerC.height = h - splitY;
    lowerC.getContext('2d').drawImage(src, 0, splitY, w, h - splitY, 0, 0, w, h - splitY);
    const lowerTex = new THREE.CanvasTexture(lowerC);
    lowerTex.colorSpace = THREE.SRGBColorSpace;

    // Upper body texture (torso, arms & head)
    const upperH = splitY + Math.round(h * 0.05);
    const upperC = document.createElement('canvas');
    upperC.width = w;
    upperC.height = upperH;
    upperC.getContext('2d').drawImage(src, 0, 0, w, upperH, 0, 0, w, upperH);
    const upperTex = new THREE.CanvasTexture(upperC);
    upperTex.colorSpace = THREE.SRGBColorSpace;

    const entry = { lowerTex, upperTex, aspect: w / h };
    this.charTextures[charDef.id] = entry;
    return entry;
  }

  createFighterRig(charDef) {
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const drawH = (charDef.targetHeight || 165) / 52;
    const lowerH = drawH * 0.44;
    const upperH = drawH * 0.61;

    const lowerMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide
    });
    const upperMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide
    });

    const lowerMesh = new THREE.Mesh(new THREE.PlaneGeometry(drawH, lowerH), lowerMat);
    lowerMesh.position.y = lowerH * 0.5;
    lowerMesh.castShadow = true;

    const upperPivot = new THREE.Group();
    upperPivot.position.y = lowerH;
    const upperMesh = new THREE.Mesh(new THREE.PlaneGeometry(drawH, upperH), upperMat);
    upperMesh.position.y = upperH * 0.46;
    upperMesh.castShadow = true;
    upperPivot.add(upperMesh);

    bodyGroup.add(lowerMesh);
    bodyGroup.add(upperPivot);

    // 3D Ground Shadow Disc
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 20),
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
      lowerMesh,
      upperPivot,
      upperMesh,
      lowerMat,
      upperMat,
      shield,
      boostRing,
      shadowDisc,
      drawH,
      texApplied: false
    };
  }

  syncFighter(fighter, t) {
    if (!this.rigs.has(fighter.id)) {
      this.rigs.set(fighter.id, this.createFighterRig(fighter.char));
    }
    const rig = this.rigs.get(fighter.id);

    // Apply real cartoon sprite textures once chroma-keyed canvas is ready
    if (!rig.texApplied) {
      const texData = this.getCharTextures(fighter.char);
      if (texData) {
        rig.lowerMat.map = texData.lowerTex;
        rig.upperMat.map = texData.upperTex;
        rig.lowerMat.needsUpdate = true;
        rig.upperMat.needsUpdate = true;
        const w = rig.drawH * texData.aspect;
        rig.lowerMesh.scale.x = w / rig.drawH;
        rig.upperMesh.scale.x = w / rig.drawH;
        rig.texApplied = true;
      }
    }

    const wx = (fighter.x - 550) / 56;
    const wy = (fighter.groundY - fighter.y) / 56;
    rig.root.position.set(wx, wy, 0);

    // Face left/right with subtle 3D depth angle
    const faceSign = fighter.facing;
    rig.bodyGroup.scale.set(faceSign, 1, 1);
    rig.bodyGroup.rotation.set(0, faceSign * 0.14, 0);
    rig.bodyGroup.position.set(0, 0, 0);
    rig.lowerMesh.rotation.set(0, 0, 0);
    rig.upperPivot.rotation.set(0, 0, 0);
    rig.upperPivot.position.set(0, rig.drawH * 0.44, 0);

    const st = fighter.state;
    const p = fighter.stateTimer;

    if (st === 'idle') {
      const breath = Math.sin(t * 4.5);
      rig.upperPivot.position.y += breath * 0.03;
      rig.bodyGroup.scale.y = 1 + breath * 0.025;
    } else if (st === 'walk') {
      const stride = Math.sin(t * 15);
      const bounce = Math.abs(Math.cos(t * 15));
      rig.bodyGroup.position.y = bounce * 0.12;
      rig.lowerMesh.rotation.z = stride * 0.1;
      rig.upperPivot.rotation.z = -0.08 + stride * 0.05;
      rig.upperPivot.rotation.y = faceSign * 0.18;
    } else if (st === 'jump') {
      rig.bodyGroup.scale.y = 1.08;
      rig.upperPivot.rotation.z = fighter.vy < 0 ? 0.08 : -0.08;
    } else if (st === 'block' || st === 'crouch') {
      rig.bodyGroup.scale.y = 0.84;
      rig.upperPivot.rotation.z = -0.1;
    } else if (st === 'light') {
      const curve = Math.sin(Math.min(1, p / 14) * Math.PI);
      rig.upperPivot.position.x = 0.35 * curve;
      rig.upperPivot.rotation.z = -0.22 * curve;
      rig.upperPivot.rotation.y = faceSign * 0.35 * curve;
      rig.bodyGroup.position.z = 0.25 * curve;
    } else if (st === 'heavy') {
      const curve = Math.sin(Math.min(1, p / 22) * Math.PI);
      rig.upperPivot.position.x = 0.48 * curve;
      rig.upperPivot.rotation.z = -0.3 * curve;
      rig.upperPivot.rotation.y = faceSign * 0.45 * curve;
      rig.bodyGroup.position.z = 0.35 * curve;
    } else if (st === 'sweep') {
      const curve = Math.sin(Math.min(1, p / 22) * Math.PI);
      rig.bodyGroup.scale.y = 0.78;
      rig.lowerMesh.rotation.z = -0.38 * curve;
      rig.upperPivot.rotation.z = 0.25 * curve;
      rig.bodyGroup.rotation.y = faceSign * curve * Math.PI * 1.2;
    } else if (st === 'grab') {
      const curve = Math.sin(Math.min(1, p / 22) * Math.PI);
      rig.upperPivot.position.x = 0.42 * curve;
      rig.upperPivot.rotation.z = -0.2 * curve;
      rig.bodyGroup.position.z = 0.3 * curve;
    } else if (st === 'special') {
      const curve = Math.sin(Math.min(1, p / 30) * Math.PI);
      rig.bodyGroup.position.y = 0.25 * curve;
      rig.upperPivot.position.x = 0.6 * curve;
      rig.upperPivot.rotation.z = -0.28 * curve;
      rig.bodyGroup.scale.set(faceSign * (1 + 0.14 * curve), 1 + 0.08 * curve, 1);
      rig.bodyGroup.position.z = 0.45 * curve;
    } else if (st === 'hit') {
      const recoil = 1 - Math.min(1, p / 18);
      rig.upperPivot.position.x = -0.28 * recoil;
      rig.upperPivot.rotation.z = 0.32 * recoil;
      rig.bodyGroup.position.z = -0.2 * recoil;
    } else if (st === 'ko') {
      const fall = Math.min(1, p / 20);
      rig.bodyGroup.rotation.z = (Math.PI / 2) * fall;
      rig.bodyGroup.position.y = 0.35 * fall;
    } else if (st === 'victory') {
      rig.bodyGroup.position.y = Math.abs(Math.sin(t * 7)) * 0.35;
    }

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
