# Thỏ Hứng Cầu Vồng — Bunny Rainbow Catcher

> **HTML5 Standalone Port & Bugfix Edition** của dự án Microsoft MakeCode Arcade **`B3223600 Chloe`**  
> *Zero-dependency retro handheld pixel arcade game — bilingual Vietnamese (`Tiếng Việt`) & original Traditional Chinese (`繁體原版`).*

- **Chơi ngay / Play Live (GitHub Pages):** https://kuroshiroloveloan-ops.github.io/Game-of-Hoa/
- **Mã nguồn / Source Repository:** https://github.com/kuroshiroloveloan-ops/Game-of-Hoa

---

## Giới thiệu / Overview

**Thỏ Hứng Cầu Vồng (Bunny Rainbow Catcher)** là bản chuyển đổi HTML5 độc lập (không cần framework hay thư viện ngoài) từ tựa game MakeCode Arcade gốc `B3223600 Chloe`. Trò chơi giữ nguyên khung hình pixel `160×120` chuẩn bảng màu 16 màu của MakeCode Arcade, bổ sung vỏ máy chơi game cầm tay (handheld console) hỗ trợ cả bàn phím lẫn cảm ứng đa điểm, bộ tổng hợp âm thanh 8-bit bằng Web Audio API, lưu kỷ lục bằng `localStorage`, chuyển đổi song ngữ trực tiếp **Tiếng Việt ↔ 繁體原版**, cùng **5 bản vá lỗi & cân bằng gameplay** quan trọng.

**Bunny Rainbow Catcher** is a zero-dependency standalone HTML5/Canvas port of the MakeCode Arcade project `B3223600 Chloe`. It faithfully preserves the native `160×120` 16-color pixel art and arcade feel while wrapping it in a responsive handheld shell with multi-touch controls, procedural 8-bit Web Audio sound effects, persistent high scores, instant **Vietnamese ↔ Traditional Chinese** toggling, and **5 gameplay bugfixes & balance improvements**.

---

## Bật GitHub Pages trong 1 phút / Enable GitHub Pages (1-Minute Setup)

Kho mã nguồn là ứng dụng web tĩnh thuần túy (`index.html`, `style.css`, `src/*.js`), không cần bước build:

1. Mở repository trên GitHub → vào tab **Settings** → chọn mục **Pages** ở thanh bên trái.
2. Tại phần **Build and deployment**:
   - **Source:** chọn **Deploy from a branch**
   - **Branch:** chọn **`main`** và thư mục **`/ (root)`** → nhấn **Save**.
3. Chờ khoảng 30–60 giây để GitHub phát hành trang, sau đó truy cập:  
   https://kuroshiroloveloan-ops.github.io/Game-of-Hoa/

*(English: Go to **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**. No build pipeline required.)*

---

## Điều khiển / Controls

| Phím bàn phím (Desktop) | Nút máy cầm tay (Mobile / Touch) | Chức năng (VI / EN) |
| :--- | :--- | :--- |
| `←` / `→` hoặc `A` / `D` | Nút `◄` / `►` *(hoặc chạm/kéo trực tiếp trên màn hình)* | Di chuyển thỏ sang trái / phải — *Move bunny left / right (or drag on screen)* |
| `Space` / `Enter` *(hoặc `A` ở màn chờ)* | Nút tròn `(A)` *(hoặc nút trên khung phủ)* | Bắt đầu / Chơi lại / Tiếp tục — *Start / Play again / Resume* |
| `P` *(hoặc `Esc` khi đang chơi)* | Nút `II PAUSE` (`TIẾP` / `暫停`) | Tạm dừng / Tiếp tục trò chơi — *Pause / Resume (auto-pauses on tab switch/hide)* |
| `M` | Nút Loa trên thanh tiêu đề (Sound) | Tắt / Bật âm thanh 8-bit Web Audio — *Mute / Unmute 8-bit Web Audio* |
| *(Chuột / Chạm)* | Nút `繁體原版` / `Tiếng Việt` (`VI / 繁體`) | Đổi ngôn ngữ Tiếng Việt ↔ Tiếng Trung Phồn Thể gốc — *Switch Vietnamese ↔ Traditional Chinese UI & dialogs* |

