/* Game 3: Boss Dentist — he sways side to side, so aim your tapped injections.
   Tap falling drills to swat them away. Fill the MEGA gauge for a giant hit.
   You can't truly lose — it's catharsis with real escalation. */
window.App = window.App || {};
App.Games = App.Games || {};
App.Games.boss = (function () {

  const MAXHP = 150;

  function start(env) {
    const { canvas, overlay, setStat, onEnd } = env;
    let dim = App.GameUtil.fitCanvas(canvas);
    let ctx = dim.ctx, W = dim.w, H = dim.h;
    function layout() { dim = App.GameUtil.fitCanvas(canvas); ctx = dim.ctx; W = dim.w; H = dim.h; }
    function sizeChanged() { const r = canvas.parentElement.getBoundingClientRect(); return Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1; }
    window.addEventListener('resize', layout);

    let hp = MAXHP, time = 0, running = false, defeated = false;
    let flinch = 0, swayPhase = 0, shake = 0, stun = 0, focus = 100;
    let combo = 0, comboTimer = 0, mega = 0, totalDmg = 0;
    let shots = [], drills = [];
    let drillTimer = 1.5, mK = 0, mH = 0;
    let session = { kisses: 0, hugs: 0, flowerPoints: 0 };

    function R() { return Math.min(W, H) * 0.17; }
    function lvl() { return Math.floor(time / 15); }
    function phase() { const p = hp / MAXHP; return p > 0.66 ? 1 : p > 0.33 ? 2 : 3; }
    function capColor() { return phase() === 1 ? '#9bd1ff' : phase() === 2 ? '#ffd08a' : '#ff8aa8'; }
    function bossX() {
      const amp = ((phase() === 1 ? 0.12 : phase() === 2 ? 0.24 : 0.33) + lvl() * 0.03) * W;
      const sp = (phase() === 1 ? 1.1 : phase() === 2 ? 1.8 : 2.6) * (1 + lvl() * 0.12);
      return W / 2 + Math.sin(swayPhase * sp) * Math.min(amp, W * 0.42);
    }
    function bossY() { return H * 0.28; }

    function update(dt) {
      if (!running && !defeated) return;
      if (!defeated) {
        time += dt; swayPhase += dt;
        if (flinch > 0) flinch -= dt;
        if (shake > 0) shake -= dt;
        if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) combo = 0; }
        if (stun > 0) stun -= dt;
        focus = Math.min(100, focus + dt * 6);
        setStat('💪 ' + Math.max(0, Math.ceil(hp / MAXHP * 100)) + '%');

        // spawn drills (phase 2+)
        if (phase() >= 2) {
          drillTimer -= dt;
          const gap = phase() === 2 ? 1.5 : 0.95;
          if (drillTimer <= 0) {
            drillTimer = gap / (1 + lvl() * 0.25) + Math.random() * 0.6;
            const r = R();
            drills.push({ x: bossX() + (Math.random() * r - r / 2), y: bossY() + r * 0.5, vy: H * (0.28 + Math.random() * 0.12), spin: 0 });
          }
        }
      }

      const rect = canvas.getBoundingClientRect();
      // shots travel up
      const bx = bossX(), by = bossY(), r = R();
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        if (s.mega) {
          s.x += (bx - s.x) * Math.min(1, dt * 6);
          s.y += (by - s.y) * Math.min(1, dt * 4);
          if (Math.hypot(s.x - bx, s.y - by) < r * 0.6) { shots.splice(i, 1); hitBoss(30, rect, true); }
          continue;
        }
        s.y += s.vy * dt; s.spin += dt * 20;
        if (!defeated && s.y < by + r * 0.7 && s.y > by - r && Math.abs(s.x - bx) < r * 0.85) {
          shots.splice(i, 1); hitBoss(5 + combo * 0.4, rect, false); continue;
        }
        if (s.y < -40) shots.splice(i, 1);
      }
      // drills fall
      for (let i = drills.length - 1; i >= 0; i--) {
        const d = drills[i]; d.y += d.vy * dt; d.spin += dt * 12;
        if (d.y > H + 30) {
          drills.splice(i, 1);
          if (!defeated) { focus -= 25; shake = 0.4; App.Audio.play('hurt'); if (focus <= 0) { focus = 60; stun = 1.2; App.FX.toast('😵 dazed! shake it off'); } }
        }
      }
    }

    function hitBoss(dmg, rect, isMega) {
      hp -= dmg; totalDmg += dmg; flinch = 0.18;
      App.Audio.play(isMega ? 'win' : 'bossHit');
      const bx = bossX() + rect.left, by = bossY() + rect.top;
      App.FX.burst(bx, by, isMega ? 18 : 5, isMega ? ['💥', '💖', '⭐', '🌸', '✨'] : ['💥', '💢', '😖']);
      if (!isMega) { combo++; comboTimer = 1.0; mega = Math.min(1, mega + 0.1); if (combo % 8 === 0) App.FX.toast('🔥 ' + combo + ' combo!'); }
      else { mega = 0; }
      App.FX.flyToken('flowerPoints', bx + 16, by, 1); session.flowerPoints++;
      if (totalDmg - mK >= 18) { mK = totalDmg; App.FX.flyToken('kisses', bx, by, 1); session.kisses++; }
      if (totalDmg - mH >= 42) { mH = totalDmg; App.FX.flyToken('hugs', bx, by, 1); session.hugs++; }
      if (hp <= 0 && !defeated) win();
    }

    function tap(e) {
      if (!running || defeated || stun > 0) { if (stun > 0) App.Audio.play('lose'); return; }
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      // tapping a drill swats it
      const r = R();
      for (let i = drills.length - 1; i >= 0; i--) {
        if (Math.hypot(px - drills[i].x, py - drills[i].y) < r * 0.7) {
          drills.splice(i, 1); App.Audio.play('pop');
          App.FX.burst(rect.left + px, rect.top + py, 5, ['💨', '✨', '🛡️']);
          App.FX.flyToken('flowerPoints', rect.left + px, rect.top + py, 1); session.flowerPoints++;
          return;
        }
      }
      // otherwise fire an injection
      if (mega >= 1) { shots.push({ x: W / 2, y: H, mega: true }); App.Audio.play('throw'); App.FX.toast('💉 MEGA INJECTION!'); }
      else { shots.push({ x: px, y: H, vy: -H * 1.9, spin: 0, mega: false }); App.Audio.play('throw'); }
    }

    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
      ctx.clearRect(-12, -12, W + 24, H + 24);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#ffe9f2'); g.addColorStop(1, phase() === 3 ? '#ffd0c4' : '#ffe0d0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      const bx = bossX(), by = defeated ? by_fall() : bossY(), r = R();
      App.Art.dentist(ctx, bx, by, r, { cap: capColor(), coat: true, sweat: !defeated, state: (defeated ? 'hit' : (flinch > 0 ? 'hit' : 'normal')), tilt: flinch > 0 && !defeated ? Math.sin(flinch * 60) * 0.06 : 0 });

      drills.forEach(d => drawDrill(d.x, d.y, r * 0.42, d.spin));
      shots.forEach(s => drawInjection(s.x, s.y, (s.mega ? r * 0.9 : r * 0.4)));

      // health bar
      bar(W * 0.15, H * 0.05, W * 0.7, 16, hp / MAXHP, '#ff5e93', '#ffd0e0');
      // focus + mega gauges (bottom)
      bar(W * 0.1, H - 30, W * 0.36, 12, focus / 100, '#7ad6b0', '#d8f5ea');
      label('focus', W * 0.1, H - 36);
      bar(W * 0.54, H - 30, W * 0.36, 12, mega, '#ff9e3d', '#ffe3c4');
      label(mega >= 1 ? 'MEGA READY!' : 'mega', W * 0.54, H - 36);

      if (running && !defeated) {
        ctx.fillStyle = 'rgba(90,58,85,.55)'; ctx.font = `700 ${Math.min(W, H) * 0.04}px Baloo 2, Quicksand`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('tap to fire · swat the drills! 💉', W / 2, 4);
      }
      ctx.restore();
    }
    let _fall = -1;
    function by_fall() { if (_fall < 0) _fall = bossY(); _fall += (H + R() - _fall) * 0.06; return _fall; }

    function bar(x, y, w, h, frac, fg, bg) {
      ctx.fillStyle = 'rgba(255,255,255,.7)'; rr(x - 3, y - 3, w + 6, h + 6, 8); ctx.fill();
      ctx.fillStyle = bg; rr(x, y, w, h, 6); ctx.fill();
      ctx.fillStyle = fg; rr(x, y, w * Math.max(0, Math.min(1, frac)), h, 6); ctx.fill();
    }
    function label(t, x, y) { ctx.fillStyle = 'rgba(90,58,85,.7)'; ctx.font = '700 11px Baloo 2, Quicksand'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(t, x, y); }

    function drawDrill(x, y, s, spin) {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#9aa3b2'; ctx.fillRect(-s * 0.35, -s * 0.9, s * 0.7, s * 1.1);
      ctx.fillStyle = '#c2c9d6'; ctx.fillRect(-s * 0.35, -s * 0.9, s * 0.7, s * 0.3);
      ctx.fillStyle = '#7d8696'; ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.2); ctx.lineTo(s * 0.3, s * 0.2); ctx.lineTo(0, s * 0.95); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = s * 0.08;
      ctx.beginPath(); ctx.moveTo(-s * 0.18 + Math.sin(spin) * s * 0.2, s * 0.45); ctx.lineTo(s * 0.18 + Math.sin(spin) * s * 0.2, s * 0.6); ctx.stroke();
      ctx.restore();
    }
    function drawInjection(x, y, s) {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#cfeaff'; rr(-s * 0.22, -s, s * 0.44, s * 1.5, s * 0.1); ctx.fill();
      ctx.fillStyle = '#9bd1ff'; ctx.fillRect(-s * 0.22, -s * 0.2, s * 0.44, s * 0.5);
      ctx.strokeStyle = '#bcbcc8'; ctx.lineWidth = s * 0.12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, -s * 1.5); ctx.stroke();
      ctx.fillStyle = '#ff9ec4'; rr(-s * 0.32, s * 0.5, s * 0.64, s * 0.22, s * 0.08); ctx.fill();
      ctx.restore();
    }
    function rr(x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    function win() {
      defeated = true;
      const rect = canvas.getBoundingClientRect();
      App.Audio.play('win');
      App.FX.burst(W / 2 + rect.left, bossY() + rect.top, 28, ['💖', '💕', '🎉', '🌸', '✨', '💋']);
      App.State.add('kisses', 5); session.kisses += 5;
      App.State.add('hugs', 3); session.hugs += 3;
      const speedBonus = Math.max(0, 50 - Math.floor(time)) * 2;
      const fp = 60 + speedBonus; App.State.add('flowerPoints', fp); session.flowerPoints += fp;
      App.State.setBest('boss', Math.max(1, Math.round(2000 / Math.max(8, time))));
      App.FX.refreshCounters();
      setTimeout(() => onEnd({
        emoji: '🏆', title: 'YOU BEAT HIM!',
        msg: `Down goes the bad dentist! 😈➡️😵 You wore him out in ${Math.floor(time)}s. You're my hero, cutie-patootie. 💕`,
        score: Math.floor(totalDmg), best: 0, session, hideScore: true
      }), 1400);
    }

    canvas.addEventListener('pointerdown', tap);
    setStat('💪 100%');
    const ctrl = App.GameUtil.loop(dt => { if (sizeChanged()) layout(); update(dt); draw(); });
    draw();
    App.GameUtil.countdown(overlay, () => { running = true; });

    return { stop() { running = false; defeated = true; ctrl.stop(); canvas.removeEventListener('pointerdown', tap); window.removeEventListener('resize', layout); } };
  }

  return { title: 'Boss Dentist', start };
})();
