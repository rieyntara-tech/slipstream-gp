// SLIPSTREAM GP track geometry. World space 0..2600 x 0..1700, units px.

(function () {
  'use strict';

  var points = [
    { x: 420,  y: 1450 },
    { x: 950,  y: 1450 },
    { x: 1450, y: 1450 },
    { x: 1830, y: 1425 },
    { x: 2030, y: 1345 },
    { x: 2130, y: 1220 },
    { x: 2050, y: 1090 },
    { x: 1880, y: 1035 },
    { x: 1990, y: 890  },
    { x: 2125, y: 820  },
    { x: 2095, y: 690  },
    { x: 1925, y: 630  },
    { x: 1995, y: 505  },
    { x: 2140, y: 445  },
    { x: 2090, y: 310  },
    { x: 1800, y: 205  },
    { x: 1360, y: 175  },
    { x: 930,  y: 205  },
    { x: 625,  y: 320  },
    { x: 455,  y: 515  },
    { x: 400,  y: 750  },
    { x: 505,  y: 965  },
    { x: 700,  y: 1055 },
    { x: 455,  y: 1150 },
    { x: 325,  y: 1300 },
    { x: 330,  y: 1440 }
  ];

  // Nearest point on segment AB with squared distance, so the global minimum is
  // found without square roots inside the loop.
  function segQuery(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var len2 = dx * dx + dy * dy;
    var t = 0;
    if (len2 > 0) {
      t = ((px - ax) * dx + (py - ay) * dy) / len2;
      if (t < 0) t = 0; else if (t > 1) t = 1;
    }
    var qx = ax + t * dx, qy = ay + t * dy;
    var ex = px - qx, ey = py - qy;
    return { x: qx, y: qy, d2: ex * ex + ey * ey };
  }

  function nearestOnCenterline(x, y) {
    var best = null, n = points.length;
    for (var i = 0; i < n; i++) {
      var a = points[i], b = points[(i + 1) % n];
      var q = segQuery(x, y, a.x, a.y, b.x, b.y);
      if (!best || q.d2 < best.d2) best = q;
    }
    best.dist = Math.sqrt(best.d2);
    return best;
  }

  // AI racing line: one averaging pass over the cyclic centerline, which cuts
  // each corner slightly. The loop is closed, so no endpoints are pinned.
  function smoothLine(src) {
    var n = src.length, out = [];
    for (var i = 0; i < n; i++) {
      var prev = src[(i - 1 + n) % n], here = src[i], nxt = src[(i + 1) % n];
      out.push({
        x: here.x * 0.3 + (prev.x + nxt.x) * 0.35,
        y: here.y * 0.3 + (prev.y + nxt.y) * 0.35
      });
    }
    return out;
  }

  var p0 = points[0], p1 = points[1];
  var startAngle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
  var lane = 16, gap = 34;

  window.TRACK = {
    width: 90,
    points: points,
    startLine: { x: p0.x, y: p0.y, angle: startAngle },
    sectors: [
      { x: 1880, y: 1035 },
      { x: 2140, y: 445  },
      { x: 1360, y: 175  },
      { x: 455,  y: 515  }
    ],
    spawns: [
      { x: p0.x - gap,     y: p0.y - lane, angle: startAngle },
      { x: p0.x - gap * 2, y: p0.y + lane, angle: startAngle },
      { x: p0.x - gap * 3, y: p0.y - lane, angle: startAngle }
    ],
    theme: {
      grass: '#2e7d43',
      asphalt: '#3a3f44',
      kerb: '#d32f2f',
      sky: '#20242b'
    }
  };

  window.RACING_LINE = smoothLine(points);

  window.isPointOnTrack = function (x, y) {
    return nearestOnCenterline(x, y).dist <= window.TRACK.width / 2;
  };

  window.nearestTrackPoint = function (x, y) {
    var q = nearestOnCenterline(x, y);
    return { x: q.x, y: q.y, dist: q.dist };
  };
})();