---

## Vật phẩm & Cơ chế / Items & Mechanics

Mỗi lượt chơi bắt đầu ở **Cấp 1 (Level 1)** với **3 mạng** (tối đa **5 mạng**). Tỉ lệ rơi vật phẩm tính theo cuộn xúc xắc `1..100` mỗi chu kỳ sinh vật phẩm (`spawnGap`):

| Vật phẩm / Item | Mã (`SpriteKind`) | Điểm / Points | Tỉ lệ `Lv 1` → `Lv 7+` | Hiệu ứng chi tiết / Effect |
| :--- | :---: | :---: | :---: | :--- |
| **Dâu tây** — *Strawberry* | `Fruit` (`fruit`) | `+1 + ⌊combo / 5⌋` *(cộng thêm `+2` mỗi mốc `combo % 5 === 0`)* | `51%` → `34%` | `combo + 1`, hiệu ứng tim bay (`hearts`) & chữ pixel (`好` / `加` ở mốc `x5`). **Làm rơi quá đáy màn hình sẽ bị phạt `combo = 0`.** |
| **Bánh kem dâu** — *Strawberry Cake* | `Cake` (`cake`) | `+3` | `16%` → `16%` | `combo + 1`, pháo giấy (`confetti`) & tim pixel. **Làm rơi quá đáy màn hình sẽ bị phạt `combo = 0`.** |
| **Bụi than** — *Soot / Coal Dust* | `Dust` (`dust`) | `0` | `23%` → `40%` *(tăng `+3%`/cấp, trần `40%`)* | Trừ `-1` mạng, đặt lại `combo = 0`, rung màn hình `250ms`, tung hạt tro bụi tối màu (`ashes`) và **bất tử nhấp nháy `800ms`**. Nếu đang có **Khiên**, bụi bị đốt cháy (`fire`) vô hại. Rơi qua đáy không bị phạt. |
| **Khiên sao** — *Star Shield* | `Shield` (`shield`) | `0` | `~3.33%` → `~3.33%` *(nhóm `10%` ÷ 3)* | Tạo vòng hào quang bảo vệ trong **`5.0s`** (nhấp nháy báo hiệu ở `0.9s` cuối), đốt cháy mọi `Dust` chạm phải mà không mất mạng hay đứt combo. |
| **Đồng hồ giảm tốc** — *Slow-mo Clock* | `Clock` (`clock`) | `0` | `~3.33%` → `~3.33%` *(nhóm `10%` ÷ 3)* | Làm chậm toàn bộ vật phẩm đang rơi và mới sinh xuống **`0.4×`** tốc độ trong **`5.0s`** (ăn thêm đồng hồ sẽ gia hạn đủ `5.0s`, không bị nhân chồng `0.4×`). |
| **Tim thưởng** — *Extra Heart* | `Life` (`life`) | `0` *(hoặc `+5` khi đầy `5/5` mạng)* | `~3.33%` → `~3.33%` *(nhóm `10%` ÷ 3)* | Hồi `+1` mạng (tối đa `5` tim). Khi đã đầy `5/5` mạng, thưởng ngay **`+5` điểm** và kiểm tra lên cấp tức thì. |

### Công thức cấp độ / Progression Formulas (`src/engine.js`)

