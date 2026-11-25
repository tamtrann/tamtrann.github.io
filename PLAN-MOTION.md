# Plan: hướng "techies" — typing, scroll, texture kỹ thuật

Phạm vi: `index.html`, `styles.css`, `site.js`, `server.mjs`, `DESIGN.md` trong `C:\Git\personal-site`.
Giữ nguyên palette paper / ink / rust và cặp font Newsreader + Be Vietnam Pro đã đổi. Không đụng copy.
Plan này độc lập với `PLAN.md` (đợt 1 và 2 ở đó đã áp dụng xong, đợt 3 đã chốt font).

---

## 0. Ý tưởng và rào chắn

Trang hiện là "tạp chí in". Thêm hiệu ứng gõ phím và scroll vào một trang serif mà không có ý tưởng chung thì sẽ rơi vào cliché thứ hai: "portfolio hacker" với con trỏ nhấp nháy và chữ xanh lá. Ý tưởng để hai thứ sống chung:

> **Bản in có một lớp terminal.** Nội dung đọc vẫn là serif trên giấy. Mọi thứ *meta* (số section, nhãn, trạng thái, phím tắt, footer) chuyển sang monospace và cư xử như máy: gõ ra, đếm lên, phản hồi phím.

Rào chắn, để không thành cliché:

- Chỉ **một** chỗ có hiệu ứng gõ phím chạy tự động. Các chỗ khác gõ khi được kích hoạt bởi scroll hoặc phím, không chạy loop vô tận.
- Scroll effect là **reveal + progress**, không hijack scroll, không smooth-scroll library, không parallax nặng. Dùng `IntersectionObserver` và CSS scroll-driven animation, không gắn listener `scroll`.
- `prefers-reduced-motion: reduce` tắt toàn bộ: text hiện đủ ngay, mọi thứ visible, không caret nhấp nháy.
- Không JS vẫn đọc được đủ nội dung. Mọi text được gõ đều có sẵn trong HTML.
- Không làm hại LCP: không ẩn h1 hay ảnh hero bằng JS rồi mới hiện.

---

## 1. Lớp monospace (nền cho mọi thứ sau)

Thêm font mono thứ ba, có glyph tiếng Việt. Ứng viên: **JetBrains Mono** (ưu tiên, cá tính rõ) hoặc **IBM Plex Mono**. Kiểm tra subset `vietnamese` trước khi tải, self-host latin + vietnamese, thêm OFL vào `assets/`.

| Token | Giá trị |
| --- | --- |
| `--mono` | `'JetBrains Mono', ui-monospace, 'Cascadia Mono', Consolas, monospace` |
| `--text-mono` | `12.5px`, `letter-spacing: 0`, `font-feature-settings: 'zero' 1` |

Chuyển sang `--mono`: `.publication-line`, `.section-number`, `.section-topline > span:last-child`, `.topic-number`, `.topic-category`, `.topic-status`, `.postcard-head`, `.photo-credit`, `.about-location`, `.footer-bottom`, `.header-location`. Giữ serif cho mọi heading và body, giữ sans cho nav và link.

Thêm tiền tố kiểu máy cho các nhãn meta bằng CSS `::before`, không đổi copy: `.section-number::before { content: '// ' }`, `.topic-status::before { content: '> ' }`. Mỗi loại một ký hiệu, dùng nhất quán.

---

## 2. Hiệu ứng gõ phím

### 2.1 Chỗ duy nhất chạy tự động: tagline dưới masthead

Mục tiêu là `.masthead-note p` ("Somewhere between the work and the world."). Không gõ h1: h1 là LCP và là thứ Google đọc.

Cơ chế:

```html
<p class="typed" data-typed>Somewhere between<br>the work and the world.</p>
```

- HTML giữ full text. JS đọc `textContent`, đặt vào `aria-label`, rồi gõ lại từng ký tự vào một `<span aria-hidden="true">`. Screen reader đọc câu đầy đủ một lần, không nghe từng chữ.
- Caret là một khối màu rust, cư xử như terminal thật: nhấp nháy khi chờ (`is-waiting`), sáng liên tục khi đang gõ (`is-typing`), gõ xong nháy 3 lần rồi ẩn (`is-done`). Không nhấp nháy mãi.
- Giữ chỗ: set `min-height` cho `<p>` bằng số dòng của text gốc, để không có layout shift khi gõ.
- Tốc độ: 45 đến 59ms mỗi ký tự, random nhẹ; dừng 320ms sau dấu phẩy, 500ms sau dấu chấm; caret hiện ngay khi load, gõ bắt đầu sau 900ms.
- ~~Chạy một lần mỗi phiên.~~ Đã bỏ (6/11): sau lần đầu, reload chỉ còn chữ tĩnh và trông như animation hỏng. Giờ gõ mỗi lần tải trang. Tab nền thì chờ tới khi tab hiện mới gõ.

### 2.2 Gõ khi scroll tới: nhãn section

