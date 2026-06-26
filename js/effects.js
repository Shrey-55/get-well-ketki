/* shared visual helpers */
window.App = window.App || {};
App.FX = (function () {

  function spawnBgHearts() {
    const wrap = document.getElementById('bg-hearts');
    if (!wrap) return;
    const emojis = ['💕', '💗', '🌸', '💞', '🩷', '✨'];
    for (let i = 0; i < 14; i++) {
      const h = document.createElement('div');
      h.className = 'bgh';
      h.textContent = emojis[i % emojis.length];
      h.style.left = Math.random() * 100 + '%';
      h.style.fontSize = (16 + Math.random() * 18) + 'px';
      h.style.animationDuration = (9 + Math.random() * 10) + 's';
      h.style.animationDelay = (-Math.random() * 16) + 's';
      wrap.appendChild(h);
    }
  }

  // refresh the topbar counters from state
  function refreshCounters(bumpField) {
    const d = App.State.get();
    document.querySelectorAll('[data-bank]').forEach(el => {
      const f = el.getAttribute('data-bank');
      el.textContent = d[f] || 0;
    });
    if (bumpField) {
      const map = { kisses: 'counter-kisses', hugs: 'counter-hugs', flowerPoints: 'counter-flowers' };
      const el = document.getElementById(map[bumpField]);
      if (el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    }
  }

  // fly an emoji token from (x,y) to the relevant topbar counter, then bank it
  const TARGET = { kisses: 'counter-kisses', hugs: 'counter-hugs', flowerPoints: 'counter-flowers' };
  const ICON = { kisses: '💋', hugs: '🤗', flowerPoints: '🌸' };

  function flyToken(field, fromX, fromY, amount) {
    amount = amount || 1;
    const targetEl = document.getElementById(TARGET[field]);
    if (!targetEl) { App.State.add(field, amount); refreshCounters(field); return; }
    const r = targetEl.getBoundingClientRect();
    const tx = r.left + r.width / 2;
    const ty = r.top + r.height / 2;
    const tok = document.createElement('div');
    tok.className = 'fly-token';
    tok.textContent = ICON[field] || '💖';
    tok.style.left = fromX + 'px';
    tok.style.top = fromY + 'px';
    document.body.appendChild(tok);
    const dx = tx - fromX, dy = ty - fromY;
    const midX = dx * 0.4 + (Math.random() * 60 - 30);
    const anim = tok.animate([
      { transform: 'translate(0,0) scale(1.2)', opacity: 1 },
      { transform: `translate(${midX}px, ${dy * 0.35 - 40}px) scale(1)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.4)`, opacity: .5 }
    ], { duration: 720, easing: 'cubic-bezier(.4,0,.5,1)' });
    anim.onfinish = () => {
      tok.remove();
      App.State.add(field, amount);
      refreshCounters(field);
      App.Audio.play(field === 'kisses' ? 'kiss' : 'coin');
    };
  }

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  // confetti-ish hearts burst inside an element rect
  function burst(x, y, count, emojis) {
    emojis = emojis || ['💖', '💕', '✨', '🌸'];
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'fly-token';
      p.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      p.style.left = x + 'px';
      p.style.top = y + 'px';
      document.body.appendChild(p);
      const ang = Math.random() * Math.PI * 2;
      const dist = 60 + Math.random() * 90;
      p.animate([
        { transform: 'translate(0,0) scale(.4)', opacity: 1 },
        { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist - 40}px) scale(1.2)`, opacity: 0 }
      ], { duration: 800 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => p.remove();
    }
  }

  return { spawnBgHearts, refreshCounters, flyToken, toast, burst };
})();

/* shared art: the goofy dentist villain (Option 1 "Classic+") */
App.Art = (function () {
  // draws a dentist centred at (x,y); R = head radius
  function dentist(ctx, x, y, R, opt) {
    opt = opt || {};
    const cap = opt.cap || '#c9b6ff';
    ctx.save();
    ctx.translate(x, y);
    if (opt.tilt) ctx.rotate(opt.tilt);

    // little running legs
    if (opt.legPhase != null) {
      const lp = Math.sin(opt.legPhase);
      ctx.fillStyle = '#ffd9b8';
      ctx.fillRect(-R * 0.42, R * 0.85, R * 0.26, R * 0.45 + lp * R * 0.12);
      ctx.fillRect(R * 0.16, R * 0.85, R * 0.26, R * 0.45 - lp * R * 0.12);
      ctx.fillStyle = '#8b6f9a';
      ctx.fillRect(-R * 0.46, R * 1.2 + lp * R * 0.12, R * 0.34, R * 0.16);
      ctx.fillRect(R * 0.12, R * 1.2 - lp * R * 0.12, R * 0.34, R * 0.16);
    }
    if (opt.coat) {
      ctx.fillStyle = '#eef2f7';
      ctx.beginPath();
      ctx.moveTo(-R * 0.95, R * 0.75); ctx.quadraticCurveTo(-R * 1.2, R * 1.7, -R * 0.6, R * 1.85);
      ctx.lineTo(R * 0.6, R * 1.85); ctx.quadraticCurveTo(R * 1.2, R * 1.7, R * 0.95, R * 0.75);
      ctx.closePath(); ctx.fill();
    }
    // head
    ctx.fillStyle = '#ffd9b8';
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    // cap
    ctx.fillStyle = cap;
    ctx.beginPath(); ctx.arc(0, -R * 0.1, R, Math.PI, 0); ctx.fill();
    ctx.fillRect(-R, -R * 0.16, R * 2, R * 0.2);
    // head-mirror reflector (iconic dentist gear), offset so it doesn't look like an eye
    ctx.fillStyle = '#cfd6e2';
    ctx.beginPath(); ctx.arc(-R * 0.34, -R * 0.5, R * 0.3, 0, 7); ctx.fill();
    ctx.lineWidth = R * 0.06; ctx.strokeStyle = '#8b94a5'; ctx.stroke();
    ctx.fillStyle = '#2b2f3a';
    ctx.beginPath(); ctx.arc(-R * 0.34, -R * 0.5, R * 0.09, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(-R * 0.26, -R * 0.58, R * 0.05, 0, 7); ctx.fill();
    // strap
    ctx.strokeStyle = 'rgba(120,120,140,.5)'; ctx.lineWidth = R * 0.07;
    ctx.beginPath(); ctx.arc(0, -R * 0.2, R * 0.92, Math.PI * 0.62, Math.PI * 1.05); ctx.stroke();
    // mask
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(-R * 0.8, R * 0.1); ctx.lineTo(R * 0.8, R * 0.1);
    ctx.lineTo(R * 0.55, R * 0.9); ctx.lineTo(-R * 0.55, R * 0.9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e7e7ef'; ctx.lineWidth = R * 0.04;
    ctx.beginPath(); ctx.moveTo(-R * 0.7, R * 0.34); ctx.lineTo(R * 0.7, R * 0.34);
    ctx.moveTo(-R * 0.66, R * 0.52); ctx.lineTo(R * 0.66, R * 0.52); ctx.stroke();
    // eyes
    if (opt.state === 'hit') {
      ctx.strokeStyle = '#5a3a2a'; ctx.lineWidth = R * 0.09; ctx.lineCap = 'round';
      [[-R * 0.18], [R * 0.42]].forEach(([ex]) => {
        ctx.beginPath();
        ctx.moveTo(ex - R * 0.13, -R * 0.28); ctx.lineTo(ex + R * 0.13, -R * 0.02);
        ctx.moveTo(ex + R * 0.13, -R * 0.28); ctx.lineTo(ex - R * 0.13, -R * 0.02);
        ctx.stroke();
      });
    } else {
      ctx.strokeStyle = '#5a3a2a'; ctx.lineWidth = R * 0.09; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-R * 0.36, -R * 0.36); ctx.lineTo(-R * 0.06, -R * 0.22);
      ctx.moveTo(R * 0.55, -R * 0.45); ctx.lineTo(R * 0.22, -R * 0.32);
      ctx.stroke();
      ctx.fillStyle = '#5a3a2a';
      ctx.beginPath(); ctx.arc(-R * 0.2, -R * 0.1, R * 0.1, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(R * 0.38, -R * 0.16, R * 0.1, 0, 7); ctx.fill();
    }
    if (opt.sweat) {
      ctx.fillStyle = '#9bd1ff';
      ctx.beginPath(); ctx.arc(R * 0.7, -R * 0.25, R * 0.1, 0, 7); ctx.fill();
    }
    ctx.restore();
    if (opt.state === 'hit') {
      ctx.font = `${R * 0.8}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('💢', x + R * 0.8, y - R * 0.8);
    }
  }
  return { dentist };
})();

/* shared game utilities: hi-dpi canvas sizing, loop runner, countdown */
App.GameUtil = (function () {
  function fitCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: r.width, h: r.height, dpr };
  }

  // returns control with .stop(); calls step(dt) each frame
  function loop(step) {
    let raf, last = performance.now(), running = true;
    function frame(now) {
      if (!running) return;
      let dt = (now - last) / 1000; last = now;
      if (dt > 0.05) dt = 0.05;
      step(dt);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return { stop() { running = false; cancelAnimationFrame(raf); } };
  }

  function countdown(overlay, onGo) {
    let n = 3;
    const el = document.createElement('div');
    el.className = 'countdown';
    overlay.appendChild(el);
    function tick() {
      if (n > 0) {
        el.textContent = n;
        el.style.animation = 'none'; void el.offsetWidth; el.style.animation = 'popIn .5s';
        App.Audio.play('pop');
        n--; setTimeout(tick, 700);
      } else {
        el.textContent = 'GO!';
        App.Audio.play('throw');
        setTimeout(() => { el.remove(); onGo(); }, 500);
      }
    }
    tick();
  }

  return { fitCanvas, loop, countdown };
})();
