// Full 3D Articulated Cel-Shaded Cartoon Fighters & 3D Arena (Three.js CapsuleGeometry + MeshToonMaterial)
import * as THREE from './vendor/three.module.js';

const CHAR_3D_LOOKS = {
  bheem:       { skin: 0xf4b284, shirt: 0xf4b284, pants: 0xf97316, hair: 0x1e1b18, shoes: 0xf4b284, scale: 1.0,  type: 'human', tilak: true, wristlets: 0xfacc15 },
  kalia:       { skin: 0xb87646, shirt: 0xb87646, pants: 0xdc2626, hair: 0x111827, shoes: 0xb87646, scale: 1.16, bulk: 1.32, type: 'human', tuft: true, wristlets: 0xfacc15 },
  motu:        { skin: 0xf4bc93, shirt: 0xef4444, vest: 0x1e293b, pants: 0xf8fafc, hair: 0x111827, shoes: 0x78350f, scale: 1.08, bulk: 1.28, type: 'human', mustache: true },
  oggy:        { skin: 0x38bdf8, shirt: 0x38bdf8, belly: 0xf8fafc, pants: 0x38bdf8, hair: 0x38bdf8, shoes: 0xf8fafc, scale: 1.06, type: 'cat', redNose: true },
  tom:         { skin: 0x64748b, shirt: 0x64748b, belly: 0xe2e8f0, pants: 0x64748b, hair: 0x64748b, shoes: 0xf8fafc, scale: 1.05, type: 'cat' },
  shinchan:    { skin: 0xfde0c2, shirt: 0xef4444, pants: 0xfacc15, hair: 0x0f172a, shoes: 0xfacc15, scale: 0.85, type: 'human', thickBrows: true },
  dholu_bholu: { skin: 0xf4b284, shirt: 0xf97316, pants: 0x1e293b, hair: 0x111827, shoes: 0xf4b284, scale: 0.96, bulk: 1.14, type: 'human' },
  mr_bean:     { skin: 0xfcd3b2, shirt: 0x7c5130, tie: 0xdc2626, pants: 0x1f2937, hair: 0x1e1b18, shoes: 0x111827, scale: 1.08, type: 'human', teddy: true },
  doraemon:    { skin: 0x0284c7, shirt: 0x0284c7, belly: 0xffffff, pants: 0x0284c7, hair: 0x0284c7, shoes: 0xffffff, scale: 0.98, bulk: 1.24, type: 'doraemon' },
  patlu:       { skin: 0xf4bc93, shirt: 0xeab308, pants: 0x2563eb, hair: 0xf4bc93, shoes: 0x78350f, scale: 1.08, bulk: 0.84, type: 'human', glasses: true },
  chutki:      { skin: 0xf5be93, shirt: 0xec4899, pants: 0xf97316, hair: 0x111827, shoes: 0x9a3412, scale: 0.94, type: 'human', pigtails: true },
  jerry:       { skin: 0x92400e, shirt: 0x92400e, belly: 0xfde68a, pants: 0x92400e, hair: 0x92400e, shoes: 0x92400e, scale: 0.78, type: 'mouse', mallet: true },
  ben10:       { skin: 0xf6c39b, shirt: 0xf8fafc, stripe: 0x111827, pants: 0x16a34a, hair: 0x451a03, shoes: 0x111827, scale: 0.98, type: 'human', omnitrix: true },
  hattori:     { skin: 0xf6c39b, shirt: 0x1d4ed8, pants: 0x1d4ed8, hair: 0x1e3a8a, shoes: 0x111827, scale: 0.92, type: 'human', ninja: true },
  perman:      { skin: 0xf6c39b, shirt: 0x0284c7, pants: 0x0284c7, hair: 0xdc2626, shoes: 0xdc2626, scale: 0.96, type: 'human', cape: true },
  kris:        { skin: 0x38bdf8, shirt: 0x38bdf8, pants: 0xf59e0b, hair: 0x111827, shoes: 0xf59e0b, scale: 0.98, type: 'human', feather: true }
};

