/* ==========================================================================
   storage.js — LƯU / TẢI / XUẤT / NHẬP TIẾN TRÌNH
   - Lưu bằng localStorage (luôn bọc try/catch vì có thể bị trình duyệt chặn)
   - Xuất file .json để chuyển máy, nhập lại bằng file đó
   ========================================================================== */
window.DF = window.DF || {};
(function (DF) {
  'use strict';
  const C = DF.CONFIG;
  const KEY = 'dragonFarmEnglish.save.v1';
  const APP_ID = 'dragon-farm-english';

  const todayStr = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  const Storage = DF.Storage = {
    available: true,

    // Dữ liệu nhiệm vụ / bộ đếm của một ngày
    newDaily(date) {
      return { date, newWords: 0, harvest: 0, feed: 0, learn: 0, review: 0, claimed: {}, reviewBonus: false, limitNotified: false };
    },

    // Trạng thái game mới tinh
    defaultState() {
      return {
        app: APP_ID,
        version: 1,
        createdAt: Date.now(),
        coins: C.START_COINS,
        plotsUnlocked: C.START_PLOTS,
        plots: new Array(C.MAX_PLOTS).fill(null),   // mỗi ô: null hoặc {cropId, plantedAt, readyAt, witherAt}
        inventory: {},                              // { carrot: 3, ... }
        dragons: [DF.makeDragon('fire', C.FIRST_EGG_HATCH)],
        words: {},                                  // { wordId: {box, due, learnedAt, reviews, correct, wrong, last} }
        pending: [],                                // từ mới đã nhận nhưng chưa làm quiz
        daily: this.newDaily(todayStr()),
        streak: { count: 0, lastDate: null, best: 0, claimed: [] },
        stats: { planted: 0, harvested: 0, fed: 0, learned: 0, reviewed: 0, coinsEarned: 0 },
        settings: { sound: true, autoSpeak: true, speechRate: 0.9, demo: false, dailyLimit: C.DAILY_NEW_WORDS },
        customArt: {},                              // { typeId: dataURL } ảnh riêng người chơi tải lên
        seenIntro: false
      };
    },

    // Ghép dữ liệu cũ/nhập vào với mặc định, sửa các trường thiếu hoặc sai kiểu
    normalize(obj) {
      const d = this.defaultState();
      if (!obj || typeof obj !== 'object') return d;
      const s = Object.assign({}, d, obj);
      s.app = APP_ID;
      s.coins = Number.isFinite(+s.coins) ? Math.max(0, +s.coins) : d.coins;
      s.plotsUnlocked = Math.min(C.MAX_PLOTS, Math.max(C.START_PLOTS, parseInt(s.plotsUnlocked, 10) || C.START_PLOTS));
      const plots = Array.isArray(s.plots) ? s.plots.slice(0, C.MAX_PLOTS) : [];
      while (plots.length < C.MAX_PLOTS) plots.push(null);
      s.plots = plots.map(p => (p && DF.CROPS_BY_ID[p.cropId] && p.readyAt) ? p : null);
      s.inventory = (s.inventory && typeof s.inventory === 'object') ? s.inventory : {};
      s.dragons = Array.isArray(s.dragons) ? s.dragons.filter(x => x && DF.DRAGON_BY_ID[x.typeId]) : d.dragons;
      if (!s.dragons.length) s.dragons = d.dragons;
      s.words = (s.words && typeof s.words === 'object') ? s.words : {};
      s.pending = Array.isArray(s.pending) ? s.pending.filter(id => DF.VOCAB_BY_ID && DF.VOCAB_BY_ID[id] && !s.words[id]) : [];
      s.daily = Object.assign(this.newDaily(todayStr()), s.daily || {});
      s.streak = Object.assign({}, d.streak, s.streak || {});
      if (!Array.isArray(s.streak.claimed)) s.streak.claimed = [];
      s.stats = Object.assign({}, d.stats, s.stats || {});
      s.settings = Object.assign({}, d.settings, s.settings || {});
      s.customArt = (s.customArt && typeof s.customArt === 'object') ? s.customArt : {};
      Object.keys(s.customArt).forEach(k => {
        if (!DF.DRAGON_BY_ID[k] || !/^data:image\//.test(String(s.customArt[k]))) delete s.customArt[k];
      });
      return s;
    },

    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) return this.normalize(JSON.parse(raw));
      } catch (e) {
        console.warn('Không đọc được dữ liệu lưu:', e);
        this.available = false;
      }
      return this.defaultState();
    },

    save(state) {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
        this.available = true;
        return true;
      } catch (e) {
        if (this.available) console.warn('Không lưu được vào localStorage:', e);
        this.available = false;
        return false;
      }
    },

    clear() {
      try { localStorage.removeItem(KEY); } catch (e) { /* bỏ qua */ }
    },

    // Tải file lưu về máy
    exportFile(state) {
      const data = JSON.stringify(Object.assign({ exportedAt: new Date().toISOString() }, state), null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dragon-farm-save-${todayStr()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },

    // Đọc nội dung file lưu → trả về state hợp lệ (ném lỗi nếu sai định dạng)
    importText(text) {
      const obj = JSON.parse(text);
      if (!obj || obj.app !== APP_ID) throw new Error('File không phải file lưu của Dragon Farm English');
      return this.normalize(obj);
    }
  };
})(window.DF);