- **Ngưỡng điểm lên cấp (`levelThreshold`):** `(5 * lv * (lv + 5)) / 2` → lần lượt `15, 35, 60, 90, 125, 165...` điểm.
- **Tốc độ rơi cơ bản (`fallSpeed`):** `Math.min(80, 26 + (lv - 1) * 4)` px/s *(mỗi vật phẩm cộng thêm biến thiên ngẫu nhiên `0..12` px/s)*.
- **Chu kỳ sinh vật phẩm (`spawnGap`):** `Math.max(480, 950 - (lv - 1) * 50)` ms *(`950ms` ở Cấp 1 giảm dần về sàn `480ms`)*.
- **Tốc độ di chuyển của thỏ (`bunnySpeed`):** `Math.min(220, 170 + (lv - 1) * 5)` px/s *(`170 px/s` nhạy ngay từ Cấp 1 tăng dần tới trần `220 px/s` ở Cấp 11+)*.
- **Chu kỳ bầu trời (`4` sắc thái):** Xanh ban ngày → Hồng hoàng hôn → Tím chiều tà → Tím đêm sâu, xoay vòng mỗi khi lên cấp.

---

## 5 Bản vá lỗi & Cân bằng so với bản MakeCode gốc / 5 Bugfixes & Balance Improvements

1. **Phạt đứt Combo khi bỏ lỡ Dâu hoặc Bánh (`Miss Penalty`):**
   - *Bản gốc:* Cờ `AutoDestroy` âm thầm xóa `Fruit` và `Cake` rơi khỏi màn hình mà không đặt lại `combo`, khiến việc tích điểm thưởng combo hoàn toàn không có rủi ro.
   - *Bản sửa:* Khi `Fruit` hoặc `Cake` lọt qua mép dưới (`y - height / 2 > 120`), chuỗi `combo` bị đặt về `0` kèm thoại `"Hụt mất!"` / `"漏掉了!"` và âm báo trượt (`Dust` và vật phẩm hỗ trợ rơi qua đáy không bị phạt).
2. **Đường cong cấp độ cân bằng, giới hạn tốc độ rơi & tăng tốc cho Thỏ (`Balanced Progression`):**
   - *Bản gốc:* Ngưỡng lên cấp tuyến tính `level * 15` (`15, 30, 45...`), `fallSpeed` cộng `+10` vô hạn không trần và tốc độ thỏ cố định `110 px/s` khiến các cấp sau nhanh chóng vượt ngưỡng phản xạ khả thi.
   - *Bản sửa:* Áp dụng công thức bậc hai `(5 * lv * (lv + 5)) / 2` (`15, 35, 60, 90...`), giảm tốc độ rơi khởi điểm xuống `26..38 px/s` (khóa trần `80 px/s`, `+4`/cấp), giữ sàn `spawnGap` `480ms` và nâng mạnh `bunnySpeed` lên `170..220 px/s`.
3. **Kiểm tra lên cấp chuẩn xác khi ăn Tim lúc đầy `5` mạng (`Full-Life +5 Score Level Check`):**
   - *Bản gốc:* Nhặt `Life` khi đã đủ `5` tim cộng `+5` điểm nhưng quên gọi `checkLevel()`, đồng thời `checkLevel()` chỉ dùng lệnh `if` đơn lẻ.
   - *Bản sửa:* Nhặt `Life` ở mức `5/5` mạng gọi `checkLevel()` với vòng lặp `while (state.score >= levelThreshold(state.level))`, đảm bảo mọi pha cộng nhiều điểm đều lên cấp đầy đủ, không bị kẹt hay bỏ sót cấp.
4. **Hạt tro bụi tối màu khi trúng `Dust` & nhấp nháy bất tử `800ms` (`Soot Particles & Hurt Blink`):**
   - *Bản gốc:* Va phải bụi than lại phát hiệu ứng mặt cười `effects.smiles` và không hiển thị trạng thái miễn sát thương tạm thời `800ms` (`hurtUntil`).
   - *Bản sửa:* Thay bằng hiệu ứng hạt tro bụi tối màu (`ashes`), rung khung hình `250ms` và hiệu ứng thỏ nhấp nháy mỗi `80ms` suốt `800ms` bất tử sau va chạm.
