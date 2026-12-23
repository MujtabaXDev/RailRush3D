// Rail Rush 3D — High-Resolution Procedural PBR Textures & Environment Reflections
window.RailRush = window.RailRush || {};

window.RailRush.Textures = {
  cache: {},

  _makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  },

  _toTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    if (isColor) tex.encoding = THREE.sRGBEncoding;
    return tex;
  },

  // Procedural equirectangular environment map for crisp metallic reflections on trains, rails & coins
  getEnvMap(renderer) {
    if (this.cache.envMap) return this.cache.envMap;
    const c = this._makeCanvas(512, 256);
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#1e3a8a');
    grad.addColorStop(0.32, '#38bdf8');
    grad.addColorStop(0.49, '#fffbeb');
    grad.addColorStop(0.52, '#64748b');
    grad.addColorStop(0.75, '#334155');
    grad.addColorStop(1.0, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Bright studio/sun softbox highlights for glossy sheen
    const sun = ctx.createRadialGradient(140, 72, 4, 140, 72, 54);
    sun.addColorStop(0, 'rgba(255,255,255,1)');
    sun.addColorStop(0.4, 'rgba(255,244,200,0.7)');
    sun.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(80, 10, 120, 120);

    // Subtle neon cyan & magenta rim bounce
    ctx.fillStyle = 'rgba(0, 245, 212, 0.35)';
    ctx.fillRect(320, 100, 90, 22);
    ctx.fillStyle = 'rgba(255, 0, 127, 0.28)';
    ctx.fillRect(40, 115, 70, 18);

    const equirect = new THREE.CanvasTexture(c);
    equirect.mapping = THREE.EquirectangularReflectionMapping;
    equirect.encoding = THREE.sRGBEncoding;

    if (renderer && THREE.PMREMGenerator) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const envRT = pmrem.fromEquirectangular(equirect);
      equirect.dispose();
      pmrem.dispose();
      this.cache.envMap = envRT.texture;
    } else {
      this.cache.envMap = equirect;
    }
    return this.cache.envMap;
  },

  // Gravel ballast + wooden sleepers + shadow troughs (3D steel rails sit on top!)
  getTrackBed() {
    if (this.cache.trackBed) return this.cache.trackBed;
    const c = this._makeCanvas(1024, 1024);
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#5a534a';
    ctx.fillRect(0, 0, 1024, 1024);

    // Rich multi-tone gravel ballast
    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const v = 58 + Math.floor(Math.random() * 76);
      ctx.fillStyle = `rgb(${v + 10}, ${v + 4}, ${v - 4})`;
      ctx.fillRect(x, y, 2 + Math.random() * 4, 2 + Math.random() * 4);
    }

    const laneCenters = [170, 512, 854];
    laneCenters.forEach((cx) => {
      // Recessed ballast trough shadow
      const grad = ctx.createLinearGradient(cx - 135, 0, cx + 135, 0);
      grad.addColorStop(0, 'rgba(15,12,10,0)');
      grad.addColorStop(0.18, 'rgba(15,12,10,0.34)');
      grad.addColorStop(0.82, 'rgba(15,12,10,0.34)');
      grad.addColorStop(1, 'rgba(15,12,10,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 135, 0, 270, 1024);

      // Detailed weathered wooden railway sleepers + steel tie plates
      for (let y = 12; y < 1024; y += 48) {
        // Drop shadow under tie
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(cx - 114, y + 18, 228, 7);
        // Timber body
        ctx.fillStyle = '#3f2d20';
        ctx.fillRect(cx - 112, y, 224, 20);
        // Wood grain highlight
        ctx.fillStyle = '#5a4130';
        ctx.fillRect(cx - 110, y + 3, 220, 6);
        ctx.fillStyle = '#2d1e15';
        ctx.fillRect(cx - 108, y + 12, 216, 3);
        // Iron spike plates
        ctx.fillStyle = '#475569';
        ctx.fillRect(cx - 88, y + 2, 22, 16);
        ctx.fillRect(cx + 66, y + 2, 22, 16);
      }
    });

    // Concrete drainage curbs
    ctx.fillStyle = '#7b8494';
    ctx.fillRect(0, 0, 24, 1024);
    ctx.fillRect(1000, 0, 24, 1024);
    ctx.fillStyle = '#475569';
    ctx.fillRect(24, 0, 6, 1024);
    ctx.fillRect(994, 0, 6, 1024);

    const tex = this._toTexture(c, 1, 5, true);
    this.cache.trackBed = tex;
    return tex;
  },

  // Bump map matching ballast & sleepers for crisp angled light relief
  getTrackBump() {
    if (this.cache.trackBump) return this.cache.trackBump;
    const c = this._makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#606060';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 6000; i++) {
      const v = 50 + Math.floor(Math.random() * 110);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }

    const laneCenters = [85, 256, 427];
    laneCenters.forEach((cx) => {
      for (let y = 6; y < 512; y += 24) {
        ctx.fillStyle = '#e5e5e5';
        ctx.fillRect(cx - 56, y, 112, 10);
      }
    });

    const tex = this._toTexture(c, 1, 5, false);
    this.cache.trackBump = tex;
    return tex;
  },

  // High-res wildstyle graffiti train side panel
  getTrainSide(paletteKey) {
    const key = 'trainSide_' + paletteKey;
    if (this.cache[key]) return this.cache[key];

    const palettes = {
      blue:   { body: '#0e5fa5', dark: '#083358', stripe: '#ffd166', graf1: '#ff007f', graf2: '#00f5d4', tag: 'RUSH' },
      red:    { body: '#c81d25', dark: '#6e0d12', stripe: '#f8fafc', graf1: '#ffbe0b', graf2: '#00f5d4', tag: 'METRO' },
      green:  { body: '#168a5c', dark: '#0b4730', stripe: '#ffbe0b', graf1: '#ff007f', graf2: '#ffffff', tag: 'TURBO' },
      yellow: { body: '#e59f24', dark: '#8c5308', stripe: '#1d3557', graf1: '#3a86ff', graf2: '#ff007f', tag: 'CITY' },
      purple: { body: '#6219a8', dark: '#2a084f', stripe: '#00f5d4', graf1: '#ffbe0b', graf2: '#ff007f', tag: 'HYPER' }
    };
    const p = palettes[paletteKey] || palettes.blue;

    const c = this._makeCanvas(1024, 512);
    const ctx = c.getContext('2d');

    // Brushed metallic body gradient
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, p.body);
    bg.addColorStop(0.7, p.body);
    bg.addColorStop(1, p.dark);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 512);

    // Corrugated steel ridges + rivets
    for (let y = 310; y < 485; y += 14) {
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(0, y, 1024, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(0, y + 5, 1024, 3);
    }

    // Dynamic racing stripe
    ctx.fillStyle = p.stripe;
    ctx.fillRect(0, 260, 1024, 34);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 294, 1024, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 302, 1024, 6);

    // 4 Subway sliding door bays + reflective tinted windows
    for (let i = 0; i < 4; i++) {
      const x = 44 + i * 246;
      // Door seam recess
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x - 14, 48, 198, 412);
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 12, 50, 194, 408);

      // Rounded window glass
      const wg = ctx.createLinearGradient(x, 70, x, 224);
      wg.addColorStop(0, '#bae6fd');
      wg.addColorStop(0.35, '#1e3a5f');
      wg.addColorStop(1, '#09111f');
      ctx.fillStyle = wg;
      ctx.fillRect(x + 8, 70, 154, 154);

      // Rubber window gasket
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.strokeRect(x + 8, 70, 154, 154);

      // Diagonal glass reflection
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.moveTo(x + 26, 74);
      ctx.lineTo(x + 62, 74);
      ctx.lineTo(x + 20, 220);
      ctx.lineTo(x + 12, 220);
      ctx.closePath();
      ctx.fill();
    }

    // Spray-paint splatter backdrop
    ctx.save();
    ctx.translate(512, 390);
    for (let s = 0; s < 16; s++) {
      ctx.fillStyle = s % 2 === 0 ? p.graf2 : p.graf1;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc((Math.random() - 0.5) * 440, (Math.random() - 0.5) * 90, 12 + Math.random() * 28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Wildstyle layered graffiti lettering
    ctx.rotate(-0.045);
    ctx.font = '900 124px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Deep drop shadow
    ctx.fillStyle = '#09090b';
    ctx.fillText(p.tag, 10, 10);
    // Outer neon outline
    ctx.lineWidth = 24;
    ctx.strokeStyle = p.graf2;
    ctx.strokeText(p.tag, 0, 0);
    // Crisp black ink outline
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#111111';
    ctx.strokeText(p.tag, 0, 0);
    // Vibrant fill
    ctx.fillStyle = p.graf1;
    ctx.fillText(p.tag, 0, 0);
    ctx.restore();

    // Brushed aluminum roof rail
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 1024, 26);

    const tex = this._toTexture(c, 1, 1, true);
    this.cache[key] = tex;
    return tex;
  },

  // Train front cab face
  getTrainFront(paletteKey) {
    const key = 'trainFront_' + paletteKey;
    if (this.cache[key]) return this.cache[key];

    const colors = {
      blue: '#0e5fa5',
      red: '#c81d25',
      green: '#168a5c',
      yellow: '#e59f24',
      purple: '#6219a8'
    };
    const body = colors[paletteKey] || '#0e5fa5';

    const c = this._makeCanvas(512, 512);
    const ctx = c.getContext('2d');

    ctx.fillStyle = body;
    ctx.fillRect(0, 0, 512, 512);

    // Metallic bevel frame
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 492);

    // LED matrix destination board
    ctx.fillStyle = '#090d16';
    ctx.fillRect(86, 30, 340, 58);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(86, 30, 340, 58);
    ctx.fillStyle = '#ffbe0b';
    ctx.font = '900 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EXPRESS 07', 256, 70);

    // Panoramic cab windshield
    const wg = ctx.createLinearGradient(0, 112, 0, 290);
    wg.addColorStop(0, '#bae6fd');
    wg.addColorStop(0.45, '#1e3a5f');
    wg.addColorStop(1, '#09111f');
    ctx.fillStyle = wg;
    ctx.fillRect(54, 112, 404, 174);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 14;
    ctx.strokeRect(54, 112, 404, 174);

    // Center mullion & wiper blades
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(250, 112, 12, 174);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(150, 282);
    ctx.lineTo(105, 195);
    ctx.moveTo(360, 282);
    ctx.lineTo(315, 195);
    ctx.stroke();

    // Caution chevron bumper
    ctx.fillStyle = '#ffbe0b';
    ctx.fillRect(32, 422, 448, 56);
    ctx.fillStyle = '#111827';
    for (let x = 20; x < 490; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, 422);
      ctx.lineTo(x + 28, 422);
      ctx.lineTo(x + 8, 478);
      ctx.lineTo(x - 20, 478);
      ctx.closePath();
      ctx.fill();
    }

    // Twin bright LED headlights
    [104, 408].forEach((hx) => {
      const hg = ctx.createRadialGradient(hx, 358, 6, hx, 358, 44);
      hg.addColorStop(0, '#ffffff');
      hg.addColorStop(0.45, '#fff3b0');
      hg.addColorStop(1, 'rgba(255,215,0,0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(hx, 358, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hx, 358, 22, 0, Math.PI * 2);
      ctx.fill();
    });

    const tex = this._toTexture(c, 1, 1, true);
    this.cache[key] = tex;
    return tex;
  },

  // Color-coded, unmistakable obstacle signage:
  // 'jump' = Neon Green ▲ JUMP ▲ | 'roll' = Vivid Amber/Magenta ▼ SLIDE ▼ | 'solid' = Crimson Red ✕ BLOCKED ✕
  getBarrierStripe(variant = 'jump') {
    const key = 'barrier_v2_' + variant;
    if (this.cache[key]) return this.cache[key];

    const c = this._makeCanvas(512, 160);
    const ctx = c.getContext('2d');

    if (variant === 'jump' || variant === 'low') {
      const grad = ctx.createLinearGradient(0, 0, 0, 160);
      grad.addColorStop(0, '#00f59b');
      grad.addColorStop(1, '#00a859');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 160);

      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let x = -60; x < 560; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 24, 0);
        ctx.lineTo(x - 10, 160);
        ctx.lineTo(x - 34, 160);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(4, 34, 20, 0.88)';
      ctx.fillRect(58, 22, 396, 116);
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 7;
      ctx.strokeRect(58, 22, 396, 116);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 62px Impact, Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('▲  JUMP  ▲', 256, 82);
    } else if (variant === 'roll' || variant === 'high') {
      const grad = ctx.createLinearGradient(0, 0, 0, 160);
      grad.addColorStop(0, '#ff9f1c');
      grad.addColorStop(1, '#ff007f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 160);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      for (let x = -60; x < 560; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 24, 0);
        ctx.lineTo(x + 56, 160);
        ctx.lineTo(x + 32, 160);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(22, 10, 36, 0.92)';
      ctx.fillRect(52, 20, 408, 120);
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = 7;
      ctx.strokeRect(52, 20, 408, 120);

      ctx.fillStyle = '#ffbe0b';
      ctx.font = '900 60px Impact, Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('▼  SLIDE  ▼', 256, 82);
    } else {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, 512, 160);

      ctx.fillStyle = '#18181b';
      for (let x = -128; x < 640; x += 84) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 42, 0);
        ctx.lineTo(x + 4, 160);
        ctx.lineTo(x - 38, 160);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(127, 29, 29, 0.94)';
      ctx.fillRect(74, 28, 364, 104);
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 6;
      ctx.strokeRect(74, 28, 364, 104);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 54px Impact, Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✕  BLOCKED  ✕', 256, 82);
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 9);
    ctx.fillRect(0, 151, 512, 9);

    const tex = this._toTexture(c, 1, 1, true);
    this.cache[key] = tex;
    return tex;
  },

  // Detailed urban building facade
  getBuildingFacade(styleIdx) {
    const key = 'bldg_' + styleIdx;
    if (this.cache[key]) return this.cache[key];

    const styles = [
      { wall: '#c96b4b', trim: '#873d28', winOff: '#22303e', winOn: '#ffe699' },
      { wall: '#415a77', trim: '#1b263b', winOff: '#15202b', winOn: '#90e0ef' },
      { wall: '#d6a472', trim: '#96613b', winOff: '#2e2725', winOn: '#ffd166' },
      { wall: '#3c2a7d', trim: '#1f154d', winOff: '#120c2e', winOn: '#ff70a6' },
      { wall: '#556570', trim: '#323d45', winOff: '#1a2126', winOn: '#ffd166' }
    ];
    const s = styles[styleIdx % styles.length];

    const c = this._makeCanvas(512, 1024);
    const ctx = c.getContext('2d');

    ctx.fillStyle = s.wall;
    ctx.fillRect(0, 0, 512, 1024);

    // Subtle facade masonry texture
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let y = 0; y < 1024; y += 16) {
      ctx.fillRect(0, y, 512, 2);
    }

    // Floor cornices
    ctx.fillStyle = s.trim;
    for (let y = 0; y < 1024; y += 128) {
      ctx.fillRect(0, y, 512, 14);
    }

    // Detailed windows with sills and glowing interiors
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 4; col++) {
        const wx = 34 + col * 116;
        const wy = 34 + row * 128;
        const lit = ((row * 5 + col * 3 + styleIdx) % 3) !== 0;

        // Sill
        ctx.fillStyle = s.trim;
        ctx.fillRect(wx - 8, wy + 78, 86, 10);
        // Frame
        ctx.fillStyle = '#111827';
        ctx.fillRect(wx - 4, wy - 4, 78, 84);
        // Glass
        ctx.fillStyle = lit ? s.winOn : s.winOff;
        ctx.fillRect(wx, wy, 70, 76);
        if (lit) {
          ctx.fillStyle = 'rgba(255,255,255,0.42)';
          ctx.fillRect(wx + 6, wy + 6, 22, 26);
        }
      }
    }

    // Ground-floor striped storefront awning
    ctx.fillStyle = s.trim;
    ctx.fillRect(0, 924, 512, 100);
    for (let x = 0; x < 512; x += 48) {
      ctx.fillStyle = (x / 48) % 2 === 0 ? '#f8fafc' : '#ef233c';
      ctx.fillRect(x, 924, 48, 26);
    }

    const tex = this._toTexture(c, 1, 1, true);
    this.cache[key] = tex;
    return tex;
  },

  // Glowing neon city billboard with real arcade signage text
  getNeonBillboard(idx) {
    const key = 'neon_' + idx;
    if (this.cache[key]) return this.cache[key];

    const signs = [
      { text: 'RAIL RUSH', bg: '#0f172a', glow: '#00f5d4' },
      { text: 'METRO 24H', bg: '#1e1033', glow: '#ff007f' },
      { text: 'TURBO ZONE', bg: '#171717', glow: '#ffbe0b' },
      { text: 'CYBER CAFE', bg: '#0b1d3a', glow: '#38bdf8' },
      { text: 'NIGHT CITY', bg: '#1f0b2e', glow: '#c084fc' }
    ];
    const s = signs[idx % signs.length];

    const c = this._makeCanvas(512, 160);
    const ctx = c.getContext('2d');
    ctx.fillStyle = s.bg;
    ctx.fillRect(0, 0, 512, 160);

    // Glowing border
    ctx.strokeStyle = s.glow;
    ctx.lineWidth = 10;
    ctx.shadowColor = s.glow;
    ctx.shadowBlur = 18;
    ctx.strokeRect(12, 12, 488, 136);

    // Glowing text
    ctx.font = '900 62px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(s.text, 256, 84);

    const tex = this._toTexture(c, 1, 1, true);
    this.cache[key] = tex;
    return tex;
  },

  // Ramp with glowing kinetic chevrons
  getRampTexture() {
    if (this.cache.ramp) return this.cache.ramp;
    const c = this._makeCanvas(256, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 512);

    // Side safety rails
    ctx.fillStyle = '#ffbe0b';
    ctx.fillRect(0, 0, 16, 512);
    ctx.fillRect(240, 0, 16, 512);

    ctx.strokeStyle = '#00f5d4';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#00f5d4';
    ctx.shadowBlur = 14;
    for (let y = 72; y < 512; y += 108) {
      ctx.beginPath();
      ctx.moveTo(46, y + 40);
      ctx.lineTo(128, y - 22);
      ctx.lineTo(210, y + 40);
      ctx.stroke();
    }
    const tex = this._toTexture(c, 1, 1, true);
    this.cache.ramp = tex;
    return tex;
  },

  // Soft radial drop-shadow texture under player
  getShadowBlob() {
    if (this.cache.shadowBlob) return this.cache.shadowBlob;
    const c = this._makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, 'rgba(0,0,0,0.68)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.32)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    this.cache.shadowBlob = tex;
    return tex;
  }
};