`.section-topline .section-number` ("The writing", "Behind the words", "One last thought") gõ ra khi section vào viewport lần đầu, nhanh hơn (30ms/ký tự), có caret như tagline để không trông như chữ tự hiện. Dùng chung module với 2.1, kích hoạt bởi observer ở mục 3.

### 2.3 Gõ khi mở: `.topic-status` trong `<details>`

Khi người dùng mở một topic row, "Essays to come" gõ ra với tiền tố `> `. Nghe `toggle` event trên `<details>`. Chạy lại mỗi lần mở, vì người dùng chủ động kích hoạt.

### 2.4 Không gõ

h1, h2, đoạn body, figcaption, nav. Mấy chỗ này mà gõ là thành gimmick.

---

## 3. Hiệu ứng scroll

### 3.1 Reveal theo viewport (thay `.entrance` hiện tại)

Hiện tại `.entrance` chỉ chạy một lần khi load, cho 3 phần trên fold. Thay bằng hệ thống chung:

- `<html class="no-js">` trong HTML, JS đổi thành `class="js"`. CSS chỉ ẩn `.reveal` khi có `.js`, nên không JS vẫn thấy hết.
- Đánh dấu `data-reveal` cho: `.writing-heading`, `.writing-aside`, từng `.topic-row`, `.about-visual`, `.about-copy`, `.closing-section h2`, `.footer-main`. Không đánh dấu h1, ảnh hero, `.opening-copy` (giữ `.entrance` cho fold đầu để không ảnh hưởng LCP).
- Một `IntersectionObserver`, `threshold: 0.15`, `rootMargin: '0px 0px -8% 0px'`. Vào là thêm `.is-visible` rồi `unobserve`. Không reverse khi scroll ngược.
- Stagger: `.topic-row` nhận `--i` từ index, `transition-delay: calc(var(--i) * 60ms)`.
- Chuyển động: `opacity 0→1`, `translate 0 14px → 0`, 560ms, `var(--ease)`. Không scale, không blur, không rotate.

### 3.2 Thanh tiến độ đọc

Một `<div class="read-progress" aria-hidden="true">` cố định ở top, cao 2px, màu rust. CSS thuần:

```css
.read-progress { position: fixed; inset: 0 auto auto 0; height: 2px; width: 100%; background: var(--rust); transform-origin: left; animation: grow linear both; animation-timeline: scroll(root); }
@keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
```

Bọc trong `@supports (animation-timeline: scroll())`. Trình duyệt chưa hỗ trợ thì không có thanh, không cần fallback JS. Đây là chi tiết "techie" đúng nghĩa: dùng API mới, degrade sạch.

### 3.3 Nav theo section

Observer thứ hai theo dõi `#writing` và `#about`, `rootMargin: '-40% 0px -55% 0px'`. Section nào đang chiếm giữa màn hình thì link nav tương ứng nhận `aria-current="location"`. CSS `nav a[aria-current]::after` đã có sẵn, chỉ cần JS set attribute.

### 3.4 Ảnh hero trôi nhẹ

`.photo-frame > img` dịch 0 → -6% theo vị trí trong viewport, bằng `animation-timeline: view()`, cũng bọc `@supports`. Ảnh đã có `overflow: hidden` ở frame nên không lộ mép. Không dùng JS cho phần này.

### 3.5 Header co lại

Sau khi scroll qua masthead (observer trên `.masthead`, `threshold: 0`), thêm `.is-scrolled` lên `body`. `.site-header` chuyển `position: sticky; top: 0`, nền `--paper` 92% + `backdrop-filter: blur(6px)`, chiều cao 92 → 64px. Transition 240ms. Nếu thấy nặng thì bỏ mục này trước, nó ít quan trọng nhất.

---

## 4. Texture kỹ thuật (nhỏ nhưng là thứ tạo gu)

### 4.1 Phím tắt

| Phím | Hành động |
| --- | --- |
| `1` / `2` | Nhảy tới Writing / About |
| `j` / `k` | Section tiếp / trước |
| `t` | Về đầu trang |
| `g` | Bật tắt lưới baseline (overlay 8px, mờ, màu line) |
| `?` | Hiện bảng phím tắt |

- Bỏ qua khi focus đang trong `input`, `textarea`, `[contenteditable]`, hoặc có modifier.
- Bảng `?` là `<dialog>` native, đóng bằng Escape, nội dung mono. Hint nhỏ ở footer: `Press ? for shortcuts`, chỉ hiện khi `.js` và không phải touch (`@media (hover: hover) and (pointer: fine)`).

### 4.2 Dòng trạng thái ở footer

`.footer-bottom` thêm một dòng mono, tính bằng JS lúc load, không cần build step:

```
build: static · js: 1 file · fonts: 3 self-hosted · weight: 412 kB · tracking: none
```

Weight đọc từ `performance.getEntriesByType('resource')` cộng `transferSize`. Không JS thì hiện phần tĩnh.

### 4.3 Lưới baseline (phím `g`)

