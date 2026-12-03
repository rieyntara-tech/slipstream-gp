(function () {
  'use strict';

  const LAPS = 3;
  const SECTOR_RADIUS = 60;

  function sectors() {
    return (window.TRACK && window.TRACK.sectors) || [];
  }

  function carPos(car) {
    if (Array.isArray(car.pos)) return { x: car.pos[0], y: car.pos[1] };
    const p = car.pos && typeof car.pos === 'object' ? car.pos : car;
    return { x: typeof p.x === 'number' ? p.x : 0, y: typeof p.y === 'number' ? p.y : 0 };
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function gridPos(i) {
    const start = (window.TRACK && window.TRACK.startLine) || {};
    const sx = typeof start.x === 'number' ? start.x : 0;
    const sy = typeof start.y === 'number' ? start.y : 0;
    return { x: sx + (i % 2 === 0 ? -18 : 18), y: sy + 34 * Math.ceil(i / 2) };
  }

  function prepare(src, i, isPlayer) {
    const car = src || {};
    const grid = gridPos(i);
    if (typeof car.x !== 'number') car.x = grid.x;
    if (typeof car.y !== 'number') car.y = grid.y;
    car.isPlayer = !!isPlayer;
    car.lap = 0;
    car.sector = 0;
    car.finished = false;
    car.finishTime = null;
    car.lapStart = 0;
    car.lapTime = 0;
    car.lapTimes = [];
    return car;
  }

  function compareCars(a, b) {
    if (a.finished || b.finished) {
      if (a.finished && b.finished) return (a.finishTime || 0) - (b.finishTime || 0);
      return a.finished ? -1 : 1;
    }
    if (a.lap !== b.lap) return b.lap - a.lap;
    if (a.sector !== b.sector) return b.sector - a.sector;
    const list = sectors();
    if (!list.length) return 0;
    const target = list[(a.sector + 1) % list.length];
    return dist(carPos(a), target) - dist(carPos(b), target);
  }

  function rankedCars(state) {
    return state.cars.slice().sort(compareCars);
  }

  window.createRace = function (playerCar, aiDrivers) {
    const player = prepare(playerCar, 0, true);
    const cars = [player];
    (aiDrivers || []).forEach(function (driver, i) {
      cars.push(prepare(driver, i + 1, false));
    });
    return { phase: 'countdown', countdown: 3.999, raceTime: 0, cars: cars, results: [], player: player, laps: LAPS };
  };

  window.updateRace = function (state, dt) {
    if (!state || state.phase === 'finished') return state;
    const step = Math.max(0, Number(dt) || 0);
    if (state.phase === 'countdown') {
      state.countdown = Math.max(0, state.countdown - step);
      if (state.countdown > 0) return state;
      state.phase = 'racing';
      return state;
    }

    state.raceTime += step;
    const list = sectors();
    for (let i = 0; i < state.cars.length; i++) {
      const car = state.cars[i];
      if (car.finished || !list.length) continue;
      const next = (car.sector + 1) % list.length;
      if (dist(carPos(car), list[next]) > SECTOR_RADIUS) continue;

      car.sector = next;
      if (next !== 0) continue;
      car.lap += 1;
      car.lapTime = state.raceTime - car.lapStart;
      car.lapTimes.push(car.lapTime);
      car.lapStart = state.raceTime;
      if (car.lap >= LAPS) {
        car.finished = true;
        car.finishTime = state.raceTime;
      }
    }

    if (state.player && state.player.finished) {
      state.phase = 'finished';
      state.results = rankedCars(state).map(function (car, i) {
        car.position = i + 1;
        return car;
      });
    }
    return state;
  };

  window.racePosition = function (state, car) {
    const ordered = rankedCars(state);
    const index = ordered.indexOf(car);
    return index < 0 ? ordered.length + 1 : index + 1;
  };
})();
