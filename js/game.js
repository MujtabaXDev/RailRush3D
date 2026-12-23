// Rail Rush 3D — Enhanced Core Engine: PBR Reflections, Speed Lines, Express Warnings, Combos & Revive
window.RailRush = window.RailRush || {};

class RailRushGame {
  constructor() {
    this.cfg = window.RailRush.CONFIG;
    this.saveData = window.RailRush.Storage.load();
    this.audio = new window.RailRush.SoundEngine();
    this.audio.setSoundEnabled(this.saveData.soundEnabled);
    this.audio.setMusicEnabled(this.saveData.musicEnabled);

    this.state = 'MENU'; // MENU | PLAYING | PAUSED | GAMEOVER
    this.highGraphics = true;
    this.speed = this.cfg.BASE_SPEED;
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.runJumps = 0;
    this.runRolls = 0;
    this.runNearMiss = 0;
    this.runPowerups = 0;
    this.missionDoneThisRun = false;
    this.revivedThisRun = false;

    // Adrenaline Near-Miss Combo & Milestones
    this.nearMissCombo = 0;
    this.nearMissComboTimer = 0;
    this.fovPunch = 0;
    this.nextMilestone = 500;
    this.camBank = 0;
    this.isCountingDown = false;
    this.countdownTimerId = null;

    // Screen FX, Touch Streaks & Input Buffering
    this.swipeStreaks = [];
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.lastSpaceTap = 0;
    this.queuedAction = null;
    this.queueTimer = 0;
    this.elapsed = 0;
    this.lastFrameTime = performance.now();

    // Detect touch/mobile devices to hide desktop D-pad & show swipe hints
    this.isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (this.isTouchDevice) document.body.classList.add('is-touch-device');

    this._initRenderer();
    this._initSpeedLines();
    this._initScene();
    this._bindDOM();
    this._bindInputs();
    this._refreshAllUI();

    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _initRenderer() {
    this.container = document.getElementById('game-canvas-container');
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 280);
    this.camera.position.set(0, 5.2, 9.8);
    this.camTarget = new THREE.Vector3(0, 2.0, -8);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this._resizeSpeedLines();
    });
  }

  _initSpeedLines() {
    this.speedCanvas = document.getElementById('speed-lines-canvas');
    this.speedCtx = this.speedCanvas ? this.speedCanvas.getContext('2d') : null;
    this._resizeSpeedLines();
  }

  _resizeSpeedLines() {
    if (!this.speedCanvas) return;
    this.speedCanvas.width = window.innerWidth;
    this.speedCanvas.height = window.innerHeight;
  }

  _addSwipeStreak(x1, y1, x2, y2, color = '#00f5d4') {
    this.swipeStreaks.push({ x1, y1, x2, y2, color, life: 0.24, maxLife: 0.24 });
    if (this.swipeStreaks.length > 6) this.swipeStreaks.shift();
  }

  _vibrate(pattern) {
    if (navigator.vibrate && this.isTouchDevice) {
      try { navigator.vibrate(pattern); } catch (e) { /* ignore */ }
    }
  }

  _drawSpeedLines(intensity, dt = 0.016) {
    if (!this.speedCtx || !this.speedCanvas) return;
    const w = this.speedCanvas.width;
    const h = this.speedCanvas.height;
    this.speedCtx.clearRect(0, 0, w, h);

    if (intensity > 0.04 && this.highGraphics) {
      const cx = w * 0.5;
      const cy = h * 0.48;
      const count = Math.floor(14 + intensity * 22);
      this.speedCtx.save();
      this.speedCtx.strokeStyle = `rgba(255, 255, 255, ${(intensity * 0.24).toFixed(3)})`;
      this.speedCtx.lineWidth = 2;

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.sin(this.elapsed * 9 + i) * 0.08;
        const innerR = Math.min(w, h) * (0.36 + ((i * 37) % 10) * 0.014);
        const outerR = Math.max(w, h) * 0.78;
        this.speedCtx.beginPath();
        this.speedCtx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
        this.speedCtx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
        this.speedCtx.stroke();
      }
      this.speedCtx.restore();
    }

    // Draw fading neon touch swipe streaks for crisp mobile tactile feedback
    if (this.swipeStreaks.length > 0) {
      this.speedCtx.save();
      this.speedCtx.lineCap = 'round';
      for (let i = this.swipeStreaks.length - 1; i >= 0; i--) {
        const s = this.swipeStreaks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.swipeStreaks.splice(i, 1);
          continue;
        }
        const alpha = s.life / s.maxLife;
        const grad = this.speedCtx.createLinearGradient(s.x1, s.y1, s.x2, s.y2);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, s.color);
        this.speedCtx.globalAlpha = alpha * 0.85;
        this.speedCtx.strokeStyle = grad;
        this.speedCtx.lineWidth = 5 * alpha + 2;
        this.speedCtx.beginPath();
        this.speedCtx.moveTo(s.x1, s.y1);
        this.speedCtx.lineTo(s.x2, s.y2);
        this.speedCtx.stroke();
      }
      this.speedCtx.restore();
    }
  }

  _initScene() {
    this.scene = new THREE.Scene();
    // Apply real-time metallic environment map for crisp reflections on trains, rails & coins!
    this.scene.environment = window.RailRush.Textures.getEnvMap(this.renderer);

    this.world = new window.RailRush.WorldEnvironment(this.scene);
    this.particles = new window.RailRush.ParticleSystem(this.scene);
    this.obstacles = new window.RailRush.ObstacleManager(this.scene);

    const charData = this._getSelectedCharacter();
    const boardData = this._getSelectedBoard();
    this.player = new window.RailRush.Player(this.scene, charData, boardData);
  }

  _getSelectedCharacter() {
    return this.cfg.CHARACTERS.find((c) => c.id === this.saveData.selectedCharacter) || this.cfg.CHARACTERS[0];
  }

  _getSelectedBoard() {
    return this.cfg.BOARDS.find((b) => b.id === this.saveData.selectedBoard) || this.cfg.BOARDS[0];
  }

  _getActiveMission() {
    return this.cfg.MISSIONS[this.saveData.missionIndex % this.cfg.MISSIONS.length];
  }

  _bindDOM() {
    this.ui = {
      hud: document.getElementById('hud'),
      scoreVal: document.getElementById('hud-score'),
      multVal: document.getElementById('hud-mult'),
      coinsVal: document.getElementById('hud-coins'),
      speedVal: document.getElementById('hud-speed'),
      distVal: document.getElementById('hud-dist'),
      boardBtn: document.getElementById('btn-hoverboard'),
      boardCount: document.getElementById('hud-board-count'),
      powerupStack: document.getElementById('powerup-stack'),
      toast: document.getElementById('callout-toast'),
      stumbleVignette: document.getElementById('stumble-vignette'),
      impactFlash: document.getElementById('impact-flash'),
      expressAlert: document.getElementById('express-alert'),
      comboPill: document.getElementById('combo-pill'),
      comboText: document.getElementById('combo-text'),
      comboFill: document.getElementById('combo-fill'),
      countdownOverlay: document.getElementById('countdown-overlay'),
      countdownNum: document.getElementById('countdown-num'),
      ctrlUp: document.getElementById('ctrl-up'),
      ctrlDown: document.getElementById('ctrl-down'),
      ctrlLeft: document.getElementById('ctrl-left'),
      ctrlRight: document.getElementById('ctrl-right'),

      menuScreen: document.getElementById('screen-menu'),
      menuHighScore: document.getElementById('menu-highscore'),
      menuCoins: document.getElementById('menu-coins'),
      menuMission: document.getElementById('menu-mission-text'),
      menuMult: document.getElementById('menu-mult-badge'),

      pauseScreen: document.getElementById('screen-pause'),
      pauseMissionText: document.getElementById('pause-mission-text'),
      pauseMissionFill: document.getElementById('pause-mission-fill'),
      pauseMissionPct: document.getElementById('pause-mission-pct'),
      gameOverScreen: document.getElementById('screen-gameover'),
      goScore: document.getElementById('go-score'),
      goBest: document.getElementById('go-best'),
      goCoins: document.getElementById('go-coins'),
      goDist: document.getElementById('go-dist'),
      goNearMiss: document.getElementById('go-nearmiss'),
      goNewBest: document.getElementById('go-new-best'),
      goMissionStatus: document.getElementById('go-mission-status'),
      btnRevive: document.getElementById('btn-revive'),

      shopModal: document.getElementById('screen-shop'),
      shopCoins: document.getElementById('shop-coins'),
      shopGrid: document.getElementById('shop-grid'),
      shopTabs: document.querySelectorAll('.shop-tab'),

      btnPlay: document.getElementById('btn-play'),
      btnShop: document.getElementById('btn-shop'),
      btnShopClose: document.getElementById('btn-shop-close'),
      btnPause: document.getElementById('btn-pause'),
      btnResume: document.getElementById('btn-resume'),
      btnRestartPause: document.getElementById('btn-restart-pause'),
      btnMenuPause: document.getElementById('btn-menu-pause'),
      btnPlayAgain: document.getElementById('btn-play-again'),
      btnMenuGo: document.getElementById('btn-menu-go'),
      btnShopGo: document.getElementById('btn-shop-go'),
      btnSound: document.getElementById('btn-sound'),
      btnMusic: document.getElementById('btn-music'),
      btnQuality: document.getElementById('btn-quality')
    };

    this.ui.btnPlay.addEventListener('click', () => { this.audio.playButton(); this.startRun(); });
    this.ui.btnPlayAgain.addEventListener('click', () => { this.audio.playButton(); this.startRun(); });
    this.ui.btnRestartPause.addEventListener('click', () => { this.audio.playButton(); this.startRun(); });
    this.ui.btnPause.addEventListener('click', () => { this.audio.playButton(); this.togglePause(); });
    this.ui.btnResume.addEventListener('click', () => { this.audio.playButton(); this.togglePause(); });
    this.ui.btnMenuPause.addEventListener('click', () => { this.audio.playButton(); this.returnToMenu(); });
    this.ui.btnMenuGo.addEventListener('click', () => { this.audio.playButton(); this.returnToMenu(); });
    this.ui.btnRevive.addEventListener('click', () => this.reviveRun());

    this.ui.btnShop.addEventListener('click', () => { this.audio.playButton(); this.openShop('characters'); });
    this.ui.btnShopGo.addEventListener('click', () => { this.audio.playButton(); this.openShop('characters'); });
    this.ui.btnShopClose.addEventListener('click', () => { this.audio.playButton(); this.closeShop(); });
    this.ui.boardBtn.addEventListener('click', () => this.activateHoverboard());

    const bindCtrl = (el, fn) => {
      if (!el) return;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.state === 'PLAYING') fn(); });
    };
    bindCtrl(this.ui.ctrlUp, () => this._handleJump());
    bindCtrl(this.ui.ctrlDown, () => this._handleRoll());
    bindCtrl(this.ui.ctrlLeft, () => this._handleMove(-1));
    bindCtrl(this.ui.ctrlRight, () => this._handleMove(1));

    this.ui.shopTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        this.audio.playButton();
        this.renderShopTab(tab.dataset.tab);
      });
    });

    this.ui.btnSound.addEventListener('click', () => {
      this.saveData.soundEnabled = !this.saveData.soundEnabled;
      this.audio.setSoundEnabled(this.saveData.soundEnabled);
      window.RailRush.Storage.save(this.saveData);
      this._refreshAudioButtons();
      if (this.saveData.soundEnabled) this.audio.playButton();
    });

    this.ui.btnMusic.addEventListener('click', () => {
      this.saveData.musicEnabled = !this.saveData.musicEnabled;
      this.audio.setMusicEnabled(this.saveData.musicEnabled);
      window.RailRush.Storage.save(this.saveData);
      this._refreshAudioButtons();
    });

    this.ui.btnQuality.addEventListener('click', () => {
      this.highGraphics = !this.highGraphics;
      this.renderer.setPixelRatio(this.highGraphics ? Math.min(window.devicePixelRatio || 1, 2) : 1);
      this.renderer.shadowMap.enabled = this.highGraphics;
      this.ui.btnQuality.textContent = this.highGraphics ? 'HD' : 'SD';
      this.audio.playButton();
      this._showToast(this.highGraphics ? 'GRAPHICS: HIGH (HD)' : 'GRAPHICS: PERFORMANCE (SD)', '#00f5d4');
    });
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const code = e.code;

      if (code === 'Escape' || code === 'KeyP') {
        if (this.state === 'PLAYING' || this.state === 'PAUSED') this.togglePause();
        return;
      }

      if ((this.state === 'MENU' || this.state === 'GAMEOVER') && (code === 'Space' || code === 'Enter')) {
        if (!this.ui.shopModal.classList.contains('hidden')) return;
        e.preventDefault();
        this.startRun();
        return;
      }

      if (this.state !== 'PLAYING') return;

      if (code === 'ArrowLeft' || code === 'KeyA') {
        e.preventDefault();
        this._handleMove(-1);
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        e.preventDefault();
        this._handleMove(1);
      } else if (code === 'ArrowUp' || code === 'KeyW') {
        e.preventDefault();
        this._handleJump();
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        e.preventDefault();
        this._handleRoll();
      } else if (code === 'Space') {
        e.preventDefault();
        const now = performance.now();
        if (now - this.lastSpaceTap < 320) {
          this.activateHoverboard();
          this.lastSpaceTap = 0;
        } else {
          this.lastSpaceTap = now;
          this._handleJump();
        }
      } else if (code === 'KeyH' || code === 'KeyE' || code === 'ShiftLeft' || code === 'ShiftRight') {
        e.preventDefault();
        this.activateHoverboard();
      }
    });

    // Auto-pause when switching tabs/apps on mobile or desktop
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'PLAYING' && !this.isCountingDown) {
        this.togglePause();
      }
    });
    window.addEventListener('blur', () => {
      if (this.state === 'PLAYING' && !this.isCountingDown) {
        this.togglePause();
      }
    });

    // Ultra-Responsive Zero-Latency Touch Swipe (Triggers on touchmove + Chained Swipes + Double-Tap)
    const SWIPE_THRESHOLD = 20;
    const CHAIN_COOLDOWN_MS = 115;
    let activeTouchId = null;
    let startX = 0;
    let startY = 0;
    let touchStartTime = 0;
    let lastSwipeTime = 0;
    let swipedThisTouch = false;
    let lastTapTime = 0;

    const triggerSwipe = (dx, dy, curX, curY) => {
      if (Math.abs(dx) > Math.abs(dy)) {
        this._handleMove(dx > 0 ? 1 : -1);
        this._addSwipeStreak(startX, startY, curX, curY, '#00f5d4');
      } else if (dy < 0) {
        this._handleJump();
        this._addSwipeStreak(startX, startY, curX, curY, '#00ff88');
      } else {
        this._handleRoll();
        this._addSwipeStreak(startX, startY, curX, curY, '#ffbe0b');
      }
      this._vibrate(10);
    };

    const container = this.container;
    container.addEventListener('touchstart', (e) => {
      if (!this.isTouchDevice) {
        this.isTouchDevice = true;
        document.body.classList.add('is-touch-device');
      }
      if (this.state !== 'PLAYING' || this.isCountingDown) return;
      if (e.target && e.target.closest && e.target.closest('button')) return;
      e.preventDefault();
      const t = e.changedTouches[0];
      activeTouchId = t.identifier;
      startX = t.clientX;
      startY = t.clientY;
      touchStartTime = performance.now();
      swipedThisTouch = false;
    }, { passive: false });

    container.addEventListener('touchmove', (e) => {
      if (this.state !== 'PLAYING' || this.isCountingDown) return;
      e.preventDefault();
      if (activeTouchId === null) return;
      let touch = null;
      for (let i = 0; i < e.touches.length; i++) {
        if (e.touches[i].identifier === activeTouchId) { touch = e.touches[i]; break; }
      }
      if (!touch) return;

      const now = performance.now();
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      const dist = Math.hypot(dx, dy);

      if (dist >= SWIPE_THRESHOLD) {
        if (!swipedThisTouch || now - lastSwipeTime >= CHAIN_COOLDOWN_MS) {
          triggerSwipe(dx, dy, touch.clientX, touch.clientY);
          swipedThisTouch = true;
          lastSwipeTime = now;
          // Re-anchor so player can chain Jump -> Fast-Fall or Left -> Right smoothly without lifting thumb!
          startX = touch.clientX;
          startY = touch.clientY;
        }
      }
    }, { passive: false });

    container.addEventListener('touchend', (e) => {
      if (activeTouchId === null) return;
      let ended = null;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId) { ended = e.changedTouches[i]; break; }
      }
      if (!ended) return;
      activeTouchId = null;

      if (this.state !== 'PLAYING' || this.isCountingDown) return;
      const now = performance.now();
      if (!swipedThisTouch && now - touchStartTime < 260) {
        if (now - lastTapTime < 300) {
          this.activateHoverboard();
          lastTapTime = 0;
        } else {
          lastTapTime = now;
        }
      }
    }, { passive: true });

    container.addEventListener('touchcancel', () => {
      activeTouchId = null;
    }, { passive: true });

    // Desktop Mouse Drag support
    let mouseDown = false;
    let mStartX = 0;
    let mStartY = 0;
    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', (e) => {
      if (this.state !== 'PLAYING' || this.isCountingDown) return;
      mouseDown = true;
      mStartX = e.clientX;
      mStartY = e.clientY;
    });
    canvas.addEventListener('mouseup', (e) => {
      if (!mouseDown || this.state !== 'PLAYING' || this.isCountingDown) return;
      mouseDown = false;
      const dx = e.clientX - mStartX;
      const dy = e.clientY - mStartY;
      if (Math.hypot(dx, dy) < 26) return;
      if (Math.abs(dx) > Math.abs(dy)) this._handleMove(dx > 0 ? 1 : -1);
      else if (dy < 0) this._handleJump();
      else this._handleRoll();
    });
  }

  _pulseControl(el) {
    if (!el) return;
    el.classList.add('pressed');
    setTimeout(() => el.classList.remove('pressed'), 140);
  }

  _handleMove(dir) {
    this._pulseControl(dir < 0 ? this.ui.ctrlLeft : this.ui.ctrlRight);
    if (this.player.moveLane(dir)) {
      this.audio.playSwipe();
    }
  }

  _handleJump() {
    this._pulseControl(this.ui.ctrlUp);
    if (this.player.jump()) {
      this.runJumps++;
      this.audio.playJump(this.player.powerups.sneakers > 0);
      this.particles.emitDustPuff(this.player.root.position.x, this.player.y, 0);
    } else {
      // 200ms responsive jump buffer
      this.queuedAction = 'jump';
      this.queueTimer = 0.2;
    }
  }

  _handleRoll() {
    this._pulseControl(this.ui.ctrlDown);
    if (this.player.roll()) {
      this.runRolls++;
      this.audio.playRoll();
    }
  }

  _flashScreen(color = 'rgba(0, 245, 212, 0.45)') {
    if (!this.ui.impactFlash) return;
    this.ui.impactFlash.style.background = color;
    this.ui.impactFlash.style.opacity = '1';
    setTimeout(() => {
      this.ui.impactFlash.style.opacity = '0';
    }, 110);
  }

  activateHoverboard() {
    if (this.state !== 'PLAYING') return;
    if (this.player.powerups.hoverboard > 0 || this.player.powerups.jetpack > 0) return;
    if (this.saveData.hoverboards <= 0) {
      this._showToast('NO BOARDS LEFT — BUY IN SHOP!', '#ff595e');
      return;
    }

    this.saveData.hoverboards--;
    window.RailRush.Storage.save(this.saveData);
    this.player.activatePowerup('hoverboard', this.cfg.POWERUP_DURATIONS.hoverboard);
    this.audio.playHoverboard();
    this.particles.emitShockwave(this.player.root.position.x, this.player.y + 0.5, 0, this._getSelectedBoard().glow);
    this._flashScreen('rgba(0, 245, 212, 0.35)');
    this._showToast('HOVERBOARD ACTIVATED!', '#00f5d4');
    this._updateHUD();
  }

  // --- Run Lifecycle ---

  startRun() {
    this.audio.init();
    this.audio.startMusic();
    this.state = 'PLAYING';
    this.speed = this.cfg.BASE_SPEED;
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.runJumps = 0;
    this.runRolls = 0;
    this.runNearMiss = 0;
    this.runPowerups = 0;
    this.nearMissCombo = 0;
    this.nearMissComboTimer = 0;
    this.fovPunch = 0;
    this.nextMilestone = 500;
    this.camBank = 0;
    this.missionDoneThisRun = false;
    this.revivedThisRun = false;
    this.queuedAction = null;
    this.shakeTime = 0;
    this.swipeStreaks = [];
    this._cancelCountdown();

    this.player.reset();
    this.world.reset();
    this.obstacles.reset();
    this.particles.clear();

    this.ui.menuScreen.classList.add('hidden');
    this.ui.pauseScreen.classList.add('hidden');
    this.ui.gameOverScreen.classList.add('hidden');
    this.ui.shopModal.classList.add('hidden');
    this.ui.hud.classList.remove('hidden');
    this.ui.stumbleVignette.style.opacity = '0';

    this._showToast('GO! OUTRUN THE INSPECTOR!', '#ffbe0b');
    this._updateHUD();
  }

  _cancelCountdown() {
    if (this.countdownTimerId) {
      clearTimeout(this.countdownTimerId);
      this.countdownTimerId = null;
    }
    this.isCountingDown = false;
    if (this.ui.countdownOverlay) this.ui.countdownOverlay.classList.add('hidden');
  }

  _startCountdown(onDone) {
    this._cancelCountdown();
    this.isCountingDown = true;
    this.state = 'PAUSED';
    const steps = ['3', '2', '1', 'GO!'];
    let idx = 0;
    this.ui.countdownOverlay.classList.remove('hidden');

    const nextStep = () => {
      if (!this.isCountingDown) return;
      const txt = steps[idx];
      this.ui.countdownNum.textContent = txt;
      this.ui.countdownNum.classList.remove('pop');
      void this.ui.countdownNum.offsetWidth;
      this.ui.countdownNum.classList.add('pop');
      if (txt === 'GO!') this.audio.playPowerup();
      else this.audio.playButton();
      idx++;
      if (idx < steps.length) {
        this.countdownTimerId = setTimeout(nextStep, 620);
      } else {
        this.countdownTimerId = setTimeout(() => {
          this.isCountingDown = false;
          this.ui.countdownOverlay.classList.add('hidden');
          onDone();
        }, 460);
      }
    };
    nextStep();
  }

  reviveRun() {
    const REVIVE_COST = 100;
    if (this.revivedThisRun || this.saveData.totalCoins < REVIVE_COST) {
      this.audio.playStumble();
      return;
    }
    this.saveData.totalCoins -= REVIVE_COST;
    window.RailRush.Storage.save(this.saveData);

    this.revivedThisRun = true;
    this.player.crashed = false;
    this.player.bodyGroup.rotation.set(0, 0, 0);
    this.player.bodyGroup.position.set(0, 0, 0);
    this.player.stumbleTimer = 0;
    this.player.invulnTimer = 2.6;
    this.obstacles.clearAhead(-68, 16, this.particles);

    this.ui.gameOverScreen.classList.add('hidden');
    this.ui.hud.classList.remove('hidden');
    this.particles.emitShockwave(this.player.root.position.x, this.player.y + 1.0, 0, 0x00ff88);
    this._flashScreen('rgba(0, 255, 136, 0.42)');
    this._vibrate([20, 40, 20]);

    this._startCountdown(() => {
      this.state = 'PLAYING';
      this.lastFrameTime = performance.now();
      this.audio.startMusic();
      this._showToast('SECOND WIND! KEEP RUNNING!', '#00ff88');
    });
  }

  _getMissionProgressValue() {
    const m = this._getActiveMission();
    let current = 0;
    if (m.type === 'runCoins') current = this.runCoins;
    else if (m.type === 'runJumps') current = this.runJumps;
    else if (m.type === 'runScore') current = this.score;
    else if (m.type === 'runRolls') current = this.runRolls;
    else if (m.type === 'runNearMiss') current = this.runNearMiss;
    else if (m.type === 'runPowerups') current = this.runPowerups;
    return { mission: m, current, pct: Math.min(100, Math.floor((current / m.target) * 100)) };
  }

  togglePause() {
    if (this.isCountingDown) return;
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      const prog = this._getMissionProgressValue();
      if (this.ui.pauseMissionText) this.ui.pauseMissionText.textContent = prog.mission.desc;
      if (this.ui.pauseMissionFill) this.ui.pauseMissionFill.style.width = `${prog.pct}%`;
      if (this.ui.pauseMissionPct) this.ui.pauseMissionPct.textContent = `${prog.pct}%`;
      this.ui.pauseScreen.classList.remove('hidden');
      this.audio.stopMusic();
    } else if (this.state === 'PAUSED') {
      this.ui.pauseScreen.classList.add('hidden');
      this._startCountdown(() => {
        this.state = 'PLAYING';
        this.lastFrameTime = performance.now();
        this.audio.startMusic();
      });
    }
  }

  returnToMenu() {
    this._cancelCountdown();
    this.state = 'MENU';
    this.audio.stopMusic();
    this.player.reset();
    this.obstacles.reset();
    this.particles.clear();
    this.swipeStreaks = [];
    this._drawSpeedLines(0, 0.016);
    if (this.ui.comboPill) this.ui.comboPill.classList.add('hidden');
    this.ui.hud.classList.add('hidden');
    this.ui.pauseScreen.classList.add('hidden');
    this.ui.gameOverScreen.classList.add('hidden');
    this.ui.menuScreen.classList.remove('hidden');
    this._refreshAllUI();
  }

  _triggerCrash() {
    if (this.player.powerups.hoverboard > 0) {
      this.player.powerups.hoverboard = 0;
      this.player.invulnTimer = 1.8;
      this.obstacles.clearAhead(-52, 14, this.particles);
      this.audio.playShieldBreak();
      this.particles.emitShockwave(this.player.root.position.x, this.player.y + 1.0, 0, this._getSelectedBoard().glow);
      this._flashScreen('rgba(0, 245, 212, 0.5)');
      this._triggerShake(0.45, 0.58);
      this._showToast('BOARD SHIELD SAVED YOU!', '#00f5d4');
      return;
    }

    this.state = 'GAMEOVER';
    this.player.crashed = true;
    this.audio.stopMusic();
    this.audio.playCrash();
    this._vibrate([45, 30, 75]);
    this.particles.emitCrash(this.player.root.position.x, this.player.y + 1.0, 0);
    this._flashScreen('rgba(255, 45, 65, 0.52)');
    this._triggerShake(0.55, 0.72);
    this._drawSpeedLines(0, 0.016);

    const finalScore = Math.floor(this.score);
    const isNewBest = finalScore > this.saveData.highScore;
    if (isNewBest) this.saveData.highScore = finalScore;
    this.saveData.totalCoins += this.runCoins;
    window.RailRush.Storage.save(this.saveData);

    setTimeout(() => {
      if (this.state !== 'GAMEOVER') return;
      this.ui.hud.classList.add('hidden');
      this.ui.gameOverScreen.classList.remove('hidden');
      this.ui.goScore.textContent = finalScore.toLocaleString();
      this.ui.goBest.textContent = this.saveData.highScore.toLocaleString();
      this.ui.goCoins.textContent = '+' + this.runCoins.toLocaleString();
      this.ui.goDist.textContent = Math.floor(this.distance) + 'm';
      this.ui.goNearMiss.textContent = String(this.runNearMiss);
      this.ui.goNewBest.classList.toggle('hidden', !isNewBest);

      const canRevive = !this.revivedThisRun && this.saveData.totalCoins >= 100;
      this.ui.btnRevive.classList.toggle('hidden', !canRevive);

      const m = this._getActiveMission();
      this.ui.goMissionStatus.textContent = this.missionDoneThisRun
        ? `Mission Complete! Permanent Multiplier now x${this.saveData.baseMultiplier}`
        : `Next Mission: ${m.desc}`;
    }, 660);
  }

  _triggerStumble() {
    if (this.player.invulnTimer > 0) return;
    if (this.player.stumbleTimer > 0) {
      this._triggerCrash();
      return;
    }

    this.player.stumbleTimer = this.cfg.STUMBLE_WINDOW;
    this.player.invulnTimer = 0.7;
    this.player.bounceBackLane();
    this.audio.playStumble();
    this._flashScreen('rgba(255, 89, 94, 0.32)');
    this._triggerShake(0.28, 0.36);
    this._showToast('STUMBLE! INSPECTOR CLOSING IN!', '#ff595e');
  }

  _handlePowerupPickup(type, x, y, z) {
    this.runPowerups++;
    this.audio.playPowerup();
    this.particles.emitBurst(x, y, z, 0x00f5d4, 18, 8.5, 0.48, 6, 1.05);
    this.particles.emitRing(x, y, z, 0x00f5d4, 6, 0.35);

    if (type === 'mystery') {
      const roll = Math.random();
      if (roll < 0.5) {
        const bonusCoins = 150 + Math.floor(Math.random() * 200);
        this.runCoins += bonusCoins;
        this._showToast(`MYSTERY BOX: +${bonusCoins} COINS!`, '#ffbe0b');
      } else if (roll < 0.8) {
        this.saveData.hoverboards += 2;
        window.RailRush.Storage.save(this.saveData);
        this._showToast('MYSTERY BOX: +2 HOVERBOARDS!', '#00f5d4');
      } else {
        const pts = 1000 * this._getCurrentMultiplier();
        this.score += pts;
        this._showToast(`MYSTERY BOX: +${pts.toLocaleString()} PTS!`, '#9b5de5');
      }
      return;
    }

    const level = this.saveData.upgrades[type] || 0;
    const duration = this.cfg.POWERUP_DURATIONS[type] + level * this.cfg.UPGRADE_BONUS_SEC;
    this.player.activatePowerup(type, duration);

    const labels = {
      jetpack: ['JETPACK BOOST!', '#ff6b00'],
      magnet: ['COIN MAGNET!', '#ff007f'],
      sneakers: ['SUPER SNEAKERS!', '#00ff88'],
      multiplier: ['2x MULTIPLIER!', '#3a86ff']
    };
    const [text, color] = labels[type] || ['POWER-UP!', '#ffffff'];
    this._showToast(text, color);

    if (type === 'jetpack') {
      this.obstacles.spawnJetpackCoins(-34);
    }
  }

  _getCurrentMultiplier() {
    const base = this.saveData.baseMultiplier || 1;
    return this.player.powerups.multiplier > 0 ? base * 2 : base;
  }

  _checkMissionProgress() {
    if (this.missionDoneThisRun) return;
    const m = this._getActiveMission();
    let current = 0;
    if (m.type === 'runCoins') current = this.runCoins;
    else if (m.type === 'runJumps') current = this.runJumps;
    else if (m.type === 'runScore') current = this.score;
    else if (m.type === 'runRolls') current = this.runRolls;
    else if (m.type === 'runNearMiss') current = this.runNearMiss;
    else if (m.type === 'runPowerups') current = this.runPowerups;

    if (current >= m.target) {
      this.missionDoneThisRun = true;
      this.saveData.missionIndex++;
      this.saveData.baseMultiplier = (this.saveData.baseMultiplier || 1) + 1;
      window.RailRush.Storage.save(this.saveData);
      this.audio.playPowerup();
      this._showToast(`MISSION COMPLETE! BASE MULT x${this.saveData.baseMultiplier}!`, '#00ff88');
    }
  }

  _triggerShake(duration, intensity) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  _showToast(text, color = '#ffffff') {
    const el = this.ui.toast;
    el.textContent = text;
    el.style.color = color;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  // --- Shop & UI ---

  openShop(tab = 'characters') {
    this.ui.shopModal.classList.remove('hidden');
    this.renderShopTab(tab);
  }

  closeShop() {
    this.ui.shopModal.classList.add('hidden');
    this._refreshAllUI();
  }

  renderShopTab(tabName) {
    this.ui.shopCoins.textContent = this.saveData.totalCoins.toLocaleString();
    this.ui.shopTabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
    const grid = this.ui.shopGrid;
    grid.innerHTML = '';

    if (tabName === 'characters') {
      this.cfg.CHARACTERS.forEach((c) => {
        const owned = this.saveData.unlockedCharacters.includes(c.id);
        const equipped = this.saveData.selectedCharacter === c.id;
        const swatch = '#' + c.hoodie.toString(16).padStart(6, '0');
        const accent = '#' + c.accent.toString(16).padStart(6, '0');

        const card = document.createElement('div');
        card.className = 'shop-card' + (equipped ? ' equipped' : '');
        card.innerHTML = `
          <div class="shop-avatar" style="background: linear-gradient(135deg, ${swatch}, ${accent});"><span>${c.name[0]}</span></div>
          <div class="shop-card-title">${c.name}</div>
          <div class="shop-card-sub">${c.tagline}</div>
          <button class="shop-action-btn ${equipped ? 'btn-equipped' : (owned ? 'btn-select' : 'btn-buy')}">
            ${equipped ? 'EQUIPPED' : (owned ? 'SELECT' : `🪙 ${c.cost}`)}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (owned) {
            this.saveData.selectedCharacter = c.id;
            window.RailRush.Storage.save(this.saveData);
            this.player.setAppearance(this._getSelectedCharacter(), this._getSelectedBoard());
            this.audio.playButton();
            this.renderShopTab('characters');
          } else if (this.saveData.totalCoins >= c.cost) {
            this.saveData.totalCoins -= c.cost;
            this.saveData.unlockedCharacters.push(c.id);
            this.saveData.selectedCharacter = c.id;
            window.RailRush.Storage.save(this.saveData);
            this.player.setAppearance(this._getSelectedCharacter(), this._getSelectedBoard());
            this.audio.playPowerup();
            this.renderShopTab('characters');
          } else {
            this.audio.playStumble();
          }
        });
        grid.appendChild(card);
      });
    } else if (tabName === 'boards') {
      const packCard = document.createElement('div');
      packCard.className = 'shop-card pack-card';
      packCard.innerHTML = `
        <div class="shop-avatar" style="background: linear-gradient(135deg, #00f5d4, #3a86ff);"><span>🛹</span></div>
        <div class="shop-card-title">+3 BOARDS</div>
        <div class="shop-card-sub">Owned: ${this.saveData.hoverboards}</div>
        <button class="shop-action-btn btn-buy">🪙 150</button>
      `;
      packCard.querySelector('button').addEventListener('click', () => {
        if (this.saveData.totalCoins >= 150) {
          this.saveData.totalCoins -= 150;
          this.saveData.hoverboards += 3;
          window.RailRush.Storage.save(this.saveData);
          this.audio.playPowerup();
          this.renderShopTab('boards');
        } else {
          this.audio.playStumble();
        }
      });
      grid.appendChild(packCard);

      this.cfg.BOARDS.forEach((b) => {
        const owned = this.saveData.unlockedBoards.includes(b.id);
        const equipped = this.saveData.selectedBoard === b.id;
        const c1 = '#' + b.primary.toString(16).padStart(6, '0');
        const c2 = '#' + b.secondary.toString(16).padStart(6, '0');

        const card = document.createElement('div');
        card.className = 'shop-card' + (equipped ? ' equipped' : '');
        card.innerHTML = `
          <div class="shop-avatar" style="background: linear-gradient(135deg, ${c1}, ${c2});"><span>⚡</span></div>
          <div class="shop-card-title">${b.name}</div>
          <div class="shop-card-sub">Shields 1 Crash</div>
          <button class="shop-action-btn ${equipped ? 'btn-equipped' : (owned ? 'btn-select' : 'btn-buy')}">
            ${equipped ? 'EQUIPPED' : (owned ? 'SELECT' : `🪙 ${b.cost}`)}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (owned) {
            this.saveData.selectedBoard = b.id;
            window.RailRush.Storage.save(this.saveData);
            this.player.setAppearance(this._getSelectedCharacter(), this._getSelectedBoard());
            this.audio.playButton();
            this.renderShopTab('boards');
          } else if (this.saveData.totalCoins >= b.cost) {
            this.saveData.totalCoins -= b.cost;
            this.saveData.unlockedBoards.push(b.id);
            this.saveData.selectedBoard = b.id;
            window.RailRush.Storage.save(this.saveData);
            this.player.setAppearance(this._getSelectedCharacter(), this._getSelectedBoard());
            this.audio.playPowerup();
            this.renderShopTab('boards');
          } else {
            this.audio.playStumble();
          }
        });
        grid.appendChild(card);
      });
    } else if (tabName === 'upgrades') {
      const items = [
        { key: 'jetpack', name: 'JETPACK', icon: '🚀', color: '#ff6b00' },
        { key: 'magnet', name: 'COIN MAGNET', icon: '🧲', color: '#ff007f' },
        { key: 'sneakers', name: 'SUPER SNEAKERS', icon: '👟', color: '#00ff88' },
        { key: 'multiplier', name: '2x MULTIPLIER', icon: '⭐', color: '#3a86ff' }
      ];
      items.forEach((it) => {
        const lvl = this.saveData.upgrades[it.key] || 0;
        const maxed = lvl >= this.cfg.UPGRADE_MAX_LEVEL;
        const cost = maxed ? 0 : this.cfg.UPGRADE_COSTS[lvl];
        const dots = Array.from({ length: this.cfg.UPGRADE_MAX_LEVEL }, (_, i) =>
          `<span class="lvl-dot ${i < lvl ? 'filled' : ''}"></span>`
        ).join('');

        const card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML = `
          <div class="shop-avatar" style="background: ${it.color};"><span>${it.icon}</span></div>
          <div class="shop-card-title">${it.name}</div>
          <div class="lvl-dots">${dots}</div>
          <button class="shop-action-btn ${maxed ? 'btn-equipped' : 'btn-buy'}">
            ${maxed ? 'MAXED' : `UPGRADE 🪙 ${cost}`}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (maxed) return;
          if (this.saveData.totalCoins >= cost) {
            this.saveData.totalCoins -= cost;
            this.saveData.upgrades[it.key] = lvl + 1;
            window.RailRush.Storage.save(this.saveData);
            this.audio.playPowerup();
            this.renderShopTab('upgrades');
          } else {
            this.audio.playStumble();
          }
        });
        grid.appendChild(card);
      });
    }
  }

  _refreshAudioButtons() {
    this.ui.btnSound.textContent = this.saveData.soundEnabled ? '🔊' : '🔇';
    this.ui.btnMusic.textContent = this.saveData.musicEnabled ? '🎵' : '🔕';
  }

  _refreshAllUI() {
    this.ui.menuHighScore.textContent = this.saveData.highScore.toLocaleString();
    this.ui.menuCoins.textContent = this.saveData.totalCoins.toLocaleString();
    this.ui.menuMission.textContent = this._getActiveMission().desc;
    this.ui.menuMult.textContent = `x${this.saveData.baseMultiplier}`;
    this._refreshAudioButtons();
  }

  _updateHUD() {
    this.ui.scoreVal.textContent = Math.floor(this.score).toLocaleString().padStart(6, '0');
    this.ui.multVal.textContent = `x${this._getCurrentMultiplier()}`;
    this.ui.coinsVal.textContent = this.runCoins.toLocaleString();
    this.ui.boardCount.textContent = String(this.saveData.hoverboards);
    this.ui.boardBtn.classList.toggle('active-board', this.player.powerups.hoverboard > 0);

    if (this.ui.speedVal) {
      const kmh = Math.round(this.speed * (this.player.powerups.jetpack > 0 ? 3.2 : 2.3));
      this.ui.speedVal.textContent = `${kmh} km/h`;
    }
    if (this.ui.distVal) {
      this.ui.distVal.textContent = `${Math.floor(this.distance)}m`;
    }

    // Sleek Express alert pill
    if (this.ui.expressAlert) {
      const warnings = this.obstacles.getIncomingExpressLanes();
      const names = ['LEFT', 'CENTER', 'RIGHT'];
      const activeNames = warnings.map((on, i) => (on ? names[i] : null)).filter(Boolean);
      if (activeNames.length > 0) {
        this.ui.expressAlert.textContent = `⚡ EXPRESS — ${activeNames.join(' & ')}`;
        this.ui.expressAlert.classList.remove('hidden');
      } else {
        this.ui.expressAlert.classList.add('hidden');
      }
    }

    // Live Near-Miss Combo Pill
    if (this.ui.comboPill) {
      if (this.nearMissCombo > 0 && this.nearMissComboTimer > 0) {
        this.ui.comboPill.classList.remove('hidden');
        this.ui.comboText.textContent = `🔥 COMBO x${this.nearMissCombo}`;
        this.ui.comboFill.style.width = `${Math.min(100, (this.nearMissComboTimer / 3.8) * 100)}%`;
      } else {
        this.ui.comboPill.classList.add('hidden');
      }
    }

    const meta = [
      { key: 'jetpack', label: '🚀 JETPACK', color: '#ff6b00' },
      { key: 'magnet', label: '🧲 MAGNET', color: '#ff007f' },
      { key: 'sneakers', label: '👟 SNEAKERS', color: '#00ff88' },
      { key: 'multiplier', label: '⭐ 2x SCORE', color: '#3a86ff' },
      { key: 'hoverboard', label: '🛹 BOARD', color: '#00f5d4' }
    ];

    let html = '';
    meta.forEach((m) => {
      const rem = this.player.powerups[m.key];
      if (rem > 0) {
        const maxDur = this.cfg.POWERUP_DURATIONS[m.key] + (this.saveData.upgrades[m.key] || 0) * this.cfg.UPGRADE_BONUS_SEC;
        const pct = Math.min(100, (rem / maxDur) * 100);
        html += `
          <div class="pu-bar">
            <div class="pu-label">${m.label}</div>
            <div class="pu-track"><div class="pu-fill" style="width:${pct}%;background:${m.color};"></div></div>
          </div>
        `;
      }
    });
    this.ui.powerupStack.innerHTML = html;
    this.ui.stumbleVignette.style.opacity = this.player.stumbleTimer > 0 ? '0.68' : '0';
  }

  // --- Main Render Loop ---

  _loop(now) {
    requestAnimationFrame(this._loop);
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    this.elapsed += dt;

    if (this.state === 'MENU') {
      this.world.update(dt, 9, this.player, this.elapsed * 9);
      this.player.update(dt, 9, null, this.elapsed);
      const orbitX = Math.sin(this.elapsed * 0.45) * 3.8;
      this.camera.position.set(orbitX, 3.6, 7.6);
      this.camera.lookAt(0, 1.6, -2.5);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.state === 'PAUSED') {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.state === 'PLAYING') {
      const jetBoost = this.player.powerups.jetpack > 0 ? 1.4 : 1.0;
      this.speed = Math.min(this.cfg.MAX_SPEED, this.speed + this.cfg.SPEED_ACCEL * dt);
      const effectiveSpeed = this.speed * jetBoost;
      this.audio.setTempoMultiplier(1.0 + (this.speed - this.cfg.BASE_SPEED) / 145);

      if (this.nearMissComboTimer > 0) {
        this.nearMissComboTimer -= dt;
        if (this.nearMissComboTimer <= 0) this.nearMissCombo = 0;
      }
      if (this.fovPunch > 0) this.fovPunch = Math.max(0, this.fovPunch - dt * 16);

      // Process queued input buffer
      if (this.queuedAction) {
        this.queueTimer -= dt;
        if (this.queuedAction === 'jump' && this.player.canJump()) {
          this.queuedAction = null;
          this._handleJump();
        } else if (this.queueTimer <= 0) {
          this.queuedAction = null;
        }
      }

      const deltaDist = effectiveSpeed * dt;
      this.distance += deltaDist;
      this.score += deltaDist * this.cfg.SCORE_PER_METER * this._getCurrentMultiplier();

      // 500m Distance Milestones
      if (this.distance >= this.nextMilestone) {
        const mBonus = 250 * this._getCurrentMultiplier();
        this.score += mBonus;
        this.audio.playPowerup();
        this._vibrate([15, 25, 15]);
        this._showToast(`🏁 ${this.nextMilestone}m REACHED! +${mBonus}`, '#00f5d4');
        this.nextMilestone += 500;
      }

      this.world.update(dt, effectiveSpeed, this.player, this.distance);
      this.obstacles.update(
        dt,
        effectiveSpeed,
        this.player,
        this.audio,
        this.particles,
        {
          onCoin: (x, y, z) => {
            this.runCoins += this.cfg.COIN_VALUE;
            this.score += 10 * this._getCurrentMultiplier();
            this.audio.playCoin();
            this.particles.emitCoinSparkle(x, y, z);
          },
          onPowerup: (type, x, y, z) => this._handlePowerupPickup(type, x, y, z),
          onCrash: () => this._triggerCrash(),
          onStumble: () => this._triggerStumble(),
          onNearMiss: () => {
            this.runNearMiss++;
            this.nearMissCombo = Math.min(5, this.nearMissCombo + 1);
            this.nearMissComboTimer = 3.8;
            this.fovPunch = 4.5;
            const bonus = this.cfg.NEAR_MISS_BONUS * this.nearMissCombo * this._getCurrentMultiplier();
            this.score += bonus;
            this.audio.playNearMiss(this.nearMissCombo);
            const tag = this.nearMissCombo >= 3 ? `UNSTOPPABLE x${this.nearMissCombo}!` : (this.nearMissCombo === 2 ? 'INSANE DODGE x2!' : 'CLOSE CALL!');
            this._showToast(`${tag} +${bonus}`, '#ffbe0b');
          }
        },
        this.elapsed
      );

      this.player.update(dt, effectiveSpeed, this.particles, this.elapsed, (lx, ly, lz) => {
        this.particles.emitDustPuff(lx, ly, lz);
        this.audio.playLand();
      });
      this.particles.update(dt);
      this._checkMissionProgress();
      this._updateHUD();

      // Kinetic speed lines & touch swipe streaks
      const speedNorm = Math.max(0, (effectiveSpeed - 36) / 36);
      this._drawSpeedLines(this.player.powerups.jetpack > 0 ? 1.0 : speedNorm, dt);
    } else if (this.state === 'GAMEOVER') {
      this.player.update(dt, 0, this.particles, this.elapsed);
      this.world.update(dt, 0, this.player, this.distance);
      this.particles.update(dt);
      this._drawSpeedLines(0, dt);
    }

    // Dynamic chase camera with automatic Mobile Portrait FOV & framing adaptation
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const portraitFactor = aspect < 1 ? Math.min(1, (1 - aspect) / 0.55) : 0;

    const targetCamX = this.player.root.position.x * (0.62 + portraitFactor * 0.12);
    const targetCamY = this.player.powerups.jetpack > 0 ? this.player.y + 3.6 : 4.9 + this.player.y * 0.72 + portraitFactor * 0.55;
    const targetCamZ = (this.player.powerups.jetpack > 0 ? 11.2 : 9.4) + portraitFactor * 2.1;

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetCamX, Math.min(1, dt * 8));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetCamY, Math.min(1, dt * 6));
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, targetCamZ, Math.min(1, dt * 5));

    const speedRatio = (this.speed - this.cfg.BASE_SPEED) / (this.cfg.MAX_SPEED - this.cfg.BASE_SPEED);
    const desiredFov = 58 + portraitFactor * 16 + speedRatio * 12 + (this.player.powerups.jetpack > 0 ? 7 : 0) + this.fovPunch;
    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, desiredFov, Math.min(1, dt * 6));
      this.camera.updateProjectionMatrix();
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity;
    }

    this.camera.position.x += shakeX;
    this.camera.position.y += shakeY;
    this.camTarget.set(this.player.root.position.x * 0.45, this.player.y + 1.85, -10);
    this.camera.lookAt(this.camTarget);

    // Cinematic subtle camera roll banking into lane switches
    const targetBank = THREE.MathUtils.clamp((this.player.root.position.x - this.player.targetX) * 0.018, -0.055, 0.055);
    this.camBank = THREE.MathUtils.lerp(this.camBank, targetBank, Math.min(1, dt * 10));
    this.camera.rotation.z += this.camBank;

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.railRushApp = new RailRushGame();
});
