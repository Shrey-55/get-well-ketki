/* persistent Love Bank state in localStorage */
window.App = window.App || {};
App.State = (function () {
  const KEY = 'ketkiLoveBank_v1';
  const DEFAULTS = {
    kisses: 0,
    hugs: 0,
    flowerPoints: 0,
    bouquets: 0,
    redeemed: { kisses: 0, hugs: 0 },
    best: { injection: 0, dodge: 0, boss: 0 }
  };
  // flower points needed to redeem ONE bouquet (intentionally high)
  const FLOWER_COST = 200;

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return Object.assign({}, DEFAULTS, JSON.parse(raw),
        { redeemed: Object.assign({}, DEFAULTS.redeemed, (JSON.parse(raw).redeemed || {})),
          best: Object.assign({}, DEFAULTS.best, (JSON.parse(raw).best || {})) });
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }

  return {
    get() { return data; },
    flowerCost() { return FLOWER_COST; },
    add(field, amount) {
      data[field] = (data[field] || 0) + amount;
      save();
      return data[field];
    },
    setBest(game, score) {
      if (score > (data.best[game] || 0)) { data.best[game] = score; save(); return true; }
      return false;
    },
    redeem(field) {
      if (data[field] > 0) { data[field]--; data.redeemed[field] = (data.redeemed[field] || 0) + 1; save(); return true; }
      return false;
    },
    redeemBouquet() {
      if (data.flowerPoints >= FLOWER_COST) {
        data.flowerPoints -= FLOWER_COST;
        data.bouquets++;
        save();
        return true;
      }
      return false;
    },
    reset() { data = JSON.parse(JSON.stringify(DEFAULTS)); save(); }
  };
})();