`body.show-grid::before` phủ `repeating-linear-gradient` 8px, `pointer-events: none`, `z-index` cao. Cái này là trò của người làm frontend, ai biết sẽ thích, ai không biết không bị ảnh hưởng.

### 4.4 Brand mark

`.brand-mark` thêm caret `_` mono nhấp nháy 3 lần sau load rồi dừng. Gợi ý prompt, không lặp vô tận.

---

## 5. Kiến trúc code

Hiện `site.js` là một file, `server.mjs` chỉ allowlist 3 file (`index.html`, `styles.css`, `site.js`) cộng `assets/`. Để tách module cần sửa server.

```
site.js            ← entry, <script type="module">
js/typing.js       ← typeInto(el, { speed, caret }) trả Promise; tôn trọng reduced-motion
js/reveal.js       ← observer reveal + nav current + header scrolled
js/shortcuts.js    ← keymap, dialog ?, grid toggle
js/status.js       ← dòng trạng thái footer
```

- `server.mjs`: thêm `relativePath.startsWith('js' + sep)` vào điều kiện `isAsset`, giữ allowlist extension. Restart server sau khi sửa.
- `index.html`: đổi `<script src="site.js" defer>` thành `<script type="module" src="site.js">`. Module mặc định defer. Giữ `<html class="no-js">` và dòng đầu trong `site.js`: `document.documentElement.className = 'js'`.
- Một helper dùng chung: `const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')`. Mọi module đọc `reducedMotion.matches` lúc chạy, và nghe `change` để tắt caret giữa chừng.
- `package.json` `check`: thêm `node --check js/*.js`.

---

## 6. Accessibility và performance, checklist bắt buộc

Trạng thái đo ngày 6/11/2026 bằng Chromium headless trên `localhost:4321`.

- [x] Text gõ: full text có trong HTML, span `sr-only` chứa câu đầy đủ, span gõ có `aria-hidden`.
- [x] Không phần tử nào `opacity: 0` khi không có JS.
- [x] `prefers-reduced-motion`: typing hiện thẳng, reveal visible, không caret, progress bar vẫn có, parallax ảnh tắt.
- [x] Không listener `scroll` hay `resize` nào trong code. Chỉ observer và CSS.
- [x] Caret dừng nhấp nháy sau khi gõ xong, ẩn hẳn sau khoảng 3 giây.
- [x] Layout shift: CLS 0.00008, mục tiêu < 0.01.
- [x] LCP không đổi: h1 và ảnh hero không bị JS ẩn.
- [x] Phím tắt không bắt khi có Ctrl / Alt / Cmd. Trang chưa có form nên chưa test trong input.
- [x] `<dialog>` phím tắt: focus vào trong, Tab ở trong, Escape đóng, focus trả về chỗ cũ.
- [ ] ~~Tổng JS < 8 kB chưa nén.~~ Hiện 12.2 kB. Bỏ qua theo yêu cầu.
- [ ] Firefox: chưa kiểm tra. Bản Firefox của Playwright trên máy không khớp phiên bản.

---

## 7. Thứ tự làm và ước lượng

| Bước | Việc | Thời gian | Verify |
| --- | --- | --- | --- |
| 1 | Font mono + token + chuyển meta sang mono + tiền tố `::before` | 1h | Screenshot 1440 / 390, console 0 lỗi, font status `loaded` |
| 2 | Tách module, sửa `server.mjs`, `no-js` → `js` | 45m | `npm run check`, không JS vẫn thấy đủ trang |
| 3 | `typing.js` + tagline masthead | 1h | Gõ xong caret dừng; reduced-motion hiện thẳng; CLS < 0.01 |
| 4 | `reveal.js`: reveal, stagger topic rows, nav current, header scrolled | 1.5h | Scroll chậm từ đầu tới cuối, không phần tử nào bị kẹt ẩn |
| 5 | Progress bar + parallax ảnh bằng CSS scroll-driven | 30m | Chrome có thanh, Firefox không có nhưng không lỗi |
| 6 | Typing cho section labels và topic-status | 30m | Mở/đóng details 5 lần không leak timer |
| 7 | `shortcuts.js` + dialog `?` + grid `g` | 1.5h | Tab qua dialog, Escape đóng, phím trong input không bị bắt |
| 8 | `status.js` dòng footer | 30m | Số weight hợp lý, không JS hiện phần tĩnh |
| 9 | Cập nhật `DESIGN.md` mục "Motion and access" và `README.md` | 20m | Ghi rõ ngoại lệ: caret nhấp nháy hữu hạn, scroll-driven CSS |

Tổng khoảng 7.5 giờ. Nếu cần cắt, bỏ theo thứ tự: 3.5 header co lại → 4.4 brand caret → 4.2 status line → 3.4 parallax.

---

## 8. Quyết định đã chốt (6/11/2026)

1. Font mono: **JetBrains Mono**, self-host latin + vietnamese, weight 400 và 500.
2. Fold đầu **giữ `.entrance`** như hiện tại. Observer chỉ áp cho các section dưới.
3. Phím tắt `g` (lưới baseline) **đưa vào bản public**.
