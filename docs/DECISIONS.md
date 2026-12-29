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
- 2026-12-17 — Bột nhồi (dough) cầm tay trực tiếp từ máy trộn (cờ `hand`), các sản phẩm lỏng phải múc bằng vật chứa.
- 2026-12-17 — Máy trộn cho "trộn nối tiếp": sản phẩm xong có thể trộn tiếp với nguyên liệu khác (meringue + bột hạnh nhân → bột macaron).
- 2026-12-17 — Cây cán bột dùng kiểu bấm liên tục (mash), khác thớt/rây (giữ) để mỗi dụng cụ có cảm giác riêng.
- 2026-12-17 — Chảo donut: tới 40% phải bấm lật, quá 80% chưa lật → khét. Tủ đông quá giờ → đông đá (không cháy), để ngoài bàn tự rã đông.
- 2026-12-17 — Máy pha cà phê cần bấm 1 lần để pha. Túi bắt kem có 3 lần bắt mỗi lần đổ đầy.
- 2026-12-17 — Save có checksum FNV-1a khi export để phát hiện file hỏng/sửa tay; save của bản mới hơn bị từ chối thay vì ghi đè.
- 2026-12-17 — Thang điểm sao 1-1 đặt sao cho bot 1 đầu bếp tuần tự đạt ≥1 sao (test), người chơi 2 đầu bếp đạt 3 sao.
- M3: Tay cầm gán theo thứ tự cắm (P1 = tay đầu tiên). Chế độ 1P: mọi tay cầm + cả 2 bộ phím đều điều khiển P1.
- M3: Di chuyển trên tay cầm luôn là cần trái + D-pad (không cho gán lại), chỉ gán nút hành động — tránh tự khóa mình khỏi menu.
- M3: Menu luôn dùng phím mũi tên/WASD + Enter/Space/Esc và A/B trên tay cầm cố định, độc lập phím gán trong game (không thể làm hỏng điều hướng menu).
- M3: Gán phím = thay toàn bộ phím của hành động bằng 1 phím mới (đơn giản, dễ hiểu); Esc hủy trừ khi đang gán chính "Tạm dừng".
- M3: Mở khóa ngày tiếp theo khi ngày trước có ≥ 1 sao; ngày chưa có dữ liệu hiện "Sắp ra lò".
- 2026-12-17 — Font: gói @fontsource/baloo-2 đặt lệch dấu nặng và mất dấu huyền trên ê/ô. Đổi sang Baloo Bhai 2 (cùng thiết kế Baloo, dấu đúng). Đã thử Nunito nhưng trông nhạt.
- 2026-12-17 — Chợ Mây thay cho bản đồ thế giới kiểu xe chạy: một con phố đi bộ, mỗi sạp là 1 nguyên liệu, mở khi người chơi mở được ngày đầu tiên dùng nguyên liệu đó. Đứng gần sạp sẽ hiện dinh dưỡng / 100 g (bảng thực phẩm thông dụng, số làm tròn, có ghi "ước tính" với món thay đổi theo hãng), món ngoài đời và một mẹo nhỏ. Phố chỉ hiện các sạp đã mở + 3 sạp sắp mở, cuối phố là rào "đang xây".
- 2026-12-17 — "Đạt level 3" = qua ngày 1-3 (game chưa có cấp người chơi). Nhà vườn: cây lớn theo thời gian thật (lưu mốc giờ trồng), mua hạt bằng xu, thu hoạch lời xu; 3 luống miễn phí, mua thêm tới 6. Save lên v4.
- 2026-12-17 — Màn "Nhấn phím bất kỳ" chỉ hiện khi trình duyệt chặn tự phát âm thanh; trình duyệt cho phép thì nhạc chạy ngay.
- 2026-12-17 — Chợ làm lại theo góp ý "nhàm chán": dãy nhà phố phía sau, mỗi sạp có người bán (8 người, nón lá / khăn / mũ), khách đi chợ xách giỏ, mèo trong vườn. Tương tác: nói chuyện với người bán → hỏi về nguyên liệu (thẻ dinh dưỡng) hoặc đố vui 1 lần/ngày/sạp (+10 xu). Vườn: mỗi loại cây có hình riêng theo giai đoạn, tưới 1 lần/vụ để rút 25% thời gian còn lại.
- 2026-12-17 — Chi tiết hóa: vân bề mặt vẽ bằng canvas (ảnh xám nhân màu, cache theo loại) gán tự động theo màu trong kit.ts: gạch/đá lát có ron + vát sáng tối, gỗ có thớ + mắt gỗ, thân tủ ghép ván, mặt bàn vân đá, vải dệt + đường may cho quần áo, mây đan cho nón lá/giỏ, ruột bánh, hạt dâu, kim loại xước, đất, cỏ, lá. Thêm chi tiết hình: túi tạp dề, quai, nút áo; bao bột buộc dây + nhãn; hộp sữa có nắp; trứng lốm đốm; dâu có đài lá; bánh kem viền kem + giọt chảy; cupcake giấy xếp nếp + cherry; donut rắc cốm; phô mai có lỗ.

