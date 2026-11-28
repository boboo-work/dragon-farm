/* ==========================================================================
   game.js — LOGIC GAME (không đụng tới giao diện)
   Trồng cây, thu hoạch, bán, nuôi rồng, nhận từ mới, nhiệm vụ, chuỗi ngày.
   Giao tiếp với giao diện qua DF.bus: 'change', 'toast', 'fx', 'newword'.
   ========================================================================== */
window.DF = window.DF || {};
(function (DF) {
  'use strict';
  const C = DF.CONFIG;
  const G = DF.Game = {};
  const S = () => DF.state;
  const toast = (msg, type) => DF.bus.emit('toast', { msg, type });
  const changed = () => DF.bus.emit('change');
  const sound = name => DF.Audio.play(name);

  // Tốc độ thời gian: 1 (thật) hoặc DEMO_SPEED (demo)
  G.speed = () => (S().settings.demo ? C.DEMO_SPEED : 1);

  G.addCoins = function (n) {
    if (!n) return;
    S().coins += n;
    if (n > 0) S().stats.coinsEarned += n;
  };

  /* ===================== NGÀY & NHIỆM VỤ ===================== */
  G.dateStr = function (d = new Date()) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  G.yesterdayStr = function () { const d = new Date(); d.setDate(d.getDate() - 1); return G.dateStr(d); };

  // Sang ngày mới → reset bộ đếm nhiệm vụ & giới hạn từ mới
  G.ensureDaily = function () {
    const s = S(), today = G.dateStr();
    if (s.daily.date !== today) { s.daily = DF.Storage.newDaily(today); changed(); }
  };

  G.questProgress = q => Math.min(q.goal, S().daily[q.id] || 0);
  G.claimableQuests = () => DF.QUESTS.filter(q => !S().daily.claimed[q.id] && G.questProgress(q) >= q.goal).length;

  G.claimQuest = function (id) {
    const s = S(), q = DF.QUESTS.find(x => x.id === id);
    if (!q || s.daily.claimed[id] || G.questProgress(q) < q.goal) return;
    s.daily.claimed[id] = true;
    G.addCoins(q.reward);
    sound('coin');
    toast(`🎯 Hoàn thành "${q.text}" · +${q.reward} xu`, 'good');
    changed();
  };

  /* ===================== CHUỖI NGÀY HỌC (STREAK) ===================== */
  G.streakCount = function () {
    const st = S().streak;
    return (st.lastDate === G.dateStr() || st.lastDate === G.yesterdayStr()) ? st.count : 0;
  };

  // Gọi mỗi khi người chơi học từ mới / ôn từ
  G.markStudy = function () {
    const s = S(), st = s.streak, today = G.dateStr();
    if (st.lastDate === today) return;
    st.count = st.lastDate === G.yesterdayStr() ? st.count + 1 : 1;
    if (st.count === 1) st.claimed = [];
    st.lastDate = today;
    st.best = Math.max(st.best || 0, st.count);
    let msg = `🔥 Chuỗi học ${st.count} ngày!`;
    Object.keys(C.STREAK_REWARDS).map(Number).forEach(m => {
      if (st.count >= m && !st.claimed.includes(m)) {
        st.claimed.push(m);
        G.addCoins(C.STREAK_REWARDS[m]);
        msg = `🏆 Mốc ${m} ngày liên tiếp! +${C.STREAK_REWARDS[m]} xu`;
        sound('fanfare');
      }
    });
    toast(msg, 'good');
  };

  /* ===================== TRỒNG CÂY ===================== */
  G.growMs = crop => crop.growMin * 60000 / G.speed();

  // Trạng thái 1 ô đất: locked | empty | seed | sprout | growing | ripe | withered
  G.plotInfo = function (i, now = Date.now()) {
    const s = S();
    if (i >= s.plotsUnlocked) return { stage: 'locked' };
    const p = s.plots[i];
    if (!p) return { stage: 'empty' };
    const crop = DF.CROPS_BY_ID[p.cropId];
    if (!crop) { s.plots[i] = null; return { stage: 'empty' }; }
    if (now < p.readyAt) {
      const progress = Math.max(0, Math.min(1, (now - p.plantedAt) / (p.readyAt - p.plantedAt)));
      const stage = progress < 0.34 ? 'seed' : progress < 0.67 ? 'sprout' : 'growing';
      return { stage, crop, progress, left: p.readyAt - now };
    }
    if (now < p.witherAt) return { stage: 'ripe', crop, progress: 1, left: 0, witherIn: p.witherAt - now };
    return { stage: 'withered', crop, progress: 1, left: 0 };
  };

  G.emptyPlots = function () {
    const out = [];
    for (let i = 0; i < S().plotsUnlocked; i++) if (!S().plots[i]) out.push(i);
    return out;
  };

  G.plant = function (i, cropId, quiet) {
    const s = S(), crop = DF.CROPS_BY_ID[cropId];
    if (!crop || i >= s.plotsUnlocked || s.plots[i]) return false;
    if (s.coins < crop.seedPrice) {
      if (!quiet) { toast(`Không đủ xu mua hạt ${crop.name} (cần ${crop.seedPrice} xu)`, 'warn'); sound('error'); }
      return false;
    }
    const now = Date.now();
    const grow = G.growMs(crop);
    const witherDelay = Math.max(crop.growMin * C.WITHER_FACTOR, C.WITHER_MIN_MIN) * 60000 / G.speed();
    s.coins -= crop.seedPrice;
    s.plots[i] = { cropId, plantedAt: now, readyAt: now + grow, witherAt: now + grow + witherDelay };
    s.stats.planted++;
    if (!quiet) { sound('plant'); changed(); }
    return true;
  };

  // Gieo cùng một loại hạt cho tất cả ô trống (tới khi hết xu)
  G.plantAll = function (cropId) {
    const crop = DF.CROPS_BY_ID[cropId];
    const empties = G.emptyPlots();
    let n = 0;
    for (const i of empties) { if (G.plant(i, cropId, true)) n++; else break; }
    if (n) { sound('plant'); changed(); }
    if (n < empties.length) toast(n ? `Đã gieo ${n} ô – hết xu cho các ô còn lại` : `Không đủ xu mua hạt ${crop.name}`, 'warn');
    return n;
  };

  G.harvest = function (i) {
    const s = S(), info = G.plotInfo(i);
    if (info.stage !== 'ripe' && info.stage !== 'withered') return null;
    const crop = info.crop;
    const withered = info.stage === 'withered';
    const qty = withered ? C.WITHERED_YIELD : crop.yield;
    s.inventory[crop.id] = (s.inventory[crop.id] || 0) + qty;
    s.plots[i] = null;
    s.stats.harvested++;
    G.ensureDaily();
    s.daily.harvest++;
    sound('harvest');
    DF.bus.emit('fx', { type: 'harvest', plot: i, text: `+${qty} ${crop.emoji}` });
    if (withered) toast(`🥀 ${crop.name} bị héo nên chỉ thu được ${qty}. Lần sau thu sớm hơn nhé!`, 'warn');

    // Ấp trứng: mỗi lần thu hoạch làm trứng ấm hơn
    s.dragons.forEach(d => {
      if (d.stage !== 'egg') return;
      d.hatch++;
      if (d.hatch >= d.hatchNeed) G.hatch(d);
    });
    changed();
    G.awardWord('harvest');
    return { crop, qty, withered };
  };

  G.harvestAll = function () {
    let n = 0;
    for (let i = 0; i < S().plotsUnlocked; i++) {
      const st = G.plotInfo(i).stage;
      if ((st === 'ripe' || st === 'withered') && G.harvest(i)) n++;
    }
    if (!n) toast('Chưa có cây nào chín 🌱');
    return n;
  };

  G.nextPlotPrice = function () {
    const idx = S().plotsUnlocked - C.START_PLOTS;
    return C.PLOT_PRICES[idx] != null ? C.PLOT_PRICES[idx] : null;
  };

  G.unlockPlot = function () {
    const s = S(), price = G.nextPlotPrice();
    if (price == null || s.plotsUnlocked >= C.MAX_PLOTS) { toast('Đã mở hết ô đất!'); return false; }
    if (s.coins < price) { toast(`Cần ${price} xu để mở ô mới`, 'warn'); sound('error'); return false; }
    s.coins -= price;
    s.plotsUnlocked++;
    sound('fanfare');
    toast(`🎉 Đã mở ô đất thứ ${s.plotsUnlocked}!`, 'good');
    changed();
    return true;
  };

  G.sell = function (cropId, qty) {
    const s = S(), crop = DF.CROPS_BY_ID[cropId];
    const have = s.inventory[cropId] || 0;
    qty = Math.min(have, qty || 1);
    if (!crop || qty <= 0) return 0;
    s.inventory[cropId] = have - qty;
    const earn = qty * crop.sellPrice;
    G.addCoins(earn);
    sound('coin');
    DF.bus.emit('fx', { type: 'coins', text: `+${earn} 🪙` });
    changed();
    return earn;
  };

  /* ===================== NUÔI RỒNG ===================== */
  // Cập nhật độ no / hạnh phúc / thu nhập theo thời gian đã trôi qua (kể cả lúc tắt tab)
  G.tickDragon = function (d, now) {
    const elapsed = Math.max(0, now - (d.lastUpdate || now));
    d.lastUpdate = now;
    if (d.stage === 'egg' || elapsed <= 0) return;
    const h = elapsed / 3600000 * G.speed();
    d.hunger = Math.max(0, d.hunger - C.HUNGER_DROP_PER_HOUR * h);
    if (d.hunger < 30) d.happiness = Math.max(0, d.happiness - C.HAPPY_DROP_PER_HOUR * h);
    if (d.stage === 'adult') {
      const t = DF.DRAGON_BY_ID[d.typeId];
      const perHour = t.income / 24 * (0.5 + d.happiness / 200); // rồng càng vui càng nhiều xu
      d.bank = Math.min(t.income * C.INCOME_CAP_DAYS, (d.bank || 0) + perHour * h);
    }
  };

  G.hatch = function (d) {
    d.stage = 'baby';
    d.hunger = 60; d.happiness = 75; d.lastUpdate = Date.now();
    sound('fanfare');
    toast(`🐣 Trứng đã nở! Chào mừng ${d.name} – ${DF.DRAGON_BY_ID[d.typeId].name}!`, 'big');
    DF.bus.emit('fx', { type: 'confetti' });
  };

  G.dragonMood = function (d) {
    if (d.stage === 'egg') return 'normal';
    if (d.hunger < 30) return 'hungry';
    if (d.happiness >= 70) return 'happy';
    return 'normal';
  };

  G.feed = function (dragonId, cropId) {
    const s = S(), d = s.dragons.find(x => x.id === dragonId);
    const crop = DF.CROPS_BY_ID[cropId];
    if (!d || !crop) return null;
    if (d.stage === 'egg') { toast('Trứng chưa ăn được đâu – hãy thu hoạch để ấp trứng!'); return null; }
    if (!(s.inventory[cropId] > 0)) { toast(`Hết ${crop.name} rồi`, 'warn'); return null; }
    G.tickDragon(d, Date.now());
    if (d.hunger >= 95) { toast(`${d.name} no căng bụng rồi! Đợi một lát nhé 😋`, 'warn'); return null; }

    const fav = DF.DRAGON_BY_ID[d.typeId].likes.includes(cropId);
    const fx = fav ? C.FEED_FAV : C.FEED;
    s.inventory[cropId]--;
    d.hunger = Math.min(100, d.hunger + fx.hunger);
    d.happiness = Math.min(100, d.happiness + fx.happy);
    d.xp += fx.xp;
    G.addCoins(fx.coins);
    let grew = false;
    if (d.stage === 'baby' && d.xp >= C.ADULT_XP) {
      d.stage = 'adult'; grew = true;
      sound('fanfare');
      toast(`🐉 ${d.name} đã trưởng thành! Từ giờ rồng sẽ mang lại xu mỗi ngày.`, 'big');
      DF.bus.emit('fx', { type: 'confetti' });
    } else {
      sound('feed');
    }
    s.stats.fed++;
    G.ensureDaily();
    s.daily.feed++;
    DF.bus.emit('fx', { type: 'feed', dragonId, fav });
    if (fav) toast(`😍 ${d.name} rất thích ${crop.emoji} ${crop.name}! +${fx.coins} xu`, 'good');
    changed();
    G.awardWord('feed');
    return { fav, grew };
  };

  G.collect = function (dragonId) {
    const d = S().dragons.find(x => x.id === dragonId);
    if (!d || d.stage !== 'adult') return 0;
    G.tickDragon(d, Date.now());
    const n = Math.floor(d.bank || 0);
    if (n < 1) { toast('Chưa có xu để thu, quay lại sau nhé!'); return 0; }
    d.bank -= n;
    G.addCoins(n);
    sound('coin');
    DF.bus.emit('fx', { type: 'coins', text: `+${n} 🪙` });
    changed();
    return n;
  };

  G.collectAll = function () {
    let total = 0;
    S().dragons.forEach(d => {
      if (d.stage !== 'adult') return;
      G.tickDragon(d, Date.now());
      const n = Math.floor(d.bank || 0);
      if (n >= 1) { d.bank -= n; total += n; }
    });
    if (!total) { toast('Chưa có xu để thu'); return 0; }
    G.addCoins(total);
    sound('coin');
    DF.bus.emit('fx', { type: 'coins', text: `+${total} 🪙` });
    changed();
    return total;
  };

  // Kiểm tra điều kiện mở khóa trứng của một loài rồng
  // → { owned, unlocked, reasons: [...chưa đạt], affordable }
  G.eggStatus = function (t) {
    const s = S();
    const owned = s.dragons.some(d => d.typeId === t.id);
    const req = t.req || {};
    const reasons = [];
    const demo = s.settings.demo; // chế độ demo bỏ qua mọi điều kiện (trừ giá) để dễ thử
    const learned = DF.SRS.learnedIds();
    const mastered = learned.filter(id => s.words[id].box >= 5).length;
    const best = Math.max(s.streak.best || 0, G.streakCount());
    if (req.words && learned.length < req.words) reasons.push(`📖 Học ${req.words} từ (${learned.length}/${req.words})`);
    if (req.mastered && mastered < req.mastered) reasons.push(`⭐ Thuộc ${req.mastered} từ (${mastered}/${req.mastered})`);
    if (req.streak && best < req.streak) reasons.push(`🔥 Chuỗi học ${req.streak} ngày (${best}/${req.streak})`);
    if (req.months) {
      const m = new Date().getMonth() + 1;
      if (!req.months.includes(m) && best < C.FESTIVAL_STREAK_PASS) {
        reasons.push(`📅 Chỉ mở vào tháng ${req.months.join(', ')} (hoặc khi có chuỗi học ${C.FESTIVAL_STREAK_PASS} ngày)`);
      }
    }
    return { owned, unlocked: demo || reasons.length === 0, reasons, affordable: s.coins >= t.eggPrice };
  };

  G.buyEgg = function (typeId) {
    const s = S(), t = DF.DRAGON_BY_ID[typeId];
    if (!t) return false;
    const st = G.eggStatus(t);
    if (st.owned) { toast('Bạn đã có rồng loại này rồi'); return false; }
    if (s.dragons.length >= C.MAX_DRAGONS) { toast('Chuồng rồng đã đầy'); return false; }
    if (!st.unlocked) { toast('🔒 Chưa đủ điều kiện: ' + st.reasons.join(' · '), 'warn'); sound('error'); return false; }
    if (!st.affordable) { toast(`Cần ${t.eggPrice} xu để mua trứng ${t.name}`, 'warn'); sound('error'); return false; }
    const need = (DF.RARITIES[t.rarity] || DF.RARITIES.common).hatch;
    s.coins -= t.eggPrice;
    s.dragons.push(DF.makeDragon(typeId, need));
    sound('fanfare');
    toast(`🥚 Đã mua trứng ${t.name}! Thu hoạch ${need} lần để trứng nở.`, t.rarity === 'legendary' ? 'big' : 'good');
    if (t.rarity === 'legendary') DF.bus.emit('fx', { type: 'confetti' });
    changed();
    return true;
  };

  /* ===================== TỪ VỰNG ===================== */
  G.wordsLeftToday = () => Math.max(0, S().settings.dailyLimit - S().daily.newWords);

  // Nhận 1 từ mới (từ thu hoạch / cho ăn) → đưa vào hàng chờ học
  G.awardWord = function (source) {
    G.ensureDaily();
    const s = S();
    if (s.daily.newWords >= s.settings.dailyLimit) {
      if (!s.daily.limitNotified) {
        s.daily.limitNotified = true;
        toast(`📚 Hôm nay bạn đã nhận đủ ${s.settings.dailyLimit} từ mới. Cứ chơi tiếp – mai có từ mới nhé!`, 'info');
      }
      return null;
    }
    const pending = new Set(s.pending);
    const pool = DF.VOCAB.filter(w => !s.words[w.id] && !pending.has(w.id));
    if (!pool.length) {
      if (!s.daily.limitNotified) { s.daily.limitNotified = true; toast('🎓 Bạn đã mở khóa toàn bộ từ vựng! Hãy thêm từ mới vào vocab.js nhé.', 'good'); }
      return null;
    }
    // 60% cơ hội nhận từ cùng chủ đề với hoạt động
    let cand = pool;
    const pref = DF.SOURCE_TOPICS[source] || [];
    if (Math.random() < 0.6) {
      const p = pool.filter(w => pref.includes(w.topic));
      if (p.length) cand = p;
    }
    const w = cand[Math.floor(Math.random() * cand.length)];
    s.pending.push(w.id);
    s.daily.newWords++;
    changed();
    DF.bus.emit('newword', w.id);
    return w.id;
  };

  // Hoàn thành quiz của từ mới → mở khóa vào sổ từ
  G.completeNewWord = function (id, firstTry) {
    const s = S();
    s.pending = s.pending.filter(x => x !== id);
    if (s.words[id]) return 0;
    DF.SRS.learn(id);
    const reward = firstTry ? C.QUIZ_REWARD : C.QUIZ_RETRY_REWARD;
    G.addCoins(reward);
    s.stats.learned++;
    G.ensureDaily();
    s.daily.learn++;
    G.markStudy();
    changed();
    return reward;
  };

  G.reviewAnswer = function (id, ok) {
    const s = S();
    DF.SRS.review(id, ok);
    G.ensureDaily();
    s.daily.review++;
    s.stats.reviewed++;
    G.markStudy();
    const reward = ok ? C.REVIEW_REWARD : 0;
    G.addCoins(reward);
    changed();
    return reward;
  };

  G.practiceAnswer = function (id, ok) {
    const s = S();
    G.ensureDaily();
    s.daily.review++;
    G.markStudy();
    const reward = ok ? C.PRACTICE_REWARD : 0;
    G.addCoins(reward);
    changed();
    return reward;
  };

  // Kết thúc một phiên ôn → thưởng thêm (1 lần/ngày) nếu ôn hết từ đến hạn
  G.finishSession = function (mode, total) {
    const s = S();
    if (mode === 'review' && total > 0 && !s.daily.reviewBonus && DF.SRS.dueIds().length === 0) {
      s.daily.reviewBonus = true;
      G.addCoins(C.REVIEW_SESSION_BONUS);
      sound('fanfare');
      changed();
      return C.REVIEW_SESSION_BONUS;
    }
    return 0;
  };

  /* ===================== VÒNG LẶP THỜI GIAN ===================== */
  G.tick = function (now = Date.now()) {
    G.ensureDaily();
    S().dragons.forEach(d => G.tickDragon(d, now));
  };

  G.init = function () {
    G.tick(Date.now());
  };

  // Lời chào khi quay lại (tính cả thời gian offline)
  G.welcomeBack = function () {
    let ripe = 0;
    for (let i = 0; i < S().plotsUnlocked; i++) {
      const st = G.plotInfo(i).stage;
      if (st === 'ripe' || st === 'withered') ripe++;
    }
    const due = DF.SRS.dueIds().length;
    const parts = [];
    if (ripe) parts.push(`${ripe} ô cây đã chín 🌾`);
    if (due) parts.push(`${due} từ cần ôn 🔁`);
    if (parts.length) toast('Chào mừng trở lại! ' + parts.join(' · '), 'info');
  };
})(window.DF);
