# DECISIONS

Các quyết định nhỏ tự đưa ra (ngày — quyết định — lý do).

- 2026-12-17 — Tên mã `cloud-nine-bakery`; tên hiển thị "Tiệm Bánh Mây" (VI) / "Cloud Nine Bakery" (EN).
- 2026-12-17 — Tách `src/game` (mô phỏng thuần, bước cố định 60 Hz) khỏi `src/render` (Three.js) để test/bot chạy trong Node.
- 2026-12-17 — Bản đồ bếp là lưới ASCII trong JSON màn chơi; mỗi ô 1 đơn vị.
- 2026-12-17 — Font Baloo 2 (gói @fontsource, có subset tiếng Việt), đóng gói cùng game, không gọi CDN.
- 2026-12-17 — Chuỗi chữ ở `src/data/i18n/{en,vi}.json`; test bắt buộc 2 bản đủ key.
- 2026-12-17 — Chỉ nguyên liệu thô ném được (như luật thể loại); đồ ném rơi trúng trạm nhận được thì tự đặt vào.
- 2026-12-17 — Giao sai món: quầy từ chối, đĩa ở lại trên tay (không phạt), tránh cảm giác bị trừng phạt vô lý.
- 2026-12-17 — Combo: +1 mỗi lần giao; về 0 khi order hết hạn. Hệ số tip = min(1+combo, 4).
- 2026-12-17 — Đĩa bẩn: quầy trả đĩa gom thành chồng; bồn rửa rửa từng cái, đĩa sạch lấy ngay tại bồn.
- 2026-12-17 — Xưng hô: Mây–Khôi "tui/ông", Khôi–Mây "tui/bà" (bạn thân miền Nam), xem STORY.md.
