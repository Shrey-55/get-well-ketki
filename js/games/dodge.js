/* Game 2: Drill Dodge — slide your little tooth to dodge drills & catch the love */
window.App = window.App || {};
App.Games = App.Games || {};
App.Games.dodge = (function () {

  function start(env) {
    const { canvas, overlay, setStat, onEnd } = env;
    let dim = App.GameUtil.fitCanvas(canvas);
    let ctx = dim.ctx, W = dim.w, H = dim.h;

    function layout() { dim = App.GameUtil.fitCanvas(canvas); ctx = dim.ctx; W = dim.w; H = dim.h; }
    function sizeChanged() { const r = canvas.parentElement.getBoundingClientRect(); return Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1; }
    window.addEventListener('resize', layout);

    const player = { x: W / 2, y: 0, r: 0 };
    let objs = [];           // {x,y,vy,type,spin}
    let lives = 3, time = 0, running = false, spawnT = 0, invuln = 0;
    let session = { kisses: 0, hugs: 0, flowerPoints: 0 };

    function pr() { return Math.min(W, H) * 0.085; }

    function spawn() {
      const R = pr();
      const x = R + Math.random() * (W - R * 2);
      const level = Math.floor(time / 15);
      const speed = (H * 0.32) * (1 + time * 0.03) * (1 + level * 0.12);
      const roll = Math.random();
      let type;
      if (roll < 0.58) type = 'drill';
      else if (roll < 0.74) type = 'kisses';
      else if (roll < 0.88) type = 'hugs';
      else type = 'flowerPoints';
      objs.push({ x, y: -R, vy: speed * (type === 'drill' ? 1 : 0.85), type, spin: 0 });
    }

    function update(dt) {
      if (!running) return;
      time += dt;
      setStat('⏱ ' + Math.floor(time) + '  ' + '❤️'.repeat(lives));
      if (invuln > 0) invuln -= dt;

      spawnT -= dt;
      const rate = Math.max(0.38, 0.95 - time * 0.018 - Math.floor(time / 15) * 0.05);
      if (spawnT <= 0) { spawn(); spawnT = rate; }

      const R = pr(); player.r = R; player.y = H - R * 1.4;
      const r = canvas.getBoundingClientRect();
      for (let i = objs.length - 1; i >= 0; i--) {
        const o = objs[i];
        o.y += o.vy * dt; o.spin += dt * 8;
        if (o.y > H + R) { objs.splice(i, 1); continue; }
        const d = Math.hypot(o.x - player.x, o.y - player.y);
        if (d < R * 1.25) {
          if (o.type === 'drill') {
            if (invuln <= 0) {
              lives--; invuln = 1.1;
              App.Audio.play('hurt');
              App.FX.burst(r.left + player.x, r.top + player.y, 6, ['💢', '😣', '💥']);
              objs.splice(i, 1);
              if (lives <= 0) { finish(); return; }
            }
          } else {
            App.FX.flyToken(o.type, r.left + o.x, r.top + o.y, 1);
            session[o.type] += 1;
            objs.splice(i, 1);
          }
        }
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fff0f8'); g.addColorStop(1, '#eee6ff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      objs.forEach(o => o.type === 'drill' ? drawDrill(o) : drawToken(o));
      drawTooth(player.x, player.y, pr(), invuln > 0 && Math.floor(invuln * 12) % 2 === 0);
    }

    function drawTooth(x, y, R, blink) {
      ctx.save(); ctx.translate(x, y);
      if (blink) ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ffd0e4'; ctx.lineWidth = R * 0.12;
      ctx.beginPath();
      ctx.moveTo(-R * 0.9, -R * 0.5);
      ctx.quadraticCurveTo(-R, -R * 1.1, 0, -R * 1.05);
      ctx.quadraticCurveTo(R, -R * 1.1, R * 0.9, -R * 0.5);
      ctx.quadraticCurveTo(R * 0.95, R * 0.4, R * 0.45, R * 0.5);
      ctx.quadraticCurveTo(R * 0.3, R * 1.05, R * 0.12, R * 0.5);
      ctx.quadraticCurveTo(0, R * 0.95, -R * 0.12, R * 0.5);
      ctx.quadraticCurveTo(-R * 0.3, R * 1.05, -R * 0.45, R * 0.5);
      ctx.quadraticCurveTo(-R * 0.95, R * 0.4, -R * 0.9, -R * 0.5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // face
      ctx.fillStyle = '#5a3a55';
      ctx.beginPath(); ctx.arc(-R * 0.3, -R * 0.2, R * 0.1, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(R * 0.3, -R * 0.2, R * 0.1, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb3cd';
      ctx.beginPath(); ctx.arc(-R * 0.45, R * 0.05, R * 0.13, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(R * 0.45, R * 0.05, R * 0.13, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5a3a55'; ctx.lineWidth = R * 0.08; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, R * 0.02, R * 0.22, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.restore();
    }

    function drawDrill(o) {
      const R = pr();
      ctx.save(); ctx.translate(o.x, o.y);
      // handle
      ctx.fillStyle = '#9aa3b2'; ctx.fillRect(-R * 0.35, -R * 0.9, R * 0.7, R * 1.1);
      ctx.fillStyle = '#c2c9d6'; ctx.fillRect(-R * 0.35, -R * 0.9, R * 0.7, R * 0.3);
      // spinning bit
      ctx.fillStyle = '#7d8696';
      ctx.beginPath(); ctx.moveTo(-R * 0.3, R * 0.2); ctx.lineTo(R * 0.3, R * 0.2); ctx.lineTo(0, R * 0.95); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = R * 0.06;
      const s = Math.sin(o.spin) * R * 0.2;
      ctx.beginPath(); ctx.moveTo(-R * 0.18 + s, R * 0.4); ctx.lineTo(R * 0.18 + s, R * 0.55); ctx.stroke();
      ctx.restore();
    }

    function drawToken(o) {
      const R = pr();
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(Math.sin(o.spin) * 0.3);
      ctx.globalAlpha = 1; ctx.fillStyle = '#000';
      ctx.font = `${R * 1.5}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(o.type === 'kisses' ? '💋' : o.type === 'hugs' ? '🤗' : '🌸', 0, 0);
      ctx.restore();
    }

    function move(e) {
      const r = canvas.getBoundingClientRect();
      player.x = Math.max(pr(), Math.min(W - pr(), e.clientX - r.left));
    }

    function finish() {
      running = false; ctrl.stop();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerdown', move);
      window.removeEventListener('resize', layout);
      const score = Math.floor(time);
      const fp = Math.floor(time * 1.5);
      if (fp > 0) { App.State.add('flowerPoints', fp); session.flowerPoints += fp; }
      const prevBest = App.State.get().best.dodge;
      const isBest = App.State.setBest('dodge', score);
      App.Audio.play(score > 5 ? 'win' : 'lose');
      App.FX.refreshCounters();
      onEnd({
        emoji: '🦷', title: isBest ? 'Survivor superstar!' : 'You did so well!',
        msg: `You dodged for ${score} seconds and caught so much love. ${isBest ? 'New record! ' : ''}I'm so proud of you, baby. 🫶`,
        score, best: Math.max(prevBest, score), session
      });
    }

    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerdown', move);
    setStat('⏱ 0  ❤️❤️❤️');
    const ctrl = App.GameUtil.loop(dt => { if (sizeChanged()) layout(); update(dt); draw(); });
    player.x = W / 2; player.y = H - pr() * 1.4; draw();
    App.GameUtil.countdown(overlay, () => { running = true; });

    return { stop() { running = false; ctrl.stop(); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerdown', move); window.removeEventListener('resize', layout); } };
  }

  return { title: 'Drill Dodge', start };
})();
