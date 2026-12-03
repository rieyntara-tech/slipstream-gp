(function () {
  'use strict';

  const W = 1280, H = 720;

  function fmt(t) {
    if (!isFinite(t) || t < 0) t = 0;
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }

  function ordinal(n) {
    const v = n % 100;
    let suf = 'th';
    if (v < 11 || v > 13) {
      const d = n % 10;
      suf = d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th';
    }
    return n + suf;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function panel(ctx, x, y, w, h, r) {
    ctx.save();
    roundRect(ctx, x, y, w, h, r || 10);
    ctx.fillStyle = 'rgba(12, 14, 20, 0.72)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.stroke();
    ctx.restore();
  }

  function text(ctx, str, x, y, font, color, align, baseline) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = baseline || 'alphabetic';
    ctx.fillText(str, x, y);
  }

  window.drawHUD = function (ctx, state, playerCar) {
    const speed = playerCar ? (playerCar.speed || 0) : 0;
    const lap = state.lap || 1;
    const totalLaps = state.totalLaps || 3;
    const pos = state.position || 1;
    const lapTime = state.lapTime || 0;

    // top-left: lap
    panel(ctx, 20, 20, 240, 48);
    text(ctx, 'LAP ' + Math.min(lap, totalLaps) + '/' + totalLaps, 36, 52,
      'bold 28px Arial, sans-serif', '#ffffff', 'left', 'middle');

    // top-center: position
    panel(ctx, W / 2 - 70, 20, 140, 44);
    text(ctx, ordinal(pos), W / 2, 43,
      'bold 26px Arial, sans-serif', '#ffd54a', 'center', 'middle');

    // top-right: speed + bar
    const kmh = Math.round(speed * 0.6);
    panel(ctx, W - 260, 20, 240, 76);
    text(ctx, kmh + ' km/h', W - 38, 48,
      'bold 28px Arial, sans-serif', '#ffffff', 'right', 'middle');
    const barW = 200, barH = 10, barX = W - 240, barY = 68;
    ctx.save();
    roundRect(ctx, barX, barY, barW, barH, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    const fill = Math.max(0, Math.min(1, kmh / 300));
    if (fill > 0.01) {
      ctx.beginPath();
      ctx.rect(barX, barY, barW * fill, barH);
      ctx.clip();
      roundRect(ctx, barX, barY, barW, barH, 5);
      const g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      g.addColorStop(0, '#39e0a0');
      g.addColorStop(0.6, '#ffd54a');
      g.addColorStop(1, '#ff5a4a');
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.restore();
    text(ctx, fmt(lapTime), W - 38, 14,
      'bold 15px Arial, sans-serif', 'rgba(255,255,255,0.75)', 'right', 'bottom');

    // bottom-right: minimap
    const mx = W - 200, my = H - 140, mw = 180, mh = 120;
    panel(ctx, mx - 8, my - 8, mw + 16, mh + 16, 10);
    drawMinimap(ctx, mx, my, mw, mh, state, playerCar);
  };

  function drawMinimap(ctx, x, y, w, h, state, playerCar) {
    const track = window.TRACK;
    const pts = track && Array.isArray(track.points) ? track.points : null;
    if (!pts || pts.length < 2) return;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = 6;
    const sx = (w - pad * 2) / Math.max(1, maxX - minX);
    const sy = (h - pad * 2) / Math.max(1, maxY - minY);
    const s = Math.min(sx, sy);
    const ox = x + (w - (maxX - minX) * s) / 2;
    const oy = y + (h - (maxY - minY) * s) / 2;
    const px = function (p) { return ox + (p.x - minX) * s; };
    const py = function (p) { return oy + (p.y - minY) * s; };

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // track outline
    ctx.beginPath();
    ctx.moveTo(px(pts[0]), py(pts[0]));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(px(pts[i]), py(pts[i]));
    ctx.closePath();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.stroke();

    // start line tick
    const a = pts[0], b = pts[1];
    if (b) {
      const dx = px(b) - px(a), dy = py(b) - py(a);
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const ax = px(a), ay = py(a);
      ctx.beginPath();
      ctx.moveTo(ax - nx * 6, ay - ny * 6);
      ctx.lineTo(ax + nx * 6, ay + ny * 6);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }

    // car dots
    const cars = state.cars || [];
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (!c || typeof c.x !== 'number' || typeof c.y !== 'number') continue;
      const isPlayer = playerCar && (c === playerCar || c.name === playerCar.name);
      const cx = px(c);
      const cy = py(c);
      if (!isFinite(cx) || !isFinite(cy)) continue;
      const r = isPlayer ? 4 : 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = isPlayer ? '#ffffff' : (c.color || '#cccccc');
      ctx.fill();
    }
    ctx.restore();
  }

  window.drawCountdown = function (ctx, n) {
    const label = n > 0 ? String(n) : 'GO!';
    const color = n > 0 ? '#ffffff' : '#4dff88';
    if (n <= 0) {
      // fade handled by caller's own alpha if any; keep crisp otherwise
    }
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.font = 'bold 160px Arial, sans-serif';
    ctx.strokeText(label, W / 2, H / 2);
    ctx.fillStyle = color;
    ctx.fillText(label, W / 2, H / 2);
    ctx.restore();
  };

  window.drawResults = function (ctx, results) {
    const rows = Array.isArray(results) ? results : [];
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, H);

    const pw = 520, rowH = 34, headH = 64, footH = 52;
    const ph = headH + rows.length * rowH + footH + 16;
    const px = (W - pw) / 2, py = (H - ph) / 2;
    panel(ctx, px, py, pw, ph, 16);

    text(ctx, 'RACE RESULTS', W / 2, py + 38,
      'bold 30px Arial, sans-serif', '#ffffff', 'center', 'middle');

    const nameX = px + 90, timeX = px + pw - 40;
    let y = py + headH;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || {};
      const hot = i === 0;
      if (hot) {
        ctx.save();
        roundRect(ctx, px + 12, y - 4, pw - 24, rowH - 4, 6);
        ctx.fillStyle = 'rgba(255, 213, 74, 0.16)';
        ctx.fill();
        ctx.restore();
      }
      const col = hot ? '#ffd54a' : '#ffffff';
      text(ctx, String(i + 1), px + 36, y + rowH / 2 - 2,
        'bold 20px Arial, sans-serif', 'rgba(255,255,255,0.6)', 'center', 'middle');
      text(ctx, String(r.name || 'Player'), nameX, y + rowH / 2 - 2,
        (hot ? 'bold ' : '') + '19px Arial, sans-serif', col, 'left', 'middle');
      text(ctx, fmt(r.time || 0), timeX, y + rowH / 2 - 2,
        '18px Courier New, monospace', hot ? '#ffd54a' : 'rgba(255,255,255,0.85)',
        'right', 'middle');
      y += rowH;
    }

    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(Date.now() / 400);
    text(ctx, 'Press R to restart', W / 2, py + ph - 30,
      'bold 20px Arial, sans-serif', '#ffffff', 'center', 'middle');
    ctx.restore();
  };
})();
