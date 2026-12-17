# GDD — Tiệm Bánh Mây / Cloud Nine Bakery

## Tóm tắt
Game bếp hỗn loạn co-op 1–2 người cùng máy, 3D low-poly hoạt hình, góc nhìn trên chếch xuống.
Chơi web (TypeScript + Vite + Three.js), không backend. Truyện: drama gia đình phủ lớp hài.

## Vòng lặp chính
Nhận order → lấy nguyên liệu (thùng) → sơ chế (thớt, rây) → trộn (máy trộn) → nướng / làm lạnh
→ trang trí (túi bắt kem, bàn xoay, đèn khò) → bày đĩa → giao ở quầy → đĩa bẩn quay về → rửa.

## Luật điểm
- Mỗi món có giá gốc. Tip = phần thời gian còn lại × hệ số combo (x1→x4).
- Combo tăng mỗi lần giao đúng liên tiếp; reset khi order hết hạn.
- Order hết hạn: trừ điểm. Giao sai món: quầy từ chối.
- Bánh để quá lửa → cháy → bốc lửa → lan sang ô kề. Bình chữa cháy dập lửa.
- Hết giờ: 1–3 sao theo ngưỡng điểm của màn. Đạt 1 sao = qua màn.

## Thao tác (mặc định, gán lại được)
| Hành động | P1 bàn phím | P2 bàn phím | Tay cầm |
|---|---|---|---|
| Đi | WASD | Mũi tên | Cần trái |
| Nhặt/đặt | Space | Enter (Numpad 0) | A / ✕ |
| Tương tác (giữ) | E | Shift phải (Numpad 1) | X / □ |
| Lướt | Shift trái | Ctrl phải (Numpad 2) | B / ○ |
| Ném | R | . (Numpad 3) | RB / R1 |
| Đổi đầu bếp | Q | — | Y / △ |
| Tạm dừng | Esc / P | — | Start / Options |

## Món (10) — mỗi món dùng dụng cụ theo cách riêng
1. Bánh kem: cốt bông lan (rây bột + trứng → máy trộn → khuôn → lò) + kem + topping. Bàn xoay để phủ kem.
2. Cupcake: bột → khay cupcake → lò → túi bắt kem → topping.
3. Bông lan trứng muối: cốt + trứng muối (thớt) + chà bông.
4. Donut: bột → cán → chảo chiên (phải lật đúng lúc) → phủ glaze.
5. Bánh su kem: vỏ choux (bếp) → bắt kem → lò → nhân custard (bếp).
6. Croissant: bột + bơ → cán → tủ lạnh nghỉ bột → cán lại → lò.
7. Pizza (món mặn đặc biệt): đế (cán) + sốt + phô mai + topping → lò pizza (nướng nhanh, dễ cháy).
8. Tiramisu: máy pha cà phê → nhúng bánh → kem mascarpone (máy trộn) → tủ lạnh → rây cacao.
9. Cheesecake: đế + nhân → lò/tủ đông → đèn khò mặt (basque) hoặc topping trái cây.
10. Macaron: rây bột hạnh nhân + meringue (máy trộn) → túi bắt kem → lò → nhân ganache.

Biến thể: đổi cốt (vani/socola/matcha), nhân, kem, topping. Khách có thể đòi biến thể.
**Bếp sáng tạo**: tự ghép cốt/nhân/kem/topping, đặt tên, lưu; công thức tự tạo có thể xuất hiện trong order.

## Dụng cụ (16)
Thớt, rây bột, máy trộn, cây cán bột, lò nướng, lò pizza, bếp, chảo chiên donut, tủ lạnh, tủ đông,
túi bắt kem, bàn xoay, đèn khò, máy pha cà phê, bồn rửa, bình chữa cháy.

## Thế giới (6 × 5 màn = 30 ngày)
| TG | Tên | Cơ chế mới | Món mới | Boss (màn 5) |
|---|---|---|---|---|
| 1 | Tiệm Cũ | Lửa & rửa đĩa (lò cũ dễ cháy) | Bánh kem, cupcake, bông lan trứng muối | Ngày mở cửa lại |
| 2 | Chợ Đêm | Bếp di động (xe đẩy trôi) | Donut, su kem | Đấu bếp với Vy |
| 3 | Xưởng Vương Miện | Băng chuyền + trạm bị niêm phong | Croissant, pizza | Tiệc kỷ niệm Vương Miện |
| 4 | Lễ Hội Đông | Sàn băng trơn, mất phụ bếp | Tiramisu, cheesecake | Đêm hội tuyết |
| 5 | Xe Bánh Lưu Động | Xe nghiêng khi rẽ, đồ trượt | Macaron | Chợ phiên ven sông |
| 6 | Nhà Hoa Sữa | Bàn bếp dời chỗ theo nhịp | Bánh Mây (chung kết) | Chung kết: nấu cùng Bách |

## Hướng dẫn
Mỗi màn có màn hình brief: mục tiêu, công thức từng bước bằng hình, dụng cụ/cơ chế mới, phím đang dùng.
Bỏ qua được, xem lại trong menu tạm dừng (sổ công thức). Màn 1-1 là tutorial tương tác.

## Kỹ thuật
- `src/game/*`: mô phỏng thuần (không phụ thuộc Three) → test được, có bot thắng màn.
- `src/render/*`: model low-poly dựng bằng code. `src/ui/*`: HTML overlay.
- `src/data/*`: món, màn, hội thoại, chuỗi chữ (JSON) — tách khỏi logic.
- Lưu: localStorage, 3 slot, có version + migration, export/import, chống save hỏng.
