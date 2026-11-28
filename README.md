# 🐉 Dragon Farm English

Game nông trại chạy trên trình duyệt: **trồng cây + nuôi rồng + học từ vựng tiếng Anh**.
Mỗi lần thu hoạch hoặc cho rồng ăn → nhận 1 từ mới → làm mini-quiz → từ vào Sổ từ và được ôn lại theo phương pháp Leitner.

## ▶️ Cách mở game

- **Cách nhanh nhất:** bấm đúp vào file `index.html` để mở bằng Chrome, Edge, Safari hoặc Firefox. Không cần cài đặt hay mạng internet.
- **Chơi trên điện thoại:** copy cả thư mục lên điện thoại rồi mở `index.html`. Hoặc đưa thư mục lên một dịch vụ web tĩnh miễn phí (GitHub Pages, Netlify Drop…) rồi mở link.
- **Chế độ demo** (thời gian nhanh gấp 60 lần, để thử game): vào ⚙️ Cài đặt → bật **⚡ Chế độ demo**, hoặc mở `index.html?demo=1`.
  - Cây 1 phút → chín sau 1 giây; 1 "ngày" ôn tập → 1 phút.

> Tiến trình được lưu trong trình duyệt (localStorage). Mỗi trình duyệt / mỗi máy có dữ liệu riêng. Muốn chuyển máy: ⚙️ Cài đặt → **Xuất file lưu**, sang máy mới → **Nhập file lưu**.

## 📁 Cấu trúc thư mục

```
index.html      Khung trang
style.css       Giao diện (màu pastel, animation, responsive)
js/data.js      ⚙️ CẤU HÌNH: thời gian, giá, phần thưởng, cây trồng, rồng, nhiệm vụ
js/vocab.js     📚 BỘ TỪ VỰNG (200 từ, dạng mảng JSON)
js/srs.js       Ôn tập ngắt quãng (Leitner 5 hộp) + tạo câu quiz
js/game.js      Logic game (trồng, thu hoạch, rồng, từ mới, streak, nhiệm vụ)
js/ui.js        Vẽ giao diện, thẻ từ, quiz, cửa sổ
js/storage.js   Lưu / tải / xuất / nhập
js/audio.js     Âm thanh hiệu ứng + phát âm (Web Speech API)
js/art.js       Vẽ rồng bằng SVG
js/main.js      Khởi động game
```

## ➕ Thêm / sửa từ vựng

Mở `js/vocab.js` và thêm một dòng vào trong mảng (nhớ dấu phẩy giữa các dòng):

```js
{"word":"orchard","ipa":"/ˈɔːrtʃərd/","pos":"noun","vi":"vườn cây ăn quả","topic":"plants","examples":[{"en":"My uncle has an apple orchard.","vi":"Chú tôi có một vườn táo."}]},
```

- `word` (bắt buộc, không trùng), `vi` (bắt buộc), `ipa`, `pos` (`noun` / `verb` / `adj` / `adv` / `phrase`).
- `topic`: `plants`, `food`, `animals`, `weather`, `feelings`, `actions`, `daily`, `common`. Có thể đặt chủ đề mới (ví dụ `"travel"`), game tự thêm chủ đề đó vào bộ lọc.
- `examples`: 1–2 câu. **Câu ví dụ nên chứa đúng từ đó** (hoặc dạng `-s`, `-ed`, `-ing`) để dùng được cho dạng quiz "điền từ".
- Lưu file rồi tải lại trang. Từ bị trùng hoặc thiếu trường bắt buộc sẽ bị bỏ qua (có cảnh báo trong Console).
- Đừng đổi `word` của từ đã học, vì tiến trình ôn tập được gắn theo từ đó.

## 🎛️ Chỉnh thời gian / giá / phần thưởng

Tất cả nằm trong `js/data.js`:

