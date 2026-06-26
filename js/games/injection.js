/* Game 1: Injection Flick — two goofy dentists scurry around; swipe to fling
   injections at them. Direct hits make them yelp and bolt. */
window.App = window.App || {};
App.Games = App.Games || {};
App.Games.injection = (function () {

  const DURATION = 40;
  const GRAV = 900;

  function start(env) {
    const { canvas, overlay, setStat, onEnd } = env;
    let dim = App.GameUtil.fitCanvas(canvas);
    let ctx = dim.ctx, W = dim.w, H = dim.h;
    function layout() { dim = App.GameUtil.fitCanvas(canvas); ctx = dim.ctx; W = dim.w; H = dim.h; place(); }
    function sizeChanged() { const r = canvas.parentElement.getBoundingClientRect(); return Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1; }
    window.addEventListener('resize', layout);

    let launcher = { x: 0, y: 0 };
    function place() { launcher.x = W / 2; launcher.y = H - Math.min(W, H) * 0.12; }
    place();

    const caps = ['#c9b6ff', '#ffb3d1', '#9bd1ff', '#a8f0d8', '#ffd9a8'];
    function dr() { return Math.min(W, H) * 0.1; }
    function newDentist() {
      const R = dr();
      return {
        x: R + Math.random() * (W - R * 2),
        y: R * 1.4 + Math.random() * (H * 0.45),
        vx: 0, vy: 0, retarget: 0, legPhase: Math.random() * 6,
        state: 'normal', hitTimer: 0, cap: caps[Math.floor(Math.random() * caps.length)]
      };
    }
    let dentists = [newDentist(), newDentist()];
    let shots = [];
    let aiming = false, aimStart = null, aimCur = null;
    let score = 0, combo = 0, hits = 0, time = DURATION, running = false;
    let session = { kisses: 0, hugs: 0, flowerPoints: 0 };

    function level() { return Math.floor((DURATION - time) / 15); }
    function retargetDentist(d, R) {
      const speed = Math.min(W, H) * (0.22 + (DURATION - time) / DURATION * 0.25) * (1 + level() * 0.22);
      const ang = Math.random() * Math.PI * 2;
      d.vx = Math.cos(ang) * speed;
      d.vy = Math.sin(ang) * speed * 0.7;
      d.retarget = Math.max(0.32, (0.55 - level() * 0.08)) + Math.random() * 0.9;
    }

    function update(dt) {
      if (!running) return;
      time -= dt;
      if (time <= 0) { time = 0; return finish(); }
      setStat('⏱ ' + Math.ceil(time) + '   💯 ' + score);
      const R = dr();
      // a third dentist joins the chaos in the final stretch
      if (time <= DURATION - 30 && dentists.length < 3) {
        const nd = newDentist(); retargetDentist(nd, R); dentists.push(nd);
        App.FX.toast('a third dentist! 💉');
      }
      const topB = R * 1.3, botB = H * 0.62;

      dentists.forEach(d => {
        d.legPhase += dt * 14;
        if (d.state === 'hit') {
          d.hitTimer -= dt;
          if (d.hitTimer <= 0) Object.assign(d, newDentist());
          return;
        }
        d.retarget -= dt;
        if (d.retarget <= 0) retargetDentist(d, R);
        d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.x < R) { d.x = R; d.vx = Math.abs(d.vx); }
        if (d.x > W - R) { d.x = W - R; d.vx = -Math.abs(d.vx); }
        if (d.y < topB) { d.y = topB; d.vy = Math.abs(d.vy); }
        if (d.y > botB) { d.y = botB; d.vy = -Math.abs(d.vy); }
      });

      const rect = canvas.getBoundingClientRect();
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.vy += GRAV * dt;
        s.x += s.vx * dt; s.y += s.vy * dt; s.spin += dt * 18;
        if (s.y > H + 40 || s.x < -40 || s.x > W + 40) { shots.splice(i, 1); continue; }
        for (const d of dentists) {
          if (d.state === 'hit') continue;
          if (Math.hypot(s.x - d.x, s.y - d.y) < R * 0.92) {
            shots.splice(i, 1);
            hitDentist(d, rect);
            break;
          }
        }
      }
    }

    function hitDentist(d, rect) {
      d.state = 'hit'; d.hitTimer = 0.7; d.vx = 0; d.vy = 0;
      hits++; combo++; score += 10 + combo * 2;
      App.Audio.play('hit'); App.Audio.play('yelp');
      const sx = rect.left + d.x, sy = rect.top + d.y;
      App.FX.burst(sx, sy, 7, ['💥', '⭐', '😵', '🌸']);
      App.FX.flyToken('flowerPoints', sx, sy, 2); session.flowerPoints += 2;
      if (combo > 0 && combo % 3 === 0) { App.FX.flyToken('kisses', sx, sy - 10, 1); session.kisses++; App.FX.toast('💋 combo x' + combo + '!'); }
      if (hits % 8 === 0) { App.FX.flyToken('hugs', sx, sy - 20, 1); session.hugs++; }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#eafff6'); g.addColorStop(1, '#ffe9f4');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const R = dr();

      // aim guide
      if (aiming && aimStart && aimCur) {
        const v = aimVec();
        ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(255,111,165,.6)'; ctx.lineWidth = 3;
        ctx.beginPath();
        let px = launcher.x, py = launcher.y, vx = v.x, vy = v.y;
        ctx.moveTo(px, py);
        for (let t = 0; t < 22; t++) { px += vx * 0.03; py += vy * 0.03; vy += GRAV * 0.03; ctx.lineTo(px, py); if (py > H) break; }
        ctx.stroke(); ctx.setLineDash([]);
      }

      dentists.forEach(d => App.Art.dentist(ctx, d.x, d.y, R, { cap: d.cap, state: d.state, legPhase: d.legPhase, sweat: d.state !== 'hit' }));
      shots.forEach(s => drawInjection(s.x, s.y, R * 0.7, Math.atan2(s.vy, s.vx)));
      drawLauncher(R);
    }

    function drawLauncher(R) {
      // a little tray with a ready injection
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.ellipse(launcher.x, launcher.y + R * 0.55, R * 1.1, R * 0.4, 0, 0, 7); ctx.fill();
      drawInjection(launcher.x, launcher.y, R * 0.8, -Math.PI / 2 + (aiming ? 0 : 0));
    }

    function drawInjection(x, y, s, ang) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang - Math.PI / 2);
      ctx.fillStyle = '#cfeaff'; rr(ctx, -s * 0.22, -s, s * 0.44, s * 1.5, s * 0.1); ctx.fill();
      ctx.fillStyle = '#9bd1ff'; ctx.fillRect(-s * 0.22, -s * 0.2, s * 0.44, s * 0.5);
      ctx.strokeStyle = '#bcbcc8'; ctx.lineWidth = s * 0.12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, s * 0.5); ctx.lineTo(0, s * 1.15); ctx.stroke();
      ctx.fillStyle = '#ff9ec4'; rr(ctx, -s * 0.32, -s * 1.15, s * 0.64, s * 0.22, s * 0.08); ctx.fill();
      ctx.restore();
    }
    function rr(ctx, x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    function pos(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function aimVec() {
      let dx = aimCur.x - aimStart.x, dy = aimCur.y - aimStart.y;
      const len = Math.hypot(dx, dy);
      if (len < 6) return { x: 0, y: -Math.min(W, H) }; // tap = straight up
      const power = Math.min(1, len / (H * 0.5));
      const speed = (Math.min(W, H) * 1.6) * (0.5 + power);
      return { x: (dx / len) * speed, y: (dy / len) * speed };
    }
    function down(e) { if (!running) return; aiming = true; aimStart = pos(e); aimCur = aimStart; }
    function move(e) { if (aiming) aimCur = pos(e); }
    function up() {
      if (!aiming || !running) { aiming = false; return; }
      const v = aimVec();
      shots.push({ x: launcher.x, y: launcher.y, vx: v.x, vy: v.y, spin: 0 });
      App.Audio.play('throw');
      aiming = false; aimStart = aimCur = null;
    }

    function finish() {
      running = false; ctrl.stop(); detach();
      const bonus = Math.floor(score / 220);
      if (bonus > 0) { App.State.add('kisses', bonus); session.kisses += bonus; }
      const prev = App.State.get().best.injection;
      const isBest = App.State.setBest('injection', score);
      App.Audio.play('win'); App.FX.refreshCounters();
      onEnd({
        emoji: '💉', title: isBest ? 'Sharpshooter, cutie!' : 'Got those dentists!',
        msg: `You nailed ${hits} dentists for ${score} points. ${isBest ? "New best! " : ''}Vent it all out, my love. 💕`,
        score, best: Math.max(prev, score), session
      });
    }

    function attach() {
      canvas.addEventListener('pointerdown', down);
      canvas.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    }
    function detach() {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('resize', layout);
    }

    attach();
    setStat('⏱ ' + DURATION + '   💯 0');
    const ctrl = App.GameUtil.loop(dt => { if (sizeChanged()) layout(); update(dt); draw(); });
    draw();
    App.GameUtil.countdown(overlay, () => { running = true; dentists.forEach(d => retargetDentist(d, dr())); });

    return { stop() { running = false; ctrl.stop(); detach(); } };
  }

  return { title: 'Injection Flick', start };
})();
