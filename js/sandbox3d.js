/**
 * BioLaunch — Mode C: Bionic Sandbox (3D)
 * A wacky, free-play 3D lab. Students build a bionic arm, test its range of
 * motion / reach / flexibility, bolt on silly attachments (laser, scissors,
 * claw, rocket fist, magnet, propeller, confetti) and play a balloon-pop
 * dexterity game. Pure Three.js (vendored locally), no build step, offline.
 *
 * Lazy-initialised: the 3D scene is only created the first time the Sandbox
 * view is shown, and the render loop pauses when the view is hidden.
 */
(function (window) {
  'use strict';

  var THREE = window.THREE;

  var SB = {
    inited: false,
    running: false,
    THREE_OK: false,

    // three core
    renderer: null, scene: null, camera: null, clock: null, raf: null,

    // arm joints
    joints: {}, limbMat: null, limbMeshes: [], toolTip: null, handGroup: null,
    attachmentGroup: null, fingers: [], eyesGroup: null,

    // state
    config: {
      yaw: 0, lift: 35, elbow: 40, roll: 0, tilt: 0, reach: 1.8, claw: 0.4,
      attachment: 'laser', finish: 'standard', color: '#2e8b57'
    },
    forearmMesh: null, wristAnchor: null,

    // camera orbit
    orbit: { theta: 0.9, phi: 1.15, radius: 9, target: null, dragging: false, lastX: 0, lastY: 0 },
    turntable: false, disco: false, discoT: 0,

    // effects
    fx: { laser: 0, magnet: 0, punch: 0, prop: 0, snip: 0 },
    laserBeam: null, propBlades: null, confetti: [],

    // balloons / game
    balloons: [], game: { active: false, time: 0, score: 0, best: 0 },
    tmp: null, tmp2: null,

    /* ---------------------------------------------------------------- */
    init: function () {
      if (this.inited) return;
      this.inited = true;
      var container = document.getElementById('sb-canvas');
      if (!container) return;

      if (!THREE || !this._webglOK()) {
        container.innerHTML = '<div class="sb-fallback">Your browser could not start 3D graphics (WebGL). ' +
          'Try a different browser or device to use the Sandbox.</div>';
        return;
      }
      this.THREE_OK = true;
      this.tmp = new THREE.Vector3();
      this.tmp2 = new THREE.Vector3();
      this.clock = new THREE.Clock();
      this.orbit.target = new THREE.Vector3(0, 2.6, 0);

      this._buildScene(container);
      this._buildArm();
      this._buildBalloons(0);
      this._bindOrbit(container);
      this._bindControls();
      this.applyConfig();
      this.applyColor();
      this.game.best = parseInt(localStorage.getItem('biolaunch_sandbox_best') || '0', 10) || 0;
      this._updateGameUI();
      this._resize();
    },

    _webglOK: function () {
      try {
        var c = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
      } catch (e) { return false; }
    },

    _buildScene: function (container) {
      var w = container.clientWidth || 800, h = container.clientHeight || 480;
      this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(this.renderer.domElement);

      var scene = new THREE.Scene();
      scene.background = new THREE.Color(0xe9f1fb);
      this.scene = scene;

      this.camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 200);

      var hemi = new THREE.HemisphereLight(0xffffff, 0xb9c7da, 0.85);
      scene.add(hemi);
      var dir = new THREE.DirectionalLight(0xffffff, 0.9);
      dir.position.set(6, 12, 8);
      dir.castShadow = true;
      dir.shadow.mapSize.set(1024, 1024);
      dir.shadow.camera.near = 1; dir.shadow.camera.far = 40;
      dir.shadow.camera.left = -10; dir.shadow.camera.right = 10;
      dir.shadow.camera.top = 12; dir.shadow.camera.bottom = -2;
      scene.add(dir);

      // ground
      var groundMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f4, roughness: 0.95, metalness: 0 });
      var ground = new THREE.Mesh(new THREE.CircleGeometry(22, 48), groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);
      var grid = new THREE.GridHelper(40, 40, 0x9db4d6, 0xc3d2e8);
      grid.position.y = 0.01;
      scene.add(grid);
    },

    _newLimbMat: function () {
      return new THREE.MeshStandardMaterial({ color: new THREE.Color(this.config.color), metalness: 0.35, roughness: 0.5 });
    },

    _bone: function (parent, length, radius) {
      var geo = new THREE.CylinderGeometry(radius, radius, 1, 24);
      var m = new THREE.Mesh(geo, this.limbMat);
      m.castShadow = true;
      m.scale.y = length; m.position.y = length / 2;
      parent.add(m);
      this.limbMeshes.push(m);
      var tip = new THREE.Object3D(); tip.position.y = length; parent.add(tip);
      return { mesh: m, tip: tip };
    },

    _knuckle: function (parent, r) {
      var s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), this.limbMat);
      s.castShadow = true; parent.add(s); this.limbMeshes.push(s); return s;
    },

    _buildArm: function () {
      var T = THREE, J = this.joints;
      this.limbMat = this._newLimbMat();
      this.limbMeshes = [];

      var root = new T.Group(); this.scene.add(root); J.root = root;

      // pedestal
      var pedMat = new T.MeshStandardMaterial({ color: 0x55657a, metalness: 0.6, roughness: 0.4 });
      var ped = new T.Mesh(new T.CylinderGeometry(0.9, 1.2, 2.2, 32), pedMat);
      ped.position.y = 1.1; ped.castShadow = true; ped.receiveShadow = true; root.add(ped);
      var collar = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.4, 24), pedMat);
      collar.position.y = 2.3; collar.castShadow = true; root.add(collar);

      var SH = 2.5;
      var shoulderYaw = new T.Group(); shoulderYaw.position.set(0, SH, 0); root.add(shoulderYaw); J.shoulderYaw = shoulderYaw;
      var shoulderPitch = new T.Group(); shoulderYaw.add(shoulderPitch); J.shoulderPitch = shoulderPitch;
      this._knuckle(shoulderPitch, 0.42);

      var upper = this._bone(shoulderPitch, 2.0, 0.28); // upper arm
      var elbow = new T.Group(); elbow.position.copy(upper.tip.position); shoulderPitch.add(elbow); J.elbow = elbow;
      this._knuckle(elbow, 0.34);

      var elbowPitch = new T.Group(); elbow.add(elbowPitch); J.elbowPitch = elbowPitch;
      // forearm (telescoping): keep references
      var forearmGeo = new T.CylinderGeometry(0.22, 0.22, 1, 24);
      var forearm = new T.Mesh(forearmGeo, this.limbMat); forearm.castShadow = true;
      elbowPitch.add(forearm); this.limbMeshes.push(forearm); this.forearmMesh = forearm;
      var wristAnchor = new T.Object3D(); elbowPitch.add(wristAnchor); this.wristAnchor = wristAnchor;

      var wristRoll = new T.Group(); wristAnchor.add(wristRoll); J.wristRoll = wristRoll;
      var wristTilt = new T.Group(); wristRoll.add(wristTilt); J.wristTilt = wristTilt;
      this._knuckle(wristTilt, 0.26);

      // hand
      var hand = new T.Group(); wristTilt.add(hand); this.handGroup = hand;
      var palm = new T.Mesh(new T.BoxGeometry(0.55, 0.5, 0.28), this.limbMat);
      palm.position.y = 0.28; palm.castShadow = true; hand.add(palm); this.limbMeshes.push(palm);

      // fingers / claw prongs
      this.fingers = [];
      for (var i = 0; i < 3; i++) {
        var fg = new T.Group();
        fg.position.set((i - 1) * 0.18, 0.5, 0);
        var fmesh = new T.Mesh(new T.BoxGeometry(0.12, 0.45, 0.12), this.limbMat);
        fmesh.position.y = 0.22; fmesh.castShadow = true; fg.add(fmesh); this.limbMeshes.push(fmesh);
        hand.add(fg); this.fingers.push(fg);
      }

      // attachment mount + tool tip
      this.attachmentGroup = new T.Group();
      this.attachmentGroup.position.set(0, 0.55, 0);
      hand.add(this.attachmentGroup);
      this.toolTip = new T.Object3D();
      this.toolTip.position.set(0, 0.7, 0);
      hand.add(this.toolTip);

      this.eyesGroup = new T.Group(); this.eyesGroup.visible = false; hand.add(this.eyesGroup);
      var eyeWhite = new T.MeshStandardMaterial({ color: 0xffffff });
      var eyeBlack = new T.MeshStandardMaterial({ color: 0x111111 });
      [-0.14, 0.14].forEach(function (ex) {
        var e = new T.Mesh(new T.SphereGeometry(0.11, 16, 12), eyeWhite); e.position.set(ex, 0.34, 0.16);
        var p = new T.Mesh(new T.SphereGeometry(0.05, 12, 10), eyeBlack); p.position.set(ex, 0.34, 0.25);
        SB.eyesGroup.add(e); SB.eyesGroup.add(p);
      });

      this.setAttachment(this.config.attachment);
    },

    _telescope: function (len) {
      this.forearmMesh.scale.y = len;
      this.forearmMesh.position.y = len / 2;
      this.wristAnchor.position.y = len;
    },

    /* ---- attachments ---------------------------------------------- */
    setAttachment: function (type) {
      this.config.attachment = type;
      var g = this.attachmentGroup, T = THREE;
      while (g.children.length) { g.remove(g.children[0]); }
      this.laserBeam = null; this.propBlades = null;
      var clawLike = (type === 'claw' || type === 'scissors' || type === 'none');
      this.fingers.forEach(function (f) { f.visible = clawLike; });

      function mat(c, opts) { return new T.MeshStandardMaterial(Object.assign({ color: c, metalness: 0.5, roughness: 0.4 }, opts || {})); }

      if (type === 'laser') {
        var barrel = new T.Mesh(new T.CylinderGeometry(0.13, 0.16, 0.7, 20), mat(0x37475a, { metalness: 0.8, roughness: 0.25 }));
        barrel.position.y = 0.35; barrel.castShadow = true; g.add(barrel);
        var emit = new T.Mesh(new T.SphereGeometry(0.1, 16, 12), mat(0xff3b6b, { emissive: 0xff3b6b, emissiveIntensity: 0.9 }));
        emit.position.y = 0.72; g.add(emit);
        var beam = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 18, 12), new T.MeshBasicMaterial({ color: 0xff2d6b, transparent: true, opacity: 0.85 }));
        beam.position.y = 0.72 + 9; beam.visible = false; g.add(beam); this.laserBeam = beam;
      } else if (type === 'scissors') {
        [-1, 1].forEach(function (s) {
          var blade = new T.Mesh(new T.BoxGeometry(0.08, 0.8, 0.18), mat(0xcfd8e3, { metalness: 0.9, roughness: 0.15 }));
          blade.position.set(s * 0.07, 0.4, 0); blade.rotation.z = s * 0.12; g.add(blade);
        });
      } else if (type === 'claw') {
        var hub = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.2, 16), mat(0xf59e0b)); hub.position.y = 0.2; g.add(hub);
        [-1, 1].forEach(function (s) {
          var prong = new T.Mesh(new T.BoxGeometry(0.1, 0.6, 0.16), mat(0xf59e0b));
          prong.position.set(s * 0.18, 0.5, 0); prong.rotation.z = -s * 0.3; g.add(prong);
        });
      } else if (type === 'boxing') {
        var glove = new T.Mesh(new T.SphereGeometry(0.42, 24, 18), mat(0xe11d48, { roughness: 0.6, metalness: 0.1 }));
        glove.scale.set(1, 1.1, 1.15); glove.position.y = 0.5; glove.castShadow = true; g.add(glove);
        var cuff = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 0.2, 18), mat(0xffffff, { roughness: 0.8, metalness: 0 }));
        cuff.position.y = 0.18; g.add(cuff);
      } else if (type === 'magnet') {
        var red = mat(0xe11d48), grey = mat(0xb8c2cf, { metalness: 0.9, roughness: 0.2 });
        [-0.18, 0.18].forEach(function (x) {
          var bar = new T.Mesh(new T.BoxGeometry(0.16, 0.6, 0.2), red); bar.position.set(x, 0.45, 0); bar.castShadow = true; g.add(bar);
          var tip = new T.Mesh(new T.BoxGeometry(0.16, 0.16, 0.2), grey); tip.position.set(x, 0.78, 0); g.add(tip);
        });
        var base = new T.Mesh(new T.BoxGeometry(0.52, 0.18, 0.2), red); base.position.y = 0.18; g.add(base);
      } else if (type === 'propeller') {
        var mast = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.5, 12), mat(0x37475a)); mast.position.y = 0.3; g.add(mast);
        var blades = new T.Group(); blades.position.y = 0.58;
        for (var b = 0; b < 3; b++) {
          var blade = new T.Mesh(new T.BoxGeometry(1.6, 0.04, 0.18), mat(0x2563eb, { metalness: 0.3 }));
          blade.rotation.y = (b / 3) * Math.PI * 2; blades.add(blade);
        }
        g.add(blades); this.propBlades = blades;
      } else if (type === 'confetti') {
        var cannon = new T.Mesh(new T.CylinderGeometry(0.26, 0.16, 0.6, 20), mat(0x7c3aed));
        cannon.position.y = 0.4; cannon.castShadow = true; g.add(cannon);
        var rim = new T.Mesh(new T.TorusGeometry(0.26, 0.05, 12, 20), mat(0xfbbf24, { emissive: 0x442200, emissiveIntensity: 0.3 }));
        rim.position.y = 0.7; rim.rotation.x = Math.PI / 2; g.add(rim);
      }
      var sel = document.getElementById('sb-attachment'); if (sel && sel.value !== type) sel.value = type;
    },

    activate: function () {
      var type = this.config.attachment;
      if (type === 'laser') { this.fx.laser = 0.35; this._laserPop(); }
      else if (type === 'magnet') { this.fx.magnet = 2.2; }
      else if (type === 'boxing') { this.fx.punch = 0.6; }
      else if (type === 'propeller') { this.fx.prop = 3.0; }
      else if (type === 'confetti') { this._confettiBurst(); }
      else if (type === 'scissors' || type === 'claw') { this.fx.snip = 0.5; }
    },

    /* ---- balloons / dexterity game -------------------------------- */
    _buildBalloons: function (n) {
      var T = THREE;
      this.balloons.forEach(function (b) { SB.scene.remove(b.group); });
      this.balloons = [];
      var colors = [0xef4444, 0x3b82f6, 0x22c55e, 0xf59e0b, 0xa855f7, 0xec4899];
      for (var i = 0; i < n; i++) {
        var grp = new T.Group();
        var ang = Math.random() * Math.PI * 2;
        var rad = 3 + Math.random() * 3.5;
        grp.position.set(Math.cos(ang) * rad, 1.5 + Math.random() * 4.5, Math.sin(ang) * rad - 1);
        var col = colors[i % colors.length];
        var ball = new T.Mesh(new T.SphereGeometry(0.4, 20, 16), new T.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.05 }));
        ball.scale.y = 1.2; ball.castShadow = true; grp.add(ball);
        var knot = new T.Mesh(new T.ConeGeometry(0.1, 0.16, 8), new T.MeshStandardMaterial({ color: col }));
        knot.position.y = -0.5; knot.rotation.x = Math.PI; grp.add(knot);
        this.scene.add(grp);
        this.balloons.push({ group: grp, phase: Math.random() * 6.28, baseY: grp.position.y });
      }
    },

    startGame: function () {
      if (!this.THREE_OK) return;
      this._buildBalloons(14);
      this.game.active = true; this.game.time = 30; this.game.score = 0;
      this._updateGameUI();
    },

    _popBalloon: function (idx) {
      var b = this.balloons[idx];
      if (!b) return;
      this.scene.remove(b.group);
      this.balloons.splice(idx, 1);
      this.game.score++;
      this._confettiAt(b.group.position, 18);
      this._updateGameUI();
    },

    _updateGameUI: function () {
      var s = document.getElementById('sb-game-score'); if (s) s.textContent = this.game.score;
      var t = document.getElementById('sb-game-time'); if (t) t.textContent = this.game.active ? Math.ceil(this.game.time) + 's' : '—';
      var bst = document.getElementById('sb-game-best'); if (bst) bst.textContent = this.game.best;
      var btn = document.getElementById('sb-game-start'); if (btn) btn.textContent = this.game.active ? 'Challenge running…' : 'Start Reach Challenge';
    },

    _endGame: function () {
      this.game.active = false;
      if (this.game.score > this.game.best) {
        this.game.best = this.game.score;
        localStorage.setItem('biolaunch_sandbox_best', this.game.best);
      }
      this._updateGameUI();
      var note = document.getElementById('sb-game-note');
      if (note) note.textContent = 'Time! You popped ' + this.game.score + ' balloon' + (this.game.score === 1 ? '' : 's') + '.';
    },

    /* ---- effects -------------------------------------------------- */
    _laserPop: function () {
      // pop the balloon most in line with the hand's forward (+Y) direction
      this.toolTip.getWorldPosition(this.tmp);
      var dir = this.tmp2.set(0, 1, 0).applyQuaternion(this.handGroup.getWorldQuaternion(new THREE.Quaternion())).normalize();
      var bestIdx = -1, bestDot = 0.9;
      for (var i = 0; i < this.balloons.length; i++) {
        var to = this.balloons[i].group.position.clone().sub(this.tmp);
        var dist = to.length(); if (dist > 16) continue;
        var d = to.normalize().dot(dir);
        if (d > bestDot) { bestDot = d; bestIdx = i; }
      }
      if (bestIdx >= 0) this._popBalloon(bestIdx);
    },

    _confettiAt: function (pos, count) {
      var T = THREE;
      var colors = [0xef4444, 0x3b82f6, 0x22c55e, 0xf59e0b, 0xa855f7, 0xec4899, 0x06b6d4];
      for (var i = 0; i < count; i++) {
        var p = new T.Mesh(new T.BoxGeometry(0.12, 0.12, 0.02), new T.MeshStandardMaterial({ color: colors[i % colors.length] }));
        p.position.copy(pos);
        this.scene.add(p);
        this.confetti.push({
          mesh: p, life: 1.4,
          vel: new T.Vector3((Math.random() - 0.5) * 6, Math.random() * 5 + 2, (Math.random() - 0.5) * 6),
          spin: new T.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8)
        });
      }
    },

    _confettiBurst: function () {
      this.toolTip.getWorldPosition(this.tmp);
      this._confettiAt(this.tmp, 80);
    },

    /* ---- config / UI ---------------------------------------------- */
    applyConfig: function () {
      var c = this.config, J = this.joints, d2r = Math.PI / 180;
      if (!J.shoulderYaw) return;
      J.shoulderYaw.rotation.y = c.yaw * d2r;
      J.shoulderPitch.rotation.x = c.lift * d2r;
      J.elbowPitch.rotation.x = c.elbow * d2r;
      J.wristRoll.rotation.y = c.roll * d2r;
      J.wristTilt.rotation.x = c.tilt * d2r;
      this._telescope(c.reach);
      // claw / fingers spread
      var spread = c.claw * 0.9;
      this.fingers.forEach(function (f, i) {
        var s = (i - 1);
        f.rotation.z = -s * spread;
        if (i === 1) f.rotation.x = -spread * 0.4;
      });
      this._updateReadouts();
    },

    _updateReadouts: function () {
      var c = this.config;
      // reach = world distance shoulder -> tooltip
      if (this.joints.shoulderYaw && this.toolTip) {
        this.joints.shoulderYaw.getWorldPosition(this.tmp);
        this.toolTip.getWorldPosition(this.tmp2);
        var reach = this.tmp.distanceTo(this.tmp2);
        var rEl = document.getElementById('sb-reach-readout');
        if (rEl) rEl.textContent = reach.toFixed(1) + ' u';
      }
      // flexibility = average of how far each joint is pushed across its range
      var ranges = [[c.yaw, 120], [c.lift, 120], [c.elbow, 150], [c.roll, 180], [c.tilt, 90]];
      var sum = 0; ranges.forEach(function (p) { sum += Math.min(1, Math.abs(p[0]) / p[1]); });
      var flex = Math.round((sum / ranges.length) * 100);
      var fEl = document.getElementById('sb-flex-readout'); if (fEl) fEl.textContent = flex + '%';
    },

    applyColor: function () {
      var c = this.config, T = THREE;
      var base = new T.Color(c.color);
      var m = this.limbMat;
      m.emissive = new T.Color(0x000000); m.emissiveIntensity = 1;
      if (c.finish === 'chrome') { m.color.set(0xcdd6e2); m.metalness = 1.0; m.roughness = 0.12; }
      else if (c.finish === 'gold') { m.color.set(0xffcf5a); m.metalness = 1.0; m.roughness = 0.28; }
      else if (c.finish === 'neon') { m.color.copy(base); m.metalness = 0.2; m.roughness = 0.4; m.emissive = base.clone(); m.emissiveIntensity = 0.6; }
      else if (c.finish === 'candy') { m.color.copy(base); m.metalness = 0.1; m.roughness = 0.15; }
      else { m.color.copy(base); m.metalness = 0.35; m.roughness = 0.5; }
      m.needsUpdate = true;
    },

    pose: function (name) {
      var p = {
        wave: { yaw: -10, lift: 95, elbow: 80, roll: 30, tilt: -20, reach: 1.8, claw: 0.7 },
        flex: { yaw: -30, lift: 70, elbow: 145, roll: -40, tilt: 10, reach: 1.6, claw: 0.2 },
        point: { yaw: 0, lift: 80, elbow: 5, roll: 0, tilt: 5, reach: 2.6, claw: 0.0 },
        reset: { yaw: 0, lift: 35, elbow: 40, roll: 0, tilt: 0, reach: 1.8, claw: 0.4 }
      }[name];
      if (!p) return;
      var c = this.config; for (var k in p) c[k] = p[k];
      this._syncSliders(); this.applyConfig();
    },

    _syncSliders: function () {
      var map = { yaw: 'sb-yaw', lift: 'sb-lift', elbow: 'sb-elbow', roll: 'sb-roll', tilt: 'sb-tilt', reach: 'sb-reach', claw: 'sb-claw' };
      for (var k in map) {
        var el = document.getElementById(map[k]); if (el) el.value = this.config[k];
        var lab = document.getElementById(map[k] + '-val');
        if (lab) lab.textContent = (k === 'reach') ? this.config[k].toFixed(1) : (k === 'claw' ? Math.round(this.config[k] * 100) + '%' : Math.round(this.config[k]) + '°');
      }
    },

    snapshot: function () {
      if (!this.renderer) return;
      this.renderer.render(this.scene, this.camera);
      try {
        var url = this.renderer.domElement.toDataURL('image/png');
        var a = document.createElement('a');
        a.href = url; a.download = 'my-bionic-arm.png'; a.click();
      } catch (e) { alert('Snapshot failed in this browser.'); }
    },

    _bindControls: function () {
      var self = this;
      function slider(id, key, isFloat) {
        var el = document.getElementById(id); if (!el) return;
        el.addEventListener('input', function () {
          self.config[key] = isFloat ? parseFloat(el.value) : parseFloat(el.value);
          var lab = document.getElementById(id + '-val');
          if (lab) lab.textContent = (key === 'reach') ? self.config[key].toFixed(1) : (key === 'claw' ? Math.round(self.config[key] * 100) + '%' : Math.round(self.config[key]) + '°');
          self.applyConfig();
        });
      }
      slider('sb-yaw', 'yaw'); slider('sb-lift', 'lift'); slider('sb-elbow', 'elbow');
      slider('sb-roll', 'roll'); slider('sb-tilt', 'tilt'); slider('sb-reach', 'reach', true); slider('sb-claw', 'claw', true);
      this._syncSliders();

      var att = document.getElementById('sb-attachment');
      if (att) { att.value = this.config.attachment; att.addEventListener('change', function () { self.setAttachment(att.value); }); }
      var fin = document.getElementById('sb-finish');
      if (fin) { fin.value = this.config.finish; fin.addEventListener('change', function () { self.config.finish = fin.value; self.applyColor(); }); }
      var col = document.getElementById('sb-color');
      if (col) { col.value = this.config.color; col.addEventListener('input', function () { self.config.color = col.value; self.applyColor(); }); }

      var bind = function (id, fn) { var e = document.getElementById(id); if (e) e.addEventListener('click', fn); };
      bind('sb-activate', function () { self.activate(); });
      bind('sb-pose-wave', function () { self.pose('wave'); });
      bind('sb-pose-flex', function () { self.pose('flex'); });
      bind('sb-pose-point', function () { self.pose('point'); });
      bind('sb-reset-arm', function () { self.pose('reset'); });
      bind('sb-reset-view', function () { self.orbit.theta = 0.9; self.orbit.phi = 1.15; self.orbit.radius = 9; });
      bind('sb-turntable', function (e) { self.turntable = !self.turntable; e.currentTarget.classList.toggle('is-active', self.turntable); });
      bind('sb-disco', function (e) { self.disco = !self.disco; e.currentTarget.classList.toggle('is-active', self.disco); if (!self.disco) self.applyColor(); });
      bind('sb-eyes', function (e) { self.eyesGroup.visible = !self.eyesGroup.visible; e.currentTarget.classList.toggle('is-active', self.eyesGroup.visible); });
      bind('sb-snapshot', function () { self.snapshot(); });
      bind('sb-game-start', function () { if (!self.game.active) self.startGame(); });
    },

    _bindOrbit: function (container) {
      var self = this, o = this.orbit, dom = this.renderer.domElement;
      dom.style.touchAction = 'none';
      dom.addEventListener('pointerdown', function (e) { o.dragging = true; o.lastX = e.clientX; o.lastY = e.clientY; dom.setPointerCapture(e.pointerId); });
      dom.addEventListener('pointermove', function (e) {
        if (!o.dragging) return;
        o.theta -= (e.clientX - o.lastX) * 0.01;
        o.phi -= (e.clientY - o.lastY) * 0.01;
        o.phi = Math.max(0.25, Math.min(1.5, o.phi));
        o.lastX = e.clientX; o.lastY = e.clientY;
      });
      dom.addEventListener('pointerup', function (e) { o.dragging = false; });
      dom.addEventListener('wheel', function (e) { e.preventDefault(); o.radius = Math.max(4, Math.min(20, o.radius + e.deltaY * 0.012)); }, { passive: false });
      window.addEventListener('resize', function () { if (self.running) self._resize(); });
    },

    _resize: function () {
      var container = document.getElementById('sb-canvas'); if (!container || !this.renderer) return;
      var w = container.clientWidth || 800, h = container.clientHeight || 480;
      this.renderer.setSize(w, h);
      this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    },

    onShow: function () {
      this.init();
      if (!this.THREE_OK) return;
      this.running = true;
      this._resize();
      var self = this;
      var loop = function () { if (!self.running) return; self.raf = requestAnimationFrame(loop); self._frame(); };
      this.clock.getDelta();
      loop();
    },

    onHide: function () {
      this.running = false;
      if (this.raf) cancelAnimationFrame(this.raf);
    },

    _frame: function () {
      var dt = Math.min(this.clock.getDelta(), 0.05);
      var t = performance && performance.now ? performance.now() / 1000 : 0;

      // camera
      var o = this.orbit;
      if (this.turntable) o.theta += dt * 0.4;
      var x = o.target.x + o.radius * Math.sin(o.phi) * Math.cos(o.theta);
      var z = o.target.z + o.radius * Math.sin(o.phi) * Math.sin(o.theta);
      var y = o.target.y + o.radius * Math.cos(o.phi);
      this.camera.position.set(x, y, z);
      this.camera.lookAt(o.target);

      // balloons bob
      for (var i = 0; i < this.balloons.length; i++) {
        var b = this.balloons[i];
        b.group.position.y = b.baseY + Math.sin(t + b.phase) * 0.25;
        b.group.rotation.y += dt * 0.5;
      }

      // game timer + collision
      if (this.game.active) {
        this.game.time -= dt;
        this.toolTip.getWorldPosition(this.tmp);
        for (var j = this.balloons.length - 1; j >= 0; j--) {
          if (this.balloons[j].group.position.distanceTo(this.tmp) < 0.75) this._popBalloon(j);
        }
        if (this.game.time <= 0 || this.balloons.length === 0) this._endGame();
        else this._updateGameUI();
      }

      // effects
      this._tickEffects(dt, t);

      // disco
      if (this.disco) {
        this.discoT += dt;
        var hue = (this.discoT * 0.3) % 1;
        this.limbMat.color.setHSL(hue, 0.7, 0.55);
        this.limbMat.emissive.setHSL(hue, 0.7, 0.3); this.limbMat.emissiveIntensity = 0.5;
        this.scene.background.setHSL((hue + 0.5) % 1, 0.25, 0.92);
      }

      this._updateReadouts();
      this.renderer.render(this.scene, this.camera);
    },

    _tickEffects: function (dt, t) {
      var fx = this.fx;
      // laser beam visibility
      if (this.laserBeam) { this.laserBeam.visible = fx.laser > 0; }
      if (fx.laser > 0) fx.laser -= dt;

      // propeller spin + heli swivel
      if (this.propBlades) this.propBlades.rotation.y += dt * (fx.prop > 0 ? 30 : 2);
      if (fx.prop > 0) { fx.prop -= dt; this.joints.shoulderYaw.rotation.y += dt * 2; this.config.yaw = this.joints.shoulderYaw.rotation.y * 180 / Math.PI; }

      // rocket punch (telescope out & back)
      if (fx.punch > 0) {
        fx.punch -= dt;
        var ext = Math.sin((0.6 - fx.punch) / 0.6 * Math.PI) * 2.2; // 0..2.2..0
        this._telescope(this.config.reach + Math.max(0, ext));
      } else if (this._lastPunch) { this._telescope(this.config.reach); this._lastPunch = false; }
      if (fx.punch > 0) this._lastPunch = true;

      // magnet attract
      if (fx.magnet > 0) {
        fx.magnet -= dt;
        this.toolTip.getWorldPosition(this.tmp);
        for (var i = this.balloons.length - 1; i >= 0; i--) {
          var bp = this.balloons[i].group.position;
          var dir = this.tmp.clone().sub(bp);
          var d = dir.length();
          if (d < 0.75) { if (this.game.active) this._popBalloon(i); continue; }
          bp.addScaledVector(dir.normalize(), Math.min(d, dt * 6));
          this.balloons[i].baseY = bp.y;
        }
      }

      // scissors / claw snip
      if (fx.snip > 0) {
        fx.snip -= dt;
        var open = Math.abs(Math.sin((0.5 - fx.snip) / 0.5 * Math.PI * 2)) * 0.6;
        this.fingers.forEach(function (f, idx) { var s = (idx - 1); f.rotation.z = -s * open; });
      }
    }
  };

  window.BioSandbox = SB;

})(window);
