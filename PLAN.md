# Plan: bớt "AI làm", thêm gu riêng

Phạm vi: `index.html`, `styles.css`, `site.js`, `server.mjs` trong `C:\Git\personal-site`.
Không đụng copy. Chỉ sửa markup khi nó là layout. Content để vào sau.

Cơ sở: screenshot desktop 1440 và mobile 390 ngày 6/11/2026, computed styles, console log.

---

## Đợt 1: sửa lỗi đang làm trang xấu hơn thiết kế

| # | Việc | Nguyên nhân / hiện trạng | Cách làm | Verify |
| --- | --- | --- | --- | --- |
| 1 | Restart dev server | 3 file woff2 có trong `assets/` nhưng server trả 404. Process node trên port 4321 khởi động 14:18, trước khi font được thêm (14:33) và trước khi `server.mjs` được sửa để serve woff2 (14:36). | Ctrl+C rồi `npm run dev`. | Console 0 lỗi. `document.fonts` không còn status `error`. |
| 2 | Mobile tràn ngang | Ở 390px, `scrollWidth` = 450px. `.masthead h1` giữ `white-space: nowrap` với `font-size: 26vw`. | Ở breakpoint 540: hạ xuống ~21vw, hoặc bỏ `nowrap` để dấu chấm rơi xuống dòng. | `scrollWidth === clientWidth` ở 390 / 800 / 1440. |
| 3 | Chữ dính nhau trên mobile | `.serif-note br { display: none }` và `.writing-aside .small-copy br { display: none }` xoá ngắt dòng mà không chèn khoảng trắng. Hiện ra "essaystarts", "witha", "yet.Until". | Bỏ hẳn các `<br>` trong hai đoạn đó ở HTML, để text tự wrap. Xoá hai rule CSS trên. | Đọc lại 2 đoạn ở 390px. |
| 4 | Type scale quá nhỏ | Desktop có 64 element ở 12px. Body đọc chính cũng 12px. | Tạo token `--text-meta: 13px`, `--text-body: 17px` (line-height 1.6), `--text-lead: 19px`. Thay toàn bộ số 12px rải rác trong CSS bằng token. | Histogram font-size không có giá trị dưới 13px. |
| 5 | Heading mobile vỡ | "More than the work." ở 82px trên 390px wrap thành 4 dòng. | Dùng `clamp()` theo viewport thay số cứng ở từng breakpoint cho `.about-copy h2`, `.writing-heading h2`, `.closing-section h2`. | Screenshot 390: mỗi heading tối đa 3 dòng. |

---

## Đợt 2: gỡ các dấu hiệu "AI editorial"

Nguyên tắc: mỗi thủ pháp trang trí xuất hiện tối đa một lần trên trang. Hiện tại mỗi thủ pháp lặp 4 đến 6 lần.

| Thủ pháp | Đang có | Giữ lại | Xoá |
| --- | --- | --- | --- |
| Glyph trang trí ↗ ↳ ↓ ↙ ↑ ✳ * | 12 chỗ | Mũi tên trong nav và link "Start with the writing" | `.editorial-star`, `.asterisk`, `.drawn-arrow`, arrow trong `.closing-top`, `.visual-footnote`, `.postcard-head`, `.topic-arrow` |
| Đánh số kiểu tạp chí | nav 01/02, section topline, `[ Introduction ]`, `No. 01 —`, `End of index / 04`, topic-number | Số trong topic index (index thật) | `.nav-number`, số trong `.section-topline`, `.margin-note .section-number`, vế phải `.index-end` |
| Ảnh xoay polaroid | `.city-postcard rotate(2deg)`, `.portrait-space rotate(-4deg)` | Không | Cả hai, `rotate: 0` |
| Em nghiêng tô rust trong heading | 5 heading | Hero h2 | `h2 em` ở writing, about, closing, figcaption: giữ italic, màu ink |
| Dải meta 3 cột tí hon | `.publication-line`, `.spread-colophon`, `.index-label`, `.index-end` | Một dải (`.publication-line`) | Ba dải còn lại |
| Closing thụt dòng bậc thang | padding-left 10% / 13% / 27% | Không | Căn trái thẳng |
| Dấu chấm rust sau tên | `.masthead-period` | Không | Đổi sang màu ink |

Sau đợt này trang sẽ trống hơn. Đó là chủ ý: khoảng trống là chỗ cho đợt 3 và cho content.

---

## Đợt 3: một quyết định của riêng mình

Combo Instrument Serif + Manrope + giấy be + rust là default của AI hiện nay. Chỉ cần đổi một trục là hết giống template. Khuyên đổi **typeface**: đòn bẩy lớn nhất, chi phí nhỏ nhất, và có lý do thật để chọn là tiếng Việt.

### Lựa chọn A (khuyên dùng): đổi font

- Display face có bộ glyph tiếng Việt đầy đủ. Ứng viên trên Google Fonts: Newsreader, Fraunces, Literata, Source Serif 4. Fraunces có trục "wonk" cho cá tính, Newsreader nghiêm và dễ đọc. Kiểm tra subset `vietnamese` trước khi tải.
- Sans đi kèm: Be Vietnam Pro hoặc Inter. Cả hai có tiếng Việt.
- Self-host như hiện tại, subset latin + vietnamese, giữ file OFL trong `assets/`. Cập nhật `@font-face` và `<link rel="preload">`.
- Cân lại thang heading. Hero 300px hợp với Instrument Serif vì font mảnh. Font khác cần nhỏ hơn, khoảng 180 đến 220px.

### Lựa chọn B: đổi accent

Thay `--rust: #a34f37` bằng một màu không nằm trong bộ "terracotta mặc định". Giữ paper và ink.

### Lựa chọn C: cột margin có chức năng

Khi có bài viết, biến cột margin thành cột dữ liệu thật: ngày, thời gian đọc, footnote. Hiện tại nó chỉ chứa meta-text trang trí.

---

## Verify sau mỗi đợt

- Screenshot 390 / 800 / 1440, không có scroll ngang.
- Console 0 lỗi.
- Histogram font-size không có giá trị dưới 13px.
- Tab qua toàn trang bằng bàn phím, focus ring vẫn hiện.
- `npm run check` pass.

## Ước lượng

| Đợt | Thời gian |
| --- | --- |
| 1 | ~1 giờ |
| 2 | ~2 giờ |
| 3 | tuỳ chọn font |
