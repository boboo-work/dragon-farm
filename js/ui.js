/* ==========================================================================
   ui.js — GIAO DIỆN
   Vẽ các màn hình (Vườn, Rồng, Sổ từ, Nhiệm vụ, Cài đặt), cửa sổ (modal),
   thẻ từ + quiz, phiên ôn tập, thông báo và hiệu ứng.
   ========================================================================== */
window.DF = window.DF || {};
(function (DF) {
  'use strict';
  const C = DF.CONFIG, G = DF.Game, SRS = DF.SRS, esc = DF.esc;
  const S = () => DF.state;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const fmt = n => Math.floor(n).toLocaleString('vi-VN');

  const UI = DF.UI = {
    tab: 'garden',
    modalOpen: false,
    modalToken: 0,
    deferPending: false,
    nb: { q: '', status: 'all', topic: 'all' },
    sig: {}
  };

  /* ---------------- Tiện ích định dạng ---------------- */
  UI.fmtDur = function (ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    if (s >= 3600) return `${Math.floor(s / 3600)} giờ ${Math.floor(s % 3600 / 60)} phút`;
    if (s >= 60) return `${Math.floor(s / 60)}p ${String(s % 60).padStart(2, '0')}s`;
    return `${s}s`;
  };
  UI.fmtRel = function (ms) {
    const m = Math.round(ms / 60000);
    if (m < 1) return 'vài giây nữa';
    if (m < 60) return `${m} phút nữa`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} giờ nữa`;
    return `${Math.round(h / 24)} ngày nữa`;
  };
  const normalize = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const bar = (pct, cls = '', attr = '') => `<div class="bar ${cls}"><i ${attr} style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;

  /* ================= KHỞI TẠO ================= */
  UI.init = function () {
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && UI.modalOpen && UI.modalDismissable) UI.closeModal();
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.flip-card')) { e.preventDefault(); e.target.classList.toggle('flipped'); }
    });
    DF.bus.on('change', () => UI.refresh());
    DF.bus.on('toast', t => UI.toast(t.msg, t.type));
    DF.bus.on('fx', f => UI.fx(f));
    DF.bus.on('newword', () => UI.onNewWord());
    UI.switchTab('garden');
    if (!S().seenIntro) UI.showIntro();
    else if (S().pending.length) UI.toast(`📬 Bạn có ${S().pending.length} từ mới đang chờ học – bấm 📬 ở thanh trên`, 'info');
  };

  /* ================= SỰ KIỆN ================= */
  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    DF.Audio.ensure();
    const d = el.dataset;
    switch (d.action) {
      case 'tab': UI.switchTab(d.tab); break;
      case 'plot': UI.onPlot(+d.i); break;
      case 'plant': UI.doPlant(+d.i, d.crop); break;
      case 'harvest-all': G.harvestAll(); break;
      case 'unlock-plot': UI.confirmUnlock(); break;
      case 'do-unlock': if (G.unlockPlot()) UI.closeModal(); break;
      case 'sell': G.sell(d.crop, d.qty === 'all' ? (S().inventory[d.crop] || 0) : 1); break;
      case 'feed-open': UI.openFeed(d.id); break;
      case 'feed': if (G.feed(d.id, d.crop)) UI.closeModal(); break;
      case 'pet': UI.petDragon(d.id, el); break;
      case 'collect': G.collect(d.id); break;
      case 'collect-all': G.collectAll(); break;
      case 'buy-egg': if (G.buyEgg(d.type) && UI.modalOpen) UI.closeModal(); break;
      case 'dragon-view': UI.dragonView = d.view; if (UI.tab !== 'dragons') UI.switchTab('dragons'); else UI.render(); break;
      case 'species': UI.showSpecies(d.type); break;
      case 'art-pick': { const f = $('#custom-art-file'); if (f) f.click(); break; }
      case 'art-clear': delete S().customArt[d.type]; DF.bus.emit('change'); UI.showSpecies(d.type); break;
      case 'review': UI.startReview(); break;
      case 'practice': UI.startPractice(); break;
      case 'practice-one': UI.runSession([d.id], 'practice'); break;
      case 'pending': UI.deferPending = false; UI.showNextPending(true); break;
      case 'defer-word': UI.deferPending = true; UI.closeModal(); UI.toast('📬 Từ mới được giữ lại – bấm 📬 để học tiếp bất cứ lúc nào'); break;
      case 'word-quiz': UI.startNewWordQuiz(d.id, 1); break;
      case 'next-word': UI.closeModal(); break;
      case 'claim': G.claimQuest(d.id); break;
      case 'word': UI.showWordDetail(d.id); break;
      case 'speak': if (!DF.Audio.speak(d.text)) UI.toast('Trình duyệt này không hỗ trợ phát âm 😢', 'warn'); break;
      case 'flip': el.classList.toggle('flipped'); DF.Audio.play('click'); break;
      case 'modal-close': UI.closeModal(); break;
      case 'intro-done': S().seenIntro = true; DF.bus.emit('change'); UI.closeModal(); break;
      case 'export': DF.Storage.exportFile(S()); UI.toast('💾 Đã tải file lưu về máy', 'good'); break;
      case 'import': $('#import-file').click(); break;
      case 'reset': UI.confirmReset(); break;
      case 'do-reset': UI.doReset(); break;
      case 'test-voice': if (!DF.Audio.speak('Hello! Welcome to Dragon Farm English.')) UI.toast('Trình duyệt này không hỗ trợ phát âm', 'warn'); break;
      case 'show-intro': UI.showIntro(); break;
    }
  }

  function onChange(e) {
    const el = e.target;
    if (el.id === 'import-file') return UI.doImport(el);
    if (el.id === 'custom-art-file') return UI.setCustomArt(el);
    if (el.id === 'nb-status') { UI.nb.status = el.value; return UI.renderNotebookList(); }
    if (el.id === 'nb-topic') { UI.nb.topic = el.value; return UI.renderNotebookList(); }
    const k = el.dataset && el.dataset.setting;
    if (!k) return;
    let v = el.type === 'checkbox' ? el.checked : (el.type === 'number' || el.type === 'range') ? Number(el.value) : el.value;
    if (k === 'dailyLimit') v = Math.max(1, Math.min(100, Math.round(v) || C.DAILY_NEW_WORDS));
    if (k === 'speechRate') v = Math.max(0.5, Math.min(1.5, v || 0.9));
    S().settings[k] = v;
    if (k === 'demo') UI.toast(v ? '⚡ Bật chế độ demo: thời gian nhanh gấp ' + C.DEMO_SPEED + ' lần (áp dụng cho cây gieo mới)' : 'Đã tắt chế độ demo – thời gian thật', 'info');
    if (k === 'sound' && v) DF.Audio.play('coin');
    DF.bus.emit('change');
  }

  function onInput(e) {
    const el = e.target;
    if (el.id === 'nb-q') { UI.nb.q = el.value; UI.renderNotebookList(); }
    if (el.dataset && el.dataset.setting === 'speechRate') { const o = $('#rate-val'); if (o) o.textContent = Number(el.value).toFixed(1) + '×'; }
  }

  /* ================= THANH TRÊN & ĐIỀU HƯỚNG ================= */
  UI.statsHTML = function () {
    const s = S();
    const due = SRS.dueIds().length;
    const learned = SRS.learnedIds().length;
    const pending = s.pending.length;
    return `
      ${s.settings.demo ? '<span class="demo-badge" title="Chế độ demo đang bật">⚡ DEMO</span>' : ''}
      <button class="stat" data-action="tab" data-tab="garden" title="Xu"><span>🪙</span><b id="coin-stat">${fmt(s.coins)}</b></button>
      <button class="stat" data-action="tab" data-tab="quests" title="Chuỗi ngày học"><span>🔥</span><b>${G.streakCount()}</b></button>
      <button class="stat" data-action="tab" data-tab="notebook" title="Số từ đã học"><span>📖</span><b>${learned}</b></button>
      <button class="stat ${due ? 'hot' : ''}" data-action="review" title="Từ cần ôn hôm nay"><span>🔁</span><b>${due}</b></button>
      ${pending ? `<button class="stat hot pending" data-action="pending" title="Từ mới đang chờ học"><span>📬</span><b>${pending}</b></button>` : ''}`;
  };

  UI.updateTop = function () {
    const h = UI.statsHTML();
    if (h !== UI.sig.stats) { $('#stats').innerHTML = h; UI.sig.stats = h; }
    const badges = { quests: G.claimableQuests(), notebook: SRS.dueIds().length };
    Object.keys(badges).forEach(k => {
      const b = $(`#tabs [data-tab="${k}"] .tab-badge`);
      if (b) { b.textContent = badges[k] || ''; b.hidden = !badges[k]; }
    });
  };

  UI.switchTab = function (tab) {
    UI.tab = tab;
    $$('#tabs [data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    UI.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Vẽ lại toàn bộ màn hình hiện tại
  UI.render = function () {
    const view = $('#view');
    view.className = 'view-' + UI.tab;
    ({ garden: UI.renderGarden, dragons: UI.renderDragons, notebook: UI.renderNotebook, quests: UI.renderQuests, settings: UI.renderSettings }[UI.tab] || UI.renderGarden)(view);
    UI.updateTop();
  };

  // Cập nhật sau khi dữ liệu thay đổi (nhẹ hơn render: giữ trạng thái ô nhập liệu)
  UI.refresh = function () {
    if (UI.tab === 'garden') { UI.updatePlots(); UI.renderInventory(); UI.renderMiniDragons(); }
    else if (UI.tab === 'notebook') UI.renderNotebookList(true);
    else if (UI.tab === 'settings') { /* giữ nguyên để không mất thao tác */ }
    else UI.render();
    UI.updateTop();
  };

  // Gọi mỗi giây
  UI.tick = function () {
    UI.updateTop();
    if (UI.tab === 'garden') UI.updatePlots();
    UI.updateDragonBars();
  };

  /* ================= MÀN HÌNH VƯỜN ================= */
  UI.renderGarden = function (view) {
    view.innerHTML = `
      <div class="garden-layout">
        <section class="panel garden-panel">
          <div class="panel-head">
            <h2>🌻 Khu vườn</h2>
            <button class="btn small" data-action="harvest-all">🧺 Thu hoạch hết</button>
          </div>
          <div class="plots" id="plots">
            ${Array.from({ length: C.MAX_PLOTS }, (_, i) => `<button class="plot" data-action="plot" data-i="${i}"></button>`).join('')}
          </div>
          <p class="hint-line">💡 Chạm ô trống để gieo hạt · Cây chín ✨ chạm để thu hoạch và nhận <b>từ mới</b></p>
        </section>
        <aside class="side">
          <section class="panel"><h3>🧺 Kho nông sản</h3><div id="inventory"></div></section>
          <section class="panel"><div class="panel-head"><h3>🐲 Rồng của bạn</h3><button class="btn tiny ghost" data-action="tab" data-tab="dragons">Xem hết ›</button></div><div id="mini-dragons"></div></section>
        </aside>
      </div>`;
    UI.updatePlots();
    UI.renderInventory();
    UI.renderMiniDragons();
  };

  // Mỗi ô chỉ vẽ lại khi đổi giai đoạn (để animation không bị giật)
  UI.updatePlots = function () {
    const wrap = $('#plots');
    if (!wrap) return;
    const now = Date.now();
    const s = S();
    $$('.plot', wrap).forEach(el => {
      const i = +el.dataset.i;
      const info = G.plotInfo(i, now);
      const far = info.stage === 'locked' && i > s.plotsUnlocked;
      const sig = info.stage + '|' + (info.crop ? info.crop.id : '') + '|' + (far ? 'far' : '') + '|' + (info.stage === 'locked' ? G.nextPlotPrice() : '');
      if (el.dataset.sig !== sig) {
        el.dataset.sig = sig;
        el.className = `plot st-${info.stage}${far ? ' far' : ''}`;
        el.innerHTML = plotInner(info, i, far);
      }
      if (info.left > 0) {
        const t = $('.plot-time', el), b = $('.plot-bar i', el);
        if (t) t.textContent = UI.fmtDur(info.left);
        if (b) b.style.width = (info.progress * 100).toFixed(1) + '%';
      }
    });
  };

  function plotInner(info, i, far) {
    const st = info.stage;
    if (st === 'locked') {
      if (far) return `<span class="lock">🔒</span>`;
      const price = G.nextPlotPrice();
      return `<span class="lock">🔒</span><span class="plot-tag">Mở ô · 🪙 ${price}</span>`;
    }
    if (st === 'empty') return `<span class="plot-plus">＋</span><span class="plot-empty-text">Gieo hạt</span>`;
    const c = info.crop;
    const label = `<span class="plot-label">${esc(c.name)}</span>`;
    if (st === 'ripe') return `${label}<span class="sparkle s1">✨</span><span class="sparkle s2">✨</span><span class="crop crop-ripe">${c.emoji}</span><span class="plot-tag ripe-tag">Thu hoạch!</span>`;
    if (st === 'withered') return `${label}<span class="crop crop-withered">${c.emoji}</span><span class="plot-tag wither-tag">🥀 Héo · vẫn thu được</span>`;
    const icon = st === 'seed' ? '🌱' : st === 'sprout' ? '🌿' : c.emoji;
    return `${label}<span class="crop crop-${st}">${icon}</span><span class="plot-time"></span><span class="plot-bar"><i></i></span>`;
  }

  UI.onPlot = function (i) {
    const info = G.plotInfo(i);
    switch (info.stage) {
      case 'locked':
        if (i === S().plotsUnlocked) UI.confirmUnlock();
        else UI.toast('Hãy mở các ô phía trước trước nhé 🔒');
        break;
      case 'empty': UI.openSeedPicker(i); break;
      case 'ripe': case 'withered': G.harvest(i); break;
      default: UI.toast(`${info.crop.emoji} ${info.crop.name} còn ${UI.fmtDur(info.left)} nữa mới chín`);
    }
  };

  UI.confirmUnlock = function () {
    const price = G.nextPlotPrice();
    if (price == null) return UI.toast('Đã mở hết ô đất!');
    UI.openModal(`
      <h2 class="modal-title">🔓 Mở ô đất mới?</h2>
      <p class="center">Ô thứ ${S().plotsUnlocked + 1} sẽ có giá <b>🪙 ${price} xu</b>.<br>Bạn đang có 🪙 ${fmt(S().coins)} xu.</p>
      <div class="modal-actions">
        <button class="btn ghost" data-action="modal-close">Để sau</button>
        <button class="btn primary" data-action="do-unlock" ${S().coins < price ? 'disabled' : ''}>Mở ô</button>
      </div>`);
  };

  UI.openSeedPicker = function (i) {
    const s = S();
    const empties = G.emptyPlots().length;
    const rows = DF.CROPS.map(c => {
      const can = s.coins >= c.seedPrice;
      const fans = DF.DRAGON_TYPES.filter(t => t.likes.includes(c.id)).map(t => t.element).join(' ');
      return `<button class="seed-row" data-action="plant" data-i="${i}" data-crop="${c.id}" ${can ? '' : 'disabled'}>
          <span class="seed-emoji">${c.emoji}</span>
          <span class="seed-info"><b>${esc(c.name)}</b> <i>${esc(c.en)}</i>
            <small>⏱ ${UI.fmtDur(G.growMs(c))} · bán ${c.sellPrice} xu × ${c.yield}${fans ? ` · rồng thích: ${fans}` : ''}</small></span>
          <span class="seed-price">🪙 ${c.seedPrice}</span>
        </button>`;
    }).join('');
    UI.openModal(`
      <h2 class="modal-title">🌱 Chọn hạt giống</h2>
      <p class="center muted">Bạn có 🪙 <b>${fmt(s.coins)}</b> xu${s.settings.demo ? ' · ⚡ demo: nhanh ×' + C.DEMO_SPEED : ''}</p>
      ${empties > 1 ? `<label class="check-row"><input type="checkbox" id="plant-all"> Gieo cho cả <b>${empties}</b> ô trống</label>` : ''}
      <div class="seed-list">${rows}</div>`, { cls: 'seed-modal' });
  };

  UI.doPlant = function (i, cropId) {
    const all = $('#plant-all');
    const n = all && all.checked ? G.plantAll(cropId) : (G.plant(i, cropId) ? 1 : 0);
    if (n) UI.closeModal();
  };

  UI.renderInventory = function () {
    const box = $('#inventory');
    if (!box) return;
    const s = S();
    const items = DF.CROPS.filter(c => (s.inventory[c.id] || 0) > 0);
    box.innerHTML = items.length ? `<div class="inv-list">${items.map(c => `
        <div class="inv-item">
          <span class="inv-emoji">${c.emoji}</span>
          <span class="inv-name">${esc(c.name)} <small>× ${s.inventory[c.id]}</small></span>
          <span class="inv-btns">
            <button class="btn tiny" data-action="sell" data-crop="${c.id}" data-qty="1">Bán 1 · ${c.sellPrice}🪙</button>
            <button class="btn tiny ghost" data-action="sell" data-crop="${c.id}" data-qty="all">Bán hết</button>
          </span>
        </div>`).join('')}</div>`
      : `<p class="empty-note">Kho trống. Thu hoạch cây để có nông sản cho rồng ăn nhé! 🌾</p>`;
  };

  UI.renderMiniDragons = function () {
    const box = $('#mini-dragons');
    if (!box) return;
    box.innerHTML = S().dragons.map(d => {
      const t = DF.DRAGON_BY_ID[d.typeId];
      const status = d.stage === 'egg'
        ? `<small>🥚 Ấp trứng: ${d.hatch}/${d.hatchNeed} lần thu hoạch</small>${bar(d.hatch / d.hatchNeed * 100, 'egg')}`
        : `<small>🍖 Độ no</small>${bar(d.hunger, 'hunger', `data-dbar="${d.id}:hunger"`)}`;
      return `<div class="mini-dragon" data-dragon="${d.id}">
          <button class="md-art" data-action="pet" data-id="${d.id}" aria-label="Vuốt ve ${esc(d.name)}">${DF.Art.dragon(d.typeId, d.stage, G.dragonMood(d), { nearHatch: d.hatch >= d.hatchNeed - 1 })}</button>
          <div class="md-info"><b>${esc(d.name)}</b><span class="md-type">${t.element} ${DF.STAGE_LABELS[d.stage]}</span>${status}</div>
          ${d.stage !== 'egg' ? `<button class="btn small" data-action="feed-open" data-id="${d.id}">Cho ăn</button>` : ''}
        </div>`;
    }).join('');
  };

  /* ================= MÀN HÌNH RỒNG ================= */
  UI.dragonView = 'nest';   // 'nest' (Tổ rồng) | 'library' (Thư viện)

  UI.renderDragons = function (view) {
    const s = S();
    const ownedN = new Set(s.dragons.map(d => d.typeId)).size;
    const seg = `
      <div class="seg">
        <button class="${UI.dragonView === 'nest' ? 'on' : ''}" data-action="dragon-view" data-view="nest">🐲 Tổ rồng (${s.dragons.length})</button>
        <button class="${UI.dragonView === 'library' ? 'on' : ''}" data-action="dragon-view" data-view="library">📚 Thư viện (${ownedN}/${DF.DRAGON_TYPES.length})</button>
      </div>`;
    if (UI.dragonView === 'library') { view.innerHTML = seg + libraryHTML(); return; }
    const hasAdult = s.dragons.some(d => d.stage === 'adult');
    view.innerHTML = seg + `
      <section class="panel">
        <div class="panel-head">
          <h2>🐲 Tổ rồng</h2>
          <div class="head-actions">
            ${hasAdult ? '<button class="btn small" data-action="collect-all">💰 Thu xu tất cả</button>' : ''}
            <button class="btn small ghost" data-action="dragon-view" data-view="library">🥚 Mua trứng</button>
          </div>
        </div>
        <p class="hint-line">Trứng nở nhờ <b>thu hoạch cây</b>. Rồng con lớn lên khi được <b>cho ăn</b> – món yêu thích ❤️ cho nhiều điểm hơn. Rồng trưởng thành tạo xu mỗi ngày (vui càng nhiều xu). Chạm vào rồng để vuốt ve 💕</p>
        <div class="dragon-grid">${s.dragons.map(d => dragonCard(d)).join('')}</div>
      </section>`;
  };

  const stars = r => '★'.repeat((DF.RARITIES[r] || DF.RARITIES.common).stars);

  // Thư viện: tất cả giống rồng, chia theo độ hiếm. Chưa sở hữu → hiện mờ + điều kiện mở khóa
  function libraryHTML() {
    const s = S();
    const groups = Object.keys(DF.RARITIES).map(r => {
      const list = DF.DRAGON_TYPES.filter(t => (t.rarity || 'common') === r);
      if (!list.length) return '';
      const R = DF.RARITIES[r];
      const cards = list.map(t => {
        const st = G.eggStatus(t);
        const mine = s.dragons.find(d => d.typeId === t.id);
        const art = DF.Art.dragon(t.id, mine && mine.stage !== 'egg' ? mine.stage : 'adult', 'normal');
        let foot;
        if (st.owned) foot = `<div class="lib-owned">✅ Đã sở hữu${mine ? ' · ' + DF.STAGE_LABELS[mine.stage] : ''}</div>`;
        else if (st.unlocked) foot = `<button class="btn small lib-buy" data-action="buy-egg" data-type="${t.id}" ${st.affordable ? '' : 'disabled'}>🥚 Mua trứng · 🪙 ${t.eggPrice}</button>`;
        else foot = `<ul class="lib-req">${st.reasons.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="lib-price">🔒 🪙 ${t.eggPrice}</div>`;
        return `<div class="lib-card r-${r} ${st.owned ? 'owned' : st.unlocked ? 'open' : 'locked'}" style="--rc:${R.color};--tint:${t.colors.belly}">
            <div class="lib-name">${esc(t.name)}${t.event ? ` <em>[${esc(t.event)}]</em>` : ''}</div>
            <button class="lib-stage" data-action="species" data-type="${t.id}" aria-label="Xem ${esc(t.name)}">
              <span class="magic-ring"><i></i></span><span class="motes"><i></i><i></i><i></i><i></i><i></i></span>
              <span class="lib-art">${art}</span>${st.owned ? '' : '<span class="lib-lock">🔒</span>'}
            </button>
            <div class="lib-stars">${stars(r)}</div>
            <div class="lib-meta">${t.element} Thích ${t.likes.map(id => DF.CROPS_BY_ID[id].emoji).join(' ')} · ~${t.income} xu/ngày</div>
            ${foot}
          </div>`;
      }).join('');
      const got = list.filter(t => s.dragons.some(d => d.typeId === t.id)).length;
      return `<section class="panel lib-group">
          <div class="lib-banner" style="--rc:${R.color}"><span>${stars(r)}</span> ${R.name} <small>${got}/${list.length}</small></div>
          <div class="lib-grid">${cards}</div>
        </section>`;
    }).join('');
    return `<p class="hint-line lib-hint">📚 Rồng càng hiếm càng cần <b>học nhiều từ</b> và <b>thuộc nhiều từ ⭐</b> (hộp 5) mới mở được trứng. Rồng lễ hội chỉ bán trong mùa lễ.${s.settings.demo ? ' <b>⚡ Demo: bỏ qua mọi điều kiện.</b>' : ''} Chạm vào rồng để xem chi tiết.</p>` + groups;
  }

  UI.showSpecies = function (id) {
    const t = DF.DRAGON_BY_ID[id];
    if (!t) return;
    const R = DF.RARITIES[t.rarity || 'common'];
    const st = G.eggStatus(t);
    UI.openModal(`
      <div class="sp-head"><span class="sp-rarity" style="--rc:${R.color}">${stars(t.rarity || 'common')} ${R.name}</span>${t.event ? `<span class="chip">🎉 ${esc(t.event)}</span>` : ''}</div>
      <h2 class="modal-title">${t.element} ${esc(t.name)}</h2>
      <p class="center muted">${esc(t.desc || '')}</p>
      <div class="sp-stages">
        ${['egg', 'baby', 'adult'].map(sg => `<div class="sp-stage"><div class="sp-art">${DF.Art.dragon(t.id, sg, 'normal')}</div><small>${DF.STAGE_LABELS[sg]}</small></div>`).join('')}
      </div>
      <div class="srs-info">
        <div>❤️ Món yêu thích: ${t.likes.map(x => DF.CROPS_BY_ID[x].emoji + ' ' + DF.CROPS_BY_ID[x].name).join(', ')}</div>
        <div>🥚 Trứng nở sau <b>${R.hatch}</b> lần thu hoạch · 💰 Trưởng thành: ~<b>${t.income}</b> xu/ngày</div>
        ${st.owned ? '<div>✅ Bạn đã sở hữu loài rồng này</div>' : st.reasons.length ? `<div>🔒 Cần: ${st.reasons.map(esc).join(' · ')}</div>` : '<div>🔓 Đã đủ điều kiện mở khóa!</div>'}
      </div>
      ${!st.owned && st.unlocked ? `<div class="modal-actions"><button class="btn primary" data-action="buy-egg" data-type="${t.id}" ${st.affordable ? '' : 'disabled'}>🥚 Mua trứng · 🪙 ${t.eggPrice}</button></div>` : ''}
      <div class="art-tools">
        <button class="btn small ghost" data-action="art-pick" data-type="${t.id}">🖼️ ${S().customArt[t.id] ? 'Đổi ảnh riêng' : 'Dùng ảnh riêng'}</button>
        ${S().customArt[t.id] ? `<button class="btn small ghost" data-action="art-clear" data-type="${t.id}">↩️ Về hình mặc định</button>` : ''}
        <input type="file" id="custom-art-file" data-type="${t.id}" accept="image/*" hidden>
      </div>
      <p class="small-note center">Ảnh riêng (PNG nền trong suốt là đẹp nhất) chỉ lưu trên máy bạn, thay cho hình rồng con & trưởng thành.</p>`,
    { cls: 'species-modal' });
  };

  // Đọc ảnh người chơi chọn → thu nhỏ tối đa 320px → lưu dạng dataURL
  UI.setCustomArt = function (input) {
    const file = input.files && input.files[0];
    const typeId = input.dataset.type;
    if (!file || !DF.DRAGON_BY_ID[typeId]) return;
    if (!/^image\//.test(file.type)) return UI.toast('Hãy chọn một file ảnh', 'warn');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 320 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.width * k));
      cv.height = Math.max(1, Math.round(img.height * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      // WebP nhẹ hơn nhiều mà vẫn giữ nền trong suốt; trình duyệt không hỗ trợ sẽ tự trả về PNG
      S().customArt[typeId] = cv.toDataURL('image/webp', 0.85);
      DF.bus.emit('change');
      UI.showSpecies(typeId);
      UI.toast('🖼️ Đã dùng ảnh riêng cho ' + DF.DRAGON_BY_ID[typeId].name, 'good');
    };
    img.onerror = () => { URL.revokeObjectURL(url); UI.toast('Không đọc được ảnh này', 'warn'); };
    img.src = url;
  };

  function dragonCard(d) {
    const t = DF.DRAGON_BY_ID[d.typeId];
    const mood = G.dragonMood(d);
    const moodText = d.stage === 'egg' ? '' : mood === 'hungry' ? '🥺 Đói bụng quá…' : mood === 'happy' ? '✨ Vui vẻ' : '🙂 Bình thường';
    let body;
    if (d.stage === 'egg') {
      const left = d.hatchNeed - d.hatch;
      body = `<div class="stat-line"><span>🥚 Ấp trứng</span><b>${d.hatch}/${d.hatchNeed}</b></div>${bar(d.hatch / d.hatchNeed * 100, 'egg')}
        <p class="small-note">Thu hoạch thêm <b>${left}</b> cây để trứng nở!</p>`;
    } else {
      body = `
        <div class="stat-line"><span>🍖 Độ no</span></div>${bar(d.hunger, 'hunger', `data-dbar="${d.id}:hunger"`)}
        <div class="stat-line"><span>💖 Hạnh phúc</span></div>${bar(d.happiness, 'happy', `data-dbar="${d.id}:happiness"`)}
        ${d.stage === 'baby'
          ? `<div class="stat-line"><span>⭐ Trưởng thành</span><b>${Math.min(d.xp, C.ADULT_XP)}/${C.ADULT_XP}</b></div>${bar(d.xp / C.ADULT_XP * 100, 'xp')}`
          : `<div class="bank-line">💰 Đang tích: <b data-dbank="${d.id}">${Math.floor(d.bank || 0)}</b> xu <small>(~${t.income}/ngày)</small></div>`}
        <div class="dc-actions">
          <button class="btn" data-action="feed-open" data-id="${d.id}">🍽️ Cho ăn</button>
          ${d.stage === 'adult' ? `<button class="btn ghost" data-action="collect" data-id="${d.id}">💰 Thu xu</button>` : ''}
        </div>`;
    }
    return `<div class="dragon-card" data-dragon="${d.id}" style="--tint:${t.colors.belly};--accent:${t.colors.spot}">
        <button class="dc-art" data-action="pet" data-id="${d.id}" aria-label="Vuốt ve ${esc(d.name)}">
          ${DF.Art.dragon(d.typeId, d.stage, mood, { nearHatch: d.hatch >= d.hatchNeed - 1 })}
          <span class="dc-elem">${t.element}</span>
        </button>
        <div class="dc-name">${esc(d.name)} <span class="dc-stars" style="color:${DF.RARITIES[t.rarity || 'common'].color}">${stars(t.rarity || 'common')}</span></div>
        <div class="dc-sub">${esc(t.name)} · ${DF.STAGE_LABELS[d.stage]} ${moodText ? '· ' + moodText : ''}</div>
        <div class="dc-likes">❤️ Thích: ${t.likes.map(id => `${DF.CROPS_BY_ID[id].emoji} ${esc(DF.CROPS_BY_ID[id].name)}`).join(', ')}</div>
        ${body}
      </div>`;
  }

  // Cập nhật thanh no/hạnh phúc/xu mà không vẽ lại (giữ animation rồng)
  UI.updateDragonBars = function () {
    const byId = {};
    S().dragons.forEach(d => { byId[d.id] = d; });
    $$('[data-dbar]').forEach(el => {
      const [id, k] = el.dataset.dbar.split(':');
      if (byId[id]) el.style.width = Math.max(0, Math.min(100, byId[id][k])).toFixed(1) + '%';
    });
    $$('[data-dbank]').forEach(el => {
      const d = byId[el.dataset.dbank];
      if (d) el.textContent = Math.floor(d.bank || 0);
    });
  };

  UI.openFeed = function (id) {
    const s = S(), d = s.dragons.find(x => x.id === id);
    if (!d) return;
    const t = DF.DRAGON_BY_ID[d.typeId];
    const items = DF.CROPS.filter(c => (s.inventory[c.id] || 0) > 0)
      .sort((a, b) => (t.likes.includes(b.id) ? 1 : 0) - (t.likes.includes(a.id) ? 1 : 0));
    const list = items.length ? items.map(c => {
      const fav = t.likes.includes(c.id);
      return `<button class="food-btn ${fav ? 'fav' : ''}" data-action="feed" data-id="${d.id}" data-crop="${c.id}">
          <span class="food-emoji">${c.emoji}</span><span>${esc(c.name)}<small>× ${s.inventory[c.id]}</small></span>
          ${fav ? '<span class="fav-tag">❤️ Món thích</span>' : ''}
        </button>`;
    }).join('') : `<p class="empty-note">Kho trống rồi! Hãy trồng và thu hoạch cây trước nhé.</p>
        <div class="modal-actions"><button class="btn primary" data-action="tab" data-tab="garden">🌱 Ra vườn</button></div>`;
    UI.openModal(`
      <div class="feed-head">${DF.Art.dragon(d.typeId, d.stage, G.dragonMood(d))}</div>
      <h2 class="modal-title">Cho ${esc(d.name)} ăn</h2>
      <p class="center muted">Món yêu thích: ${t.likes.map(x => DF.CROPS_BY_ID[x].emoji + ' ' + DF.CROPS_BY_ID[x].name).join(', ')} – no hơn, vui hơn, lớn nhanh hơn!</p>
      <div class="food-list">${list}</div>`, { cls: 'feed-modal' });
  };

  UI.petDragon = function (id, el) {
    const d = S().dragons.find(x => x.id === id);
    if (!d) return;
    DF.Audio.play('pet');
    const svg = $('.dragon-svg', el);
    if (svg) { svg.classList.remove('wiggle'); void svg.getBoundingClientRect(); svg.classList.add('wiggle'); }
    const lines = d.stage === 'egg' ? ['*cục cựa*', '🥚 ấm áp…', '*rung rinh*'] : ['Rawr! 💕', 'Hihi~', '💖', 'Yummy?', '*dụi dụi*'];
    UI.floatAt(el, lines[Math.floor(Math.random() * lines.length)], 'pet');
  };

  /* ================= SỔ TỪ VỰNG ================= */
  UI.renderNotebook = function (view) {
    const learned = SRS.learnedIds();
    const total = DF.VOCAB.length;
    const mastered = learned.filter(id => SRS.status(S().words[id]) === 'mastered').length;
    const due = SRS.dueIds().length;
    const topicOpts = Object.keys(DF.TOPICS).map(k => {
      const all = DF.VOCAB.filter(w => w.topic === k).length;
      if (!all) return '';
      const got = learned.filter(id => DF.VOCAB_BY_ID[id].topic === k).length;
      return `<option value="${k}" ${UI.nb.topic === k ? 'selected' : ''}>${DF.TOPICS[k].icon} ${esc(DF.TOPICS[k].name)} (${got}/${all})</option>`;
    }).join('');
    const st = UI.nb.status;
    view.innerHTML = `
      <section class="panel">
        <div class="panel-head">
          <h2>📖 Sổ từ vựng</h2>
          <div class="head-actions">
            <button class="btn small ${due ? '' : 'ghost'}" data-action="review">🔁 Ôn tập (${due})</button>
            <button class="btn small ghost" data-action="practice">🎲 Luyện tập</button>
          </div>
        </div>
        <div class="nb-progress">
          <div>Đã học <b>${learned.length}</b>/${total} từ · Đã thuộc <b>${mastered}</b> ⭐</div>
          ${bar(learned.length / Math.max(1, total) * 100, 'big')}
        </div>
        <div class="nb-filters">
          <input type="search" id="nb-q" placeholder="🔍 Tìm từ hoặc nghĩa…" value="${esc(UI.nb.q)}" autocomplete="off">
          <select id="nb-status" aria-label="Lọc theo trạng thái">
            <option value="all" ${st === 'all' ? 'selected' : ''}>Tất cả trạng thái</option>
            <option value="new" ${st === 'new' ? 'selected' : ''}>🆕 Mới</option>
            <option value="learning" ${st === 'learning' ? 'selected' : ''}>📘 Đang học</option>
            <option value="mastered" ${st === 'mastered' ? 'selected' : ''}>⭐ Đã thuộc</option>
            <option value="due" ${st === 'due' ? 'selected' : ''}>🔁 Đến hạn ôn</option>
          </select>
          <select id="nb-topic" aria-label="Lọc theo chủ đề">
            <option value="all">Tất cả chủ đề</option>${topicOpts}
          </select>
        </div>
        <div id="nb-list"></div>
      </section>`;
    UI.renderNotebookList();
  };

  UI.renderNotebookList = function (fromRefresh) {
    const box = $('#nb-list');
    if (!box) return;
    if (fromRefresh && document.activeElement && document.activeElement.id === 'nb-q') { /* vẫn vẽ lại danh sách, ô tìm kiếm giữ nguyên */ }
    const s = S(), now = Date.now();
    const q = normalize(UI.nb.q.trim());
    let ids = SRS.learnedIds();
    const totalLearned = ids.length;
    ids = ids.filter(id => {
      const w = DF.VOCAB_BY_ID[id], r = s.words[id];
      if (UI.nb.topic !== 'all' && w.topic !== UI.nb.topic) return false;
      if (UI.nb.status === 'due') { if (r.due > now) return false; }
      else if (UI.nb.status !== 'all' && SRS.status(r) !== UI.nb.status) return false;
      if (q && normalize(w.word).indexOf(q) === -1 && normalize(w.vi).indexOf(q) === -1) return false;
      return true;
    }).sort((a, b) => s.words[b].learnedAt - s.words[a].learnedAt);

    if (!totalLearned) {
      box.innerHTML = `<div class="empty-big">🌱<p>Chưa có từ nào trong sổ.<br>Hãy <b>thu hoạch cây</b> hoặc <b>cho rồng ăn</b> để nhận từ mới!</p>
        <button class="btn primary" data-action="tab" data-tab="garden">Ra vườn ngay</button></div>`;
      return;
    }
    const locked = DF.VOCAB.length - totalLearned;
    box.innerHTML = (ids.length ? `<div class="nb-list">${ids.map(id => {
      const w = DF.VOCAB_BY_ID[id], r = s.words[id], stt = SRS.status(r);
      const boxes = [1, 2, 3, 4, 5].map(n => `<i class="${n <= r.box ? 'on' : ''}"></i>`).join('');
      return `<button class="word-item" data-action="word" data-id="${id}">
          <span class="wi-top"><b>${esc(w.word)}</b><span class="wi-ipa">${esc(w.ipa)}</span></span>
          <span class="wi-vi">${esc(w.vi)}</span>
          <span class="wi-meta"><span class="badge st-${stt}">${DF.STATUS_LABELS[stt]}</span>${r.due <= now ? '<span class="badge st-due">🔁 Cần ôn</span>' : ''}<span class="boxes" title="Hộp ${r.box}/5">${boxes}</span><span class="wi-topic">${DF.TOPICS[w.topic].icon}</span></span>
        </button>`;
    }).join('')}</div>` : `<p class="empty-note">Không tìm thấy từ phù hợp 🔍</p>`)
      + (locked > 0 ? `<p class="locked-note">🔒 Còn <b>${locked}</b> từ đang chờ bạn khám phá trong khu vườn…</p>` : '');
  };

  UI.showWordDetail = function (id) {
    const w = DF.VOCAB_BY_ID[id], r = S().words[id];
    if (!w) return;
    const stt = SRS.status(r);
    const now = Date.now();
    UI.openModal(`
      <div class="detail-head">
        <span class="chip">${DF.TOPICS[w.topic].icon} ${esc(DF.TOPICS[w.topic].name)}</span>
        ${r ? `<span class="badge st-${stt}">${DF.STATUS_LABELS[stt]}</span>` : ''}
      </div>
      <div class="detail-word">${esc(w.word)} <button class="speak-btn sm" data-action="speak" data-text="${esc(w.word)}" aria-label="Phát âm">🔊</button></div>
      <div class="ipa center">${esc(w.ipa)} · <i>${esc(DF.POS_LABELS[w.pos] || w.pos)}</i></div>
      <div class="meaning">${esc(w.vi)}</div>
      ${examplesHTML(w)}
      ${r ? `<div class="srs-info">
          <div>📦 Hộp Leitner: <b>${r.box}/5</b> <span class="boxes">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= r.box ? 'on' : ''}"></i>`).join('')}</span></div>
          <div>⏰ ${r.due <= now ? '<b>Đến hạn ôn rồi!</b>' : 'Ôn lại sau ' + UI.fmtRel(r.due - now)}</div>
          <div>✅ Đúng ${r.correct} · ❌ Sai ${r.wrong} · Đã ôn ${r.reviews} lần</div>
        </div>` : ''}
      <div class="modal-actions"><button class="btn primary" data-action="practice-one" data-id="${id}">🎲 Luyện từ này</button></div>`);
  };

  function examplesHTML(w) {
    if (!w.examples.length) return '';
    return `<div class="examples">${w.examples.map(ex => `
      <div class="ex">
        <button class="speak-mini" data-action="speak" data-text="${esc(ex.en)}" aria-label="Đọc câu">🔊</button>
        <div><div class="ex-en">${DF.Quiz.highlight(ex.en, w.word)}</div><div class="ex-vi">${esc(ex.vi)}</div></div>
      </div>`).join('')}</div>`;
  }

  /* ================= NHIỆM VỤ & ÔN TẬP ================= */
  UI.renderQuests = function (view) {
    G.ensureDaily();
    const s = S(), now = Date.now();
    const streak = G.streakCount();
    const studiedToday = s.streak.lastDate === G.dateStr();
    const due = SRS.dueIds(now).length;
    const learned = SRS.learnedIds();
    const boxes = [1, 2, 3, 4, 5].map(n => learned.filter(id => s.words[id].box === n).length);
    const unit = s.settings.demo ? 'phút' : 'ngày';
    const milestones = Object.keys(C.STREAK_REWARDS).map(Number).map(m => {
      const done = s.streak.claimed.includes(m) && streak >= m;
      return `<div class="ms ${done ? 'done' : ''}"><span class="ms-icon">${done ? '🏆' : '🎁'}</span><b>${m} ngày</b><small>🪙 ${C.STREAK_REWARDS[m]}</small></div>`;
    }).join('');
    const quests = DF.QUESTS.map(q => {
      const p = G.questProgress(q), claimed = !!s.daily.claimed[q.id];
      return `<div class="quest ${claimed ? 'claimed' : p >= q.goal ? 'ready' : ''}">
          <span class="q-icon">${q.icon}</span>
          <div class="q-main"><b>${q.text}</b>${bar(p / q.goal * 100)}<small>${p}/${q.goal}</small></div>
          ${claimed ? '<span class="q-done">✅ Đã nhận</span>' : `<button class="btn small" data-action="claim" data-id="${q.id}" ${p >= q.goal ? '' : 'disabled'}>🪙 ${q.reward}</button>`}
        </div>`;
    }).join('');
    view.innerHTML = `
      <div class="two-col">
        <section class="panel streak-panel">
          <h2>🔥 Chuỗi ngày học</h2>
          <div class="streak-big"><span class="flame">🔥</span><b>${streak}</b><span>ngày liên tiếp</span></div>
          <p class="center small-note">${studiedToday ? '✅ Hôm nay bạn đã học rồi, giỏi lắm!' : '⏳ Hôm nay chưa học – học 1 từ mới hoặc ôn 1 từ để giữ chuỗi nhé!'}<br>Kỷ lục: <b>${s.streak.best || 0}</b> ngày</p>
          <div class="milestones">${milestones}</div>
        </section>
        <section class="panel">
          <h2>🎯 Nhiệm vụ hôm nay</h2>
          <div class="quest-list">${quests}</div>
          <p class="small-note">Nhiệm vụ làm mới mỗi ngày lúc 0 giờ.</p>
        </section>
      </div>
      <section class="panel review-panel">
        <div class="panel-head">
          <h2>🔁 Ôn từ cũ</h2>
          <div class="head-actions">
            <button class="btn ${due ? 'primary' : 'ghost'}" data-action="review">${due ? `Bắt đầu ôn (${due} từ)` : 'Không có từ đến hạn'}</button>
            <button class="btn ghost" data-action="practice">🎲 Luyện tập tự do</button>
          </div>
        </div>
        <p class="small-note">Ôn đúng → từ lên hộp cao hơn và lâu hơn mới phải ôn lại. Sai → quay về hộp 1. Ôn hết từ đến hạn được thưởng thêm 🪙 ${C.REVIEW_SESSION_BONUS} (1 lần/ngày).
          Từ mới hôm nay: <b>${s.daily.newWords}/${s.settings.dailyLimit}</b>.</p>
        <div class="leitner">${boxes.map((n, i) => `<div class="lbox"><span class="lbox-n">${n}</span><b>Hộp ${i + 1}</b><small>ôn sau ${C.SRS_INTERVALS[i]} ${unit}</small></div>`).join('')}</div>
      </section>`;
  };

  /* ================= CÀI ĐẶT ================= */
  UI.renderSettings = function (view) {
    const st = S().settings;
    const tg = (key, label, desc) => `
      <label class="setting">
        <span class="set-text"><b>${label}</b>${desc ? `<small>${desc}</small>` : ''}</span>
        <input type="checkbox" class="switch" data-setting="${key}" ${st[key] ? 'checked' : ''}>
      </label>`;
    view.innerHTML = `
      <section class="panel settings">
        <h2>⚙️ Cài đặt</h2>
        ${tg('sound', '🔊 Âm thanh hiệu ứng', 'Tiếng gieo hạt, thu hoạch, đúng/sai…')}
        ${tg('autoSpeak', '🗣️ Tự đọc từ mới', 'Tự phát âm khi thẻ từ mới hiện ra')}
        <label class="setting">
          <span class="set-text"><b>🐢 Tốc độ đọc</b><small>Chậm hơn giúp nghe rõ từng âm</small></span>
          <span class="range-wrap"><input type="range" min="0.5" max="1.3" step="0.1" value="${st.speechRate}" data-setting="speechRate"><output id="rate-val">${Number(st.speechRate).toFixed(1)}×</output>
          <button class="btn tiny ghost" data-action="test-voice">Thử</button></span>
        </label>
        <label class="setting">
          <span class="set-text"><b>📚 Giới hạn từ mới mỗi ngày</b><small>Vượt giới hạn vẫn chơi được nhưng không nhận thêm từ mới</small></span>
          <input type="number" min="1" max="100" value="${st.dailyLimit}" data-setting="dailyLimit" class="num">
        </label>
        ${tg('demo', '⚡ Chế độ demo', `Thời gian nhanh gấp ${C.DEMO_SPEED} lần để thử game: cây 1 phút → 1 giây, ôn tập 1 ngày → 1 phút. Áp dụng cho cây gieo sau khi bật.`)}
      </section>
      <section class="panel settings">
        <h2>💾 Dữ liệu</h2>
        <p class="small-note">Tiến trình tự lưu trong trình duyệt này${DF.Storage.available ? '' : ' <b class="warn-text">(⚠️ trình duyệt đang chặn lưu – hãy dùng Xuất file!)</b>'}. Muốn chuyển sang máy khác: <b>Xuất file</b> ở máy cũ → <b>Nhập file</b> ở máy mới.</p>
        <div class="btn-row">
          <button class="btn" data-action="export">📤 Xuất file lưu</button>
          <button class="btn ghost" data-action="import">📥 Nhập file lưu</button>
          <input type="file" id="import-file" accept=".json,application/json" hidden>
        </div>
        <div class="btn-row">
          <button class="btn ghost" data-action="show-intro">❓ Xem lại hướng dẫn</button>
          <button class="btn danger" data-action="reset">🗑️ Chơi lại từ đầu</button>
        </div>
      </section>
      <p class="footer-note">Dragon Farm English · ${DF.VOCAB.length} từ vựng · Mỗi ngày một chút, rồng lớn – từ vựng cũng lớn 🐉</p>`;
  };

  UI.doImport = function (input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        DF.state = DF.Storage.importText(String(reader.result));
        DF.Storage.save(DF.state);
        UI.switchTab('garden');
        UI.toast('📥 Đã nhập file lưu thành công!', 'good');
      } catch (e) {
        UI.toast('❌ Không đọc được file: ' + e.message, 'warn');
      }
      input.value = '';
    };
    reader.readAsText(file);
  };

  UI.confirmReset = function () {
    UI.openModal(`
      <h2 class="modal-title">🗑️ Chơi lại từ đầu?</h2>
      <p class="center">Toàn bộ xu, cây, rồng và <b>sổ từ vựng</b> sẽ bị xóa và <b>không thể khôi phục</b>.<br>Nên <b>Xuất file lưu</b> trước nếu muốn giữ lại.</p>
      <div class="modal-actions">
        <button class="btn ghost" data-action="modal-close">Hủy</button>
        <button class="btn danger" data-action="do-reset">Xóa và chơi lại</button>
      </div>`);
  };

  UI.doReset = function () {
    DF.Storage.clear();
    DF.state = DF.Storage.defaultState();
    DF.Storage.save(DF.state);
    UI.deferPending = false;
    UI.closeModal();
    UI.switchTab('garden');
    UI.showIntro();
  };

  /* ================= MODAL ================= */
  UI.openModal = function (html, opts = {}) {
    const root = $('#modal-root');
    UI.modalToken++;
    UI.modalOpen = true;
    UI.modalDismissable = opts.dismissable !== false;
    root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal ${opts.cls || ''}" role="dialog" aria-modal="true">
          ${UI.modalDismissable ? '<button class="modal-x" data-action="modal-close" aria-label="Đóng">✕</button>' : ''}
          <div class="modal-body">${html}</div>
        </div>
      </div>`;
    const overlay = $('.modal-overlay', root);
    overlay.addEventListener('click', e => { if (e.target === overlay && UI.modalDismissable) UI.closeModal(); });
    return $('.modal-body', root);
  };

  UI.closeModal = function () {
    $('#modal-root').innerHTML = '';
    UI.modalOpen = false;
    UI.modalToken++;
    // Còn từ mới đang chờ → tự mở tiếp (trừ khi người chơi chọn "Để sau")
    if (S().pending.length && !UI.deferPending) UI.onNewWord();
  };

  /* ================= TỪ MỚI: THẺ TỪ → QUIZ ================= */
  UI.onNewWord = function () {
    if (UI.deferPending) return;
    if (UI.modalOpen) return; // sẽ tự mở khi đóng cửa sổ hiện tại
    clearTimeout(UI._pendingTimer);
    UI._pendingTimer = setTimeout(() => UI.showNextPending(false), 700);
  };

  UI.showNextPending = function (manual) {
    if (UI.modalOpen && !manual) return;
    const s = S();
    s.pending = s.pending.filter(id => DF.VOCAB_BY_ID[id] && !s.words[id]);
    const id = s.pending[0];
    if (!id) { if (manual) UI.toast('Không có từ mới nào đang chờ'); return; }
    UI.showNewWord(id);
  };

  UI.showNewWord = function (id) {
    const w = DF.VOCAB_BY_ID[id];
    const topic = DF.TOPICS[w.topic];
    UI.openModal(`
      <div class="new-word-head"><span class="nw-title">✨ Từ mới!</span><span class="chip">${topic.icon} ${esc(topic.name)}</span></div>
      <div class="flip-card" data-action="flip" tabindex="0" role="button" aria-label="Lật thẻ">
        <div class="flip-inner">
          <div class="face front">
            <div class="word-big">${esc(w.word)}</div>
            <div class="ipa">${esc(w.ipa)}</div>
            <button class="speak-btn" data-action="speak" data-text="${esc(w.word)}" aria-label="Phát âm">🔊</button>
            <div class="flip-hint">👆 Chạm để lật thẻ xem nghĩa</div>
          </div>
          <div class="face back">
            <div class="back-word">${esc(w.word)} <span class="pos">${esc(DF.POS_LABELS[w.pos] || w.pos)}</span></div>
            <div class="meaning">${esc(w.vi)}</div>
            ${examplesHTML(w)}
          </div>
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn ghost" data-action="defer-word">Để sau</button>
        <button class="btn primary" data-action="word-quiz" data-id="${w.id}">Làm quiz ➜</button>
      </div>
      ${S().pending.length > 1 ? `<p class="center small-note">📬 Còn ${S().pending.length - 1} từ mới nữa đang chờ</p>` : ''}`,
    { dismissable: false, cls: 'word-modal' });
    DF.Audio.play('newword');
    if (S().settings.autoSpeak) setTimeout(() => DF.Audio.speak(w.word), 350);
  };

  UI.startNewWordQuiz = function (id, attempt) {
    const w = DF.VOCAB_BY_ID[id];
    const body = $('#modal-root .modal-body');
    if (!w || !body) return;
    let reward = 0;
    UI.renderQuiz(body, w, {
      header: attempt > 1 ? `🧠 Thử lại lần ${attempt}` : '🧠 Mini-quiz',
      wrongLabel: '🔄 Thử lại',
      onAnswer: ok => { if (ok) { reward = G.completeNewWord(id, attempt === 1); } return ok ? (attempt === 1 ? C.QUIZ_REWARD : C.QUIZ_RETRY_REWARD) : 0; },
      onNext: ok => ok ? UI.showUnlocked(w, reward) : UI.startNewWordQuiz(id, attempt + 1)
    });
  };

  UI.showUnlocked = function (w, reward) {
    const body = $('#modal-root .modal-body');
    if (!body) return;
    const more = S().pending.length;
    body.innerHTML = `
      <div class="unlocked">
        <div class="unlocked-icon">🎉</div>
        <h2 class="modal-title">Đã thêm vào Sổ từ!</h2>
        <div class="unlocked-word">${esc(w.word)} <button class="speak-btn sm" data-action="speak" data-text="${esc(w.word)}">🔊</button></div>
        <div class="meaning">${esc(w.vi)}</div>
        ${reward ? `<div class="reward-pill">+${reward} 🪙</div>` : ''}
        <p class="small-note">Từ này sẽ quay lại để ôn sau ${S().settings.demo ? '1 phút (demo)' : '1 ngày'} 🔁</p>
      </div>
      <div class="modal-actions">
        <button class="btn primary" data-action="next-word">${more ? `Từ tiếp theo (${more}) ➜` : 'Tiếp tục chơi ➜'}</button>
      </div>`;
    UI.confetti();
  };

  /* Vẽ một câu quiz.
     opts.onAnswer(ok) → ghi nhận ngay, trả về số xu thưởng
     opts.onNext(ok)   → chuyển bước tiếp theo                                   */
  UI.renderQuiz = function (container, w, opts) {
    const q = DF.Quiz.build(w, opts.type);
    const token = UI.modalToken;
    container.innerHTML = `
      <div class="quiz">
        <div class="quiz-top"><span class="quiz-header">${opts.header || ''}</span><span class="chip">${DF.QUIZ_LABELS[q.type]}</span></div>
        <div class="quiz-prompt q-${q.type}">${q.promptHTML}</div>
        <div class="quiz-options ${q.type === 'meaning' ? 'vi' : ''}">
          ${q.options.map((o, i) => `<button class="opt" data-opt="${i}">${esc(o.text)}</button>`).join('')}
        </div>
        <div class="quiz-feedback" aria-live="polite"></div>
      </div>`;
    if (q.type === 'listen') setTimeout(() => DF.Audio.speak(w.word), 300);
    let done = false;
    $$('.opt', container).forEach(btn => btn.addEventListener('click', () => {
      if (done) return;
      done = true;
      const i = +btn.dataset.opt;
      const ok = q.options[i].correct;
      $$('.opt', container).forEach((b, j) => { b.disabled = true; if (q.options[j].correct) b.classList.add('correct'); });
      if (!ok) btn.classList.add('wrong');
      const reward = opts.onAnswer ? opts.onAnswer(ok) : 0;
      const fb = $('.quiz-feedback', container);
      if (ok) {
        DF.Audio.play('correct');
        fb.innerHTML = `<div class="fb ok">🎉 Chính xác!${reward ? ` <b>+${reward} 🪙</b>` : ''}</div>`;
        setTimeout(() => { if (UI.modalToken === token) opts.onNext(true); }, 950);
      } else {
        DF.Audio.play('wrong');
        fb.innerHTML = `
          <div class="fb bad">😅 Chưa đúng rồi! Đáp án: <b>${esc(w.word)}</b> <button class="speak-mini" data-action="speak" data-text="${esc(w.word)}">🔊</button><br>
            <span>${esc(w.vi)}</span></div>
          <div class="modal-actions"><button class="btn primary quiz-next">${opts.wrongLabel || 'Tiếp tục ➜'}</button></div>`;
        $('.quiz-next', fb).addEventListener('click', () => opts.onNext(false));
      }
    }));
  };

  /* ================= PHIÊN ÔN TẬP / LUYỆN TẬP ================= */
  UI.startReview = function () {
    const ids = SRS.dueIds();
    if (!ids.length) {
      const n = SRS.learnedIds().length;
      UI.openModal(`
        <h2 class="modal-title">🔁 Chưa có từ đến hạn ôn</h2>
        <p class="center">${n ? 'Tuyệt vời, bạn đã ôn hết! Muốn luyện tập thêm vài từ không?' : 'Bạn chưa học từ nào. Hãy thu hoạch cây để nhận từ mới nhé 🌱'}</p>
        <div class="modal-actions">
          <button class="btn ghost" data-action="modal-close">Đóng</button>
          ${n ? '<button class="btn primary" data-action="practice">🎲 Luyện tập</button>' : ''}
        </div>`);
      return;
    }
    UI.runSession(ids.slice(0, 20), 'review');
  };

  UI.startPractice = function () {
    const ids = DF.shuffle(SRS.learnedIds()).slice(0, 5);
    if (!ids.length) return UI.toast('Chưa có từ nào để luyện tập – hãy thu hoạch cây trước nhé 🌱');
    UI.runSession(ids, 'practice');
  };

  UI.runSession = function (ids, mode) {
    const body = UI.openModal('', { cls: 'quiz-modal' });
    const token = UI.modalToken;
    let idx = 0, correct = 0, coins = 0;
    const title = mode === 'review' ? '🔁 Ôn tập' : '🎲 Luyện tập';
    const next = () => {
      if (UI.modalToken !== token) return;
      if (idx >= ids.length) {
        const bonus = G.finishSession(mode, ids.length, correct);
        const pct = Math.round(correct / ids.length * 100);
        body.innerHTML = `
          <div class="unlocked">
            <div class="unlocked-icon">${pct >= 80 ? '🏆' : pct >= 50 ? '👍' : '💪'}</div>
            <h2 class="modal-title">Hoàn thành ${mode === 'review' ? 'ôn tập' : 'luyện tập'}!</h2>
            <p class="center">Đúng <b>${correct}/${ids.length}</b> từ (${pct}%)</p>
            ${coins + bonus ? `<div class="reward-pill">+${coins + bonus} 🪙${bonus ? ` <small>(gồm thưởng ôn hết +${bonus})</small>` : ''}</div>` : ''}
            <p class="small-note">${pct >= 80 ? 'Xuất sắc! Rồng tự hào về bạn 🐉' : 'Từ sai sẽ quay lại sớm để bạn ôn thêm.'}</p>
          </div>
          <div class="modal-actions"><button class="btn primary" data-action="modal-close">Xong</button></div>`;
        if (pct >= 80) UI.confetti();
        return;
      }
      const w = DF.VOCAB_BY_ID[ids[idx]];
      UI.renderQuiz(body, w, {
        header: `${title} · ${idx + 1}/${ids.length}`,
        onAnswer: ok => {
          if (ok) correct++;
          const r = mode === 'review' ? G.reviewAnswer(w.id, ok) : G.practiceAnswer(w.id, ok);
          coins += r;
          return r;
        },
        onNext: () => { idx++; next(); }
      });
    };
    next();
  };

  /* ================= HƯỚNG DẪN ================= */
  UI.showIntro = function () {
    UI.openModal(`
      <div class="intro">
        <div class="intro-art">${DF.Art.dragon('fire', 'baby', 'happy')}</div>
        <h2 class="modal-title">Chào mừng đến Dragon Farm English! 🐉</h2>
        <ol class="intro-steps">
          <li><b>🌱 Gieo hạt</b> vào ô đất – cây lớn theo thời gian thật (tắt máy vẫn lớn).</li>
          <li><b>🧺 Thu hoạch</b> khi cây chín → nhận nông sản + <b>1 từ vựng mới</b>.</li>
          <li><b>🧠 Làm mini-quiz</b> để mở khóa từ vào Sổ từ và nhận xu.</li>
          <li><b>🥚 Ấp trứng rồng</b> bằng cách thu hoạch, rồi <b>cho rồng ăn</b> để nhận thêm từ mới.</li>
          <li><b>🔁 Ôn từ cũ</b> mỗi ngày để nhớ lâu và giữ chuỗi 🔥.</li>
        </ol>
        <p class="small-note center">Muốn thử nhanh? Vào ⚙️ Cài đặt → bật <b>⚡ Chế độ demo</b>.</p>
      </div>
      <div class="modal-actions"><button class="btn primary big" data-action="intro-done">Bắt đầu chơi 🌱</button></div>`,
    { dismissable: false, cls: 'intro-modal' });
  };

  /* ================= THÔNG BÁO & HIỆU ỨNG ================= */
  UI.toast = function (msg, type = '') {
    const box = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, type === 'big' ? 4200 : 2800);
  };

  UI.floatAt = function (el, text, cls = '') {
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    const f = document.createElement('div');
    f.className = 'float-fx ' + cls;
    f.textContent = text;
    f.style.left = (r.left + r.width / 2) + 'px';
    f.style.top = (r.top + r.height * 0.3) + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1300);
  };

  UI.burst = function (el, chars = ['✨', '⭐', '💫']) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    for (let k = 0; k < 7; k++) {
      const p = document.createElement('div');
      p.className = 'burst';
      p.textContent = chars[k % chars.length];
      const a = (Math.PI * 2 * k) / 7;
      p.style.left = (r.left + r.width / 2) + 'px';
      p.style.top = (r.top + r.height / 2) + 'px';
      p.style.setProperty('--dx', Math.cos(a) * 60 + 'px');
      p.style.setProperty('--dy', Math.sin(a) * 60 + 'px');
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 800);
    }
  };

  UI.confetti = function () {
    const chars = ['🎉', '✨', '⭐', '🌸', '🍀', '💖'];
    for (let k = 0; k < 22; k++) {
      const p = document.createElement('div');
      p.className = 'confetti';
      p.textContent = chars[k % chars.length];
      p.style.left = Math.random() * 100 + 'vw';
      p.style.animationDelay = Math.random() * 0.5 + 's';
      p.style.animationDuration = 1.6 + Math.random() * 1.2 + 's';
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 3500);
    }
  };

  UI.fx = function (f) {
    if (f.type === 'harvest') {
      const el = $(`.plot[data-i="${f.plot}"]`);
      UI.floatAt(el, f.text);
      UI.burst(el);
    } else if (f.type === 'feed') {
      const el = $(`[data-dragon="${f.dragonId}"] .dragon-svg`);
      UI.floatAt(el, f.fav ? '😍 💖💖' : '😋 💗', 'pet');
      if (el) { el.classList.remove('chomp'); void el.getBoundingClientRect(); el.classList.add('chomp'); }
    } else if (f.type === 'coins') {
      UI.floatAt($('#coin-stat'), f.text, 'coin');
    } else if (f.type === 'confetti') {
      UI.confetti();
    }
  };
})(window.DF);
