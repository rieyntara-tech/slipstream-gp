(function () {
  'use strict';
  const W = 1280, H = 720;
  function fmt(t) {
    if (!isFinite(t) || t < 0) t = 0;
    const m = Math.floor(t / 60), s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }
  function ord(n) {
    const v = n % 100;
    return v >= 11 && v <= 13 ? n + 'th' : n + (['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  }
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function panel(ctx, x, y, w, h) {
    rrect(ctx, x, y, w, h, 10);
    ctx.fillStyle = 'rgba(12,14,20,0.72)';
    ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.stroke();
  }
  function text(ctx, s, x, y, font, col, align) {
    ctx.font = font; ctx.fillStyle = col;
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function drawMap(ctx, x, y, w, h, state, player) {
    const pts = window.TRACK && window.TRACK.points;
    if (!pts || pts.length < 2) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      minX = Math.min(minX, pts[i].x); minY = Math.min(minY, pts[i].y);
      maxX = Math.max(maxX, pts[i].x); maxY = Math.max(maxY, pts[i].y);
    }
    const s = Math.min((w - 16) / Math.max(1, maxX - minX), (h - 16) / Math.max(1, maxY - minY));
    const ox = x + (w - (maxX - minX) * s) / 2, oy = y + (h - (maxY - minY) * s) / 2;
    const X = function (p) { return ox + (p.x - minX) * s; };
    const Y = function (p) { return oy + (p.y - minY) * s; };
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.beginPath(); ctx.moveTo(X(pts[0]), Y(pts[0]));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(X(pts[i]), Y(pts[i]));
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.60)'; ctx.stroke();
    const a = pts[0], b = pts[1];
    const dx = X(b) - X(a), dy = Y(b) - Y(a), len = Math.hypot(dx, dy) || 1;
    ctx.beginPath();
    ctx.moveTo(X(a) - dy / len * 7, Y(a) + dx / len * 7);
    ctx.lineTo(X(a) + dy / len * 7, Y(a) - dx / len * 7);
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    const cars = state.cars || [];
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (!c || !isFinite(c.x) || !isFinite(c.y)) continue;
      const me = player && (c === player || c.name === player.name);
      ctx.beginPath(); ctx.arc(X(c), Y(c), me ? 5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.70)'; ctx.fill();
      ctx.beginPath(); ctx.arc(X(c), Y(c), me ? 4 : 3, 0, Math.PI * 2);
      ctx.fillStyle = me ? '#ffffff' : (c.color || '#bbbbbb'); ctx.fill();
    }
    ctx.restore();
  }
  window.drawHUD = function (ctx, state, playerCar) {
    const total = state.totalLaps || 3;
    const lap = Math.min(state.lap || (playerCar && playerCar.lap) || 1, total);
    const pos = state.position || (playerCar && playerCar.position) || 1;
    const kmh = Math.round(((playerCar && playerCar.speed) || 0) * 0.6);
    panel(ctx, 20, 20, 240, 48);
    text(ctx, 'LAP ' + lap + '/' + total, 36, 45, 'bold 28px Arial,sans-serif', '#ffffff');
    panel(ctx, W / 2 - 70, 20, 140, 72);
    text(ctx, ord(pos), W / 2, 41, 'bold 26px Arial,sans-serif', '#ffd54a', 'center');
    text(ctx, fmt(state.lapTime), W / 2, 67, 'bold 15px Arial,sans-serif', 'rgba(255,255,255,0.75)', 'center');
    panel(ctx, W - 260, 20, 240, 76);
    text(ctx, kmh + ' km/h', W - 38, 48, 'bold 28px Arial,sans-serif', '#ffffff', 'right');
    rrect(ctx, W - 240, 70, 202, 10, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    ctx.save(); ctx.clip();
    const g = ctx.createLinearGradient(W - 240, 0, W - 38, 0);
    g.addColorStop(0, '#39e0a0'); g.addColorStop(0.6, '#ffd54a'); g.addColorStop(1, '#ff5a4a');
    ctx.fillStyle = g; ctx.fillRect(W - 240, 70, 202 * Math.min(1, kmh / 300), 10);
    ctx.restore();
    panel(ctx, W - 208, H - 148, 196, 136);
    drawMap(ctx, W - 200, H - 140, 180, 120, state, playerCar);
  };
  window.drawCountdown = function (ctx, n) {
    const go = n <= 0, t = (Date.now() % 1000) / 1000;
    const k = go ? 1.2 - 0.2 * t : 1 + 0.45 * Math.pow(1 - t, 3);
    const label = go ? 'GO!' : String(n);
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(k, k);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 150px Arial,sans-serif';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(0,0,0,0.60)';
    ctx.strokeText(label, 0, 0);
    ctx.fillStyle = go ? '#4dff88' : '#ffffff';
    ctx.fillText(label, 0, 0);
    ctx.restore();
  };
  window.drawResults = function (ctx, results) {
    const rows = Array.isArray(results) ? results : [];
    const pw = 520, rowH = 34, ph = 120 + rows.length * rowH;
    const px = (W - pw) / 2, py = (H - ph) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, px, py, pw, ph);
    text(ctx, 'RACE RESULTS', W / 2, py + 36, 'bold 30px Arial,sans-serif', '#ffffff', 'center');
    let y = py + 64;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || {}, hot = i === 0;
      if (hot) {
        rrect(ctx, px + 12, y - 6, pw - 24, rowH - 6, 6);
        ctx.fillStyle = 'rgba(255,213,74,0.16)'; ctx.fill();
      }
      text(ctx, String(i + 1), px + 36, y + 10, 'bold 20px Arial,sans-serif', 'rgba(255,255,255,0.6)', 'center');
      text(ctx, String(r.name || 'Player'), px + 90, y + 10,
        (hot ? 'bold ' : '') + '19px Arial,sans-serif', hot ? '#ffd54a' : '#ffffff');
      text(ctx, fmt(r.time), px + pw - 36, y + 10,
        '18px Courier New,monospace', hot ? '#ffd54a' : 'rgba(255,255,255,0.85)', 'right');
      y += rowH;
    }
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(Date.now() / 400);
    text(ctx, 'Press R to restart', W / 2, py + ph - 30, 'bold 20px Arial,sans-serif', '#ffffff', 'center');
    ctx.restore();
  };
})();
