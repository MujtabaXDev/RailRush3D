// Rail Rush 3D — Sculpted Stylized 3D Runner (Smooth Rounded Limbs, Expressive Gear & Bug-Free Ground Physics)
window.RailRush = window.RailRush || {};

class Player {
  constructor(scene, characterData, boardData) {
    this.scene = scene;
    this.cfg = window.RailRush.CONFIG;
    this.tex = window.RailRush.Textures;
    this.charData = characterData;
    this.boardData = boardData;

    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    // State
    this.lane = 1;
    this.prevLane = 1;
    this.targetX = this.cfg.LANES[1];
    this.y = 0;
    this.prevY = 0;
    this.vy = 0;
    this.groundY = 0;
    this.isGrounded = true;
    this.wasGrounded = true;
    this.coyoteTimer = 0;
    this.isRolling = false;
    this.rollTimer = 0;
    this.runCycle = 0;
    this.tiltZ = 0;
    this.jumpSpin = 0;
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.crashed = false;

    this.powerups = {
      jetpack: 0,
      magnet: 0,
      sneakers: 0,
      multiplier: 0,
      hoverboard: 0
    };

    this._buildCharacter();
    this._buildHoverboard();
    this._buildJetpack();
    this._buildMagnetAura();
    this._buildDropShadow();
    this._buildAuraLight();

    this.scene.add(this.root);
  }

  _buildDropShadow() {
    const geo = new THREE.PlaneGeometry(1.65, 1.65);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: this.tex.getShadowBlob(),
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    this.shadowMesh = new THREE.Mesh(geo, mat);
    this.shadowMesh.position.set(0, 0.04, 0);
    this.scene.add(this.shadowMesh);
  }

  _buildAuraLight() {
    this.auraLight = new THREE.PointLight(0x00f5d4, 0, 11, 2);
    this.auraLight.position.set(0, 1.1, 0);
    this.root.add(this.auraLight);
  }

