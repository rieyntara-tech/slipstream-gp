(function () {
  'use strict';

  var LINE = null;
  var RUBBER_BAND = { enabled: true, behind: 0.08, ahead: 0.06 };

  function line() {
    if (!LINE) LINE = window.RACING_LINE || [];
    return LINE;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function nearestIndex(p) {
    var pts = line(), bi = 0, bd = Infinity;
    for (var i = 0; i < pts.length; i++) {
      var dx = pts[i].x - p.x, dy = pts[i].y - p.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; bi = i; }
    }
    return bi;
  }
  function getPlayer() {
    var p = window.playerCar || window.player || window.PLAYER_CAR;
    if (p && p.car) p = p.car;
    return p && typeof p.x === 'number' && typeof p.y === 'number' ? p : null;
  }
  function rubberBand(st, baseCap) {
    var player = getPlayer(), pts = line(), n = pts.length;
    if (!RUBBER_BAND.enabled || !player || n < 4) return baseCap;
    var gap = Math.max(6, Math.round(n * 0.06));
    var delta = st.waypoint - nearestIndex(player);
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;
    if (delta < -gap) return baseCap * (1 + RUBBER_BAND.behind);
    if (delta > gap) return baseCap * (1 - RUBBER_BAND.ahead);
    return baseCap;
  }

  function makeAIDriver(name, color, spawn, personality) {
    personality = personality || {};
    var car = new window.Car(color, spawn.x, spawn.y, spawn.angle != null ? spawn.angle : 0);
    car.name = name;
    car.color = color;
    car.isAI = true;
    car.x = spawn.x;
    car.y = spawn.y;
    if (spawn.angle != null) car.angle = spawn.angle;
    if (typeof car.speed !== 'number') car.speed = 0;
    return {
      car: car,
      state: {
        name: name,
        waypoint: nearestIndex(spawn),
        lap: 0,
        progress: 0,
        stuck: 0,
        finished: false,
        speedCap: clamp(personality.speedCap != null ? personality.speedCap : 0.88, 0.82, 0.95),
        aggression: clamp(personality.aggression != null ? personality.aggression : 0.5, 0, 1),
        wobble: clamp(personality.wobble != null ? personality.wobble : 0.01, 0, 0.03),
        noiseSeed: Math.random() * 1000,
        noise: 0
      }
    };
  }

  function updateAIDriver(driver, dt) {
    var st = driver.state, car = driver.car, pts = line();
    if (!pts.length) return;
    var speed = Math.abs(car.speed || 0);
    var nextIdx = (st.waypoint + 1) % pts.length;
    if (Math.hypot(pts[nextIdx].x - car.x, pts[nextIdx].y - car.y) < 55) {
      st.waypoint = nextIdx;
      st.progress++;
      if (nextIdx === 0) st.lap++;
    }
    st.noise += dt;
    var lookahead = Math.max(1, Math.round(1 + speed * 4 + st.aggression * 2));
    var target = pts[(st.waypoint + lookahead) % pts.length];
    if (st.wobble > 0) {
      var off = Math.sin(st.noise * 2.1 + st.noiseSeed) * st.wobble * 90;
      var tx = target.x + Math.cos(st.noise + st.noiseSeed) * off;
      var ty = target.y + Math.sin(st.noise + st.noiseSeed) * off;
      if (window.isPointOnTrack && window.isPointOnTrack(tx, ty)) target = { x: tx, y: ty };
    }
    var err = wrapAngle(Math.atan2(target.y - car.y, target.x - car.x) - (car.angle || 0));
    var absErr = Math.abs(err);
    var steer = clamp(err * 2.2, -1, 1);
    var brake = 0;
    if (absErr > 0.35) brake = clamp((absErr - 0.35) * 3, 0, 1);
    if (speed > 0.7 && absErr > 0.15) brake = Math.max(brake, clamp(speed - 0.7, 0, 1));
    var flicker = Math.sin(st.noise * 3.7 + st.noiseSeed) * 0.02;
    var cap = clamp(rubberBand(st, st.speedCap) + flicker, 0.55, 1);
    var throttle = brake > 0.05 ? 0.15 : 1;
    if (speed > cap) throttle = 0;
    if (speed < 0.02 && throttle > 0.5) st.stuck += dt; else st.stuck = 0;
    if (st.stuck > 1.2) { steer = clamp(steer + 0.6, -1, 1); throttle = 1; st.stuck = 0; }
    window.updateCarPhysics(car, { throttle: throttle, brake: brake, steer: steer, handbrake: false }, dt);
    return car;
  }

  window.makeAIDriver = makeAIDriver;
  window.updateAIDriver = updateAIDriver;
  window.AI_RUBBER_BAND = RUBBER_BAND;
})();
