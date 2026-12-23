// Rail Rush 3D — Detailed 3D Trains, Smart Setpiece Spawner, Swept Roof Physics & Express Telegraphing
window.RailRush = window.RailRush || {};

class ObstacleManager {
  constructor(scene) {
    this.scene = scene;
    this.cfg = window.RailRush.CONFIG;
    this.tex = window.RailRush.Textures;

    this.obstacles = [];
    this.coins = [];
    this.powerups = [];
    this.nextSpawnZ = -48;
    this.spawnCount = 0;

    this._initSharedAssets();
  }

  _initSharedAssets() {
    this.palettes = ['blue', 'red', 'green', 'yellow', 'purple'];
    this.trainMaterials = {};
    this.palettes.forEach((p) => {
      const sideMat = new THREE.MeshStandardMaterial({ map: this.tex.getTrainSide(p), roughness: 0.34, metalness: 0.36 });
      const frontMat = new THREE.MeshStandardMaterial({ map: this.tex.getTrainFront(p), roughness: 0.3, metalness: 0.38 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45, metalness: 0.45 });
      const bottomMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
      this.trainMaterials[p] = [sideMat, sideMat, roofMat, bottomMat, frontMat, frontMat];
    });

    this.rampMat = new THREE.MeshStandardMaterial({ map: this.tex.getRampTexture(), roughness: 0.45, metalness: 0.25 });
    this.barrierJumpMat = new THREE.MeshStandardMaterial({ map: this.tex.getBarrierStripe('jump'), emissive: 0x00ff88, emissiveIntensity: 0.16, roughness: 0.32, metalness: 0.15 });
    this.barrierRollMat = new THREE.MeshStandardMaterial({ map: this.tex.getBarrierStripe('roll'), emissive: 0xff9f1c, emissiveIntensity: 0.2, roughness: 0.3, metalness: 0.15 });
    this.barrierSolidMat = new THREE.MeshStandardMaterial({ map: this.tex.getBarrierStripe('solid'), emissive: 0xef233c, emissiveIntensity: 0.12, roughness: 0.4, metalness: 0.2 });
    this.jumpGlowMat = new THREE.MeshBasicMaterial({ color: 0x00ff88 });
    this.rollGlowMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
    this.rollFloorMat = new THREE.MeshBasicMaterial({ color: 0xff9f1c, transparent: true, opacity: 0.34, depthWrite: false });
    this.solidBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    this.metalPostMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.28 });
    this.acMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.4 });
    this.headlightMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    this.taillightMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });

    this.coinGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.12, 18);
    this.coinGeo.rotateZ(Math.PI / 2);
    this.coinGeo.rotateY(Math.PI / 2);
    this.coinMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xff9f00,
      emissiveIntensity: 0.38,
      metalness: 0.88,
      roughness: 0.14
    });
  }

  reset() {
    this.obstacles.forEach((o) => this.scene.remove(o.mesh));
    this.coins.forEach((c) => this.scene.remove(c.mesh));
    this.powerups.forEach((p) => this.scene.remove(p.mesh));
    this.obstacles = [];
    this.coins = [];
    this.powerups = [];
    this.nextSpawnZ = -42;
    this.spawnCount = 0;
  }

  _createTrain(lane, z, length, isMoving, hasRamp) {
    const palette = this.palettes[Math.floor(Math.random() * this.palettes.length)];
    const h = this.cfg.TRAIN_HEIGHT;
    const w = this.cfg.TRAIN_WIDTH;
    const group = new THREE.Group();

    // Main sculpted car body
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, length), this.trainMaterials[palette]);
    body.position.y = h / 2 + 0.15;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Beveled roof crown + AC units (purely decorative low profile so player runs smoothly across!)
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.12, length * 0.96), this.acMat);
    roofCap.position.y = h + 0.2;
    group.add(roofCap);

    // Subtle recessed roof vents
    [-length * 0.28, length * 0.28].forEach((rz) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 1.8), this.metalPostMat);
      vent.position.set(0, h + 0.25, rz);
      group.add(vent);
    });

    // Undercarriage bogie + front cowcatcher bumper
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.36, length * 0.92), this.metalPostMat);
    bogie.position.y = 0.18;
    group.add(bogie);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.32, 0.28), this.metalPostMat);
    bumper.position.set(0, 0.34, length / 2 + 0.1);
    group.add(bumper);

    // 3D Headlight lenses (front +Z) & red tail lights (back -Z)
    [-0.78, 0.78].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 12), this.headlightMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(lx, 1.05, length / 2 + 0.04);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), this.taillightMat);
      tl.position.set(lx, 1.05, -length / 2 - 0.03);
      group.add(hl, tl);
    });

    // Volumetric headlight cones for moving express trains
    if (isMoving) {
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfff3b0,
        transparent: true,
        opacity: 0.26,
        depthWrite: false
      });
      [-0.78, 0.78].forEach((bx) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05, 8.0, 12, 1, true), beamMat);
        cone.rotation.x = -Math.PI / 2;
        cone.position.set(bx, 1.05, length / 2 + 4.0);
        group.add(cone);
      });
    }

    // Climbable glowing chevron ramp
    const rampLen = hasRamp ? 6.4 : 0;
    if (hasRamp) {
      const rampSlope = Math.atan2(h + 0.2, rampLen);
      const hyp = Math.hypot(h + 0.2, rampLen);
      const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.22, hyp), this.rampMat);
      rampMesh.position.set(0, (h + 0.2) / 2, length / 2 + rampLen / 2);
      rampMesh.rotation.x = rampSlope;
      rampMesh.receiveShadow = true;
      group.add(rampMesh);
    }

    group.position.set(this.cfg.LANES[lane], 0, z);
    this.scene.add(group);

    this.obstacles.push({
      type: 'train',
      mesh: group,
      lane,
      x: this.cfg.LANES[lane],
      z,
      halfW: w / 2,
      height: h + 0.22,
      halfD: length / 2,
      rampLen,
      speed: isMoving ? 11 : 0,
      hornPlayed: false,
      nearMissed: false
    });
  }

  _createBarrier(lane, z, variant) {
    const group = new THREE.Group();
    const w = 2.68;

    if (variant === 'low') {
      // LOW NEON GREEN HURDLE — unmistakably low to the ground with ▲ JUMP ▲ signage
      const plank = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, 0.26), this.barrierJumpMat);
      plank.position.y = 0.56;
      plank.castShadow = true;
      const topStrip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.08, 0.3), this.jumpGlowMat);
      topStrip.position.y = 0.95;
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.96, 0.22), this.metalPostMat);
      postL.position.set(-1.18, 0.48, 0);
      const postR = postL.clone();
      postR.position.x = 1.18;
      group.add(plank, topStrip, postL, postR);
    } else if (variant === 'high') {
      // TALL AMBER/MAGENTA OVERHEAD ARCHWAY — huge open glowing gap below + ▼ SLIDE ▼ sign!
      const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 1.05, 0.34), this.barrierRollMat);
      beam.position.y = 1.92;
      beam.castShadow = true;
      const underGlow = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.36), this.rollGlowMat);
      underGlow.position.y = 1.37;
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.55, 0.26), this.metalPostMat);
      postL.position.set(-1.28, 1.27, 0);
      const postR = postL.clone();
      postR.position.x = 1.28;
      // Glowing slide floor mat under the open gap so players immediately see the tunnel!
      const floorMat = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, 2.8), this.rollFloorMat);
      floorMat.rotation.x = -Math.PI / 2;
      floorMat.position.y = 0.05;
      group.add(beam, underGlow, postL, postR, floorMat);
    } else {
      // SOLID CRIMSON BLOCKED WALL — full ground-to-top wall with red warning beacons
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, 0.3), this.barrierSolidMat);
      p1.position.y = 0.6;
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, 0.3), this.barrierSolidMat);
      p2.position.y = 1.65;
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.32, 0.26), this.metalPostMat);
      postL.position.set(-1.24, 1.16, 0);
      const postR = postL.clone();
      postR.position.x = 1.24;
      const beaconL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), this.solidBeaconMat);
      beaconL.position.set(-1.24, 2.4, 0);
      const beaconR = beaconL.clone();
      beaconR.position.x = 1.24;
      group.add(p1, p2, postL, postR, beaconL, beaconR);
    }

    group.position.set(this.cfg.LANES[lane], 0, z);
    this.scene.add(group);

    this.obstacles.push({
      type: 'barrier_' + variant,
      mesh: group,
      lane,
      x: this.cfg.LANES[lane],
      z,
      halfW: w / 2,
      minY: variant === 'high' ? 1.32 : 0,
      height: variant === 'low' ? 0.98 : 2.38,
      halfD: 0.34,
      rampLen: 0,
      speed: 0,
      nearMissed: false
    });
  }

  _spawnCoin(x, y, z) {
    const mesh = new THREE.Mesh(this.coinGeo, this.coinMat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.coins.push({ mesh, baseY: y, phase: z * 0.25 });
  }

  spawnCoinLine(lane, startZ, count, y = 1.0, spacing = 2.6, arc = false) {
    const x = this.cfg.LANES[lane];
    for (let i = 0; i < count; i++) {
      let cy = y;
      if (arc) {
        const t = i / Math.max(1, count - 1);
        cy = y + Math.sin(t * Math.PI) * 2.15;
      }
      this._spawnCoin(x, cy, startZ - i * spacing);
    }
  }

  spawnJetpackCoins(startZ) {
    let lane = Math.floor(Math.random() * 3);
    for (let i = 0; i < 38; i++) {
      if (i % 9 === 0) lane = Math.floor(Math.random() * 3);
      this._spawnCoin(this.cfg.LANES[lane], 7.5, startZ - i * 3.0);
    }
  }

  _spawnPowerup(lane, z, y = 1.25) {
    const types = ['jetpack', 'magnet', 'sneakers', 'multiplier', 'mystery'];
    const type = types[Math.floor(Math.random() * types.length)];
    const colors = {
      jetpack: 0xff5500,
      magnet: 0xff007f,
      sneakers: 0x00ff88,
      multiplier: 0x3a86ff,
      mystery: 0x9b5de5
    };
    const col = colors[type];

    const group = new THREE.Group();
    const coreMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.5
    });

    const core = new THREE.Mesh(
      type === 'mystery' ? new THREE.BoxGeometry(0.95, 0.95, 0.95) : new THREE.OctahedronGeometry(0.64, 0),
      coreMat
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.06, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
    );
    group.add(core, ring);
    group.position.set(this.cfg.LANES[lane], y, z);
    this.scene.add(group);

    this.powerups.push({ type, mesh: group, ring, baseY: y });
  }

  // Returns boolean array [lane0, lane1, lane2] for Express trains approaching soon!
  getIncomingExpressLanes() {
    const warnings = [false, false, false];
    for (let i = 0; i < this.obstacles.length; i++) {
      const o = this.obstacles[i];
      if (o.speed > 0 && o.z < -12 && o.z > -95) {
        warnings[o.lane] = true;
      }
    }
    return warnings;
  }

  // --- 9 Handcrafted, Guaranteed-Fair Subway Surfers Setpieces ---
  _spawnWave(z, speed) {
    this.spawnCount++;
    const difficulty = Math.min(1, (speed - this.cfg.BASE_SPEED) / (this.cfg.MAX_SPEED - this.cfg.BASE_SPEED));
    const pattern = Math.floor(Math.random() * 9);

    const lanes = [0, 1, 2];
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    let waveDepth = 28;
    let powerupSpot = { lane: lanes[2], z: z - 12, y: 1.25 };

    if (pattern === 0) {
      // Classic Ramp + Stationary Train + Coin Dash
      this._createTrain(lanes[0], z - 8, 14, false, true);
      this.spawnCoinLine(lanes[0], z - 1, 6, this.cfg.TRAIN_HEIGHT + 1.2, 2.5, false);
      this._createTrain(lanes[1], z - 12, 14, false, false);
      this.spawnCoinLine(lanes[2], z, 7, 1.0, 2.5, false);
      waveDepth = 30;
    } else if (pattern === 1) {
      // Oncoming Express + Jump/Roll adjacent lane
      this._createTrain(lanes[0], z - 26, 16, this.spawnCount > 4, false);
      this._createBarrier(lanes[1], z - 4, Math.random() > 0.5 ? 'low' : 'high');
      this.spawnCoinLine(lanes[1], z + 2, 5, 1.0, 2.4, true);
      this.spawnCoinLine(lanes[2], z - 2, 6, 1.0, 2.5, false);
      waveDepth = 38;
    } else if (pattern === 2) {
      // Triple-Lane Rhythmic Barrier Gate (every lane passable via jump or roll!)
      this._createBarrier(0, z, 'low');
      this._createBarrier(1, z, 'high');
      this._createBarrier(2, z, 'low');
      this.spawnCoinLine(0, z + 5, 5, 1.0, 2.4, true);
      this.spawnCoinLine(1, z + 4, 5, 0.72, 2.4, false);
      waveDepth = 24;
    } else if (pattern === 3) {
      // Double-Train Canyon + Rooftop Coins
      this._createTrain(lanes[0], z - 10, 18, false, false);
      this._createTrain(lanes[1], z - 10, 18, false, true);
      this.spawnCoinLine(lanes[1], z - 2, 7, this.cfg.TRAIN_HEIGHT + 1.2, 2.4, false);
      this._createBarrier(lanes[2], z - 12, 'low');
      this.spawnCoinLine(lanes[2], z - 6, 5, 1.0, 2.4, true);
      waveDepth = 34;
    } else if (pattern === 4) {
      // S-Curve Barrier Slalom
      this._createBarrier(lanes[0], z, 'tall');
      this._createBarrier(lanes[1], z - 9, 'high');
      this._createBarrier(lanes[2], z - 18, 'low');
      this.spawnCoinLine(lanes[1], z + 2, 6, 0.85, 2.6, false);
      waveDepth = 30;
    } else if (pattern === 5) {
      // Rooftop Parkour Chain (jump roof-to-roof with rooftop power-up!)
      this._createTrain(lanes[0], z - 8, 12, false, true);
      this._createTrain(lanes[0], z - 25, 12, false, false);
      this.spawnCoinLine(lanes[0], z - 2, 11, this.cfg.TRAIN_HEIGHT + 1.2, 2.6, false);
      this._createBarrier(lanes[1], z - 12, 'tall');
      this.spawnCoinLine(lanes[2], z - 4, 6, 1.0, 2.6, false);
      powerupSpot = { lane: lanes[0], z: z - 24, y: this.cfg.TRAIN_HEIGHT + 1.35 };
      waveDepth = 40;
    } else if (pattern === 6) {
      // Twin Express Flank (center lane guaranteed open!)
      this._createTrain(0, z - 16, 15, difficulty > 0.2, false);
      this._createTrain(2, z - 24, 15, false, false);
      this._createBarrier(1, z - 6, 'high');
      this.spawnCoinLine(1, z, 8, 0.8, 2.5, false);
      powerupSpot = { lane: 1, z: z - 16, y: 1.25 };
      waveDepth = 36;
    } else if (pattern === 7) {
      // Rhythmic Underpass Sprint (Jump -> Roll -> Jump in center!)
      this._createBarrier(1, z, 'low');
      this._createBarrier(1, z - 11, 'high');
      this._createBarrier(1, z - 22, 'low');
      this.spawnCoinLine(1, z + 4, 5, 1.0, 2.2, true);
      this._createTrain(0, z - 12, 16, false, true);
      this.spawnCoinLine(0, z - 5, 6, this.cfg.TRAIN_HEIGHT + 1.2, 2.4, false);
      this._createBarrier(2, z - 14, 'tall');
      waveDepth = 34;
    } else {
      // Dual-Ramp Choice (2 climbable trains + 1 express lane)
      this._createTrain(0, z - 10, 14, false, true);
      this._createTrain(2, z - 10, 14, false, true);
      this._createTrain(1, z - 26, 15, difficulty > 0.3, false);
      this.spawnCoinLine(0, z - 3, 6, this.cfg.TRAIN_HEIGHT + 1.2, 2.5, false);
      this.spawnCoinLine(2, z - 3, 6, this.cfg.TRAIN_HEIGHT + 1.2, 2.5, false);
      waveDepth = 36;
    }

    if (this.spawnCount % 5 === 0) {
      this._spawnPowerup(powerupSpot.lane, powerupSpot.z, powerupSpot.y);
    }

    return (waveDepth + 6.5) - difficulty * 3.5;
  }

  clearAhead(zMin = -50, zMax = 12, particles) {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      if (o.z > zMin && o.z < zMax) {
        if (particles) particles.emitBurst(o.x, 1.5, o.z, 0x00f5d4, 10, 11, 0.5, 10, 1.15);
        this.scene.remove(o.mesh);
        this.obstacles.splice(i, 1);
      }
    }
  }

  update(dt, speed, player, audio, particles, callbacks, time) {
    this.nextSpawnZ += speed * dt;
    while (this.nextSpawnZ > -178) {
      const depth = this._spawnWave(this.nextSpawnZ, speed);
      this.nextSpawnZ -= depth;
    }

    const pCol = player.getCollider();
    let supportGroundY = 0;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.z += (speed + o.speed) * dt;
      o.mesh.position.z = o.z;

      if (o.speed > 0 && !o.hornPlayed && o.z > -66 && o.z < -26) {
        o.hornPlayed = true;
        if (audio) audio.playTrainHorn();
      }

      if (o.z > 24) {
        this.scene.remove(o.mesh);
        this.obstacles.splice(i, 1);
        continue;
      }

      if (player.powerups.jetpack > 0) continue;

      const zFront = o.z + o.halfD;
      const zBack = o.z - o.halfD;
      const zRampFront = zFront + o.rampLen;
      const lateralOverlap = Math.abs(pCol.x - o.x) < (o.halfW + pCol.halfW - 0.12);

      // 1. Train Ramp climb check
      if (o.rampLen > 0 && lateralOverlap && pCol.z <= zRampFront && pCol.z >= zFront) {
        const rampProgress = THREE.MathUtils.clamp((zRampFront - pCol.z) / o.rampLen, 0, 1);
        const rampY = rampProgress * o.height;
        if (pCol.y >= rampY - 0.85 || pCol.prevY >= rampY - 0.85) {
          supportGroundY = Math.max(supportGroundY, rampY);
        }
        continue;
      }

      // 2. Main obstacle body overlap
      const zOverlap = pCol.z - pCol.halfD < zFront && pCol.z + pCol.halfD > zBack;
      if (zOverlap && lateralOverlap) {
        if (o.type === 'train') {
          // Continuous swept roof landing check (prevents fast-fall tunneling!)
          const onOrLandingOnRoof = (pCol.y >= o.height - 0.65 || pCol.prevY >= o.height - 0.45) && player.vy <= 5;
          if (onOrLandingOnRoof) {
            supportGroundY = Math.max(supportGroundY, o.height);
          } else if (player.invulnTimer <= 0) {
            const hittingFront = pCol.z > zFront - 1.15;
            if (!hittingFront && Math.abs(pCol.x - o.x) > o.halfW - 0.28) {
              callbacks.onStumble(o);
            } else {
              callbacks.onCrash(o);
            }
          }
        } else {
          const pTop = pCol.y + pCol.height;
          const pBottom = pCol.y;
          const hitY = pBottom < o.height - 0.15 && pTop > (o.minY || 0) + 0.12;
          if (hitY && player.invulnTimer <= 0) {
            callbacks.onCrash(o);
          }
        }
      } else if (!o.nearMissed && zOverlap && !lateralOverlap) {
        const distX = Math.abs(pCol.x - o.x) - (o.halfW + pCol.halfW);
        if (distX > 0 && distX < 1.38 && pCol.y < o.height) {
          o.nearMissed = true;
          callbacks.onNearMiss();
        }
      }
    }

    player.groundY = supportGroundY;

    // Update coins
    const magnetOn = player.powerups.magnet > 0;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.mesh.position.z += speed * dt;
      c.mesh.rotation.y = time * 4.8 + c.phase;

      if (magnetOn && c.mesh.position.z > -24 && c.mesh.position.z < 5) {
        c.mesh.position.x = THREE.MathUtils.lerp(c.mesh.position.x, pCol.x, Math.min(1, dt * 14));
        c.mesh.position.y = THREE.MathUtils.lerp(c.mesh.position.y, pCol.y + 1.0, Math.min(1, dt * 14));
        c.mesh.position.z = THREE.MathUtils.lerp(c.mesh.position.z, 0, Math.min(1, dt * 11));
      } else {
        c.mesh.position.y = c.baseY + Math.sin(time * 4 + c.phase) * 0.12;
      }

      const dx = c.mesh.position.x - pCol.x;
      const dy = c.mesh.position.y - (pCol.y + 0.95);
      const dz = c.mesh.position.z - pCol.z;
      if (dx * dx + dy * dy + dz * dz < 1.5) {
        callbacks.onCoin(c.mesh.position.x, c.mesh.position.y, c.mesh.position.z);
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
        continue;
      }

      if (c.mesh.position.z > 14) {
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }

    // Update power-ups
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.mesh.position.z += speed * dt;
      p.mesh.rotation.y = time * 3.2;
      p.ring.rotation.x = time * 4.5;
      p.mesh.position.y = p.baseY + Math.sin(time * 5) * 0.2;

      const dx = p.mesh.position.x - pCol.x;
      const dy = p.mesh.position.y - (pCol.y + 1.0);
      const dz = p.mesh.position.z - pCol.z;
      if (dx * dx + dy * dy + dz * dz < 2.15) {
        callbacks.onPowerup(p.type, p.mesh.position.x, p.mesh.position.y, p.mesh.position.z);
        this.scene.remove(p.mesh);
        this.powerups.splice(i, 1);
        continue;
      }

      if (p.mesh.position.z > 14) {
        this.scene.remove(p.mesh);
        this.powerups.splice(i, 1);
      }
    }
  }
}

window.RailRush.ObstacleManager = ObstacleManager;
