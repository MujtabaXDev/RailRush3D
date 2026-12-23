// Rail Rush 3D — Enhanced Pooled 3D Particle & Shockwave FX System
window.RailRush = window.RailRush || {};

class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.shockwaves = [];
    this.sharedGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.ringGeo = new THREE.RingGeometry(0.6, 1.0, 28);
    this.ringGeo.rotateX(-Math.PI / 2);
    this.poolSize = 240;

    for (let i = 0; i < this.poolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(this.sharedGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        gravity: 12,
        scaleStart: 1,
        scaleEnd: 0.08
      });
    }

    // Pool of expanding energy shockwave rings
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00f5d4,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwaves.push({ mesh, active: false, life: 0, maxLife: 0.5, maxScale: 12 });
    }
  }

  _acquire() {
    for (let i = 0; i < this.particles.length; i++) {
      if (!this.particles[i].active) return this.particles[i];
    }
    return this.particles[0];
  }

  emitBurst(x, y, z, color, count = 12, speed = 7, life = 0.5, gravity = 14, scale = 1.0) {
    for (let i = 0; i < count; i++) {
      const p = this._acquire();
      p.active = true;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);
      p.mesh.material.color.setHex(color);
      p.mesh.material.opacity = 1;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.72;
      const spd = speed * (0.4 + Math.random() * 0.85);
      p.vx = Math.cos(theta) * Math.sin(phi) * spd;
      p.vy = Math.cos(phi) * spd + 2.4;
      p.vz = Math.sin(theta) * Math.sin(phi) * spd;
      p.life = 0;
      p.maxLife = life * (0.7 + Math.random() * 0.5);
      p.gravity = gravity;
      p.scaleStart = scale * (0.7 + Math.random() * 0.65);
      p.scaleEnd = 0.04;
      p.mesh.scale.setScalar(p.scaleStart);
    }
  }

  emitTrail(x, y, z, color, scale = 0.9, vy = 0.4, vz = 9) {
    const p = this._acquire();
    p.active = true;
    p.mesh.visible = true;
    p.mesh.position.set(
      x + (Math.random() - 0.5) * 0.24,
      y + (Math.random() - 0.5) * 0.14,
      z
    );
    p.mesh.material.color.setHex(color);
    p.mesh.material.opacity = 0.92;
    p.vx = (Math.random() - 0.5) * 1.4;
    p.vy = vy + (Math.random() - 0.5) * 0.8;
    p.vz = vz;
    p.life = 0;
    p.maxLife = 0.26 + Math.random() * 0.14;
    p.gravity = 0;
    p.scaleStart = scale;
    p.scaleEnd = 0.04;
    p.mesh.scale.setScalar(scale);
  }

  emitDustPuff(x, y, z) {
    this.emitBurst(x, y + 0.08, z, 0xd6cfc2, 6, 3.8, 0.3, 6, 0.65);
  }

  emitCoinSparkle(x, y, z) {
    this.emitBurst(x, y, z, 0xffd700, 8, 5.8, 0.36, 8, 0.8);
    this.emitBurst(x, y, z, 0xffffff, 4, 4.4, 0.24, 4, 0.55);
  }

  emitCrash(x, y, z) {
    this.emitBurst(x, y, z, 0xff4d4d, 26, 13, 0.72, 18, 1.45);
    this.emitBurst(x, y, z, 0xffbe0b, 18, 10.5, 0.62, 15, 1.15);
    this.emitRing(x, y, z, 0xff4d4d, 9, 0.42);
  }

  emitShockwave(x, y, z, color = 0x00f5d4) {
    this.emitBurst(x, y, z, color, 32, 17, 0.65, 6, 1.6);
    this.emitBurst(x, y, z, 0xffffff, 16, 14, 0.45, 4, 1.2);
    this.emitRing(x, y, z, color, 16, 0.5);
  }

  emitRing(x, y, z, color = 0x00f5d4, maxScale = 10, maxLife = 0.45) {
    const sw = this.shockwaves.find((s) => !s.active) || this.shockwaves[0];
    sw.active = true;
    sw.life = 0;
    sw.maxLife = maxLife;
    sw.maxScale = maxScale;
    sw.mesh.visible = true;
    sw.mesh.position.set(x, Math.max(0.15, y), z);
    sw.mesh.material.color.setHex(color);
    sw.mesh.material.opacity = 0.9;
    sw.mesh.scale.setScalar(0.5);
  }

  update(dt) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 8;
      p.mesh.rotation.y += dt * 6;
      const sc = p.scaleStart + (p.scaleEnd - p.scaleStart) * t;
      p.mesh.scale.setScalar(sc);
      p.mesh.material.opacity = 1 - t;
    }

    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      if (!sw.active) continue;
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      const t = sw.life / sw.maxLife;
      const easeOut = 1 - Math.pow(1 - t, 3);
      sw.mesh.scale.setScalar(0.5 + easeOut * sw.maxScale);
      sw.mesh.material.opacity = (1 - t) * 0.9;
    }
  }

  clear() {
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
      this.particles[i].mesh.visible = false;
    }
    for (let i = 0; i < this.shockwaves.length; i++) {
      this.shockwaves[i].active = false;
      this.shockwaves[i].mesh.visible = false;
    }
  }
}

window.RailRush.ParticleSystem = ParticleSystem;
