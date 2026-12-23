// Rail Rush 3D — Atmospheric Sky Dome, 3D Steel Rails, Overpass Bridges, Neon City & Inspector
window.RailRush = window.RailRush || {};

class WorldEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.cfg = window.RailRush.CONFIG;
    this.tex = window.RailRush.Textures;
    this.segments = [];
    this.clouds = [];
    this.lampConeMats = [];
    this.timeOfDay = 0;

    this._setupLightingAndSky();
    this._buildTrackSegments();
    this._buildAtmosphericMotes();
    this._buildInspector();
  }

  _setupLightingAndSky() {
    this.scene.fog = new THREE.FogExp2(0x8be0f7, 0.0072);

    this.hemiLight = new THREE.HemisphereLight(0xdff6ff, 0x4b4237, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.45);
    this.sunLight.position.set(24, 38, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 135;
    const d = 30;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x00e5ff, 0.5);
    this.rimLight.position.set(-20, 14, -28);
    this.scene.add(this.rimLight);

    // Custom Atmospheric Gradient Sky Dome Shader
    this.skyUniforms = {
      topColor: { value: new THREE.Color(0x1d70d1) },
      horizonColor: { value: new THREE.Color(0x9be7ff) },
      bottomColor: { value: new THREE.Color(0x334155) }
    };
    const skyGeo = new THREE.SphereGeometry(225, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.58))
            : mix(horizonColor, bottomColor, clamp(-h * 3.0, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Twinkling night starfield (fades in during Neon Night)
    const starPositions = [];
    for (let i = 0; i < 240; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 200;
      starPositions.push(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) + 8,
        r * Math.sin(phi) * Math.sin(theta)
      );
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, transparent: true, opacity: 0, fog: false });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.stars);

    // Glowing Sun/Moon + soft halo
    const sunGroup = new THREE.Group();
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(7.2, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })
    );
    const haloMesh = new THREE.Mesh(
      new THREE.SphereGeometry(12.5, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xffe699, transparent: true, opacity: 0.22, fog: false })
    );
    sunGroup.add(sunMesh, haloMesh);
    sunGroup.position.set(34, 48, -165);
    this.sunOrb = sunMesh;
    this.sunHalo = haloMesh;
    this.scene.add(sunGroup);

    // Stylized low-poly clouds drifting overhead
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, fog: true });
    for (let i = 0; i < 10; i++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 + (p === 1 ? 1.4 : 0), 0), cloudMat);
        puff.position.set((p - 1) * 3.4, p === 1 ? 0.8 : 0, 0);
        puff.scale.set(1.4, 0.72, 1.0);
        cg.add(puff);
      }
      cg.position.set((Math.random() - 0.5) * 140, 32 + Math.random() * 20, -40 - Math.random() * 140);
      this.scene.add(cg);
      this.clouds.push({ mesh: cg, drift: 0.8 + Math.random() * 1.4 });
    }

    // Distant metropolitan skyline silhouette
    this.skylineGroup = new THREE.Group();
    const silMat = new THREE.MeshBasicMaterial({ color: 0x24344d, fog: true });
    for (let i = -9; i <= 9; i++) {
      const h = 26 + ((Math.abs(i * 19) % 6) * 9);
      const w = 10 + (Math.abs(i * 7) % 6);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 8), silMat);
      mesh.position.set(i * 13.5, h / 2 - 2, -172 - (Math.abs(i) % 3) * 10);
      this.skylineGroup.add(mesh);
    }
    this.scene.add(this.skylineGroup);
  }

  _buildTrackSegments() {
    const segLen = this.cfg.SEGMENT_LENGTH;
    const trackTex = this.tex.getTrackBed();
    const trackBump = this.tex.getTrackBump();

    const trackMat = new THREE.MeshStandardMaterial({
      map: trackTex,
      bumpMap: trackBump,
      bumpScale: 0.12,
      roughness: 0.88,
      metalness: 0.08
    });

    // Gleaming 3D steel rails!
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      metalness: 0.88,
      roughness: 0.18
    });

    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x8d99ae, roughness: 0.82 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.68, roughness: 0.32 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
    const lampConeMat = new THREE.MeshBasicMaterial({
      color: 0xffeb99,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.lampConeMats.push(lampConeMat);
    const laneStudMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });
    const waterTankMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.85 });
    const acUnitMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.4, roughness: 0.5 });

    for (let i = 0; i < this.cfg.NUM_SEGMENTS; i++) {
      const seg = new THREE.Group();
      seg.position.z = 20 - i * segLen;

      // Track bed
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(11.4, segLen), trackMat);
      bed.rotation.x = -Math.PI / 2;
      bed.receiveShadow = true;
      seg.add(bed);

      // Real 3D metallic rails for all 3 lanes (6 extruded rails)
      const railGeo = new THREE.BoxGeometry(0.11, 0.11, segLen);
      this.cfg.LANES.forEach((lx) => {
        [-0.78, 0.78].forEach((offset) => {
          const rail = new THREE.Mesh(railGeo, railMat);
          rail.position.set(lx + offset, 0.055, 0);
          rail.receiveShadow = true;
          seg.add(rail);
        });
      });

      // Subtle glowing cyan lane-divider guide studs (super clean lane readability on mobile & desktop)
      const studGeo = new THREE.BoxGeometry(0.08, 0.03, 1.35);
      [-1.5, 1.5].forEach((divX) => {
        for (let sz = -segLen * 0.4; sz <= segLen * 0.4; sz += 10) {
          const stud = new THREE.Mesh(studGeo, laneStudMat);
          stud.position.set(divX, 0.02, sz);
          seg.add(stud);
        }
      });

      // Raised embankments, concrete walls & glowing streetlamps
      [-8.5, 8.5].forEach((sx) => {
        const side = sx > 0 ? 1 : -1;
        const curb = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, segLen), sidewalkMat);
        curb.position.set(sx, 0.25, 0);
        curb.receiveShadow = true;
        seg.add(curb);

        const barrier = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, segLen), wallMat);
        barrier.position.set(side * 5.9, 0.65, 0);
        barrier.receiveShadow = true;
        seg.add(barrier);

        // Sleek urban streetlamp with soft volumetric light cone
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 8), steelMat);
        pole.position.set(side * 6.3, 3.3, segLen * 0.25);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.12), steelMat);
        arm.position.set(side * 5.65, 6.3, segLen * 0.25);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lampGlowMat);
        bulb.position.set(side * 5.05, 6.18, segLen * 0.25);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(2.1, 5.8, 12, 1, true), lampConeMat);
        cone.position.set(side * 5.05, 3.25, segLen * 0.25);
        seg.add(pole, arm, bulb, cone);
      });

      // Overhead catenary gantry raised high (9.4m) so it never clutters roll-under gates
      const gantry = new THREE.Group();
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 9.6, 0.28), steelMat);
      postL.position.set(-6.0, 4.8, 0);
      postL.castShadow = true;
      const postR = postL.clone();
      postR.position.x = 6.0;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.28, 0.28), steelMat);
      beam.position.set(0, 9.4, 0);
      gantry.add(postL, postR, beam);

      // Signal lamps & longitudinal catenary cables
      this.cfg.LANES.forEach((lx) => {
        const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.2), lampGlowMat);
        lightBox.position.set(lx, 9.15, 0.16);
        gantry.add(lightBox);

        const wire = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, segLen), wireMat);
        wire.position.set(lx, 9.28, 0);
        seg.add(wire);
      });
      seg.add(gantry);

      // Periodic dramatic City Overpass Bridge (every 4th segment!)
      if (i % 4 === 2) {
        const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(28, 1.5, 7.5), wallMat);
        bridgeDeck.position.set(0, 10.6, -segLen * 0.25);
        bridgeDeck.castShadow = true;
        seg.add(bridgeDeck);

        // Glowing cyan LED strips underneath the overpass
        const ledStrip = new THREE.Mesh(
          new THREE.BoxGeometry(12.5, 0.14, 0.4),
          new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
        );
        ledStrip.position.set(0, 9.8, -segLen * 0.25);
        seg.add(ledStrip);
      }

      // Detailed flanking urban buildings + rooftop props + real neon signage
      [-1, 1].forEach((side) => {
        for (let b = 0; b < 2; b++) {
          const styleIdx = (i * 3 + b + (side > 0 ? 2 : 0)) % 5;
          const bHeight = 15 + ((i * 7 + b * 11 + (side > 0 ? 5 : 0)) % 15);
          const bWidth = 10;
          const bDepth = segLen * 0.47;

          const facadeTex = this.tex.getBuildingFacade(styleIdx);
          const bMat = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.7 });
          const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });

          const bldg = new THREE.Mesh(
            new THREE.BoxGeometry(bWidth, bHeight, bDepth),
            [bMat, bMat, roofMat, roofMat, bMat, bMat]
          );
          const bz = b === 0 ? -segLen * 0.25 : segLen * 0.25;
          bldg.position.set(side * 13.8, bHeight / 2, bz);
          bldg.receiveShadow = true;
          seg.add(bldg);

          // Rooftop water tower or AC penthouse + tall building aviation beacon
          if ((i + b) % 2 === 0) {
            const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 10), waterTankMat);
            tank.position.set(side * 12.2, bHeight + 1.4, bz);
            seg.add(tank);
          } else {
            const ac = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 2.8), acUnitMat);
            ac.position.set(side * 12.5, bHeight + 0.6, bz);
            seg.add(ac);
          }
          if (bHeight >= 22) {
            const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 3.2, 6), steelMat);
            spire.position.set(side * 11.4, bHeight + 1.6, bz);
            const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), beaconMat);
            beacon.position.set(side * 11.4, bHeight + 3.25, bz);
            seg.add(spire, beacon);
          }

          // Glowing Neon Billboard with real text!
          if ((i + b) % 2 === 0) {
            const neonTex = this.tex.getNeonBillboard(i + b + (side > 0 ? 2 : 0));
            const signMat = new THREE.MeshBasicMaterial({ map: neonTex });
            const sign = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.1, 6.4), signMat);
            sign.position.set(side * 8.65, 6.6 + (b % 2) * 2.4, bz);
            seg.add(sign);
          }
        }

        // Street tree
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.24, 2.0, 6),
          new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 })
        );
        trunk.position.set(side * 7.2, 1.45, -segLen * 0.35);
        const foliage = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.4, 0),
          new THREE.MeshStandardMaterial({ color: 0x2a9d8f, roughness: 0.78 })
        );
        foliage.position.set(side * 7.2, 3.1, -segLen * 0.35);
        foliage.castShadow = true;
        seg.add(trunk, foliage);
      });

      this.scene.add(seg);
      this.segments.push(seg);
    }
  }

  _buildAtmosphericMotes() {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = 0.8 + Math.random() * 11;
      positions[i * 3 + 2] = 6 - Math.random() * 110;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.moteMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.22,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.motes = new THREE.Points(geo, this.moteMat);
    this.scene.add(this.motes);
  }

  _buildInspector() {
    // Sculpted rounded Inspector & Guard Dog
    this.chaserGroup = new THREE.Group();
    const uniformBlue = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.48 });
    const darkPants = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.68 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.55 });
    const badgeGold = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.85, roughness: 0.2 });

    this.inspector = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.78, 14), uniformBlue);
    body.scale.set(1.1, 1, 0.78);
    body.position.y = 1.06;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), skin);
    head.position.y = 1.66;
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.16, 14), uniformBlue);
    hat.position.y = 1.88;
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), badgeGold);
    badge.position.set(0.16, 1.2, -0.26);

    this.inspLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.64, 12), darkPants);
    this.inspLegL.position.set(-0.18, 0.35, 0);
    this.inspLegR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.64, 12), darkPants);
    this.inspLegR.position.set(0.18, 0.35, 0);

    this.inspector.add(body, head, hat, badge, this.inspLegL, this.inspLegR);

    this.dog = new THREE.Group();
    const dogFur = new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.75 });
    const dogBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.68, 12), dogFur);
    dogBody.rotation.x = Math.PI / 2;
    dogBody.position.y = 0.42;
    const dogHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), dogFur);
    dogHead.position.set(0, 0.6, -0.38);
    this.dog.add(dogBody, dogHead);
    this.dog.position.set(0.95, 0, -0.4);

    this.chaserGroup.add(this.inspector, this.dog);
    this.chaserGroup.position.set(0, 0, 4.5);
    this.scene.add(this.chaserGroup);
    this.chaserZ = 4.5;
  }

  reset() {
    this.timeOfDay = 0;
    this.chaserZ = 3.2;
    this.chaserGroup.position.set(0, 0, this.chaserZ);
    this.chaserGroup.visible = true;
    this._applyTimeOfDay(0);
  }

  _applyTimeOfDay(phase) {
    const palettes = [
      { top: new THREE.Color(0x1d70d1), hor: new THREE.Color(0x9be7ff), fog: new THREE.Color(0x8be0f7), sun: new THREE.Color(0xfff5d6), sunI: 1.45, hemiSky: new THREE.Color(0xdff6ff), hemiI: 0.95, stars: 0.0 },
      { top: new THREE.Color(0x4c1d95), hor: new THREE.Color(0xff8c61), fog: new THREE.Color(0xfca17d), sun: new THREE.Color(0xffa751), sunI: 1.32, hemiSky: new THREE.Color(0xffcdb2), hemiI: 0.85, stars: 0.2 },
      { top: new THREE.Color(0x050816), hor: new THREE.Color(0x1e1b4b), fog: new THREE.Color(0x17153b), sun: new THREE.Color(0x80ffdb), sunI: 0.78, hemiSky: new THREE.Color(0x4c1d95), hemiI: 0.68, stars: 0.95 },
      { top: new THREE.Color(0x2563eb), hor: new THREE.Color(0xfde68a), fog: new THREE.Color(0x93c5fd), sun: new THREE.Color(0xffe6a7), sunI: 1.2, hemiSky: new THREE.Color(0xcaf0f8), hemiI: 0.9, stars: 0.1 }
    ];

    const scaled = (phase % 1) * palettes.length;
    const idx = Math.floor(scaled);
    const nextIdx = (idx + 1) % palettes.length;
    const t = scaled - idx;
    const a = palettes[idx];
    const b = palettes[nextIdx];

    this.skyUniforms.topColor.value.copy(a.top).lerp(b.top, t);
    this.skyUniforms.horizonColor.value.copy(a.hor).lerp(b.hor, t);
    this.scene.fog.color.copy(a.fog).lerp(b.fog, t);
    this.sunLight.color.copy(a.sun).lerp(b.sun, t);
    this.sunLight.intensity = THREE.MathUtils.lerp(a.sunI, b.sunI, t);
    this.hemiLight.color.copy(a.hemiSky).lerp(b.hemiSky, t);
    this.hemiLight.intensity = THREE.MathUtils.lerp(a.hemiI, b.hemiI, t);
    this.sunOrb.material.color.copy(this.sunLight.color);
    this.sunHalo.material.color.copy(this.sunLight.color);
    const starAlpha = THREE.MathUtils.lerp(a.stars, b.stars, t);
    this.starMat.opacity = starAlpha;
    // Streetlamp volumetric cones glow brighter at sunset & neon night!
    const coneAlpha = 0.05 + starAlpha * 0.2;
    for (let i = 0; i < this.lampConeMats.length; i++) {
      this.lampConeMats[i].opacity = coneAlpha;
    }
  }

  update(dt, speed, player, distance) {
    const segLen = this.cfg.SEGMENT_LENGTH;
    const totalLen = segLen * this.cfg.NUM_SEGMENTS;

    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      seg.position.z += speed * dt;
      if (seg.position.z > segLen * 1.4) {
        seg.position.z -= totalLen;
      }
    }

    // Gentle cloud drift
    for (let i = 0; i < this.clouds.length; i++) {
      const cl = this.clouds[i];
      cl.mesh.position.x += cl.drift * dt;
      if (cl.mesh.position.x > 80) cl.mesh.position.x = -80;
    }

    // Drifting atmospheric depth motes
    if (this.motes) {
      const pos = this.motes.geometry.attributes.position.array;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 2] += speed * 0.72 * dt;
        pos[i + 1] += Math.sin(distance * 0.08 + i) * 0.35 * dt;
        if (pos[i + 2] > 10) {
          pos[i + 2] = -100 - Math.random() * 20;
          pos[i] = (Math.random() - 0.5) * 18;
          pos[i + 1] = 0.8 + Math.random() * 11;
        }
      }
      this.motes.geometry.attributes.position.needsUpdate = true;
    }

    // Dynamic time-of-day cycling every ~1400m
    this.timeOfDay = (distance / 1400) % 1;
    this._applyTimeOfDay(this.timeOfDay);

    // Chasing Inspector
    const targetChaserZ = player.crashed ? 1.1 : (player.stumbleTimer > 0 ? 2.5 : 11.5);
    this.chaserZ = THREE.MathUtils.lerp(this.chaserZ, targetChaserZ, Math.min(1, dt * 2.4));
    this.chaserGroup.position.z = this.chaserZ;
    this.chaserGroup.position.x = THREE.MathUtils.lerp(
      this.chaserGroup.position.x,
      player.root.position.x,
      Math.min(1, dt * 6)
    );
    this.chaserGroup.visible = this.chaserZ < 10.5;

    const cycle = distance * 0.55;
    this.inspLegL.rotation.x = Math.sin(cycle) * 0.85;
    this.inspLegR.rotation.x = -Math.sin(cycle) * 0.85;
    this.inspector.position.y = Math.abs(Math.cos(cycle)) * 0.12;
    this.dog.position.y = Math.abs(Math.sin(cycle * 1.3)) * 0.16;
  }
}

window.RailRush.WorldEnvironment = WorldEnvironment;