## Market exit confirm, mute key, station detail pass
- Esc in the market opens "Về tiệm?" confirm (stay is default) — one Esc too many after a vendor chat used to dump players on the title.
- `M` toggles all sound anywhere (ignored while typing / rebinding); not persisted, volumes in Settings stay.
- Greeting "{food} tươi nhất chợ" read wrong for dry goods (bột mì tươi) → neutral "hàng chuẩn nhất chợ".
- Oven/stove/sink/mixer/board/sifter got real-world parts: oven window + rack + handle brackets + display, pan grate + knobs with pointers, steel basin + swan-neck faucet + sponge/soap, whisk + bowl handle, juice groove + riveted knife, sieve mesh.

## Art + feel pass (lighting, surroundings, tap-to-work, story voice)
- Lighting: ACES filmic tone mapping, warm key + cool fill + darker hemisphere ground, deeper checker floor, CSS vignette.
- Surroundings (src/render/surround.ts): shop floor with display case + seated customers, passers-by, street of shophouses behind, sidewalks, seasonal decor by real month (Noel 12, Tết 1–2, Trung thu 9–10, else bunting). Static parts are merged per material to limit draw calls (kitchen room + non-animated stations are baked too: level 1-3 went 1163 → ~700 draw calls (animated stations stay live; only their cabinets are merged)).
- Tap to work: one press latches the chef onto timed station work (sift/chop/wash…); walking off or finishing releases it. Mash tools still count taps.
- Held ingredients use the crate-icon size (×1.6) so they don't shrink when picked up.
- Holding dirty plates + interacting with a dirty pile/return shelf grabs the whole pile.
- Sifter sits on a mixing bowl (item anchor raised).
- World 1 dialogue rewritten: plain speech, no punchlines; clues unchanged.
- Mixer bowl is carryable: empty-hand pick lifts it with its contents (hand-food outputs like dough still come out bare-handed). A bowl on a counter takes more ingredients but only mixes back on the stand; pour into a tin/pot from the bowl. A bowl-less stand refuses food.
- Fix: baked cabinets used stale parent matrices (cabinets under animated stations vanished) → updateWorldMatrix(true, true).
- Serve feedback = one coin + amount popping up and one "ting"; no spark burst. Animated HUD text uses a text-shadow outline: -webkit-text-stroke smeared into a tall trail in Chromium.
- Plates have a blue-glazed rim; counter tops a shade darker so white plates read.
- Readability: grey stone counter tops + dark wood cabinets, saturated per-tool cabinet colours, tools on cabinets drawn 1.3× (scaled about the counter top so update() heights stay valid), stronger key light / darker ambient for deeper shadows.
- Sharpness: min 1.5× render scale (supersampling on 1× screens) + ink-outline post pass (MSAA target + depth second-difference edges, one fullscreen draw). Market scene not outlined yet.
- Font fix: import @fontsource weight files (400/700/800.css) which carry unicode-range per subset. The bare vietnamese-/latin- subset files have none, so the Latin face shadowed the Vietnamese one and ồ/ề/ầ/ờ/ừ lost their grave accent. Title tagline removed.
- Feedback: no 'customer left' toast (the fading order card says it); bad toasts deep pink. Burn warning fires at 15% of the burn window (was 45%), burn bar shows from 10% (was 30%) and flashes in place instead of pulsing in size.

## Online co-op (manual code exchange, no server)
- WebRTC data channel; the two players swap one code each (SDP + all ICE candidates, deflate-raw + base64url, prefix MAY1.). Only a public STUN server is used to learn the public address; no game data leaves the two browsers. Strict NATs (some 4G/office networks) can fail — would need TURN (a paid relay), deliberately not added.
- Host-authoritative, not lockstep: Math.sin/exp may differ in the last bits between browser engines, so two independent sims could drift. Host runs the Game, guest sends its input every frame (presses OR-ed until consumed), host sends ~30 snapshots/s with only the stations that changed plus all events since the last one (sounds, popups, run stats).
- Host picks among the host's unlocked days. Guest gets coins/stats/achievements; stars and unlocks only count on days already open for the guest (no skipping the story). No story scenes or pause online; a content hash (levels + foods) must match or the room closes with "reload the page".
- Save safety: navigator.storage.persist(); one-line save code (MAYSAVE. + base64 of the export) to copy/paste between devices; a reminder every 10 new stars since the last backup.
- Hidden tab / locked screen: AudioContext suspended (resumed on return) and a solo match auto-pauses; online matches keep running (the other player is still there).
- Codes are labelled by kind: PHONG-… (room/offer) and TRALOI-… (reply/answer); pasting the wrong kind explains which code goes where. Old MAY1. codes still parse.