| Muốn chỉnh | Sửa ở đâu |
|---|---|
| Thời gian lớn, giá hạt, giá bán, sản lượng của cây | `DF.CROPS` → `growMin`, `seedPrice`, `sellPrice`, `yield` |
| Xu ban đầu, số ô đất, giá mở ô | `START_COINS`, `START_PLOTS`, `PLOT_PRICES` |
| Bao lâu thì cây héo | `WITHER_FACTOR`, `WITHER_MIN_MIN` |
| Giới hạn từ mới / ngày (mặc định) | `DAILY_NEW_WORDS` (người chơi cũng chỉnh được trong Cài đặt) |
| Khoảng ôn Leitner | `SRS_INTERVALS: [1, 2, 4, 7, 14]` (ngày) |
| Xu thưởng quiz / ôn tập | `QUIZ_REWARD`, `REVIEW_REWARD`, `REVIEW_SESSION_BONUS` |
| Tốc độ đói, hiệu quả cho ăn, XP để trưởng thành | `HUNGER_DROP_PER_HOUR`, `FEED`, `FEED_FAV`, `ADULT_XP` |
| Số lần thu hoạch để trứng nở | `FIRST_EGG_HATCH`, `EGG_HATCH` |
| Giá trứng, thu nhập/ngày, món yêu thích của rồng | `DF.DRAGON_TYPES` → `eggPrice`, `income`, `likes` |
| Thưởng chuỗi ngày | `STREAK_REWARDS: { 3: 50, 7: 150, 30: 500 }` |
| Nhiệm vụ hằng ngày | `DF.QUESTS` |
| Tốc độ chế độ demo | `DEMO_SPEED` |

## 🐲 Các giống rồng (tab Rồng → 📚 Thư viện)

Có 23 giống rồng, chia 4 độ hiếm:

| Độ hiếm | Giống | Cách mở |
|---|---|---|
| ★ Thường | Lửa, Đất, Nước, Gió, Ánh Sáng, Mặt Trăng | Chỉ cần đủ xu |
| ★★ Hiếm | Giáp Lục Bảo, Cánh Tuyết, Phượng Hoàng Lửa, Ruby Thiên Sứ, Xà Long Thạch Anh | Học đủ 15 / 25 / 35 / 45 / 55 từ |
| ★★★ Lễ hội | Lân Tết (tháng 1–2), Tim Hồng (tháng 2), Ma Trơi (tháng 10–11), Tuyết Noel (tháng 12) | Chỉ bán trong tháng lễ, hoặc khi kỷ lục chuỗi học ≥ 14 ngày |
| ★★★★ Huyền thoại | Đông / Tây / Nam / Bắc Hải Long Vương, Chu Tước, Kỳ Lân Tử Ngọc, Khổng Tước Lam Ngọc, Hắc Long | Học nhiều từ **và** thuộc nhiều từ ⭐ (hộp 5) |

- Rồng hiếm hơn thì trứng cần nhiều lần thu hoạch hơn mới nở (5 / 7 / 7 / 10 lần), nhưng trưởng thành sẽ cho nhiều xu hơn.
- Chế độ demo bỏ qua mọi điều kiện mở khóa (vẫn cần đủ xu) để bạn xem thử.
- **Thêm / sửa giống rồng:** trong `js/data.js` → `DF.DRAGON_TYPES`. Có thể chọn dáng `form` (`dragon`, `serpent`, `longdragon`, `bird`, `qilin`), trang trí `deco`, bảng màu `colors`, điều kiện `req`.
- **Dùng ảnh riêng cho một loài rồng:** tab Rồng → 📚 Thư viện → chạm vào rồng → **🖼️ Dùng ảnh riêng** → chọn ảnh trên máy (PNG nền trong suốt là đẹp nhất). Ảnh được thu nhỏ còn khoảng 320px, lưu trong trình duyệt và có trong file Xuất lưu. Bấm **↩️ Về hình mặc định** để bỏ.

## 🎮 Luật chơi tóm tắt

- **Ô đất:** trống → gieo hạt → nảy mầm → đang lớn → chín ✨ → để quá lâu thì héo 🥀 (vẫn thu được, nhưng chỉ được 1 nông sản).
- **Rồng:** trứng nở sau một số lần thu hoạch → rồng con lớn lên khi được cho ăn (món yêu thích ❤️ cho gấp 3 điểm) → rồng trưởng thành tạo xu mỗi ngày, rồng càng vui càng nhiều xu.
- **Từ vựng:** thẻ từ (chạm để lật) → mini-quiz (chọn nghĩa / điền từ / nghe và chọn từ). Trả lời sai thì xem đáp án và thử lại.
- **Ôn tập Leitner:** đúng thì từ lên hộp cao hơn (ôn sau 1 → 2 → 4 → 7 → 14 ngày), sai thì về hộp 1. Từ ở hộp 5 được tính là "Đã thuộc ⭐".
- **Streak:** mỗi ngày học ít nhất 1 từ mới hoặc ôn 1 từ. Có thưởng ở mốc 3 / 7 / 30 ngày.
