# PROGRESS

## Trạng thái
- Mốc hiện tại: **M1 xong** → bắt đầu **M2**
- Đang dở: —
- Bước tiếp theo: M2 — hệ save 3 slot (version, migration, export/import, chống hỏng), mở rộng dữ liệu món/dụng cụ, biến thể order.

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

## Vấn đề đã biết
- **Chưa push được**: Claude chưa có quyền ghi repo (cần cài Claude GitHub App / kết nối GitHub). Commit đang nằm cục bộ.
- ~600 draw call; cần gộp mesh tĩnh (M6).

## Nhật ký
- 2026-12-17: Khởi tạo repo, GDD, STORY, BACKLOG, DECISIONS, GLOSSARY. Hoàn thành M1.
