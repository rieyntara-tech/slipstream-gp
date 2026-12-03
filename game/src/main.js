(function () {
  var W = 1280;
  var H = 720;

  var canvas = document.getElementById("game");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "game";
    canvas.width = W;
    canvas.height = H;
    document.body.appendChild(canvas);
  }
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
  canvas.style.display = "block";
  canvas.style.margin = "0";
  canvas.style.background = "#0b0d10";

  document.documentElement.style.margin = "0";
  document.documentElement.style.height = "100%";
  document.documentElement.style.background = "#0b0d10";
  document.body.style.margin = "0";
  document.body.style.height = "100%";
  document.body.style.overflow = "hidden";
  document.body.style.background = "#0b0d10";

  var ctx = canvas.getContext("2d");

  function createRace() {
    return {
      phase: "countdown",
      countdown: 3.2,
      raceTime: 0,
      lapTime: 0,
      laps: 0,
      raceLaps: 3,
      finished: false,
      results: []
    };
  }

  var carPresets = {
    "YOU": { name: "YOU", color: "#f5c518" },
    "VIPER": { name: "VIPER", color: "#e74c3c" },
    "RONIN": { name: "RONIN", color: "#3498db" }
  };

  var aiSpecs = [
    { name: "VIPER", color: "#e74c3c", spawn: 1, skill: 0.98 },
    { name: "RONIN", color: "#3498db", spawn: 2, skill: 0.94 }
  ];

  var cars = [];
  var aiDrivers = [];
  var player = null;
  var camera = { x: 0, y: 0 };
  var skidmarks = [];
  var state = null;
  var lastTime = 0;
  var ready = false;

  function buildCars() {
    aiDrivers = [];
    var spawns = (window.TRACK && window.TRACK.spawns) || [];
    var pspawn = spawns[0] || { x: 600, y: 400, angle: 0 };
    var sx = pspawn.x != null ? pspawn.x : 0;
    var sy = pspawn.y != null ? pspawn.y : 0;
    var sangle = pspawn.angle != null ? pspawn.angle : 0;
    player = new window.Car("YOU", "#f5c518", sx, sy, sangle);
    cars = [player];
    for (var i = 0; i < aiSpecs.length; i++) {
      var spec = aiSpecs[i];
      var spawnObj = spawns[spec.spawn] || { x: 600, y: 400 + (i + 1) * 40, angle: 0 };
      aiDrivers.push(window.makeAIDriver(spec.name, spec.color, spawnObj, {
        speedCap: 0.98,
        aggression: i === 0 ? 0.9 : 0.6,
        wobble: 0.012
      }));
      cars.push(aiDrivers[i].car);
    }
  }

  var GRID_X = 980;
  var GRID_Y = 640;

  function placeOnGrid(car, slot) {
    car.x = GRID_X - slot * 46;
    car.y = GRID_Y + (slot % 2 === 0 ? -26 : 26);
    car.angle = -Math.PI / 2;
    if (typeof car.speed === "number") car.speed = 0;
    if (typeof car.vx === "number") car.vx = 0;
    if (typeof car.vy === "number") car.vy = 0;
  }

  function stageShot(shot) {
    if (!shot) return;
    if (shot === "start") {
      state.phase = "countdown";
      state.countdown = 3.2;
      state.raceTime = 0;
      for (var i = 0; i < cars.length; i++) placeOnGrid(cars[i], i);
    } else if (shot === "race" || shot === "race2") {
      state.phase = "racing";
      state.raceTime = 42;
      var pts = (window.TRACK && window.TRACK.points) || [];
      var i0 = shot === "race2" ? Math.floor(pts.length * 0.55) : Math.floor(pts.length * 0.3);
      var p = pts[i0] || { x: 420, y: 220 };
      var q = pts[(i0 + 1) % pts.length] || p;
      var px = p.x, py = p.y;
      var pa = Math.atan2(q.y - p.y, q.x - p.x);
      if (player) {
        player.x = px;
        player.y = py;
        player.angle = pa;
        if (typeof player.speed === "number") player.speed = shot === "race2" ? 560 : 480;
        if (typeof player.vx === "number") {
          player.vx = Math.cos(pa) * (shot === "race2" ? 560 : 480);
          player.vy = Math.sin(pa) * (shot === "race2" ? 560 : 480);
        }
      }
      var r2 = pts[(i0 + 2) % pts.length] || p;
      var r3 = pts[(i0 + 5) % pts.length] || p;
      var rival = cars[1];
      if (rival) {
        rival.x = r2.x;
        rival.y = r2.y;
        rival.angle = pa - 0.12;
        if (typeof rival.speed === "number") rival.speed = shot === "race2" ? 552 : 470;
      }
      var third = cars[2];
      if (third) {
        third.x = r3.x;
        third.y = r3.y;
        third.angle = pa + 0.05;
        if (typeof third.speed === "number") third.speed = shot === "race2" ? 500 : 430;
      }
      camera.x = px;
      camera.y = py;
    } else if (shot === "finish") {
      state.phase = "finished";
      state.finished = true;
      state.raceTime = 128.4;
      state.countdown = 0;
      state.results = [
        { name: "YOU", color: "#f5c518", time: 161.3, place: 1 },
        { name: "VIPER", color: "#e74c3c", time: 162.9, place: 2 },
        { name: "RONIN", color: "#3498db", time: 165.2, place: 3 }
      ];
      for (var k = 0; k < cars.length; k++) {
        placeOnGrid(cars[k], k);
        if (cars[k] === player) cars[k].angle = -Math.PI / 2;
      }
    }
  }

  function readInput() {
    var K = window.Keys || {};
    var throttle = K.up ? 1 : 0;
    var brake = K.down ? 1 : 0;
    var steer = (K.right ? 1 : 0) - (K.left ? 1 : 0);
    var handbrake = K.space ? 1 : 0;
    return { throttle: throttle, brake: brake, steer: steer, handbrake: handbrake };
  }

  function updateCamera(dt) {
    if (!player) return;
    var speed = Math.abs(player.speed || 0);
    var lookAhead = Math.min(120, speed * 0.18);
    var tx = player.x + Math.cos(player.angle || 0) * lookAhead;
    var ty = player.y + Math.sin(player.angle || 0) * lookAhead;
    var k = 1 - Math.pow(0.001, dt);
    camera.x += (tx - camera.x) * k;
    camera.y += (ty - camera.y) * k;
  }

  function recordSkidmarks(dt) {
    if (!player) return;
    var drifting = player.drifting || (player.handbrake && Math.abs(player.speed || 0) > 120);
    var offTrack = player.offTrack || false;
    if ((drifting || offTrack) && Math.abs(player.speed || 0) > 20) {
      if (skidmarks.length > 1200) skidmarks.splice(0, skidmarks.length - 1200);
      skidmarks.push({
        x: player.x + (Math.random() - 0.5) * 14,
        y: player.y + (Math.random() - 0.5) * 14,
        alpha: 0.5
      });
    }
    for (var i = 0; i < skidmarks.length; i++) {
      skidmarks[i].alpha -= dt * 0.08;
    }
    for (var j = skidmarks.length - 1; j >= 0; j--) {
      if (skidmarks[j].alpha <= 0) skidmarks.splice(j, 1);
    }
  }

  function update(dt) {
    var input = readInput();

    if (state.phase === "countdown") {
      state.countdown -= dt;
      if (state.countdown <= 0) {
        state.countdown = 0;
        state.phase = "racing";
      }
    } else if (state.phase === "racing") {
      state.raceTime += dt;
      state.lapTime = state.raceTime;
    }

    var racing = state.phase === "racing";

    if (racing) {
      window.updateCarPhysics(player, {
        throttle: input.throttle,
        brake: input.brake,
        steer: input.steer,
        handbrake: input.handbrake
      }, dt);
    }

    for (var i = 0; i < aiDrivers.length; i++) {
      window.updateAIDriver(aiDrivers[i], dt);
    }

    if (window.updateRace) {
      window.updateRace(state, dt);
    }

    recordSkidmarks(dt);
    updateCamera(dt);

    if (state.phase === "finished" || state.finished) {
      state.phase = "finished";
    }
  }

  function drawSkidmarks() {
    if (!window.drawTrack) return;
    for (var i = 0; i < skidmarks.length; i++) {
      var s = skidmarks[i];
      ctx.globalAlpha = Math.max(0, s.alpha * 0.55);
      ctx.fillStyle = "#111";
      ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
  }

  function drawCars() {
    if (!window.drawCar) return;
    for (var i = 0; i < cars.length; i++) {
      if (cars[i]) window.drawCar(ctx, cars[i], 0, 0);
    }
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = (window.TRACK && window.TRACK.theme && window.TRACK.theme.grass) || "#2f7d32";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    var sx = W / 2 - camera.x;
    var sy = H / 2 - camera.y;
    ctx.translate(sx, sy);

    if (window.drawTrack) window.drawTrack(ctx, 0, 0);
    drawSkidmarks();
    drawCars();

    ctx.restore();

    if (window.drawHUD) window.drawHUD(ctx, state, player, W, H);

    if (state.phase === "countdown" && window.drawCountdown) {
      window.drawCountdown(ctx, Math.min(3, Math.ceil(state.countdown)), W, H);
    }
    if (state.phase === "finished" && window.drawResults) {
      window.drawResults(ctx, state.results, W, H);
    }
  }

  function frame(time) {
    if (!lastTime) lastTime = time;
    var dt = (time - lastTime) / 1000;
    lastTime = time;
    if (dt > 0.05) dt = 0.05;

    if (window.Keys && window.Keys.restartPressed) {
      window.Keys.restartPressed = false;
      restart();
    }

    update(dt);
    draw();

    if (!ready) {
      ready = true;
      window.__slipstreamReady = true;
    }

    requestAnimationFrame(frame);
  }

  function restart() {
    state = createRace();
    skidmarks = [];
    buildCars();
    state.cars = cars;
    camera.x = player.x;
    camera.y = player.y;
    lastTime = 0;
  }

  function boot() {
    if (window.initInput) window.initInput();
    if (!window.Car || !window.makeAIDriver) return;

    state = createRace();
    buildCars();
    state.cars = cars;
    camera.x = player.x;
    camera.y = player.y;

    var shot = null;
    try {
      shot = new URLSearchParams(window.location.search).get("shot");
    } catch (e) {
      shot = null;
    }
    stageShot(shot);

    requestAnimationFrame(frame);
  }

  boot();
})();
