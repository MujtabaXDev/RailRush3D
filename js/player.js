// Rail Rush 3D — Enhanced Articulated 3D Runner, Drop Shadow, Coyote Time & Dynamic Glow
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

    // Active power-ups (seconds)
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
    const geo = new THREE.PlaneGeometry(1.55, 1.55);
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
    this.auraLight = new THREE.PointLight(0x00f5d4, 0, 10, 2);
    this.auraLight.position.set(0, 1.1, 0);
    this.root.add(this.auraLight);
  }

  _buildCharacter() {
    while (this.bodyGroup.children.length > 0) {
      this.bodyGroup.remove(this.bodyGroup.children[0]);
    }

    const c = this.charData;
    const matHoodie = new THREE.MeshStandardMaterial({ color: c.hoodie, roughness: 0.5, metalness: 0.12 });
    const matPants = new THREE.MeshStandardMaterial({ color: c.pants, roughness: 0.68, metalness: 0.06 });
    const matCap = new THREE.MeshStandardMaterial({ color: c.cap, roughness: 0.4, metalness: 0.12 });
    const matShoe = new THREE.MeshStandardMaterial({ color: c.shoes, roughness: 0.35, metalness: 0.18 });
    const matSkin = new THREE.MeshStandardMaterial({ color: c.skin, roughness: 0.58 });
    const matAccent = new THREE.MeshStandardMaterial({
      color: c.accent,
      emissive: c.accent,
      emissiveIntensity: 0.45,
      roughness: 0.25
    });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const matDark = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.25 });

    // Torso (hoodie)
    this.torso = new THREE.Group();
    this.torso.position.y = 1.02;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.66, 0.34), matHoodie);
    chest.castShadow = true;
    this.torso.add(chest);

    // Neon chest trim
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.1, 0.36), matAccent);
    stripe.position.y = -0.14;
    this.torso.add(stripe);

    // Animated flowing street scarf / hood ribbon
    this.scarf = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.48), matCap);
    this.scarf.position.set(0.12, 0.28, 0.26);
    this.torso.add(this.scarf);

    // Urban backpack with neon light bar
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.22), matDark);
    pack.position.set(0, 0.04, 0.24);
    pack.castShadow = true;
    this.torso.add(pack);
    const packStrip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.24), matAccent);
    packStrip.position.set(0, 0.14, 0.25);
    this.torso.add(packStrip);

    // Head + backwards baseball cap + headphones
    this.head = new THREE.Group();
    this.head.position.y = 0.54;
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), matSkin);
    headMesh.castShadow = true;
    this.head.add(headMesh);

    const capCrown = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.45), matCap);
    capCrown.position.y = 0.16;
    capCrown.castShadow = true;
    this.head.add(capCrown);

    const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.26), matCap);
    capBrim.position.set(0, 0.1, 0.28);
    this.head.add(capBrim);

    // Stylish neon visor shades (front of face)
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.06), matAccent);
    visor.position.set(0, 0.03, -0.21);
    this.head.add(visor);

    // Headphones
    const phoneL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 12), matAccent);
    phoneL.rotation.z = Math.PI / 2;
    phoneL.position.set(-0.24, 0.02, 0);
    const phoneR = phoneL.clone();
    phoneR.position.x = 0.24;
    this.head.add(phoneL, phoneR);

    this.torso.add(this.head);

    // Arms
    const armGeo = new THREE.BoxGeometry(0.18, 0.56, 0.18);
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.39, 0.24, 0);
    const lArmMesh = new THREE.Mesh(armGeo, matHoodie);
    lArmMesh.position.y = -0.24;
    lArmMesh.castShadow = true;
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), matSkin);
    lHand.position.y = -0.54;
    this.leftArm.add(lArmMesh, lHand);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.39, 0.24, 0);
    const rArmMesh = new THREE.Mesh(armGeo, matHoodie);
    rArmMesh.position.y = -0.24;
    rArmMesh.castShadow = true;
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), matSkin);
    rHand.position.y = -0.54;
    this.rightArm.add(rArmMesh, rHand);

    this.torso.add(this.leftArm, this.rightArm);
    this.bodyGroup.add(this.torso);

    // Legs & sneakers
    const legGeo = new THREE.BoxGeometry(0.22, 0.58, 0.22);
    const shoeGeo = new THREE.BoxGeometry(0.26, 0.17, 0.44);
    const soleGeo = new THREE.BoxGeometry(0.28, 0.06, 0.46);

    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.16, 0.68, 0);
    const lLegMesh = new THREE.Mesh(legGeo, matPants);
    lLegMesh.position.y = -0.28;
    lLegMesh.castShadow = true;
    this.leftShoe = new THREE.Mesh(shoeGeo, matShoe);
    this.leftShoe.position.set(0, -0.6, -0.06);
    this.leftShoe.castShadow = true;
    const lSole = new THREE.Mesh(soleGeo, matWhite);
    lSole.position.set(0, -0.68, -0.06);
    this.leftLeg.add(lLegMesh, this.leftShoe, lSole);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.16, 0.68, 0);
    const rLegMesh = new THREE.Mesh(legGeo, matPants);
    rLegMesh.position.y = -0.28;
    rLegMesh.castShadow = true;
    this.rightShoe = new THREE.Mesh(shoeGeo, matShoe);
    this.rightShoe.position.set(0, -0.6, -0.06);
    this.rightShoe.castShadow = true;
    const rSole = new THREE.Mesh(soleGeo, matWhite);
    rSole.position.set(0, -0.68, -0.06);
    this.rightLeg.add(rLegMesh, this.rightShoe, rSole);

    this.bodyGroup.add(this.leftLeg, this.rightLeg);

    // Super Sneakers glowing springs
    const springMat = new THREE.MeshStandardMaterial({
      color: 0x00ff88,
      emissive: 0x00ff88,
      emissiveIntensity: 0.85
    });
    this.superShoeL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.5), springMat);
    this.superShoeL.position.set(0, -0.71, -0.06);
    this.superShoeL.visible = false;
    this.leftLeg.add(this.superShoeL);

    this.superShoeR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.5), springMat);
    this.superShoeR.position.set(0, -0.71, -0.06);
    this.superShoeR.visible = false;
    this.rightLeg.add(this.superShoeR);
  }

  _buildHoverboard() {
    if (this.hoverboardGroup) this.root.remove(this.hoverboardGroup);
    const b = this.boardData;
    this.hoverboardGroup = new THREE.Group();

    const deckMat = new THREE.MeshStandardMaterial({
      color: b.primary,
      roughness: 0.2,
      metalness: 0.65
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: b.secondary,
      emissive: b.glow,
      emissiveIntensity: 0.85,
      roughness: 0.18
    });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 2.0), deckMat);
    deck.castShadow = true;
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.1, 14), deckMat);
    nose.position.z = -0.98;
    const tail = nose.clone();
    tail.position.z = 0.98;

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 1.9), trimMat);
    rail.position.y = -0.03;

    // Swept futuristic side fins
    const finGeo = new THREE.BoxGeometry(0.24, 0.04, 0.65);
    const finL = new THREE.Mesh(finGeo, trimMat);
    finL.position.set(-0.46, 0, 0.35);
    finL.rotation.y = 0.2;
    const finR = new THREE.Mesh(finGeo, trimMat);
    finR.position.set(0.46, 0, 0.35);
    finR.rotation.y = -0.2;

    const pad1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 14), trimMat);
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
    const metal = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.82, roughness: 0.18 });
    const red = new THREE.MeshStandardMaterial({ color: 0xff3b30, metalness: 0.35, roughness: 0.3 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9f1c });

    this.jetFlames = [];
    [-0.18, 0.18].forEach((x) => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.6, 14), metal);
      tank.position.set(x, 0.04, 0.34);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8), red);
      cap.position.set(x, 0.34, 0.34);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 10), flameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(x, -0.44, 0.34);
      this.jetFlames.push(flame);
      this.jetpackGroup.add(tank, cap, flame);
    });

    this.jetpackGroup.visible = false;
    this.torso.add(this.jetpackGroup);
  }

  _buildMagnetAura() {
    if (this.magnetRing) this.root.remove(this.magnetRing);
    const ringGeo = new THREE.TorusGeometry(0.98, 0.048, 8, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff007f,
      transparent: true,
      opacity: 0.78
    });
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
      halfW: 0.37,
      height,
      halfD: 0.37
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

    // Power-up timers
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

    // Vertical physics + Coyote time
    const jetActive = this.powerups.jetpack > 0;
    if (jetActive) {
      const targetJetY = 7.5 + Math.sin(time * 5.2) * 0.24;
      this.y = THREE.MathUtils.lerp(this.y, targetJetY, Math.min(1, dt * 6));
      this.vy = 0;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.isRolling = false;
    } else {
      this.vy -= this.cfg.GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= this.groundY) {
        const impactVel = -this.vy;
        this.y = this.groundY;
        this.vy = 0;
        this.isGrounded = true;
        this.coyoteTimer = 0.12;
        if (!this.wasGrounded && impactVel > 6 && onLand) {
          onLand(this.root.position.x, this.y, 0);
        }
      } else {
        this.isGrounded = false;
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
    }
    this.root.position.y = this.y;

    // Grounded drop-shadow blob directly under player on active surface
    const heightAboveSurface = Math.max(0, this.y - this.groundY);
    this.shadowMesh.position.set(this.root.position.x, this.groundY + 0.04, 0);
    const shadowScale = Math.max(0.32, 1.0 - heightAboveSurface * 0.085);
    this.shadowMesh.scale.setScalar(shadowScale);
    this.shadowMesh.material.opacity = Math.max(0.18, 0.78 - heightAboveSurface * 0.08);

    // Roll timer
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
      this.auraLight.intensity = 2.2;
    } else if (boardActive) {
      this.auraLight.color.setHex(this.boardData.glow);
      this.auraLight.intensity = 1.8;
    } else if (this.powerups.magnet > 0) {
      this.auraLight.color.setHex(0xff007f);
      this.auraLight.intensity = 1.4;
    } else if (this.powerups.sneakers > 0) {
      this.auraLight.color.setHex(0x00ff88);
      this.auraLight.intensity = 1.2;
    } else {
      this.auraLight.intensity = 0;
    }

    if (this.magnetRing.visible) {
      this.magnetRing.rotation.z = time * 4.5;
      const pulse = 1 + Math.sin(time * 8) * 0.12;
      this.magnetRing.scale.set(pulse, pulse, 1);
    }

    // Animated scarf flutter
    if (this.scarf) {
      this.scarf.rotation.x = 0.25 + Math.sin(time * 16) * 0.18;
      this.scarf.rotation.y = Math.cos(time * 12) * 0.15;
    }

    // Character poses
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
      this.bodyGroup.scale.y = THREE.MathUtils.lerp(this.bodyGroup.scale.y, 0.52, dt * 18);
      this.bodyGroup.position.y = THREE.MathUtils.lerp(this.bodyGroup.position.y, 0.12, dt * 18);
      this.bodyGroup.rotation.x -= dt * 16;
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
        this.runCycle += dt * (speed * 0.48);
        const swing = Math.sin(this.runCycle);
        this.leftLeg.rotation.x = swing * 0.96;
        this.rightLeg.rotation.x = -swing * 0.96;
        this.leftArm.rotation.x = -swing * 0.86;
        this.rightArm.rotation.x = swing * 0.86;
        this.bodyGroup.position.y = Math.abs(Math.cos(this.runCycle)) * 0.12;
        this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, 0.15, dt * 12);
        this.jumpSpin = 0;
      } else {
        if (this.jumpSpin > 0) {
          const step = dt * 11.0;
          this.bodyGroup.rotation.x -= step;
          this.jumpSpin = Math.max(0, this.jumpSpin - step);
        } else {
          this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, -0.1, dt * 8);
        }
        this.leftLeg.rotation.x = 0.55;
        this.rightLeg.rotation.x = -0.45;
        this.leftArm.rotation.x = -0.9;
        this.rightArm.rotation.x = -0.9;
      }
    }

    // Invulnerability flicker
    this.bodyGroup.visible = this.invulnTimer > 0 ? (Math.floor(time * 22) % 2 === 0) : true;
  }
}

window.RailRush.Player = Player;
