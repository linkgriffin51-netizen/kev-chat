// 8-ball pool between the phone and Kev's Pi.
// PoolEngine is a line-for-line twin of pool_engine.py on the Pi (only + - * / and sqrt, in the same order),
// so both sides replay a shot the same way. Whoever shoots works out the result; that result travels with the move.
(function (root) {
  "use strict";
  const L = 1000, WD = 500, R = 15, HEAD_X = 250, FOOT_X = 750, FOOT_Y = 250;
  const MAX_SPEED = 34, ROLL = 0.992, DRAG = 0.012, STOP = 0.02, E_BALL = 0.96, E_RAIL = 0.8;
  const CORNER_MOUTH = 50, SIDE_MOUTH = 36;
  const POCKETS = [[0, 0, 38], [500, -6, 31], [1000, 0, 38], [0, 500, 38], [500, 506, 31], [1000, 500, 38]];
  const RACK = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 6, 13, 7, 14, 15];
  const MAX_TICKS = 60 * 40;

  const r2 = (v) => Math.floor(v * 100 + 0.5) / 100;
  const r6 = (v) => Math.floor(v * 1000000 + 0.5) / 1000000;
  const groupOf = (i) => (i >= 1 && i <= 7 ? "solids" : i >= 9 && i <= 15 ? "stripes" : null);
  const other = (p) => (p === "you" ? "kev" : "you");

  function newGame(breaker) {
    const balls = [[0, 220, 250]];
    let k = 0;
    for (let row = 0; row < 5; row++)
      for (let i = 0; i <= row; i++) { balls.push([RACK[k], r2(FOOT_X + row * 26.2), r2(FOOT_Y + (i - row / 2) * 30.2)]); k++; }
    return { v: 1, b: balls, turn: breaker, g: { you: null, kev: null }, bih: 2, brk: 1, win: null, by: null, ev: null };
  }
  const cueOf = (s) => s.b.find((b) => b[0] === 0) || null;

  function canPlace(s, x, y) {
    if (x < R || x > L - R || y < R || y > WD - R) return false;
    if (s.bih === 2 && x > HEAD_X) return false;
    for (const b of s.b) {
      if (b[0] === 0) continue;
      const dx = b[1] - x, dy = b[2] - y;
      if (dx * dx + dy * dy < (2 * R) * (2 * R)) return false;
    }
    return true;
  }
  function _free(balls, x, y, sx, sy) {
    for (let k = 0; k < 40; k++) {
      const cx = x + sx * k, cy = y + sy * k;
      if (cx < R || cx > L - R || cy < R || cy > WD - R) continue;
      let ok = true;
      for (const b of balls) {
        const dx = b[1] - cx, dy = b[2] - cy;
        if (dx * dx + dy * dy < (2 * R + 0.5) * (2 * R + 0.5)) { ok = false; break; }
      }
      if (ok) return [r2(cx), r2(cy)];
    }
    return null;
  }
  function freeSpot(balls, x, y, sx) {
    return _free(balls, x, y, sx, 0) || _free(balls, x, y, -sx, 0) || _free(balls, x, y, 0, 31) || _free(balls, x, y, 0, -31) || [r2(x), r2(y)];
  }

  class Sim {
    constructor(balls, dx, dy, power) {
      this.b = balls.map((b) => [b[0], +b[1], +b[2], 0, 0]);
      const sp = MAX_SPEED * power;
      for (const b of this.b) if (b[0] === 0) { b[3] = dx * sp; b[4] = dy * sp; }
      this.first = null; this.potted = []; this.ticks = 0; this.done = false;
    }
    step() {
      if (this.done) return;
      let mx = 0;
      for (const b of this.b) { const s = Math.sqrt(b[3] * b[3] + b[4] * b[4]); if (s > mx) mx = s; }
      if (mx === 0 || this.ticks >= MAX_TICKS) { for (const b of this.b) { b[3] = 0; b[4] = 0; } this.done = true; return; }
      let n = Math.ceil(mx / 10); if (n < 1) n = 1;
      for (let s = 0; s < n; s++) {
        for (const b of this.b) { b[1] += b[3] / n; b[2] += b[4] / n; }
        this._walls(); this._pairs(n);
      }
      for (const b of this.b) {
        const s = Math.sqrt(b[3] * b[3] + b[4] * b[4]);
        if (s > 0) {
          const ns = s * ROLL - DRAG;
          if (ns <= STOP) { b[3] = 0; b[4] = 0; } else { const k = ns / s; b[3] *= k; b[4] *= k; }
        }
      }
      this.ticks++;
    }
    _walls() {
      const keep = [];
      for (const b of this.b) {
        const x = b[1], y = b[2];
        let gone = x < -R || x > L + R || y < -R || y > WD + R;
        if (!gone) for (const [px, py, pr] of POCKETS) { const ex = x - px, ey = y - py; if (ex * ex + ey * ey < pr * pr) { gone = true; break; } }
        if (gone) { this.potted.push(b[0]); continue; }
        const mouthY = y < CORNER_MOUTH || y > WD - CORNER_MOUTH;
        const mouthX = x < CORNER_MOUTH || x > L - CORNER_MOUTH || Math.abs(x - 500) < SIDE_MOUTH;
        if (!mouthY) {                               // bounce off the cushion (mirrored, so banks stay true)
          if (x < R && b[3] < 0) { b[1] = R + R - x; b[3] = -b[3] * E_RAIL; }
          else if (x > L - R && b[3] > 0) { b[1] = (L - R) + (L - R) - x; b[3] = -b[3] * E_RAIL; }
        }
        if (!mouthX) {
          if (y < R && b[4] < 0) { b[2] = R + R - y; b[4] = -b[4] * E_RAIL; }
          else if (y > WD - R && b[4] > 0) { b[2] = (WD - R) + (WD - R) - y; b[4] = -b[4] * E_RAIL; }
        }
        keep.push(b);
      }
      this.b = keep;
    }
    _pairs(steps) {
      const bs = this.b, n = bs.length, D = 2 * R;
      for (let i = 0; i < n; i++) {
        const a = bs[i];
        for (let j = i + 1; j < n; j++) {
          const c = bs[j];
          let dx = c[1] - a[1], dy = c[2] - a[2];
          let d2 = dx * dx + dy * dy;
          if (d2 >= D * D) continue;
          if (this.first === null && (a[0] === 0 || c[0] === 0)) this.first = a[0] === 0 ? c[0] : a[0];
          // back both balls up to the moment they touched, so the hit sends the ball the true way
          const ux = (c[3] - a[3]) / steps, uy = (c[4] - a[4]) / steps;
          const uu = ux * ux + uy * uy, pu = dx * ux + dy * uy;
          let s = 0;
          if (uu > 0 && pu < 0) { s = (pu + Math.sqrt(pu * pu - uu * (d2 - D * D))) / uu; if (s > 1) s = 0; }
          const ka = s / steps;
          if (ka > 0) {
            a[1] -= a[3] * ka; a[2] -= a[4] * ka; c[1] -= c[3] * ka; c[2] -= c[4] * ka;
            dx = c[1] - a[1]; dy = c[2] - a[2]; d2 = dx * dx + dy * dy;
          }
          const d = Math.sqrt(d2);
          let nx, ny;
          if (d === 0) { nx = 1; ny = 0; } else { nx = dx / d; ny = dy / d; }
          const ov = (D - d) / 2;
          a[1] -= nx * ov; a[2] -= ny * ov; c[1] += nx * ov; c[2] += ny * ov;
          const rv = (a[3] - c[3]) * nx + (a[4] - c[4]) * ny;
          if (rv > 0) {
            const imp = rv * (1 + E_BALL) / 2;
            a[3] -= imp * nx; a[4] -= imp * ny; c[3] += imp * nx; c[4] += imp * ny;
          }
          if (ka > 0) { a[1] += a[3] * ka; a[2] += a[4] * ka; c[1] += c[3] * ka; c[2] += c[4] * ka; }
        }
      }
    }
    run() { while (!this.done) this.step(); return this; }
  }

  function shotInput(dx, dy, power) {
    const m = Math.sqrt(dx * dx + dy * dy) || 1;
    return { dx: r6(dx / m), dy: r6(dy / m), p: Math.floor(Math.min(1, Math.max(0, power)) * 10000 + 0.5) / 10000 };
  }

  function resolve(before, shooter, sim) {
    const g = { you: before.g.you || null, kev: before.g.kev || null };
    let my = g[shooter];
    const potted = sim.potted.slice(), first = sim.first, brk = !!before.brk;
    const mineLeft = my !== null && before.b.some((b) => groupOf(b[0]) === my);
    let foul = null;
    if (first === null) foul = "nohit";
    else if (!brk) {
      if (my === null) { if (first === 8) foul = "wrong"; }
      else if (mineLeft) { if (groupOf(first) !== my) foul = "wrong"; }
      else if (first !== 8) foul = "wrong";
    }
    if (potted.includes(0)) foul = "scratch";
    const balls = sim.b.map((b) => [b[0], r2(b[1]), r2(b[2])]);
    let win = null, assigned = null;
    if (potted.includes(8)) {
      if (brk) { const [x, y] = freeSpot(balls, FOOT_X, FOOT_Y, 31); balls.push([8, x, y]); }
      else if (my !== null && !mineLeft && foul === null) win = shooter;
      else win = other(shooter);
    }
    const obj = potted.filter((i) => i !== 0 && i !== 8);
    if (win === null && !brk && my === null && foul === null && obj.length) {
      my = groupOf(obj[0]); g[shooter] = my; g[other(shooter)] = my === "solids" ? "stripes" : "solids"; assigned = my;
    }
    let keep = false;
    if (win === null && foul === null) {
      if (brk) keep = potted.some((i) => i !== 0);
      else if (my !== null) keep = obj.some((i) => groupOf(i) === my);
    }
    if (potted.includes(0) && win === null) { const [x, y] = freeSpot(balls, HEAD_X, FOOT_Y, -31); balls.unshift([0, x, y]); }
    balls.sort((a, b) => a[0] - b[0]);
    return { v: 1, b: balls, turn: keep ? shooter : other(shooter), g, bih: foul !== null && win === null ? 1 : 0, brk: 0, win, by: shooter,
             ev: { pot: potted, foul, first, as: assigned, keep } };
  }

  function aimGuide(s, cx, cy, dx, dy) {
    let best = 1e9, hit = null;
    for (const b of s.b) {
      if (b[0] === 0) continue;
      const fx = cx - b[1], fy = cy - b[2];
      const bb = fx * dx + fy * dy, cc = fx * fx + fy * fy - 4 * R * R, disc = bb * bb - cc;
      if (disc >= 0) { const t = -bb - Math.sqrt(disc); if (t > 0 && t < best) { best = t; hit = b; } }
    }
    for (const [lim, v, p] of [[R, dx, cx], [L - R, dx, cx], [R, dy, cy], [WD - R, dy, cy]]) {
      if (v !== 0) { const t = (lim - p) / v; if (t > 0 && t < best) { best = t; hit = null; } }
    }
    return { t: best, hit, gx: cx + dx * best, gy: cy + dy * best };
  }

  function describe(s, me, them) {
    const ev = s.ev || {}, who = s.by === me ? "You" : them;
    if (s.win) return s.win === me ? "You win!" : them + " wins!";
    if (ev.foul === "scratch") return who + " scratched";
    if (ev.foul === "nohit") return who + " missed everything";
    if (ev.foul === "wrong") return who + " hit the wrong ball first";
    const pots = (ev.pot || []).filter((i) => i !== 0);
    if (ev.as) return s.g[me] ? "You're " + s.g[me] : "";
    if (pots.length) return who + " potted " + pots.join(", ");
    return s.by ? who + " didn't pot anything" : "";
  }

  const api = { L, WD, R, HEAD_X, POCKETS, newGame, cueOf, canPlace, freeSpot, Sim, shotInput, resolve, aimGuide, describe, groupOf, other, r2 };
  root.PoolEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

// ---------------------------------------------------------------- the phone's table (portrait, head string at the bottom)
(function (root) {
  "use strict";
  if (typeof document === "undefined") return;
  const E = root.PoolEngine;
  const COLORS = { 1: "#f6c21c", 2: "#1d55c9", 3: "#e0312f", 4: "#6a2fa0", 5: "#f47b20", 6: "#14874f", 7: "#8b2323", 8: "#121212" };
  const colorOf = (id) => COLORS[id > 8 ? id - 8 : id] || "#fff";
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("");

  root.PoolUI = function (opt) {
    const { canvas, wrap, me, them } = opt;
    const ctx = canvas.getContext("2d");
    let game = opt.load() || null;
    if (!game || !game.state) game = { gid: null, seq: 0, ts: 0, state: E.newGame(me), pending: null, queue: [] };
    game.queue = game.queue || [];
    let aim = { dx: 1, dy: 0 }, power = 0, mode = null, lastY = 0, p0y = 0, visible = false;
    let anim = null;            // { sim, t0, kind: "mine"|"replay", msg, before }
    let k = 1, px0 = 0, py0 = 0, tx = 0, ty = 0, cw = 0, ch = 0, dpr = 1, side = 46, gap = 8;
    let sprites = {}, spriteK = 0, newArmed = 0, sendFail = false;

    const save = () => opt.save(game);
    const myTurn = () => !anim && !game.queue.length && game.state.turn === me && !game.state.win && !game.pending;

    // ---------- geometry
    function layout() {
      dpr = Math.min(3, window.devicePixelRatio || 1);
      cw = wrap.clientWidth; ch = wrap.clientHeight;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      canvas.style.width = cw + "px"; canvas.style.height = ch + "px";
      gap = 4;                                    // the table as big as it fits; the side strips take what's left
      k = Math.max(0.05, Math.min((cw - 2 * 26 - 2 * gap - 2) / 560, (ch - 4) / 1060));
      side = Math.max(26, Math.min(50, (cw - 560 * k - 2 * gap - 2) / 2));
      tx = (cw - 560 * k) / 2; ty = (ch - 1060 * k) / 2;
      px0 = tx + 30 * k; py0 = ty + 30 * k;
      if (Math.abs(spriteK - k * dpr) > 0.01) { sprites = {}; spriteK = k * dpr; }
    }
    const sx = (x, y) => px0 + y * k, sy = (x, y) => py0 + (E.L - x) * k;
    const toTable = (X, Y) => [E.L - (Y - py0) / k, (X - px0) / k];
    const powerRect = () => ({ x: tx - gap - side, y: ty + 30 * k, w: side, h: 1000 * k });
    const wheelRect = () => ({ x: tx + 560 * k + gap, y: ty + 30 * k, w: side, h: 1000 * k });

    // ---------- drawing
    function ballSprite(id) {
      if (sprites[id]) return sprites[id];
      const r = E.R * k * dpr, s = Math.ceil(r * 2 + 4), c = document.createElement("canvas");
      c.width = c.height = s;
      const g = c.getContext("2d"), m = s / 2;
      g.save(); g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.clip();
      if (id === 0 || id > 8) { g.fillStyle = "#f7f3ea"; g.fillRect(0, 0, s, s); }
      if (id > 0) { g.fillStyle = colorOf(id); if (id > 8) g.fillRect(0, m - r * 0.56, s, r * 1.12); else g.fillRect(0, 0, s, s); }
      const sh = g.createRadialGradient(m - r * 0.35, m - r * 0.4, r * 0.1, m, m, r * 1.05);
      sh.addColorStop(0, "rgba(255,255,255,.55)"); sh.addColorStop(0.35, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(0,0,0,.38)");
      g.fillStyle = sh; g.fillRect(0, 0, s, s);
      if (id > 0) {
        g.fillStyle = "#fbf8f0"; g.beginPath(); g.arc(m, m, r * 0.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#1a1420"; g.font = "700 " + Math.round(r * (id > 9 ? 0.58 : 0.68)) + "px -apple-system, Helvetica, sans-serif";
        g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(id), m, m + r * 0.04);
      }
      g.restore();
      return (sprites[id] = c);
    }
    function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
    function drawTable() {
      const W = 560 * k, H = 1060 * k;
      const wood = ctx.createLinearGradient(tx, 0, tx + W, 0);
      wood.addColorStop(0, "#4a2716"); wood.addColorStop(0.5, "#6e3c20"); wood.addColorStop(1, "#4a2716");
      ctx.fillStyle = wood; roundRect(tx, ty, W, H, 18 * k); ctx.fill();
      ctx.strokeStyle = "rgba(255,210,160,.18)"; ctx.lineWidth = 1; roundRect(tx + 1, ty + 1, W - 2, H - 2, 18 * k); ctx.stroke();
      const cloth = ctx.createRadialGradient(px0 + 250 * k, py0 + 500 * k, 40 * k, px0 + 250 * k, py0 + 500 * k, 640 * k);
      cloth.addColorStop(0, "#2f86dc"); cloth.addColorStop(1, "#16509a");
      ctx.fillStyle = "#123f7c"; ctx.fillRect(px0 - 9 * k, py0 - 9 * k, 518 * k, 1018 * k);        // the cushions
      ctx.fillStyle = cloth; ctx.fillRect(px0, py0, 500 * k, 1000 * k);
      ctx.fillStyle = "rgba(255,240,210,.85)";                                                   // the sights on the rails
      for (let i = 1; i < 8; i++) if (i !== 4) for (const X of [tx + 15 * k, tx + W - 15 * k]) { ctx.beginPath(); ctx.arc(X, py0 + i * 125 * k, 2.2 * k + 0.6, 0, 7); ctx.fill(); }
      for (let i = 1; i < 4; i++) for (const Y of [ty + 15 * k, ty + H - 15 * k]) { ctx.beginPath(); ctx.arc(px0 + i * 125 * k, Y, 2.2 * k + 0.6, 0, 7); ctx.fill(); }
      ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.lineWidth = 1;                              // the head string and foot spot
      ctx.beginPath(); ctx.moveTo(px0, sy(E.HEAD_X)); ctx.lineTo(px0 + 500 * k, sy(E.HEAD_X)); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.arc(sx(750, 250), sy(750, 250), 2.2, 0, 7); ctx.fill();
      for (const [x, y, pr] of E.POCKETS) {
        const X = sx(x, y), Y = sy(x, y);
        ctx.fillStyle = "#0b0b0e"; ctx.beginPath(); ctx.arc(X, Y, pr * 0.86 * k, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 2; ctx.stroke();
      }
    }
    function drawBalls(list) {
      for (const b of list) {
        const sp = ballSprite(b[0]), w = sp.width / dpr;
        ctx.drawImage(sp, sx(b[1], b[2]) - w / 2, sy(b[1], b[2]) - w / 2, w, w);
      }
    }
    function cueStick(c, pull) {
      const X = sx(c[1], c[2]), Y = sy(c[1], c[2]);
      const ux = aim.dy, uy = -aim.dx;                       // aim direction on screen
      const a0 = (E.R + 6 + pull * 70) * k, a1 = a0 + 420 * k;
      const g = ctx.createLinearGradient(X - ux * a0, Y - uy * a0, X - ux * a1, Y - uy * a1);
      g.addColorStop(0, "#f2e6cf"); g.addColorStop(0.03, "#f2e6cf"); g.addColorStop(0.035, "#2b6fd6"); g.addColorStop(0.06, "#e9c58e");
      g.addColorStop(0.7, "#b07a43"); g.addColorStop(0.72, "#151015"); g.addColorStop(1, "#2a1a14");
      ctx.strokeStyle = g; ctx.lineCap = "round";
      ctx.lineWidth = 5.5 * k + 1.2; ctx.beginPath(); ctx.moveTo(X - ux * a0, Y - uy * a0); ctx.lineTo(X - ux * a1, Y - uy * a1); ctx.stroke();
    }
    function drawAim(s) {
      const c = E.cueOf(s); if (!c) return;
      const gd = E.aimGuide(s, c[1], c[2], aim.dx, aim.dy);
      const X = sx(c[1], c[2]), Y = sy(c[1], c[2]), GX = sx(gd.gx, gd.gy), GY = sy(gd.gx, gd.gy);
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.6; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(GX, GY); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(GX, GY, E.R * k, 0, 7); ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.stroke();
      if (gd.hit) {
        let nx = gd.hit[1] - gd.gx, ny = gd.hit[2] - gd.gy; const m = Math.sqrt(nx * nx + ny * ny) || 1; nx /= m; ny /= m;
        const good = s.g[me] ? E.groupOf(gd.hit[0]) === s.g[me] || (gd.hit[0] === 8 && !s.b.some((b) => E.groupOf(b[0]) === s.g[me])) : gd.hit[0] !== 8 || s.brk;
        const OX = sx(gd.hit[1], gd.hit[2]), OY = sy(gd.hit[1], gd.hit[2]);
        ctx.strokeStyle = good ? "rgba(255,255,255,.9)" : "rgba(255,110,140,.95)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(OX, OY); ctx.lineTo(OX + ny * 150 * k, OY - nx * 150 * k); ctx.stroke();
        const dot = aim.dx * nx + aim.dy * ny; let tx2 = aim.dx - dot * nx, ty2 = aim.dy - dot * ny; const tm = Math.sqrt(tx2 * tx2 + ty2 * ty2);
        if (tm > 0.05) { tx2 /= tm; ty2 /= tm; ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(GX, GY); ctx.lineTo(GX + ty2 * 80 * k * tm, GY - tx2 * 80 * k * tm); ctx.stroke(); }
        if (!good) { ctx.strokeStyle = "rgba(255,110,140,.95)"; ctx.beginPath(); ctx.arc(OX, OY, E.R * k + 2.5, 0, 7); ctx.stroke(); }
      }
      ctx.restore();
    }
    function drawStrips() {
      const p = powerRect();
      const pi = Math.max(3, Math.min(6, (p.w - 18) / 2));
      ctx.fillStyle = "rgba(255,255,255,.06)"; roundRect(p.x + pi, p.y, p.w - 2 * pi, p.h, 12); ctx.fill();
      ctx.strokeStyle = "rgba(200,180,255,.25)"; ctx.lineWidth = 1; ctx.stroke();
      if (power > 0) {
        const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
        g.addColorStop(0, "#9df3d6"); g.addColorStop(0.5, "#ffe38a"); g.addColorStop(1, "#ff5c8a");
        ctx.fillStyle = g; roundRect(p.x + pi, p.y, p.w - 2 * pi, p.h * power, 12); ctx.fill();
      }
      ctx.save(); ctx.translate(p.x + p.w / 2, p.y + p.h / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = power > 0 ? "#1a1030" : "rgba(220,210,255,.55)"; ctx.font = "700 11px -apple-system, Helvetica, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(power > 0 ? Math.round(power * 100) + "%" : "PULL DOWN TO SHOOT", 0, 0); ctx.restore();
      const w = wheelRect();
      const wi = Math.max(3, Math.min(8, (w.w - 18) / 2));
      ctx.fillStyle = "rgba(255,255,255,.06)"; roundRect(w.x + wi, w.y, w.w - 2 * wi, w.h, 12); ctx.fill(); ctx.strokeStyle = "rgba(200,180,255,.25)"; ctx.stroke();
      ctx.save(); roundRect(w.x + wi, w.y, w.w - 2 * wi, w.h, 12); ctx.clip();
      const off = ((aim.fine || 0) * 900) % 14;
      ctx.strokeStyle = "rgba(220,210,255,.35)"; ctx.lineWidth = 2;
      for (let y = w.y - 14 + off; y < w.y + w.h + 14; y += 14) { ctx.beginPath(); ctx.moveTo(w.x + wi + 5, y); ctx.lineTo(w.x + w.w - wi - 5, y); ctx.stroke(); }
      ctx.restore();
      ctx.save(); ctx.translate(w.x + w.w / 2, w.y + w.h / 2); ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "rgba(220,210,255,.75)"; ctx.font = "700 11px -apple-system, Helvetica, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("FINE AIM", 0, 0); ctx.restore();
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cw, ch);
      drawTable();
      const s = game.state;
      const list = anim ? anim.sim.b : s.b;
      if (myTurn()) {
        drawAim(s);
        const c = E.cueOf(s);
        if (s.bih && c) {
          const X = sx(c[1], c[2]), Y = sy(c[1], c[2]), pulse = 0.5 + 0.5 * Math.sin(performance.now() / 260);
          ctx.strokeStyle = "rgba(157,243,214," + (0.5 + 0.4 * pulse) + ")"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(X, Y, E.R * k + 5 + pulse * 3, 0, 7); ctx.stroke();
          if (s.bih === 2) { ctx.fillStyle = "rgba(157,243,214,.06)"; ctx.fillRect(px0, sy(E.HEAD_X), 500 * k, E.HEAD_X * k); }
        }
      }
      drawBalls(list);
      if (myTurn()) { const c = E.cueOf(s); if (c) cueStick(c, power); }
      drawStrips();
    }

    // ---------- the loop
    let raf = 0;
    function frame(now) {
      raf = 0;
      if (anim) {
        const due = Math.floor((now - anim.t0) / (1000 / 60));
        let n = 0;
        while (anim.sim.ticks < due && !anim.sim.done && n++ < 600) anim.sim.step();
        if (anim.sim.done) finishAnim();
      } else if (game.queue.length && visible) startReplay();
      draw();
      if (visible) raf = requestAnimationFrame(frame);
    }
    function kick() { if (visible && !raf) raf = requestAnimationFrame(frame); }

    // ---------- shots
    function shoot(p) {
      const sh = E.shotInput(aim.dx, aim.dy, p);
      const before = clone(game.state);
      if (!game.gid) { game.gid = rid(); game.seq = 0; }
      anim = { sim: new E.Sim(before.b, sh.dx, sh.dy, sh.p), t0: performance.now(), kind: "mine", before, shot: sh };
      opt.onChange();
    }
    function finishAnim() {
      const a = anim; anim = null;
      if (a.kind === "mine") {
        const after = E.resolve(a.before, me, a.sim);
        game.seq += 1; game.ts = Date.now(); game.state = after;
        game.pending = { kind: "pool", from: me, gid: game.gid, seq: game.seq, before: a.before, shot: a.shot, after, ts: game.ts };
        save(); sendPending();
      } else {
        game.state = a.msg.after; game.seq = a.msg.seq; game.ts = a.msg.ts || Date.now(); save();
      }
      opt.onChange();
    }
    async function sendPending() {
      if (!game.pending) return;
      sendFail = false; opt.onChange();
      try { await opt.send(game.pending); game.pending = null; save(); }
      catch (e) { sendFail = true; }
      opt.onChange();
    }
    function startReplay() {
      const m = game.queue.shift(); save();
      if (!m || !m.before || !m.shot) { if (m && m.after) { game.state = m.after; game.seq = m.seq; save(); } return; }
      anim = { sim: new E.Sim(m.before.b, m.shot.dx, m.shot.dy, m.shot.p), t0: performance.now(), kind: "replay", msg: m };
      opt.onChange();
    }
    // a move arriving over the link (from Kev, or from my other screen)
    function receive(m) {
      if (!m || !m.gid || !m.after || typeof m.seq !== "number") return false;
      if (m.from === me) {                                 // my own move echoed back: it's out
        if (game.pending && game.pending.gid === m.gid && game.pending.seq === m.seq) { game.pending = null; sendFail = false; save(); opt.onChange(); }
        if (m.gid !== game.gid || m.seq <= game.seq) return false;
      }
      const lastSeq = game.queue.length ? game.queue[game.queue.length - 1].seq : game.seq;
      if (m.gid !== game.gid) {
        if (game.gid && (m.ts || 0) < (game.ts || 0) && !game.state.win) return false;   // an older game crossing ours
        game = { gid: m.gid, seq: m.seq - 1, ts: m.ts || Date.now(), state: m.before || m.after, pending: null, queue: [m] };
      } else if (m.seq > lastSeq) game.queue.push(m);
      else return false;
      save(); kick(); opt.onChange();
      return true;
    }

    // ---------- touch
    function local(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    const inRect = (r, X, Y) => X >= r.x && X <= r.x + r.w && Y >= r.y - 10 && Y <= r.y + r.h + 10;
    function aimAt(X, Y) {
      const c = E.cueOf(game.state); if (!c) return;
      const [x, y] = toTable(X, Y); const dx = x - c[1], dy = y - c[2], m = Math.sqrt(dx * dx + dy * dy);
      if (m > 3) { aim = { dx: dx / m, dy: dy / m, fine: aim.fine || 0 }; }
    }
    canvas.addEventListener("pointerdown", (e) => {
      if (anim) { anim.t0 -= 100000; return; }               // tap to skip ahead
      if (!myTurn()) return;
      canvas.setPointerCapture(e.pointerId);
      const [X, Y] = local(e), s = game.state, c = E.cueOf(s);
      if (inRect(powerRect(), X, Y)) { mode = "power"; p0y = Y; power = 0; }
      else if (inRect(wheelRect(), X, Y)) { mode = "fine"; lastY = Y; }
      else if (s.bih && c && Math.hypot(X - sx(c[1], c[2]), Y - sy(c[1], c[2])) < E.R * k + 22) mode = "place";
      else { mode = "aim"; aimAt(X, Y); }
      kick();
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!mode) return;
      const [X, Y] = local(e), s = game.state;
      if (mode === "power") power = Math.max(0, Math.min(1, (Y - p0y) / (powerRect().h * 0.75)));
      else if (mode === "fine") {
        const a = (Y - lastY) * 0.0012; lastY = Y;
        const ca = Math.cos(a), sa = Math.sin(a);
        aim = { dx: aim.dx * ca - aim.dy * sa, dy: aim.dx * sa + aim.dy * ca, fine: (aim.fine || 0) + a };
      } else if (mode === "place") {
        let [x, y] = toTable(X, Y);
        x = Math.max(E.R, Math.min(s.bih === 2 ? E.HEAD_X : E.L - E.R, x)); y = Math.max(E.R, Math.min(E.WD - E.R, y));
        if (E.canPlace(s, x, y)) { const c = E.cueOf(s); c[1] = E.r2(x); c[2] = E.r2(y); }
      } else if (mode === "aim") aimAt(X, Y);
    });
    const up = () => {
      if (mode === "power" && power > 0.03 && myTurn()) shoot(power);
      if (mode === "place") save();
      mode = null; power = 0;
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", () => { mode = null; power = 0; });
    window.addEventListener("resize", () => { if (visible) { layout(); kick(); } });
    if (root.ResizeObserver) new ResizeObserver(() => { if (visible) { layout(); kick(); } }).observe(wrap);   // the table follows its space

    function newGame() {
      if (game.gid && !game.state.win && Date.now() > newArmed) { newArmed = Date.now() + 3000; opt.onChange(); return; }
      newArmed = 0;
      game = { gid: null, seq: 0, ts: 0, state: E.newGame(me), pending: null, queue: [] };
      aim = { dx: 1, dy: 0 }; save(); opt.onChange(); kick();
    }

    function status() {
      const s = game.state;
      if (anim && anim.kind === "replay") return { turn: them + " is shooting…", who: "them" };
      if (anim) return { turn: "\u00a0", who: "me" };
      if (game.queue.length) return { turn: them + " took a shot", who: "them" };
      if (game.pending) return { turn: sendFail ? "Not sent · tap to try again" : "Sending your shot…", who: "me", fail: sendFail };
      if (s.win) return { turn: s.win === me ? "You win! 🎉" : them + " wins", who: s.win === me ? "me" : "them", over: true };
      if (s.turn === me) return { turn: (s.brk ? "Your break" : "Your turn") + (s.bih === 1 ? " · ball in hand" : ""), who: "me" };
      return { turn: them + "'s turn", who: "them" };
    }

    return {
      show(v) { visible = v; if (v) { layout(); kick(); } },
      receive, newGame, retry: sendPending, status,
      get game() { return game; },
      newArmed: () => Date.now() < newArmed,
      lastLine() {
        if (!game.gid && !anim) return "Break to start a game with " + them;
        return E.describe(game.state, me, them);
      },
      myTurnWaiting: () => !game.state.win && game.state.turn === me && !!game.gid,
      rects: () => ({ power: powerRect(), wheel: wheelRect(), table: { x: px0, y: py0, k } }),
    };
  };
})(typeof window !== "undefined" ? window : globalThis);
