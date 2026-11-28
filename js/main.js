/* ==========================================================================
   main.js — KHỞI ĐỘNG GAME
   Tải dữ liệu lưu → khởi tạo logic & giao diện → chạy đồng hồ mỗi giây → tự lưu.
   Mẹo: mở index.html?demo=1 để bật nhanh chế độ demo.
   ========================================================================== */
(function (DF) {
  'use strict';

  function boot() {
    DF.state = DF.Storage.load();
    if (new URLSearchParams(location.search).get('demo') === '1') DF.state.settings.demo = true;

    DF.Game.init();   // tính cả thời gian offline cho rồng
    DF.UI.init();
    DF.Game.welcomeBack();

    // Tự lưu (gộp nhiều thay đổi liên tiếp thành 1 lần ghi)
    let saveTimer = null, warned = false;
    const save = () => {
      const ok = DF.Storage.save(DF.state);
      if (!ok && !warned) { warned = true; DF.UI.toast('⚠️ Trình duyệt chặn lưu dữ liệu. Hãy dùng "Xuất file lưu" trong Cài đặt để không mất tiến trình.', 'warn'); }
    };
    DF.bus.on('change', () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); });

    // Đồng hồ game
    setInterval(() => { DF.Game.tick(Date.now()); DF.UI.tick(); }, 1000);
    setInterval(save, 10000);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) save();
      else { DF.Game.tick(Date.now()); DF.UI.refresh(); }
    });
    window.addEventListener('pagehide', save);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.DF);