  _buildCharacter() {
    while (this.bodyGroup.children.length > 0) {
      this.bodyGroup.remove(this.bodyGroup.children[0]);
    }

    const c = this.charData;
    const matHoodie = new THREE.MeshStandardMaterial({ color: c.hoodie, roughness: 0.45, metalness: 0.12 });
    const matPants = new THREE.MeshStandardMaterial({ color: c.pants, roughness: 0.62, metalness: 0.08 });
    const matCap = new THREE.MeshStandardMaterial({ color: c.cap, roughness: 0.38, metalness: 0.14 });
    const matShoe = new THREE.MeshStandardMaterial({ color: c.shoes, roughness: 0.32, metalness: 0.2 });
    const matSkin = new THREE.MeshStandardMaterial({ color: c.skin, roughness: 0.55 });
    const matHair = new THREE.MeshStandardMaterial({ color: c.hair || 0x2b1d12, roughness: 0.7 });
    const matAccent = new THREE.MeshStandardMaterial({
      color: c.accent,
      emissive: c.accent,
      emissiveIntensity: 0.55,
      roughness: 0.2
    });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const matDark = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.3 });

    // --- Sculpted Rounded Torso (Athletic Tapered Hoodie) ---
    this.torso = new THREE.Group();
    this.torso.position.y = 1.02;

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.62, 16), matHoodie);
    chest.scale.set(1.12, 1, 0.72);
    chest.castShadow = true;
    this.torso.add(chest);

    // Rounded shoulders & hood collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.075, 10, 18), matHoodie);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.29;
    this.torso.add(collar);

    // Glowing hoodie waist trim
    const waistRing = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.24, 0.09, 16), matAccent);
    waistRing.scale.set(1.13, 1, 0.74);
    waistRing.position.y = -0.22;
    this.torso.add(waistRing);

    // Flowing animated street scarf
    this.scarf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.52), matCap);
    this.scarf.position.set(0.14, 0.28, 0.28);
    this.torso.add(this.scarf);

    // Sculpted Rounded Urban Backpack
    const pack = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.44, 14), matDark);
    pack.scale.set(1.15, 1, 0.62);
    pack.position.set(0, 0.04, 0.24);
    pack.castShadow = true;
    this.torso.add(pack);

    const packCore = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.06), matAccent);
    packCore.position.set(0, 0.14, 0.36);
    this.torso.add(packCore);

    // --- Sculpted Rounded Head + Backwards Cap + Headphones ---
    this.head = new THREE.Group();
    this.head.position.y = 0.54;

    const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), matSkin);
    headSphere.castShadow = true;
    this.head.add(headSphere);

    // Hair tuft peeking under cap
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), matHair);
    hairBack.position.set(0, -0.02, 0.04);
    this.head.add(hairBack);

    // Dome baseball cap
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.255, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      matCap
    );
    capDome.position.y = 0.04;
    capDome.castShadow = true;
    this.head.add(capDome);

    // Curved backwards cap brim (+Z toward camera)
    const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.045, 14), matCap);
    capBrim.scale.set(1.0, 1, 1.25);
    capBrim.position.set(0, 0.05, 0.21);
    capBrim.rotation.x = 0.12;
    this.head.add(capBrim);

    // Glowing futuristic visor
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.09, 16, 1, true, Math.PI * 0.72, Math.PI * 0.56), matAccent);
    visor.position.y = 0.01;
    this.head.add(visor);

    // Over-ear studio headphones
    const phoneGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.065, 14);
    phoneGeo.rotateZ(Math.PI / 2);
    const phoneL = new THREE.Mesh(phoneGeo, matAccent);
    phoneL.position.set(-0.25, 0.01, 0);
    const phoneR = phoneL.clone();
    phoneR.position.x = 0.25;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.024, 8, 20, Math.PI), matDark);
    band.position.y = 0.01;
    this.head.add(phoneL, phoneR, band);

    this.torso.add(this.head);

    // --- Smooth Articulated Arms ---
    const makeArm = (side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.36, 0.24, 0);
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), matHoodie);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.46, 12), matHoodie);
      sleeve.position.y = -0.23;
      sleeve.castShadow = true;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.06, 12), matAccent);
      cuff.position.y = -0.45;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), matSkin);
      hand.position.y = -0.52;
      arm.add(shoulder, sleeve, cuff, hand);
      return arm;
    };

    this.leftArm = makeArm(-1);
    this.rightArm = makeArm(1);
    this.torso.add(this.leftArm, this.rightArm);
    this.bodyGroup.add(this.torso);

    // --- Smooth Articulated Legs + Chunky Stylized Sneakers ---
    const makeLeg = (side) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.16, 0.7, 0);

      const hip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), matPants);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.088, 0.54, 14), matPants);
      thigh.position.y = -0.27;
      thigh.castShadow = true;

      // Sculpted chunky sneaker
      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, -0.6, -0.05);
      const shoeBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.36), matShoe);
      shoeBody.castShadow = true;
      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), matShoe);
      toeCap.scale.set(1, 0.72, 1.1);
      toeCap.position.set(0, -0.01, -0.17);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.42), matWhite);
      sole.position.set(0, -0.08, -0.02);
      shoeGroup.add(shoeBody, toeCap, sole);

      // Super Sneakers glowing plasma sole
      const springMat = new THREE.MeshStandardMaterial({
        color: 0x00ff88,
        emissive: 0x00ff88,
        emissiveIntensity: 0.9
      });
      const superPad = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.14, 0.48), springMat);
      superPad.position.set(0, -0.14, -0.02);
      superPad.visible = false;
      shoeGroup.add(superPad);

      leg.add(hip, thigh, shoeGroup);
      return { leg, superPad };
    };

    const l = makeLeg(-1);
    const r = makeLeg(1);
    this.leftLeg = l.leg;
    this.rightLeg = r.leg;
    this.superShoeL = l.superPad;
    this.superShoeR = r.superPad;
    this.bodyGroup.add(this.leftLeg, this.rightLeg);
  }

  _buildHoverboard() {
    if (this.hoverboardGroup) this.root.remove(this.hoverboardGroup);
    const b = this.boardData;
    this.hoverboardGroup = new THREE.Group();

    const deckMat = new THREE.MeshStandardMaterial({ color: b.primary, roughness: 0.18, metalness: 0.7 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: b.secondary,
      emissive: b.glow,
      emissiveIntensity: 0.9,
      roughness: 0.15
    });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.09, 2.0), deckMat);
    deck.castShadow = true;
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.09, 16), deckMat);
    nose.position.z = -0.98;
    const tail = nose.clone();
    tail.position.z = 0.98;

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 1.9), trimMat);
    rail.position.y = -0.03;

    const finGeo = new THREE.BoxGeometry(0.26, 0.04, 0.68);
    const finL = new THREE.Mesh(finGeo, trimMat);
    finL.position.set(-0.48, 0, 0.35);
    finL.rotation.y = 0.22;
    const finR = new THREE.Mesh(finGeo, trimMat);
    finR.position.set(0.48, 0, 0.35);
    finR.rotation.y = -0.22;

    const pad1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 16), trimMat);
    pad1.position.set(0, -0.08, -0.56);
    const pad2 = pad1.clone();
    pad2.position.z = 0.56;

    this.hoverboardGroup.add(deck, nose, tail, rail, finL, finR, pad1, pad2);
    this.hoverboardGroup.position.y = 0.18;
    this.hoverboardGroup.visible = false;
    this.root.add(this.hoverboardGroup);
  }

  _buildJetpack() {
    if (this.jetpackGroup) this.torso.remove(this.jetpackGroup);
    this.jetpackGroup = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.16 });
    const red = new THREE.MeshStandardMaterial({ color: 0xff3b30, metalness: 0.35, roughness: 0.28 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9f1c });

    this.jetFlames = [];
    [-0.18, 0.18].forEach((x) => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.6, 16), metal);
      tank.position.set(x, 0.04, 0.34);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), red);
      cap.position.set(x, 0.34, 0.34);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.48, 12), flameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(x, -0.46, 0.34);
      this.jetFlames.push(flame);
      this.jetpackGroup.add(tank, cap, flame);
    });

    this.jetpackGroup.visible = false;
    this.torso.add(this.jetpackGroup);
  }

  _buildMagnetAura() {
    if (this.magnetRing) this.root.remove(this.magnetRing);
    const ringGeo = new THREE.TorusGeometry(1.0, 0.048, 10, 36);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff007f, transparent: true, opacity: 0.78 });
    this.magnetRing = new THREE.Mesh(ringGeo, ringMat);
    this.magnetRing.rotation.x = Math.PI / 2;
    this.magnetRing.position.y = 1.0;
    this.magnetRing.visible = false;
    this.root.add(this.magnetRing);
  }

  setAppearance(charData, boardData) {
    this.charData = charData;
    this.boardData = boardData;
    this._buildCharacter();
    this._buildJetpack();
    this._buildHoverboard();
  }

  reset() {
    this.lane = 1;
    this.prevLane = 1;
    this.targetX = this.cfg.LANES[1];
    this.root.position.set(this.targetX, 0, 0);
    this.y = 0;
    this.prevY = 0;
    this.vy = 0;
    this.groundY = 0;
    this.isGrounded = true;
    this.wasGrounded = true;
    this.coyoteTimer = 0;
    this.isRolling = false;
    this.rollTimer = 0;
    this.runCycle = 0;
    this.tiltZ = 0;
    this.jumpSpin = 0;
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.crashed = false;
    this.bodyGroup.rotation.set(0, 0, 0);
    this.bodyGroup.scale.set(1, 1, 1);
    this.bodyGroup.position.set(0, 0, 0);

    Object.keys(this.powerups).forEach((k) => { this.powerups[k] = 0; });
    this.hoverboardGroup.visible = false;
    this.jetpackGroup.visible = false;
    this.magnetRing.visible = false;
    this.superShoeL.visible = false;
    this.superShoeR.visible = false;
    this.auraLight.intensity = 0;
  }

  moveLane(dir) {
    const next = Math.max(0, Math.min(2, this.lane + dir));
    if (next === this.lane) return false;
    this.prevLane = this.lane;
    this.lane = next;
    this.targetX = this.cfg.LANES[this.lane];
    return true;
  }

  bounceBackLane() {
    const temp = this.lane;
    this.lane = this.prevLane;
    this.prevLane = temp;
    this.targetX = this.cfg.LANES[this.lane];
  }

  canJump() {
    return this.powerups.jetpack <= 0 && (this.isGrounded || this.coyoteTimer > 0);
  }

  jump() {
    if (!this.canJump()) return false;
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.isRolling = false;
    this.rollTimer = 0;
    const superActive = this.powerups.sneakers > 0;
    this.vy = superActive ? this.cfg.SUPER_JUMP_VELOCITY : this.cfg.JUMP_VELOCITY;
    this.jumpSpin = superActive ? Math.PI * 2 : 0;
    return true;
  }

  roll() {
    if (this.powerups.jetpack > 0) return false;
    if (!this.isGrounded) {
      this.vy = this.cfg.FAST_FALL_VELOCITY;
    }
    this.isRolling = true;
    this.rollTimer = this.cfg.ROLL_DURATION;
    return true;
  }

  activatePowerup(type, duration) {
    this.powerups[type] = Math.max(this.powerups[type], duration);
    if (type === 'jetpack') {
      this.isRolling = false;
      this.isGrounded = false;
      this.vy = 0;
    }
  }

  getCollider() {
    const height = this.isRolling ? this.cfg.PLAYER_ROLL_HEIGHT : this.cfg.PLAYER_HEIGHT;
    return {
      x: this.root.position.x,
      y: this.y,
      prevY: this.prevY,
      z: this.root.position.z,
      halfW: 0.36,
      height,
      halfD: 0.36
    };
  }

  update(dt, speed, particles, time, onLand) {
    if (this.crashed) {
      this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, -Math.PI / 2.2, dt * 8);
      this.bodyGroup.position.y = THREE.MathUtils.lerp(this.bodyGroup.position.y, 0.25, dt * 8);
      this.auraLight.intensity = 0;
      return;
    }

    this.prevY = this.y;
    this.wasGrounded = this.isGrounded;

    Object.keys(this.powerups).forEach((k) => {
      if (this.powerups[k] > 0) this.powerups[k] = Math.max(0, this.powerups[k] - dt);
    });
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    // Smooth lateral lane switch + banking
    const dx = this.targetX - this.root.position.x;
    this.root.position.x += dx * Math.min(1, dt * this.cfg.LANE_SWITCH_SPEED);
    const targetTilt = THREE.MathUtils.clamp(-dx * 0.14, -0.36, 0.36);
    this.tiltZ = THREE.MathUtils.lerp(this.tiltZ, targetTilt, Math.min(1, dt * 14));

    // Vertical physics (BUG FIXED: never clamp upward jumps with vy > 0, and climb ramps smoothly!)
    const jetActive = this.powerups.jetpack > 0;
    if (jetActive) {
      const targetJetY = 7.5 + Math.sin(time * 5.2) * 0.24;
      this.y = THREE.MathUtils.lerp(this.y, targetJetY, Math.min(1, dt * 6));
      this.vy = 0;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.isRolling = false;
    } else {
      // Smoothly lift player when running up a ramp
      if (this.isGrounded && this.groundY > this.y && this.vy <= 0) {
        this.y = this.groundY;
      }

      this.vy -= this.cfg.GRAVITY * dt;
      this.y += this.vy * dt;

      if (this.y <= this.groundY && this.vy <= 0) {
        const impactVel = -this.vy;
        this.y = this.groundY;
        this.vy = 0;
        this.isGrounded = true;
        this.coyoteTimer = 0.14;
        if (!this.wasGrounded && impactVel > 6 && onLand) {
          onLand(this.root.position.x, this.y, 0);
        }
      } else {
        this.isGrounded = false;
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
    }
    this.root.position.y = this.y;

    // Grounded drop-shadow blob directly on the surface below the player
    const heightAboveSurface = Math.max(0, this.y - this.groundY);
    this.shadowMesh.position.set(this.root.position.x, this.groundY + 0.04, 0);
    const shadowScale = Math.max(0.32, 1.0 - heightAboveSurface * 0.085);
    this.shadowMesh.scale.setScalar(shadowScale);
    this.shadowMesh.material.opacity = Math.max(0.18, 0.8 - heightAboveSurface * 0.08);

    if (this.isRolling) {
      this.rollTimer -= dt;
      if (this.rollTimer <= 0) this.isRolling = false;
    }

    // Power-up visuals & dynamic colored glow light
    const boardActive = this.powerups.hoverboard > 0 && !jetActive;
    this.hoverboardGroup.visible = boardActive;
    this.jetpackGroup.visible = jetActive;
    this.magnetRing.visible = this.powerups.magnet > 0;
    this.superShoeL.visible = this.powerups.sneakers > 0;
    this.superShoeR.visible = this.powerups.sneakers > 0;

    if (jetActive) {
      this.auraLight.color.setHex(0xff6b00);
      this.auraLight.intensity = 2.4;
    } else if (boardActive) {
      this.auraLight.color.setHex(this.boardData.glow);
      this.auraLight.intensity = 1.9;
    } else if (this.powerups.magnet > 0) {
      this.auraLight.color.setHex(0xff007f);
      this.auraLight.intensity = 1.5;
    } else if (this.powerups.sneakers > 0) {
      this.auraLight.color.setHex(0x00ff88);
      this.auraLight.intensity = 1.3;
    } else {
      this.auraLight.intensity = 0;
    }

    if (this.magnetRing.visible) {
      this.magnetRing.rotation.z = time * 4.5;
      const pulse = 1 + Math.sin(time * 8) * 0.12;
      this.magnetRing.scale.set(pulse, pulse, 1);
    }

    if (this.scarf) {
      this.scarf.rotation.x = 0.25 + Math.sin(time * 16) * 0.18;
      this.scarf.rotation.y = Math.cos(time * 12) * 0.15;
    }

    this.bodyGroup.rotation.z = this.tiltZ;

    if (jetActive) {
      this.bodyGroup.position.y = 0;
      this.bodyGroup.scale.set(1, 1, 1);
      this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, -0.58, dt * 10);
      this.leftLeg.rotation.x = -0.3;
      this.rightLeg.rotation.x = -0.5;
      this.leftArm.rotation.x = 0.4;
      this.rightArm.rotation.x = 0.4;
      this.jetFlames.forEach((f, idx) => {
        f.scale.y = 0.8 + Math.sin(time * 38 + idx * 2) * 0.35;
      });
      if (particles) {
        particles.emitTrail(this.root.position.x - 0.18, this.y + 0.55, 0.38, 0xff5500, 1.15, -3.5, 11);
        particles.emitTrail(this.root.position.x + 0.18, this.y + 0.55, 0.38, 0xffbe0b, 1.05, -3.5, 11);
      }
    } else if (this.isRolling) {
      this.bodyGroup.scale.y = THREE.MathUtils.lerp(this.bodyGroup.scale.y, 0.48, dt * 18);
      this.bodyGroup.position.y = THREE.MathUtils.lerp(this.bodyGroup.position.y, 0.12, dt * 18);
      this.bodyGroup.rotation.x -= dt * 15;
    } else if (boardActive) {
      this.bodyGroup.scale.y = THREE.MathUtils.lerp(this.bodyGroup.scale.y, 1, dt * 14);
      const hoverBob = Math.sin(time * 9.5) * 0.08;
      this.hoverboardGroup.position.y = 0.18 + hoverBob;
      this.hoverboardGroup.rotation.z = this.tiltZ * 1.45;
      this.bodyGroup.position.y = 0.25 + hoverBob;
      this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, 0.06, dt * 10);
      this.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.bodyGroup.rotation.y, 0.48, dt * 10);
      this.leftLeg.rotation.x = 0.18;
      this.rightLeg.rotation.x = -0.2;
      this.leftArm.rotation.z = 0.48;
      this.rightArm.rotation.z = -0.48;
      this.leftArm.rotation.x = 0;
      this.rightArm.rotation.x = 0;
      if (particles) {
        particles.emitTrail(this.root.position.x, this.y + 0.16, 1.0, this.boardData.glow, 0.9, 0.15, 10);
      }
    } else {
      this.bodyGroup.scale.y = THREE.MathUtils.lerp(this.bodyGroup.scale.y, 1, dt * 16);
      this.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.bodyGroup.rotation.y, 0, dt * 14);
      this.leftArm.rotation.z = 0;
      this.rightArm.rotation.z = 0;

      if (this.isGrounded) {
        this.runCycle += dt * (speed * 0.52);
        const swing = Math.sin(this.runCycle);
        this.leftLeg.rotation.x = swing * 0.96;
        this.rightLeg.rotation.x = -swing * 0.96;
        this.leftArm.rotation.x = -swing * 0.86;
        this.rightArm.rotation.x = swing * 0.86;
        this.bodyGroup.position.y = Math.abs(Math.cos(this.runCycle)) * 0.12;
        this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, 0.14, dt * 12);
        this.jumpSpin = 0;
      } else {
        if (this.jumpSpin > 0) {
          const step = dt * 11.0;
          this.bodyGroup.rotation.x -= step;
          this.jumpSpin = Math.max(0, this.jumpSpin - step);
        } else {
          this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, -0.08, dt * 8);
        }
        this.leftLeg.rotation.x = 0.55;
        this.rightLeg.rotation.x = -0.45;
        this.leftArm.rotation.x = -0.9;
        this.rightArm.rotation.x = -0.9;
      }
    }

    this.bodyGroup.visible = this.invulnTimer > 0 ? (Math.floor(time * 22) % 2 === 0) : true;
  }
}

window.RailRush.Player = Player;
