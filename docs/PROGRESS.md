# PROGRESS

## Trạng thái
- Mốc hiện tại: **M3 xong**, **M4 đang làm** (thế giới 1 đủ 5 màn + truyện)
- Đang dở: —
- Bước tiếp theo: sổ công thức trong pause, ký ức nhặt trong màn, rồi M5 (TG2–6).

## Đã xong
- M1: màn 1-1 chơi trọn vẹn với bánh kem (trơn / dâu).
  - Mô phỏng thuần `src/game/sim.ts` (60 Hz cố định, seed), bot `src/game/bot.ts` thắng màn trong test.
  - Đi/lướt/nhặt/đặt/ném/bắt/đổi đầu bếp, va chạm, chọn trạm theo hướng nhìn + viền đánh dấu.
  - Trạm: thùng, bàn, rây, thớt, máy trộn, lò, bồn rửa, trả đĩa, quầy giao, chồng đĩa, thùng rác; bình chữa cháy.
  - Order + hết hạn + tip + combo, cháy → lửa → lan, dập lửa, 1–3 sao.
  - Render low-poly toon, 2 đầu bếp (Mây, Khôi), hạt khói/lửa/bột/tia, rung màn hình.
  - HUD (order có icon SVG, điểm, combo, đồng hồ, thanh tiến độ, bong bóng nguyên liệu), brief trước màn, tạm dừng, tổng kết.
  - Âm thanh + nhạc WebAudio. Song ngữ (đổi nóng), test đủ key.
  - CI: lint, typecheck, test, build, kiểm tra < 10 MB, deploy Pages.
- Công cụ: `scripts/playtest.mjs`, `scripts/playtest-states.mjs` (Playwright, chụp ảnh, bắt lỗi console). URL `?bot&speed=4&level=1-1`.

- M2: engine công thức tổng quát (`src/data/foods.json`): process (giữ / bấm liên tục / tự động), máy trộn (trộn nối tiếp), nấu (lò, lò pizza, bếp+nồi, chảo chiên phải lật, tủ lạnh, tủ đông quá lạnh → đông đá → rã đông), máy pha cà phê (bấm để pha), ghép tức thì (khay), túi bắt kem (3 lần bắt), đèn khò (quá tay → cháy). Đủ 16 dụng cụ.
  - 12 công thức (10 loại bánh + 2 biến thể M1), có slot biến thể / tuỳ chọn, order mang danh sách phần cụ thể.
  - Bot tổng quát đọc đồ thị công thức; test "lab" chứng minh bot nấu được cả 12 món; test riêng từng cơ chế dụng cụ.
  - Hệ lưu `src/core/save.ts`: 3 slot, version + migration v1→v2, làm sạch dữ liệu rác, backup save hỏng, export/import có checksum, chạy được khi không có localStorage.
  - Model 3D + icon SVG sinh từ một bảng hình dáng chung (`src/render/foodLook.ts`).

- M3 (phần lớn): tay cầm + gán phím + menu đầy đủ (chọn ngày, hồ sơ, cài đặt 3 tab), thông báo nổi, rung tay cầm theo sự kiện, `scripts/playtest-menus.mjs` giả lập tay cầm (rút ra giữa trận → tạm dừng).

- Góp ý người chơi (đợt 1): camera chừa chỗ HUD, đi chéo mượt (nội suy), icon thùng to, nhạc trang chủ, slogan mới, bố trí bồn rửa/quầy giao, sảnh 1–3 người (1P: 1 hoặc 2 nhân vật; mỗi người chọn bàn phím trái/phải/tay cầm), vạch 1/2/3 sao trên HUD, làm thử món mới (không giờ, có chỉ dẫn từng bước), truyện mở/đóng thế giới (chân dung SVG 7 nhân vật × 8 cảm xúc), nhập tên, xu → tủ đồ 12 skin, bảng 14 thành tích.

## Vấn đề đã biết
- ~600 draw call; cần gộp mesh tĩnh (M6).

## Nhật ký
- 2026-12-17: Khởi tạo repo, GDD, STORY, BACKLOG, DECISIONS, GLOSSARY. Hoàn thành M1.
- 2026-12-17: M2 xong. M3: input/menus/rebinding (52 test pass).
- 2026-12-17: Xử lý góp ý người chơi; TG1 đủ 5 màn + truyện; tên/xu/thành tích/skin (67 test pass).