5. **Khung phủ UI sắc nét không đè chữ, lưu Kỷ lục `localStorage` & nút chuyển ngữ `VI / 繁體`:**
   - *Bản gốc:* Màn hình `game.splash` trên lưới bitmap `160×120` dễ tràn chữ, bóng thoại sát mép màn hình bị cắt, mất kỷ lục khi tải lại trang và chỉ cố định một ngôn ngữ.
   - *Bản sửa:* Tách lớp HUD và hộp thoại phủ HTML sắc nét cho màn hình Chờ / Tạm dừng / Kết thúc (có huy hiệu `KỶ LỤC MỚI!` / `新紀錄!`), kẹp tọa độ bóng thoại không tràn lề, lưu an toàn kỷ lục + ngôn ngữ + trạng thái âm thanh vào `localStorage` (có bộ nhớ dự phòng khi trình duyệt chặn storage), và hỗ trợ chuyển đổi tức thì giữa **Tiếng Việt** và **繁體原版**.

---

## Phát triển cục bộ & Kiểm thử tự động / Local Development & Automated Tests

Dự án sử dụng **ES Modules thuần** và bộ chạy test tích hợp sẵn của **Node.js (v18+)** — **không cần `npm install`**.

### 1. Chạy bộ kiểm thử đơn vị / Run Automated Unit Tests

```bash
node --test
```
*(hoặc `npm test` — chạy toàn bộ 20 bài kiểm thử cho `assets`, `engine`, và `storage`).*

### 2. Chạy máy chủ tĩnh cục bộ / Serve Locally

Do trình duyệt yêu cầu giao thức HTTP(S) cho `<script type="module">`, hãy mở thư mục dự án bằng một máy chủ tệp tĩnh bất kỳ:

```bash
# Cách 1: Dùng npx serve (Node.js)
npx serve .

# Cách 2: Dùng Python 3
python -m http.server 8080
```

Sau đó mở trình duyệt tại địa chỉ được in ra (ví dụ `http://localhost:3000` hoặc `http://localhost:8080`).

---

## Cấu trúc thư mục / Project Structure

```text
bunny-rainbow-catcher/
├── index.html                 # Khung máy cầm tay, HUD, lớp phủ Splash/Pause/Game Over & Canvas 160×120
├── style.css                  # Giao diện retro handheld responsive, hiệu ứng nút bấm & huy hiệu
├── package.json               # Cấu hình ES Module ("type": "module") & script "node --test"
├── src/
│   ├── assets.js              # Bảng 16 màu MakeCode, parser sprite ASCII, 4 nền trời & từ điển VI / 繁體
│   ├── engine.js              # Logic mô phỏng thuần (pure deterministic engine) & 5 bản vá gameplay
│   ├── audio.js               # Bộ tổng hợp âm thanh 8-bit Web Audio không phụ thuộc tệp âm thanh ngoài
│   ├── storage.js             # Trình bọc localStorage an toàn kèm bộ nhớ đệm dự phòng
│   └── main.js                # Bộ dựng Canvas ImageData/offscreen, hệ hạt, bàn phím & cảm ứng đa điểm
├── tests/
│   ├── assets.test.mjs        # Kiểm thử bảng màu, giải mã/lật sprite, nền cầu vồng & chuỗi song ngữ
│   ├── engine.test.mjs        # Kiểm thử công thức cấp độ, tỉ lệ rơi, va chạm, khiên/chậm & 5 bản vá lỗi
│   └── storage.test.mjs       # Kiểm thử đọc/ghi kỷ lục, ngôn ngữ, âm thanh & fallback khi lỗi storage
└── makecode-original/         # Lưu trữ nguyên bản dự án MakeCode Arcade gốc ("B3223600 Chloe")
    ├── pxt.json               # Cấu hình dự án MakeCode Arcade v4.1.34 nguyên gốc (untouched)
    └── main.ts                # Mã nguồn TypeScript MakeCode Arcade nguyên gốc (untouched)
```
