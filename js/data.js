/* ==========================================================================
   data.js — DỮ LIỆU TĨNH CỦA GAME
   - Cấu hình chung (thời gian, giá, phần thưởng)
   - Danh sách cây trồng, loại rồng, chủ đề từ vựng, nhiệm vụ
   👉 Muốn chỉnh thời gian / giá: sửa trực tiếp các con số trong file này.
   ========================================================================== */
window.DF = window.DF || {};
(function (DF) {
  'use strict';

  /* ---------------------- CẤU HÌNH CHUNG ---------------------- */
  DF.CONFIG = {
    DEMO_SPEED: 60,          // Chế độ demo: mọi thứ nhanh gấp 60 lần (1 phút → 1 giây, 1 ngày ôn tập → 1 phút)
    START_COINS: 60,         // Xu lúc bắt đầu
    START_PLOTS: 6,          // Số ô đất ban đầu
    MAX_PLOTS: 12,           // Số ô đất tối đa
    PLOT_PRICES: [60, 90, 130, 180, 240, 320], // Giá mở ô thứ 7, 8, 9, 10, 11, 12

    WITHER_FACTOR: 2,        // Cây chín để quá (thời gian lớn × 2) sẽ héo...
    WITHER_MIN_MIN: 10,      // ...nhưng tối thiểu 10 phút sau khi chín mới héo
    WITHERED_YIELD: 1,       // Cây héo chỉ cho 1 nông sản (không mất cây, chỉ bớt thưởng)

    DAILY_NEW_WORDS: 10,     // Giới hạn từ mới mỗi ngày (mặc định, chỉnh được trong Cài đặt)
    QUIZ_REWARD: 5,          // Xu khi trả lời đúng quiz từ mới ngay lần đầu
    QUIZ_RETRY_REWARD: 1,    // Xu khi đúng ở lần thử lại
    REVIEW_REWARD: 2,        // Xu mỗi từ ôn đúng
    PRACTICE_REWARD: 1,      // Xu mỗi từ luyện tập đúng
    REVIEW_SESSION_BONUS: 15,// Thưởng thêm khi ôn hết các từ đến hạn (1 lần/ngày)
    SRS_INTERVALS: [1, 2, 4, 7, 14], // Khoảng ôn (ngày) của hộp Leitner 1 → 5

    HUNGER_DROP_PER_HOUR: 12,// Độ no giảm mỗi giờ
    HAPPY_DROP_PER_HOUR: 4,  // Hạnh phúc giảm mỗi giờ khi rồng đói (độ no < 30)
    FEED: { hunger: 25, happy: 8, xp: 1, coins: 0 },      // Cho ăn món thường
    FEED_FAV: { hunger: 40, happy: 20, xp: 3, coins: 3 },  // Cho ăn món yêu thích
    ADULT_XP: 12,            // XP cần để rồng con → trưởng thành
    FIRST_EGG_HATCH: 3,      // Trứng đầu tiên nở sau 3 lần thu hoạch
    EGG_HATCH: 5,            // (dự phòng) — số lần thu hoạch để nở được đặt theo độ hiếm ở DF.RARITIES
    INCOME_CAP_DAYS: 2,      // Thu nhập rồng tích tối đa 2 ngày (nhớ ghé thu nhé)
    MAX_DRAGONS: 30,
    FESTIVAL_STREAK_PASS: 14,// Kỷ lục chuỗi ≥ 14 ngày → mua được rồng lễ hội bất kỳ lúc nào

    STREAK_REWARDS: { 3: 50, 7: 150, 30: 500 } // Thưởng chuỗi ngày học
  };

  /* ---------------------- CÂY TRỒNG ----------------------
     growMin: số phút để chín (thời gian thật)
     seedPrice: giá hạt giống, sellPrice: giá bán 1 nông sản, yield: số nông sản mỗi lần thu  */
  DF.CROPS = [
    { id: 'carrot',     name: 'Cà rốt',   en: 'Carrot',     emoji: '🥕', growMin: 1,  seedPrice: 5,  sellPrice: 4,  yield: 2 },
    { id: 'tomato',     name: 'Cà chua',  en: 'Tomato',     emoji: '🍅', growMin: 2,  seedPrice: 8,  sellPrice: 6,  yield: 2 },
    { id: 'corn',       name: 'Bắp',      en: 'Corn',       emoji: '🌽', growMin: 3,  seedPrice: 12, sellPrice: 9,  yield: 2 },
    { id: 'strawberry', name: 'Dâu tây',  en: 'Strawberry', emoji: '🍓', growMin: 5,  seedPrice: 18, sellPrice: 13, yield: 2 },
    { id: 'potato',     name: 'Khoai tây',en: 'Potato',     emoji: '🥔', growMin: 7,  seedPrice: 24, sellPrice: 17, yield: 2 },
    { id: 'chili',      name: 'Ớt',       en: 'Chili',      emoji: '🌶️', growMin: 10, seedPrice: 30, sellPrice: 22, yield: 2 },
    { id: 'eggplant',   name: 'Cà tím',   en: 'Eggplant',   emoji: '🍆', growMin: 12, seedPrice: 36, sellPrice: 26, yield: 2 },
    { id: 'sunflower',  name: 'Hướng dương', en: 'Sunflower', emoji: '🌻', growMin: 15, seedPrice: 44, sellPrice: 32, yield: 2 },
    { id: 'pumpkin',    name: 'Bí ngô',   en: 'Pumpkin',    emoji: '🎃', growMin: 20, seedPrice: 60, sellPrice: 44, yield: 2 },
    { id: 'watermelon', name: 'Dưa hấu',  en: 'Watermelon', emoji: '🍉', growMin: 30, seedPrice: 80, sellPrice: 60, yield: 2 }
  ];
  DF.CROPS_BY_ID = Object.fromEntries(DF.CROPS.map(c => [c.id, c]));

  /* ---------------------- RỒNG ----------------------
     rarity: common (Thường) | rare (Hiếm) | festival (Lễ hội) | legendary (Huyền thoại)
     form: dáng vẽ — dragon | serpent | longdragon | bird | qilin   (xem js/art.js)
     deco: trang trí thêm — armor, crystal, snow, feather, heart, santa, ghost, fan, plume
     likes: món yêu thích (id cây). eggPrice: giá trứng. income: xu/ngày khi trưởng thành
     req: điều kiện mở khóa trứng
        words: số từ đã học · mastered: số từ đã thuộc (hộp 5) · streak: kỷ lục chuỗi ngày
        months: chỉ bán trong các tháng này (rồng lễ hội)
     desc: mô tả ngắn hiện trong Thư viện  */
  DF.DRAGON_TYPES = [
    /* ===== THƯỜNG ===== */
    { id: 'fire',  rarity: 'common', form: 'dragon', name: 'Rồng Lửa',     petName: 'Lửa Nhỏ',  element: '🔥', likes: ['chili', 'tomato'],         eggPrice: 0,   income: 40,
      desc: 'Bạn đồng hành đầu tiên, ấm áp và tham ăn.',
      colors: { body: '#ff9e80', belly: '#ffe4c7', wing: '#ffc46b', horn: '#fff3d6', spot: '#f0705a' } },
    { id: 'earth', rarity: 'common', form: 'dragon', name: 'Rồng Đất',     petName: 'Đậu Đậu',  element: '🌱', likes: ['potato', 'carrot'],        eggPrice: 80,  income: 40,
      desc: 'Thích lăn lộn trong luống rau.',
      colors: { body: '#9ed99a', belly: '#f1fbe4', wing: '#c9e88a', horn: '#fffbe0', spot: '#5fae62' } },
    { id: 'water', rarity: 'common', form: 'dragon', name: 'Rồng Nước',    petName: 'Gợn Sóng', element: '💧', likes: ['watermelon', 'strawberry'], eggPrice: 120, income: 50,
      desc: 'Hay phun nước tưới cây giúp bạn.',
      colors: { body: '#8cc8ff', belly: '#e6f4ff', wing: '#a9e4f5', horn: '#ffffff', spot: '#4f97e0' } },
    { id: 'wind',  rarity: 'common', form: 'dragon', name: 'Rồng Gió',     petName: 'Mây Mây',  element: '🌪️', likes: ['corn', 'strawberry'],      eggPrice: 160, income: 60,
      desc: 'Bay nhanh như một làn gió mát.',
      colors: { body: '#8fe3dc', belly: '#eafffb', wing: '#d3f5ef', horn: '#ffffff', spot: '#40b3a8' } },
    { id: 'light', rarity: 'common', form: 'dragon', name: 'Rồng Ánh Sáng',petName: 'Lấp Lánh', element: '✨', likes: ['sunflower', 'pumpkin'],     eggPrice: 220, income: 70,
      desc: 'Phát sáng lấp lánh mỗi khi vui.',
      colors: { body: '#ffd966', belly: '#fff9df', wing: '#fff0a8', horn: '#ffffff', spot: '#eab308' } },
    { id: 'moon',  rarity: 'common', form: 'dragon', name: 'Rồng Mặt Trăng', petName: 'Trăng Tròn', element: '🌙', likes: ['eggplant', 'watermelon'], eggPrice: 300, income: 80,
      desc: 'Thức dậy khi trăng lên, ngủ khi trời sáng.',
      colors: { body: '#c3b1ff', belly: '#f2edff', wing: '#e2d6ff', horn: '#fffbe6', spot: '#8b6fe0' } },

    /* ===== HIẾM (mở khóa bằng số từ đã học) ===== */
    { id: 'emerald', rarity: 'rare', form: 'dragon', deco: ['armor'], name: 'Rồng Giáp Lục Bảo', petName: 'Ngọc Bích', element: '💎',
      likes: ['carrot', 'corn'], eggPrice: 350, income: 90, req: { words: 15 },
      desc: 'Khoác bộ giáp vàng gắn ngọc lục bảo, rất thích bảo vệ khu vườn.',
      colors: { body: '#5fd27a', belly: '#e8ffe0', wing: '#3fb86a', horn: '#ffd966', spot: '#2e8b57' } },
    { id: 'frost', rarity: 'rare', form: 'dragon', deco: ['crystal', 'snow'], name: 'Rồng Cánh Tuyết', petName: 'Bông Tuyết', element: '❄️',
      likes: ['watermelon', 'strawberry'], eggPrice: 450, income: 100, req: { words: 25 },
      desc: 'Đôi cánh pha lê khiến tuyết rơi lấp lánh mỗi lần vỗ.',
      colors: { body: '#a8dcff', belly: '#f0fbff', wing: '#7cc8f5', horn: '#ffffff', spot: '#3a8fd6' } },
    { id: 'phoenix', rarity: 'rare', form: 'bird', deco: ['plume'], name: 'Phượng Hoàng Lửa', petName: 'Lửa Hồng', element: '🪶',
      likes: ['chili', 'sunflower'], eggPrice: 550, income: 110, req: { words: 35 },
      desc: 'Chim lửa bất tử, đuôi rực rỡ như hoàng hôn.',
      colors: { body: '#ff8a3d', belly: '#ffe08a', wing: '#ff4d4d', horn: '#ffc93c', spot: '#d9480f' } },
    { id: 'ruby', rarity: 'rare', form: 'dragon', deco: ['feather'], name: 'Rồng Ruby Thiên Sứ', petName: 'Ruby', element: '♦️',
      likes: ['tomato', 'strawberry'], eggPrice: 650, income: 120, req: { words: 45 },
      desc: 'Thân đỏ như hồng ngọc, đôi cánh lông vũ trắng muốt.',
      colors: { body: '#ff5c6c', belly: '#fff0c2', wing: '#eef8ff', horn: '#ffd54a', spot: '#c2253a' } },
    { id: 'amethyst', rarity: 'rare', form: 'serpent', name: 'Xà Long Thạch Anh', petName: 'Tím Tím', element: '🔮',
      likes: ['eggplant', 'pumpkin'], eggPrice: 750, income: 130, req: { words: 55 },
      desc: 'Cuộn tròn ôm viên ngọc phát sáng, rất thông thái.',
      colors: { body: '#b07cf0', belly: '#f1e6ff', wing: '#7fd8ff', horn: '#ffffff', spot: '#7340c4' } },

    /* ===== LỄ HỘI (chỉ mở trong tháng lễ, hoặc khi kỷ lục chuỗi ≥ FESTIVAL_STREAK_PASS) ===== */
    { id: 'tet', rarity: 'festival', event: 'Tết', form: 'qilin', name: 'Lân Tết Như Ý', petName: 'Phúc Lộc', element: '🧧',
      likes: ['corn', 'pumpkin'], eggPrice: 500, income: 110, req: { months: [1, 2] },
      desc: 'Múa lân mang lộc đầu năm đến cho khu vườn.',
      colors: { body: '#ff6b5b', belly: '#ffe7a3', wing: '#ffc533', horn: '#ffd700', spot: '#c0392b' } },
    { id: 'cupid', rarity: 'festival', event: 'Valentine', form: 'dragon', deco: ['heart', 'feather'], name: 'Rồng Tim Hồng', petName: 'Mochi', element: '💘',
      likes: ['strawberry', 'watermelon'], eggPrice: 500, income: 110, req: { months: [2] },
      desc: 'Lúc nào cũng ôm một trái tim thật to.',
      colors: { body: '#ffa3c4', belly: '#fff0f5', wing: '#ffd1e3', horn: '#ffffff', spot: '#ff5c93' } },
    { id: 'spooky', rarity: 'festival', event: 'Halloween', form: 'dragon', deco: ['ghost'], name: 'Rồng Ma Trơi', petName: 'Bí Bí', element: '👻',
      likes: ['pumpkin', 'eggplant'], eggPrice: 500, income: 110, req: { months: [10, 11] },
      desc: 'Đốm lửa xanh trên đầu chỉ để… dọa vui thôi.',
      colors: { body: '#6c5a8e', belly: '#d9d2ea', wing: '#3f345a', horn: '#e8e3f5', spot: '#2d2440' } },
    { id: 'noel', rarity: 'festival', event: 'Giáng sinh', form: 'dragon', deco: ['santa', 'snow'], name: 'Rồng Tuyết Noel', petName: 'Kẹo Gậy', element: '🎄',
      likes: ['carrot', 'potato'], eggPrice: 500, income: 110, req: { months: [12] },
      desc: 'Đội mũ ông già Noel đi phát quà khắp nông trại.',
      colors: { body: '#e9f4ff', belly: '#ffffff', wing: '#bfe3ff', horn: '#ffffff', spot: '#6aa6d8' } },

    /* ===== HUYỀN THOẠI (cần học nhiều + thuộc nhiều từ) ===== */
    { id: 'east', rarity: 'legendary', form: 'longdragon', name: 'Đông Hải Long Vương', petName: 'Thanh Long', element: '🌊',
      likes: ['watermelon', 'corn'], eggPrice: 1200, income: 200, req: { words: 70, mastered: 5 },
      desc: 'Vua rồng biển Đông trong truyền thuyết, giữ viên ngọc gọi mưa.',
      colors: { body: '#3fa0e8', belly: '#ffd27a', wing: '#ff7b54', horn: '#ffe9a8', spot: '#1d5fa8' } },
    { id: 'west', rarity: 'legendary', form: 'longdragon', name: 'Tây Hải Long Vương', petName: 'Bạch Long', element: '🌫️',
      likes: ['strawberry', 'sunflower'], eggPrice: 1500, income: 220, req: { words: 90, mastered: 10 },
      desc: 'Vua rồng biển Tây, vảy trắng bạc như sương sớm.',
      colors: { body: '#dff3f6', belly: '#9de3e8', wing: '#7ad1e6', horn: '#fff6d6', spot: '#4aa3b5' } },
    { id: 'south', rarity: 'legendary', form: 'longdragon', name: 'Nam Hải Long Vương', petName: 'Xích Long', element: '☀️',
      likes: ['chili', 'tomato'], eggPrice: 1800, income: 240, req: { words: 110, mastered: 15 },
      desc: 'Vua rồng biển Nam, rực đỏ như mặt trời phương nam.',
      colors: { body: '#ff6f4f', belly: '#ffe066', wing: '#ffb000', horn: '#fff2b3', spot: '#c2410c' } },
    { id: 'north', rarity: 'legendary', form: 'longdragon', name: 'Bắc Hải Long Vương', petName: 'Huyền Long', element: '🌌',
      likes: ['potato', 'eggplant'], eggPrice: 2100, income: 260, req: { words: 130, mastered: 20 },
      desc: 'Vua rồng biển Bắc, trầm tĩnh như đại dương sâu thẳm.',
      colors: { body: '#2f8f6f', belly: '#c9f2d9', wing: '#7be0b0', horn: '#e9fff3', spot: '#145c45' } },
    { id: 'vermilion', rarity: 'legendary', form: 'bird', deco: ['plume'], name: 'Chu Tước', petName: 'Hồng Tước', element: '🔥',
      likes: ['chili', 'sunflower'], eggPrice: 2400, income: 280, req: { words: 150, mastered: 25 },
      desc: 'Thần điểu phương Nam trong Tứ tượng, lông đỏ như lửa.',
      colors: { body: '#e63946', belly: '#ffd6a5', wing: '#ff9f1c', horn: '#ffd166', spot: '#9d0208' } },
    { id: 'qilin', rarity: 'legendary', form: 'qilin', name: 'Kỳ Lân Tử Ngọc', petName: 'Kỳ Kỳ', element: '🦄',
      likes: ['pumpkin', 'strawberry'], eggPrice: 2700, income: 300, req: { words: 170, mastered: 30 },
      desc: 'Linh vật điềm lành, bước đi trên mây ngũ sắc.',
      colors: { body: '#9b5de5', belly: '#ffe5f1', wing: '#f15bb5', horn: '#ffd166', spot: '#5a189a' } },
    { id: 'peacock', rarity: 'legendary', form: 'bird', deco: ['fan'], name: 'Khổng Tước Lam Ngọc', petName: 'Lam Ngọc', element: '🦚',
      likes: ['sunflower', 'corn'], eggPrice: 3000, income: 320, req: { words: 185, mastered: 35 },
      desc: 'Xòe đuôi lam ngọc rực rỡ khi bạn trả lời đúng.',
      colors: { body: '#2a9df4', belly: '#c7f0ff', wing: '#2ec4b6', horn: '#ffd166', spot: '#6a4c93' } },
    { id: 'black', rarity: 'legendary', form: 'dragon', deco: ['crystal'], name: 'Hắc Long', petName: 'Hắc Ảnh', element: '🌑',
      likes: ['eggplant', 'watermelon'], eggPrice: 3500, income: 350, req: { words: 200, mastered: 45 },
      desc: 'Rồng bóng đêm hiếm nhất – chỉ xuất hiện với bậc thầy từ vựng.',
      colors: { body: '#2b3a55', belly: '#8fb8de', wing: '#1b263b', horn: '#9be7ff', spot: '#0d1b2a' } }
  ];
  DF.DRAGON_BY_ID = Object.fromEntries(DF.DRAGON_TYPES.map(d => [d.id, d]));

  // Độ hiếm: tên, số sao, màu, số lần thu hoạch để trứng nở
  DF.RARITIES = {
    common:    { name: 'Thường',      stars: 1, color: '#7fbf8e', hatch: 5 },
    rare:      { name: 'Hiếm',        stars: 2, color: '#5aa9e6', hatch: 7 },
    festival:  { name: 'Lễ hội',      stars: 3, color: '#ff7aa8', hatch: 7 },
    legendary: { name: 'Huyền thoại', stars: 4, color: '#f2b705', hatch: 10 }
  };
  DF.STAGE_LABELS = { egg: 'Trứng', baby: 'Rồng con', adult: 'Trưởng thành' };

  /* ---------------------- CHỦ ĐỀ TỪ VỰNG ---------------------- */
  DF.TOPICS = {
    plants:   { name: 'Cây cối',    icon: '🌿' },
    food:     { name: 'Đồ ăn',      icon: '🍲' },
    animals:  { name: 'Động vật',   icon: '🐾' },
    weather:  { name: 'Thời tiết',  icon: '⛅' },
    feelings: { name: 'Cảm xúc',    icon: '💖' },
    actions:  { name: 'Hành động',  icon: '🏃' },
    daily:    { name: 'Đời sống',   icon: '🏠' },
    common:   { name: 'Thông dụng', icon: '⭐' }
  };
  DF.POS_LABELS = { noun: 'danh từ', verb: 'động từ', adj: 'tính từ', adv: 'trạng từ', phrase: 'cụm từ' };

  // Nguồn nhận từ → ưu tiên chủ đề liên quan
  DF.SOURCE_TOPICS = {
    harvest: ['plants', 'food', 'weather'],
    feed: ['animals', 'feelings', 'actions']
  };

  /* ---------------------- NHIỆM VỤ HẰNG NGÀY ---------------------- */
  DF.QUESTS = [
    { id: 'harvest', icon: '🧺', text: 'Thu hoạch 3 cây',     goal: 3, reward: 20 },
    { id: 'feed',    icon: '🍖', text: 'Cho rồng ăn 2 lần',   goal: 2, reward: 20 },
    { id: 'learn',   icon: '✨', text: 'Học 3 từ mới',        goal: 3, reward: 25 },
    { id: 'review',  icon: '🔁', text: 'Ôn tập 5 từ',         goal: 5, reward: 30 }
  ];

  /* ---------------------- HÀM TIỆN ÍCH DÙNG CHUNG ---------------------- */
  // Tạo một con rồng mới (ở dạng trứng)
  DF.makeDragon = function (typeId, hatchNeed) {
    const t = DF.DRAGON_BY_ID[typeId];
    const now = Date.now();
    return {
      id: 'd' + now.toString(36) + Math.random().toString(36).slice(2, 6),
      typeId, name: t.petName, stage: 'egg',
      hatch: 0, hatchNeed: hatchNeed,
      xp: 0, hunger: 70, happiness: 70, bank: 0,
      lastUpdate: now, bornAt: now
    };
  };

  // Escape HTML để chèn chuỗi an toàn
  DF.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  DF.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  // Event bus nhỏ: các module giao tiếp qua sự kiện thay vì gọi trực tiếp nhau
  DF.bus = {
    handlers: {},
    on(evt, fn) { (this.handlers[evt] = this.handlers[evt] || []).push(fn); },
    emit(evt, data) { (this.handlers[evt] || []).forEach(fn => { try { fn(data); } catch (e) { console.error(e); } }); }
  };
})(window.DF);
