(function () {
  'use strict';

  var MAX_SPEED = 560;
  var MAX_REVERSE = 170;
  var ACCEL = 520;
  var BRAKE_FORCE = 1400;
  var FRICTION = 0.99;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  window.Car = function (name, color, x, y, angle) {
    this.name = name;
    this.color = color;
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.speed = 0;
    this.vx = 0;
    this.vy = 0;
    this.lateral = 0;
    this.lap = 0;
    this.sector = 0;
    this.progress = 0;
    this.finished = false;
    this.finishTime = null;
    this.isAI = false;
  };

  window.carOffTrack = function (car) {
    return !window.isPointOnTrack(car.x, car.y);
  };

  window.updateCarPhysics = function (car, input, dt) {
    if (!(dt > 0)) return;
    if (dt > 0.05) dt = 0.05;

    input = input || {};
    var throttle = clamp(+input.throttle || 0, 0, 1);
    var brake = clamp(+input.brake || 0, 0, 1);
    var steer = clamp(+input.steer || 0, -1, 1);
    var handbrake = !!input.handbrake;
    var off = window.carOffTrack(car);
    var maxSpeed = off ? MAX_SPEED * 0.5 : MAX_SPEED;

    // Heading rotates before the velocity is re-projected, so the residual
    // lateral component is the slip angle.
    var cos = Math.cos(car.angle);
    var sin = Math.sin(car.angle);
    var fwd = car.vx * cos + car.vy * sin;
    var lat = -car.vx * sin + car.vy * cos;
    var speed = Math.sqrt(car.vx * car.vx + car.vy * car.vy);
    var authority = Math.min(1, speed / 140);
    var turnRate = handbrake ? 2.8 : 2.3;

    if (authority > 0) {
      car.angle += steer * turnRate * authority * dt * (fwd < -2 ? -1 : 1);
    }

    cos = Math.cos(car.angle);
    sin = Math.sin(car.angle);
    fwd = car.vx * cos + car.vy * sin;
    lat = -car.vx * sin + car.vy * cos;

    if (throttle > 0) {
      fwd += ACCEL * throttle * dt;
    }
    if (brake > 0) {
      if (fwd > 1) {
        fwd = Math.max(0, fwd - BRAKE_FORCE * brake * dt);
      } else {
        fwd = Math.max(-MAX_REVERSE, fwd - ACCEL * 0.6 * brake * dt);
      }
    }

    if (fwd > maxSpeed) {
      fwd = Math.max(maxSpeed, fwd - 900 * dt);
    } else if (fwd < -MAX_REVERSE) {
      fwd = Math.min(-MAX_REVERSE, fwd + 900 * dt);
    }

    lat *= Math.pow(handbrake ? 0.93 : 0.78, dt * 60);

    var friction = Math.pow(FRICTION, dt * 60);
    if (off) friction *= Math.pow(0.96, dt * 60);
    if (handbrake) friction *= Math.pow(0.998, dt * 60);
    fwd *= friction;
    lat *= friction;

    if (off) {
      var mag = Math.sqrt(fwd * fwd + lat * lat);
      if (mag > maxSpeed) {
        var scale = Math.max(maxSpeed, mag - 700 * dt) / mag;
        fwd *= scale;
        lat *= scale;
      }
    }

    car.vx = fwd * cos - lat * sin;
    car.vy = fwd * sin + lat * cos;
    car.x += car.vx * dt;
    car.y += car.vy * dt;
    car.speed = fwd;
    car.lateral = lat;
  };
})();