## Mã online gọn + link mời
- Mã chỉ còn: ICE ufrag/pwd, vân tay DTLS sha-256 (32 byte nhị phân), vai setup, tối đa 3 ứng viên UDP (ưu tiên IP công khai). Máy kia dựng lại SDP datachannel từ khuôn. ~95–130 ký tự thay vì ~550. SDP lạ thì tự lùi về dạng nén đầy đủ cũ; mã cũ vẫn đọc được.
- Tạo phòng tự sao chép link `…#join=PHONG-…`. Mở link là tự vào phòng và tự sao chép mã TRALOI-; hash bị xóa khỏi thanh địa chỉ. Ô dán cũng nhận cả link.
- Sửa: mã gọn đã bỏ sót ứng viên IPv6 (mạng di động VN hay dùng) → mất kết nối giữa 2 mạng. Giờ giữ IPv6, tối đa 6 ứng viên; thêm STUN dự phòng; 'disconnected' chờ 8 giây mới báo mất kết nối.
- Trước khi kênh mở, 'disconnected' không còn cắt kết nối (ICE tự thử lại đến khi 'failed'); khi đang chơi chờ 15 giây.

## Chọn nhân vật (cốt truyện v2)
- Tối đa 2 người chơi. 4 nhân vật Mây/Khôi/Vy/Tèo, không bắt buộc Mây, không trùng. 1 người chọn 1 hoặc 2 nhân vật (2 thì đổi qua lại).
- Nút "👥 …" trong màn giới thiệu trước mỗi màn mở bảng chọn. Vy mở sau màn 1-4, Tèo sau 2-4 (theo STORY.md; sẽ chỉnh khi chia lại 6 tháng × 4 màn).
- Online: chủ phòng chọn cho cả hai, gửi kèm lệnh bắt đầu.
- Vy có model 3D (tóc đuôi ngựa lệch, kẹp vàng) và 4 bộ đồ trong shop.

## 6 tháng × 4 màn
- LEVELS_PER_WORLD = 4 (src/game/levels.ts). Màn 4 của tháng là màn sự kiện (biểu tượng vương miện).
- Tháng 1: bỏ màn 1-4 cũ (trùng lặp), màn trùm 1-5 cũ thành 1-4.
- Save v5: kỷ lục 1-5 cũ chuyển sang 1-4, nên người đã mở hết tháng 1 vẫn mở.
- Chữ trên UI: Thế giới → Tháng, Ngày → Tuần; tên 6 tháng theo STORY.md.
- Thoại tháng 1 vẫn là bản cũ, sẽ viết lại ở bước 3.

## Thoại tháng 1 (cốt truyện v2)
- Viết lại w1.json: mở đầu ở văn phòng lúc 3 giờ sáng (nền "office" mới), về quê gặp bà + Bột + Khôi, tờ "Những điều bà chưa làm".
- 1-2: bà dạy bánh trứng muối; 1-3: bà cất đường trong tủ lạnh (dấu hiệu bệnh, viết nhẹ, không đùa về bệnh); 1-4: đám giỗ bác Tư.
- Kết tháng: làm bánh bông lan cho ông, gạch điều ước số 1.

## Thuê Tèo + Vy mượn xu
- Tèo (cổng nhà vườn): 25 xu/ngày, 150 xu/tuần. Ghé mỗi 3 tiếng thật (kể cả khi tắt game): hái cây chín, trồng lại hạt cũ, tưới. Ghé 3 tiếng/lần để cây 1 phút không bị hái 1.440 lần/ngày.
- Vy: sau màn 2-4 hỏi mượn 400 xu, KHÔNG hứa trả. Sau 5-4, nếu đã cho mượn, bất ngờ trả 800 xu. Từ chối thì không mất gì.
- Lưu trong slot.helpers (save tự thêm mặc định, không cần đổi version).

