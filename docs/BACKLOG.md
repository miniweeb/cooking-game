# BACKLOG

Ưu tiên từ trên xuống. Đánh dấu [x] khi xong (chuyển sang PROGRESS).

## M1 — 1 màn trọn vẹn, 1 loại bánh
- [x] Khung Vite + TS + Three + Vitest + ESLint + CI/Pages
- [x] Mô phỏng thuần: lưới bếp, đầu bếp (đi, lướt, va chạm), nhặt/đặt, ném
- [x] Trạm: thùng nguyên liệu, quầy, rây, thớt, máy trộn, lò, chồng đĩa, quầy giao, trả đĩa, bồn rửa, thùng rác, bình chữa cháy
- [x] Bánh kem dâu: cốt (rây bột + trứng → trộn → khuôn → lò) + kem đánh + dâu cắt
- [x] Order, hết hạn, tip, combo, cháy → lửa → lan, chấm sao
- [x] Render low-poly: bếp, 2 đầu bếp đầu to, món, hiệu ứng lửa/khói, thanh tiến độ
- [x] HUD: order có icon SVG, đồng hồ, điểm, combo; màn kết quả
- [x] Âm thanh WebAudio cơ bản
- [x] Bot test thắng màn 1
- [x] Playwright chơi thử + chụp ảnh

## M2
- [x] Hệ công thức dữ liệu đầy đủ + biến thể; 16 dụng cụ; tính điểm theo màn; lưu 3 slot + migration + export/import

## M3
- [x] Input tay cầm (Gamepad API, Xbox/PS/generic), deadzone, rung, cắm/rút tự tạm dừng
- [x] Menu chính, chọn ngày (6 thế giới × 5), hồ sơ 3 slot (xuất/nhập/xóa có xác nhận), cài đặt (ngôn ngữ, cỡ chữ, rung màn hình, âm lượng)
- [x] Gán phím từng người (bàn phím P1/P2, tay cầm P1/P2), cảnh báo trùng, trả mặc định, lưu local
- [x] Icon phím trong brief đổi theo thiết bị + theo phím đã gán
- [ ] Kiểm thử 2 người với 2 tay cầm thật (chỉ giả lập được trong Playwright)
- [x] Cập nhật GLOSSARY với từ menu mới

## Góp ý người chơi (2026-12-17) — ưu tiên cao
- [x] Order che bếp → camera chừa chỗ cho HUD
- [x] Đi chéo chưa mượt → nội suy khung hình + giữ hướng chéo khi nhả 2 phím
- [x] Icon nguyên liệu trên thùng to hơn
- [x] Nhạc nền trang chủ (nhạc hộp nhạc riêng)
- [x] Slogan bớt sến
- [x] Bồn rửa không đặt cạnh quầy giao; trạm trên tường trái/phải xoay theo hướng sàn
- [x] Quầy giao món nổi bật (mái che sọc + cột)
- [x] Nạp font trước khi dựng UI (tránh chữ Việt hiện font dự phòng)
- [x] Sảnh chọn người chơi: 1P chơi 1 nhân vật hoặc 2 nhân vật (đổi qua lại); 2–3 người: mỗi người bấm nút để vào (bàn phím trái, bàn phím phải, tay cầm 1/2), tối đa 3
- [x] Hiện mốc điểm 1/2/3 sao trên HUD (thanh điểm có vạch sao)
- [x] Cốt truyện hiện trước & sau mỗi thế giới (M4)
- [x] Làm thử món mới 1 lần, không tính giờ/điểm, trước màn có món mới
- [x] Nhập tên người chơi (theo hồ sơ)
- [x] Bảng thành tích (phục vụ 100 khách, 50 sao, …)
- [x] Đồng tiền thưởng → cửa hàng skin; thiết kế skin riêng cho từng nhân vật
- [x] Font tiếng Việt lệch dấu → Baloo Bhai 2
- [x] Trang chủ gọn: nút chính + hàng icon; slogan mới; bàn thấp hơn, camera xa hơn
- [x] Nhạc ngay khi vào (nếu trình duyệt cho), không thì màn "nhấn phím bất kỳ"
- [x] Chợ Mây: sạp nguyên liệu + dinh dưỡng + món ngoài đời
- [x] Nhà vườn (mở sau ngày 1-3): trồng theo thời gian thật, thu hoạch ra xu
- [ ] Nhà vườn: tưới cây, nông sản dùng làm thưởng trong bếp
- [ ] Chơi 2 máy qua "mã chia sẻ" (WebRTC P2P, trao đổi mã thủ công, không cần server) — nghiên cứu sau M5

## M4
- [ ] Thế giới 1: [x] 5 màn, cảnh truyện mở/đóng, tutorial 1-1, brief, nhạc · [ ] sổ công thức trong pause, ký ức nhặt trong màn

## M5
- [ ] TG2–6, cơ chế mới mỗi TG, boss, 2 kết, ký ức, Bếp sáng tạo, test bot 30 màn

## M6
- [ ] Gộp mesh tĩnh để giảm draw call (~600 hiện tại)
- [ ] Cân bằng, tối ưu, trợ năng (mù màu, cỡ chữ, giảm rung)
