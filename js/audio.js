/* tiny WebAudio sound engine — no asset files, works offline on GitHub Pages */
window.App = window.App || {};
App.Audio = (function () {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!enabled) return;
    const c = ensure(); if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, c.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur + 0.02);
  }

  function chord(freqs, dur, type, vol) {
    freqs.forEach(f => tone(f, dur, type, (vol || 0.14)));
  }

  const sfx = {
    throw:  () => tone(680, 0.12, 'triangle', 0.12, 220),
    hit:    () => { tone(180, 0.12, 'square', 0.16, 90); tone(420, 0.08, 'triangle', 0.1); },
    yelp:   () => tone(900, 0.16, 'sawtooth', 0.1, 1500),
    pop:    () => tone(520, 0.1, 'sine', 0.14, 760),
    coin:   () => { tone(880, 0.07, 'square', 0.12); setTimeout(() => tone(1180, 0.1, 'square', 0.12), 70); },
    kiss:   () => { tone(700, 0.09, 'sine', 0.14, 1100); setTimeout(() => tone(1000, 0.12, 'sine', 0.12, 1400), 80); },
    hurt:   () => tone(160, 0.22, 'sawtooth', 0.16, 70),
    win:    () => chord([523, 659, 784, 1046], 0.5, 'triangle', 0.12),
    lose:   () => { tone(400, 0.18, 'sine', 0.14, 260); setTimeout(() => tone(260, 0.3, 'sine', 0.14, 160), 150); },
    click:  () => tone(600, 0.06, 'sine', 0.1, 800),
    bossHit:() => { tone(140, 0.1, 'square', 0.18, 80); tone(300, 0.06, 'sawtooth', 0.1); }
  };

  return {
    play(name) { (sfx[name] || function () {})(); },
    toggle() { enabled = !enabled; if (enabled) ensure(); return enabled; },
    isOn() { return enabled; },
    unlock() { ensure(); }
  };
})();