## Chân dung & tranh minh họa (học từ game thời trang/dress-up)
- Chân dung vẽ lại: mắt nhiều lớp (lòng trắng, mống mắt chuyển màu, 2 đốm sáng, mi trên có đuôi, nếp mí), mày thon, môi có màu, má hồng gạch chéo, bóng tóc đổ lên trán, tóc có dải sáng + sợi tóc, quần áo có hoa văn (sọc, khăn rằn), đường may, túi, phụ kiện (scrunchie, kẹp, trâm ngọc, kính, băng cá nhân).
- Nét viền dùng màu tối của chính mảng màu thay vì một màu mực chung → mềm, hiện đại hơn.
- 5 tranh minh họa (src/ui/cg.ts): văn phòng 3 giờ sáng, về tới cổng nhà, tờ điều ước trên tủ lạnh (bản thường + bản đã gạch), bàn thờ ông. Dùng lại chân dung nên mặt khớp với thoại. Câu đối viết chữ Việt ("Uống nước / nhớ nguồn") để khỏi lỗi font chữ Hán.
- Dòng thoại có trường "cg" để hiện tranh; tranh hiện trọn (letterbox), mờ dần vào + zoom chậm.

## Hiệu ứng UI/UX (src/ui/fx.ts)
- Nút: hiện lần lượt (stagger), vệt sáng lướt khi chọn, viền vàng "thở", bóp dẹt khi bấm, gợn sóng mực từ điểm bấm, tiếng "tink" khi rê chuột.
- Chuyển màn: vòng tròn khép/mở (iris wipe) khi vào màn và về menu.
- Kết quả: sao bung tia + tiếng, các dòng thống kê trượt vào, tổng điểm đếm dần, 3 sao thì mưa pháo giấy.
- HUD: ô điểm nảy + đồng xu bắn ra khi giao bánh.
- Truyện: nhân vật đang nói "thở" nhẹ, mũi tên ▼ nhún khi chữ chạy xong, khung rung khi nhân vật hốt hoảng/giận.
- Tôn trọng prefers-reduced-motion: tắt hết hiệu ứng chuyển động.

## Mô hình 3D đầu bếp chi tiết hơn
- Mắt nhiều lớp như chân dung 2D (lòng trắng, mống mắt màu riêng từng người, con ngươi, 2 đốm sáng, viền mi + đuôi mi), lông mày, mũi, tai, lưỡi, dải bóng trên tóc.
- Trang phục khớp chân dung: Mây áo sọc + cổ sen + túi mây + bông tai + scrunchie; Khôi áo khoác mở để lộ áo thun in bánh răng, nón ngược có quai trước trán, vết dầu trên má; Vy tạp dề viền bèo, túi trái tim, dây chuyền, 2 kẹp tóc, đuôi ngựa xoăn; Tèo yếm jean (màu mặc định đổi sang xanh jean), nút vàng, áo in lá, băng cá nhân.
- Chung: tay áo phồng, cổ tay áo trên bàn tay, giày có đế + mũi giày, nơ tạp dề sau lưng.
- Chỉ 2 đầu bếp dùng model này nên số mesh tăng không ảnh hưởng hiệu năng. Xem nhanh: `npx vite` rồi mở /scripts/chef-preview.html.

## Giao diện truyện kiểu visual novel
- Thẻ tiêu đề kiểu phim khi mở/kết tháng (dải đen điện ảnh, chữ lộ dần, đường kẻ có mây); cảnh tuần hiện chip nhỏ góc trái "Tháng 1 · Tuần 2".
- Mỗi cảnh có hạt bay + ánh sáng riêng: bụi nắng (tiệm ban ngày), đom đóm + ánh trăng (đêm), ánh màn hình nhấp nháy (văn phòng), cánh bông giấy rơi (cổng nhà), tàn nhang bay + ánh nến (bàn thờ), lấp lánh (tủ lạnh), khói (bếp cháy). Viền tối (vignette) ở mọi cảnh.
- Hiệu ứng lệch lớp: nền, nhân vật, hạt bay trôi lệch nhau khi rê chuột. Tranh minh họa có nền mờ lấp hai bên.
- Người nói bước lên, có viền sáng màu riêng; người nghe tối + mờ lại. Nhân vật trượt vào từ đúng phía.
- Biểu cảm kiểu manga bật lên khi đổi cảm xúc (nốt nhạc, "!", mây mưa, gân giận, tim, sao, "...").
- Chữ hiện từng ký tự (mờ → rõ, nhô lên) kèm tiếng "bíp" cao độ riêng từng người; giật mình → chớp trắng + rung, giận → viền đỏ + rung.
- Khung thoại kính mờ, viền và hoa văn góc đổi màu theo người nói, bảng tên lệch nghiêng; lời dẫn dùng khung tối viền vàng.
- Nút Tự chạy (phím A), Nhật ký (phím L) xem lại lời thoại, Bỏ qua.
