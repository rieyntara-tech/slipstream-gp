(function () {
  'use strict';

  function pathOf(pts) {
    var p = new Path2D();
    p.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) p.lineTo(pts[i].x, pts[i].y);
    p.closePath();
    return p;
  }

  function angleAt(pts, i) {
    var a = pts[Math.max(0, i - 1)];
    var b = pts[Math.min(pts.length - 1, i + 1)];
    return Math.atan2(b.y - a.y, b.x - a.x);
  }

  function startPose(pts) {
    var sl = typeof TRACK !== 'undefined' ? TRACK.startLine : null;
    if (typeof sl === 'number' && pts[sl]) {
      return { x: pts[sl].x, y: pts[sl].y, a: angleAt(pts, sl) };
    }
    if (sl && typeof sl === 'object') {
      var i = typeof sl.index === 'number' ? sl.index : 0, base = pts[i] || pts[0];
      return {
        x: sl.x != null ? sl.x : base.x,
        y: sl.y != null ? sl.y : base.y,
        a: sl.angle != null ? sl.angle : angleAt(pts, i)
      };
    }
    return { x: pts[0].x, y: pts[0].y, a: angleAt(pts, 0) };
  }

  window.drawTrack = function (ctx, camX, camY) {
    var T = typeof TRACK !== 'undefined' ? TRACK : {}, pts = T.points || [], theme = T.theme || {}, w = T.width || 120;

    ctx.save();
    ctx.fillStyle = theme.grass || '#2f7d32';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.translate(-camX, -camY);

    if (pts.length >= 2) {
      var path = pathOf(pts);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.strokeStyle = theme.kerbWhite || '#ededed';
      ctx.lineWidth = w + 8;
      ctx.stroke(path);
      ctx.strokeStyle = theme.kerbRed || '#cf2b2b';
      ctx.setLineDash([20, 20]);
      ctx.stroke(path);
      ctx.setLineDash([]);

      ctx.strokeStyle = theme.asphalt || '#3b3f45';
      ctx.lineWidth = w;
      ctx.stroke(path);

      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      for (var k = 1; k < 3; k++) {
        var i = Math.floor((pts.length - 1) * k / 3);
        ctx.save();
        ctx.translate(pts[i].x, pts[i].y);
        ctx.rotate(angleAt(pts, i));
        ctx.beginPath();
        ctx.moveTo(0, -w / 2);
        ctx.lineTo(0, w / 2);
        ctx.stroke();
        ctx.restore();
      }

      var s = startPose(pts);
      var sq = w / 10;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.a);
      for (var r = 0; r < 2; r++) {
        for (var c = 0; c < 10; c++) {
          ctx.fillStyle = (r + c) % 2 ? '#151515' : '#fdfdfd';
          ctx.fillRect(-sq + r * sq, -w / 2 + c * sq, sq, sq);
        }
      }
      ctx.restore();
    }

    ctx.restore();
  };

  window.drawCar = function (ctx, car, camX, camY) {
    var L = 34, W = 18;

    ctx.save();
    ctx.translate(car.x - camX, car.y - camY);

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 3, L / 2 + 1, W / 2 + 1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(car.angle || 0);

    if ((car.speed || 0) > 400) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      for (var i = 0; i < 3; i++) {
        var y = -W / 2 + 3 + i * 6;
        ctx.beginPath();
        ctx.moveTo(-L / 2 - 4, y);
        ctx.lineTo(-L / 2 - 16 - (i % 2) * 8, y);
        ctx.stroke();
      }
    }

    ctx.beginPath();
    ctx.roundRect(-L / 2, -W / 2, L, W, 6);
    ctx.fillStyle = car.color || '#e33b3b';
    ctx.fill();

    ctx.fillStyle = 'rgba(12,16,20,0.65)';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = car.color || '#e33b3b';
    ctx.fillRect(-L / 2 - 1, -W / 2 + 1, 5, 3);
    ctx.fillRect(-L / 2 - 1, W / 2 - 4, 5, 3);

    if (car.braking) {
      ctx.fillStyle = '#ff2a2a';
      ctx.fillRect(-L / 2, -W / 2 + 3, 3, 3);
      ctx.fillRect(-L / 2, W / 2 - 6, 3, 3);
    }

    ctx.restore();
  };
})();
