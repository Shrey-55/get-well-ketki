/* hub: navigation, launching games, the reward modal, and the Love Bank */
(function () {
  const A = window.App;
  let currentGame = null;     // active game control {stop()}
  let currentName = null;

  const screens = {
    home: document.getElementById('screen-home'),
    game: document.getElementById('screen-game'),
    bank: document.getElementById('screen-bank')
  };

  function showScreen(name) {
    if (currentGame && name !== 'game') { currentGame.stop(); currentGame = null; }
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name].classList.add('active');
    if (name === 'bank') renderBank();
  }

  /* ---------- launching a game ---------- */
  function launchGame(name) {
    A.Audio.unlock();
    currentName = name;
    showScreen('game');
    const canvas = document.getElementById('game-canvas');
    const overlay = document.getElementById('game-overlay');
    overlay.innerHTML = '';
    document.getElementById('hud-title').textContent = A.Games[name].title;
    document.getElementById('hud-stat').textContent = '';
    // small delay so the stage has laid out before sizing the canvas
    requestAnimationFrame(() => {
      currentGame = A.Games[name].start({
        canvas, overlay,
        setStat: txt => { document.getElementById('hud-stat').textContent = txt; },
        onEnd: showResult
      });
    });
  }

  /* ---------- modal ---------- */
  const modal = document.getElementById('modal');
  function openModal(cfg) {
    document.getElementById('modal-emoji').textContent = cfg.emoji || '💖';
    document.getElementById('modal-title').textContent = cfg.title || '';
    document.getElementById('modal-msg').innerHTML = cfg.msg || '';
    const rw = document.getElementById('modal-rewards');
    rw.innerHTML = '';
    (cfg.rewards || []).forEach((r, i) => {
      const p = document.createElement('div');
      p.className = 'reward-pill';
      p.style.animationDelay = (i * 0.08) + 's';
      p.textContent = r;
      rw.appendChild(p);
    });
    const btns = modal.querySelector('.modal-btns');
    btns.innerHTML = '';
    (cfg.buttons || []).forEach(b => {
      const el = document.createElement('button');
      el.textContent = b.label;
      if (b.ghost) el.className = 'ghost';
      el.onclick = () => { A.Audio.play('click'); b.onClick(); };
      btns.appendChild(el);
    });
    modal.classList.remove('modal-hidden');
  }
  function closeModal() { modal.classList.add('modal-hidden'); }

  function showResult(res) {
    const s = res.session || {};
    const rewards = [];
    if (s.kisses) rewards.push('💋 ' + s.kisses);
    if (s.hugs) rewards.push('🤗 ' + s.hugs);
    if (s.flowerPoints) rewards.push('🌸 ' + s.flowerPoints);
    if (!rewards.length) rewards.push('💕 love');
    let msg = res.msg || '';
    if (!res.hideScore) msg += `<br><br><b>Score: ${res.score}</b>` + (res.best ? ` &middot; Best: ${res.best}` : '');
    openModal({
      emoji: res.emoji, title: res.title, msg, rewards,
      buttons: [
        { label: 'Play again', onClick: () => { closeModal(); launchGame(currentName); } },
        { label: 'Home', ghost: true, onClick: () => { closeModal(); showScreen('home'); } }
      ]
    });
  }

  /* ---------- Love Bank ---------- */
  function renderBank() {
    A.FX.refreshCounters();
    const d = A.State.get();
    const cost = A.State.flowerCost();
    const wrap = document.getElementById('bank-cards');
    wrap.innerHTML = '';

    wrap.appendChild(bankCard('💋', 'Kisses', `${d.kisses} saved up` + (d.redeemed.kisses ? ` · ${d.redeemed.kisses} redeemed` : ''),
      'Redeem a kiss', d.kisses <= 0, () => {
        if (A.State.redeem('kisses')) { A.Audio.play('kiss'); coupon('💋', 'One Kiss', 'Redeemable with Shrey, anytime you want. 😘'); renderBank(); }
      }));

    wrap.appendChild(bankCard('🤗', 'Hugs', `${d.hugs} saved up` + (d.redeemed.hugs ? ` · ${d.redeemed.hugs} redeemed` : ''),
      'Redeem a hug', d.hugs <= 0, () => {
        if (A.State.redeem('hugs')) { A.Audio.play('kiss'); coupon('🤗', 'One Big Hug', 'The squeeze-you-tight kind. Redeemable with Shrey. 🫂'); renderBank(); }
      }));

    const canBouquet = d.flowerPoints >= cost;
    wrap.appendChild(bankCard('🌸', 'Flowers', `${d.flowerPoints} / ${cost} petals · ${d.bouquets} bouquet${d.bouquets === 1 ? '' : 's'} grown`,
      `Grow a bouquet (${cost}🌸)`, !canBouquet, () => {
        if (A.State.redeemBouquet()) { A.Audio.play('win'); A.FX.burst(window.innerWidth / 2, window.innerHeight / 2, 18, ['🌸', '🌷', '💐', '🌹', '✨']); coupon('💐', 'A Real Bouquet', 'Shrey owes you actual flowers. Show him this! 💐'); renderBank(); }
      }, true));

    // flower garden
    const garden = document.getElementById('flower-garden');
    garden.innerHTML = '';
    const flowers = ['🌸', '🌷', '🌹', '🌻', '🌼'];
    for (let i = 0; i < d.bouquets; i++) {
      const f = document.createElement('span');
      f.textContent = flowers[i % flowers.length];
      garden.appendChild(f);
    }
  }

  function bankCard(emoji, name, count, actionLabel, disabled, onClick, flower) {
    const card = document.createElement('div');
    card.className = 'bank-card';
    card.innerHTML = `<div class="bc-emoji">${emoji}</div>
      <div class="bc-body"><div class="bc-name">${name}</div><div class="bc-count">${count}</div></div>`;
    const btn = document.createElement('button');
    btn.className = 'bc-action' + (flower ? ' flower' : '');
    btn.textContent = actionLabel;
    btn.disabled = disabled;
    btn.onclick = onClick;
    card.appendChild(btn);
    return card;
  }

  function coupon(emoji, title, text) {
    openModal({
      emoji, title: 'Coupon: ' + title,
      msg: `${text}<br><br><small>📸 send a selfie with this screenshot to redeem 🥰</small>`,
      rewards: [],
      buttons: [{ label: 'Aww 🥰', onClick: closeModal }]
    });
  }

  /* ---------- wiring ---------- */
  function init() {
    A.FX.spawnBgHearts();
    A.FX.refreshCounters();

    document.body.addEventListener('click', e => {
      const gameBtn = e.target.closest('[data-game]');
      const scrBtn = e.target.closest('[data-screen]');
      if (gameBtn) { A.Audio.play('click'); launchGame(gameBtn.getAttribute('data-game')); }
      else if (scrBtn) { A.Audio.play('click'); showScreen(scrBtn.getAttribute('data-screen')); }
    });

    // top counters jump to bank
    document.querySelectorAll('.counter').forEach(c => c.addEventListener('click', () => { A.Audio.play('click'); showScreen('bank'); }));

    const st = document.getElementById('sound-toggle');
    st.addEventListener('click', () => {
      const on = A.Audio.toggle();
      st.textContent = on ? '🔊' : '🔇';
      st.classList.toggle('off', !on);
    });

    document.getElementById('reset-btn').addEventListener('click', () => {
      if (confirm('Start your Love Bank fresh? This clears your saved kisses, hugs & flowers.')) {
        A.State.reset(); A.FX.refreshCounters(); renderBank();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