function toonMat(color, opts = {}) {
  return new THREE.MeshToonMaterial({ color, ...opts });
}

export class Arena3D {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0b1026, 0.014);

    this.camera = new THREE.PerspectiveCamera(44, 1100 / 600, 0.1, 120);
    this.camera.position.set(0, 3.4, 12.2);
    this.camera.lookAt(0, 1.7, 0);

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
    this.currentStageId = null;

    this.setupLights();
    this.setupStageGeometry();

    this.rigs = new Map();
    this.pickupMeshes = [];
    this.sparks = [];
  }

  setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0xfffbeb, 0x1e293b, 1.15);
    this.scene.add(this.hemiLight);

    this.mainLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    this.mainLight.position.set(6, 14, 10);
    this.mainLight.castShadow = true;
    this.mainLight.shadow.mapSize.set(1024, 1024);
    this.mainLight.shadow.camera.near = 1;
    this.mainLight.shadow.camera.far = 35;
    this.mainLight.shadow.camera.left = -12;
    this.mainLight.shadow.camera.right = 12;
    this.mainLight.shadow.camera.top = 10;
    this.mainLight.shadow.camera.bottom = -4;
    this.scene.add(this.mainLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    this.rimLight.position.set(-7, 6, -6);
    this.scene.add(this.rimLight);
  }

  setupStageGeometry() {
    const floorGeo = new THREE.BoxGeometry(22, 1.2, 7.5);
    this.floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
    this.floorMesh = new THREE.Mesh(floorGeo, this.floorMat);
    this.floorMesh.position.set(0, -0.6, 0);
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    const trimGeo = new THREE.BoxGeometry(22.1, 0.14, 7.6);
    this.trimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x78350f, roughness: 0.35 });
    const trim = new THREE.Mesh(trimGeo, this.trimMat);
    trim.position.set(0, -0.05, 0);
    this.scene.add(trim);

    const backGeo = new THREE.PlaneGeometry(26, 14.5);
    this.backdropMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.backdropMesh = new THREE.Mesh(backGeo, this.backdropMat);
    this.backdropMesh.position.set(0, 5.8, -5.2);
    this.scene.add(this.backdropMesh);

    const pillarGeo = new THREE.CylinderGeometry(0.32, 0.38, 5.2, 14);
    const pillarMat = toonMat(0x92400e);
    const capGeo = new THREE.SphereGeometry(0.45, 14, 12);
    const capMat = toonMat(0xfacc15);

    [-10.2, 10.2].forEach((px) => {
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(px, 2.6, -2.5);
      p.castShadow = true;
      this.scene.add(p);

      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(px, 5.3, -2.5);
      this.scene.add(cap);
    });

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
      this.hemiLight.intensity = 1.15;
      this.hemiLight.color.setHex(0xfffbeb);
      this.mainLight.intensity = 1.55;
      this.mainLight.color.setHex(0xfff7ed);
      this.backdropMat.color.setHex(0xffffff);
      this.scene.fog.color.setHex(0x0b1026);
      this.starsMesh.visible = false;
      this.moonMesh.visible = false;
    }
  }

  createFighterRig(charDef) {
    const look = CHAR_3D_LOOKS[charDef.id] || CHAR_3D_LOOKS.bheem;
    const bulk = look.bulk || 1.0;

    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    bodyGroup.scale.set(look.scale, look.scale, look.scale);
    root.add(bodyGroup);

    const hips = new THREE.Group();
    hips.position.y = 1.05;
    bodyGroup.add(hips);

    const torsoGroup = new THREE.Group();
    hips.add(torsoGroup);

    // Volumetric 3D Torso
    const torsoGeo =
      look.type === 'doraemon'
        ? new THREE.SphereGeometry(0.56, 20, 18)
        : new THREE.CapsuleGeometry(0.35 * bulk, 0.45, 8, 16);
    const torsoMesh = new THREE.Mesh(torsoGeo, toonMat(look.shirt));
    torsoMesh.position.y = 0.48;
    torsoMesh.castShadow = true;
    torsoGroup.add(torsoMesh);

    if (look.belly !== undefined) {
      const bellyMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.32 * bulk, 16, 14),
        toonMat(look.belly)
      );
      bellyMesh.position.set(0, 0.44, 0.22);
      torsoGroup.add(bellyMesh);
    }
    if (look.vest) {
      const vestMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.37 * bulk, 0.34, 8, 16),
        toonMat(look.vest)
      );
      vestMesh.position.y = 0.56;
      torsoGroup.add(vestMesh);
    }
    if (look.stripe) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.08), toonMat(look.stripe));
      stripe.position.set(0, 0.5, 0.34);
      torsoGroup.add(stripe);
    }
    if (look.tie) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.08), toonMat(look.tie));
      tie.position.set(0, 0.52, 0.35);
      torsoGroup.add(tie);
    }

    // Waist / Shorts / Dhoti
    const waist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36 * bulk, 0.42 * bulk, 0.34, 16),
      toonMat(look.pants)
    );
    waist.position.y = 0.08;
    waist.castShadow = true;
    torsoGroup.add(waist);

    // 3D Head
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.05;
    torsoGroup.add(headGroup);

    const headR = look.type === 'doraemon' ? 0.54 : 0.39;
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headR, 22, 18), toonMat(look.skin));
    headMesh.position.y = 0.32;
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    if (look.type === 'human') {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(headR * 1.04, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
        toonMat(look.hair)
      );
      hair.position.y = 0.34;
      headGroup.add(hair);
    }

    // 3D Expressive Eyes & Mouth
    [-0.13, 0.13].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), toonMat(0xffffff));
      eye.position.set(ex, 0.36, headR * 0.88);
      headGroup.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), toonMat(0x111111));
      pupil.position.set(ex, 0.36, headR * 0.98);
      headGroup.add(pupil);
      const brow = new THREE.Mesh(
        new THREE.BoxGeometry(look.thickBrows ? 0.15 : 0.11, look.thickBrows ? 0.055 : 0.03, 0.05),
        toonMat(0x111111)
      );
      brow.position.set(ex, 0.47, headR * 0.94);
      brow.rotation.z = ex < 0 ? -0.15 : 0.15;
      headGroup.add(brow);
    });
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.04), toonMat(0x7f1d1d));
    mouth.position.set(0, 0.16, headR * 0.95);
    headGroup.add(mouth);

    // Character Head Accessories
    if (look.tilak) {
      const tilak = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), toonMat(0xef4444));
      tilak.position.set(0, 0.48, headR * 0.94);
      headGroup.add(tilak);
    }
    if (look.redNose || look.type === 'doraemon') {
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), toonMat(0xef4444));
      nose.position.set(0, 0.28, headR * 0.98);
      headGroup.add(nose);
    }
    if (look.type === 'cat' || look.type === 'mouse') {
      const earR = look.type === 'mouse' ? 0.2 : 0.12;
      [-0.26, 0.26].forEach((ex) => {
        const ear = new THREE.Mesh(
          look.type === 'mouse'
            ? new THREE.SphereGeometry(earR, 14, 12)
            : new THREE.ConeGeometry(earR, 0.28, 12),
          toonMat(look.skin)
        );
        ear.position.set(ex, 0.72, 0);
        headGroup.add(ear);
      });
    }
    if (look.glasses) {
      [-0.14, 0.14].forEach((ex) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 16), toonMat(0x111111));
        rim.position.set(ex, 0.36, headR * 0.96);
        headGroup.add(rim);
      });
    }
    if (look.mustache) {
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.08), toonMat(0x111111));
      stache.position.set(0, 0.2, headR * 0.95);
      headGroup.add(stache);
    }
    if (look.feather) {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 8), toonMat(0x22c55e));
      feather.position.set(0.1, 0.78, 0);
      feather.rotation.z = -0.35;
      headGroup.add(feather);
    }
    if (look.pigtails) {
      [-0.38, 0.38].forEach((px) => {
        const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 6, 10), toonMat(look.hair));
        tail.position.set(px, 0.25, -0.05);
        headGroup.add(tail);
      });
    }

    // Articulated 3D Arms (Shoulder -> Forearm -> Fist)
    const makeArm = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * (0.44 * bulk), 0.78, 0);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.26, 6, 12), toonMat(look.skin));
      upper.position.y = -0.18;
      upper.castShadow = true;
      pivot.add(upper);

      const elbow = new THREE.Group();
      elbow.position.y = -0.35;
      pivot.add(elbow);

      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.24, 6, 12), toonMat(look.skin));
      fore.position.y = -0.16;
      fore.castShadow = true;
      elbow.add(fore);

      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), toonMat(look.skin));
      fist.position.y = -0.34;
      fist.castShadow = true;
      elbow.add(fist);

      if (look.wristlets) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), toonMat(look.wristlets));
        band.position.y = -0.24;
        elbow.add(band);
      }
      if (side === 1 && look.omnitrix) {
        const watch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.125, 0.125, 0.12, 12),
          new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a })
        );
        watch.position.y = -0.22;
        elbow.add(watch);
      }
      if (side === -1 && look.teddy) {
        const teddy = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), toonMat(0x78350f));
        teddy.position.set(0, -0.36, 0.14);
        elbow.add(teddy);
      }
      if (side === 1 && look.mallet) {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 8), toonMat(0x92400e));
        handle.rotation.x = Math.PI / 2;
        handle.position.set(0, -0.34, 0.3);
        elbow.add(handle);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 10), toonMat(0xb45309));
        head.rotation.z = Math.PI / 2;
        head.position.set(0, -0.34, 0.65);
        elbow.add(head);
      }

      torsoGroup.add(pivot);
      return { pivot, elbow };
    };

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    // Articulated 3D Legs (Hip -> Knee -> Foot)
    const makeLeg = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.21 * bulk, 0, 0);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.32, 6, 12), toonMat(look.pants));
      thigh.position.y = -0.24;
      thigh.castShadow = true;
      pivot.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.46;
      pivot.add(knee);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.32, 6, 12), toonMat(look.pants));
      shin.position.y = -0.22;
      shin.castShadow = true;
      knee.add(shin);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.38), toonMat(look.shoes));
      foot.position.set(0, -0.45, 0.08);
      foot.castShadow = true;
      knee.add(foot);

      hips.add(pivot);
      return { pivot, knee };
    };

    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);

    let cape = null;
    if (look.cape) {
      cape = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.05), toonMat(0xdc2626));
      cape.position.set(0, 0.38, -0.35);
      torsoGroup.add(cape);
    } else if (look.type === 'cat' || look.type === 'mouse') {
      cape = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.72, 6, 10), toonMat(look.skin));
      cape.position.set(0, 0.25, -0.45);
      cape.rotation.x = -0.8;
      torsoGroup.add(cape);
    }

    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, wireframe: true })
    );
    shield.position.y = 1.25;
    shield.visible = false;
    root.add(shield);

    const boostRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.06, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    boostRing.rotation.x = Math.PI / 2;
    boostRing.position.y = 0.12;
    boostRing.visible = false;
    root.add(boostRing);

    this.scene.add(root);
    return { root, bodyGroup, hips, torsoGroup, headGroup, leftArm, rightArm, leftLeg, rightLeg, cape, shield, boostRing };
  }

  syncFighter(fighter, t) {
    if (!this.rigs.has(fighter.id)) {
      this.rigs.set(fighter.id, this.createFighterRig(fighter.char));
    }
    const rig = this.rigs.get(fighter.id);

    const wx = (fighter.x - 550) / 56;
    const wy = (fighter.groundY - fighter.y) / 56;
    rig.root.position.set(wx, wy, 0);

    // True face-to-face 3D stance (+90deg vs -90deg with slight 3/4 camera angle)
    rig.root.rotation.y = fighter.facing === 1 ? Math.PI * 0.44 : -Math.PI * 0.44;

    // Reset articulated joints
    rig.bodyGroup.rotation.set(0, 0, 0);
    rig.bodyGroup.position.set(0, 0, 0);
    rig.hips.position.y = 1.05;
    rig.torsoGroup.rotation.set(0, 0, 0);
    rig.headGroup.rotation.set(0, 0, 0);

    rig.leftArm.pivot.rotation.set(-0.65, 0, 0.25);
    rig.leftArm.elbow.rotation.set(-1.1, 0, 0);
    rig.rightArm.pivot.rotation.set(-0.85, 0, -0.25);
    rig.rightArm.elbow.rotation.set(-1.25, 0, 0);

    rig.leftLeg.pivot.rotation.set(-0.15, 0, 0.1);
    rig.leftLeg.knee.rotation.set(0.2, 0, 0);
    rig.rightLeg.pivot.rotation.set(0.15, 0, -0.1);
    rig.rightLeg.knee.rotation.set(0.15, 0, 0);

    const st = fighter.state;
    const p = fighter.stateTimer;

    if (st === 'idle') {
      const bob = Math.sin(t * 5);
      rig.hips.position.y = 1.05 + bob * 0.04;
      rig.leftArm.pivot.rotation.x = -0.65 + bob * 0.1;
      rig.rightArm.pivot.rotation.x = -0.85 - bob * 0.1;
      rig.torsoGroup.rotation.y = Math.sin(t * 2.5) * 0.12;
    } else if (st === 'walk') {
      const s = Math.sin(t * 14);
      const b = Math.abs(Math.cos(t * 14));
      rig.hips.position.y = 1.02 + b * 0.1;
      rig.leftLeg.pivot.rotation.x = s * 0.72;
      rig.leftLeg.knee.rotation.x = Math.max(0, -s * 0.7);
      rig.rightLeg.pivot.rotation.x = -s * 0.72;
      rig.rightLeg.knee.rotation.x = Math.max(0, s * 0.7);
      rig.leftArm.pivot.rotation.x = -0.5 - s * 0.55;
      rig.rightArm.pivot.rotation.x = -0.5 + s * 0.55;
      rig.torsoGroup.rotation.y = s * 0.16;
    } else if (st === 'jump') {
      rig.leftLeg.pivot.rotation.x = -0.65;
      rig.leftLeg.knee.rotation.x = 1.1;
      rig.rightLeg.pivot.rotation.x = 0.35;
      rig.leftArm.pivot.rotation.x = -1.4;
      rig.rightArm.pivot.rotation.x = -1.4;
    } else if (st === 'block' || st === 'crouch') {
      rig.hips.position.y = 0.8;
      rig.leftLeg.pivot.rotation.x = -0.55;
      rig.leftLeg.knee.rotation.x = 0.95;
      rig.rightLeg.pivot.rotation.x = -0.45;
      rig.rightLeg.knee.rotation.x = 0.85;
      rig.leftArm.pivot.rotation.set(-1.35, 0.55, 0.35);
      rig.rightArm.pivot.rotation.set(-1.35, -0.55, -0.35);
    } else if (st === 'light') {
      const c = Math.sin(Math.min(1, p / 14) * Math.PI);
      rig.torsoGroup.rotation.y = 0.55 * c;
      rig.rightArm.pivot.rotation.set(-1.55 * c, 0, -0.1);
      rig.rightArm.elbow.rotation.x = -0.15;
      rig.bodyGroup.position.z = 0.38 * c;
    } else if (st === 'heavy') {
      const c = Math.sin(Math.min(1, p / 22) * Math.PI);
      rig.torsoGroup.rotation.x = -0.35 * c;
      rig.torsoGroup.rotation.y = -0.4 * c;
      rig.rightLeg.pivot.rotation.set(-1.55 * c, 0, -0.2);
      rig.rightLeg.knee.rotation.x = 0.05;
      rig.bodyGroup.position.z = 0.45 * c;
    } else if (st === 'sweep') {
      const c = Math.sin(Math.min(1, p / 22) * Math.PI);
      rig.hips.position.y = 0.58;
      rig.torsoGroup.rotation.x = 0.45 * c;
      rig.rightLeg.pivot.rotation.x = -1.4 * c;
      rig.bodyGroup.rotation.y = c * Math.PI * 1.6;
    } else if (st === 'grab') {
      const c = Math.sin(Math.min(1, p / 22) * Math.PI);
      rig.leftArm.pivot.rotation.x = -1.55 * c;
      rig.leftArm.elbow.rotation.x = -0.2;
      rig.rightArm.pivot.rotation.x = -1.55 * c;
      rig.rightArm.elbow.rotation.x = -0.2;
      rig.bodyGroup.position.z = 0.45 * c;
    } else if (st === 'special') {
      const c = Math.sin(Math.min(1, p / 30) * Math.PI);
      rig.hips.position.y = 1.2 + c * 0.5;
      rig.torsoGroup.rotation.y = c * Math.PI * 2;
      rig.rightArm.pivot.rotation.x = -1.75;
      rig.rightArm.elbow.rotation.x = 0;
      rig.leftArm.pivot.rotation.x = -1.75;
      rig.bodyGroup.position.z = 0.6 * c;
    } else if (st === 'hit') {
      const recoil = 1 - Math.min(1, p / 18);
      rig.torsoGroup.rotation.x = -0.6 * recoil;
      rig.headGroup.rotation.x = -0.4 * recoil;
      rig.bodyGroup.position.z = -0.28 * recoil;
    } else if (st === 'ko') {
      const fall = Math.min(1, p / 18);
      rig.bodyGroup.rotation.x = -Math.PI * 0.48 * fall;
      rig.bodyGroup.position.y = 0.35 * fall;
    } else if (st === 'victory') {
      rig.hips.position.y = 1.05 + Math.abs(Math.sin(t * 7)) * 0.35;
      rig.leftArm.pivot.rotation.x = -2.6;
      rig.leftArm.elbow.rotation.x = 0;
      rig.rightArm.pivot.rotation.x = -2.6;
      rig.rightArm.elbow.rotation.x = 0;
    }

    if (rig.cape) {
      rig.cape.rotation.x = -0.35 - Math.abs(fighter.vx) * 0.08 + Math.sin(t * 8) * 0.08;
    }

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
    let targetZ = 12.2;
    if (f1 && f2) {
      const x1 = (f1.x - 550) / 56;
      const x2 = (f2.x - 550) / 56;
      targetX = (x1 + x2) * 0.5;
      const sep = Math.abs(x1 - x2);
      targetZ = Math.max(9.8, Math.min(15.5, 8.2 + sep * 0.65));
    }

    this.camera.position.x += (targetX - 0.9 - this.camera.position.x) * 0.12;
    this.camera.position.z += (targetZ - this.camera.position.z) * 0.1;

    const sx = shakeAmount > 0.2 ? (Math.random() - 0.5) * (shakeAmount * 0.04) : 0;
    const sy = shakeAmount > 0.2 ? (Math.random() - 0.5) * (shakeAmount * 0.04) : 0;
    this.camera.position.y = 4.05 + sy;
    this.camera.lookAt(targetX + sx, 1.65 + sy, 0);

    this.renderer.render(this.scene, this.camera);
  }
}
