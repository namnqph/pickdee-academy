/* Thay đổi hình thể — dữ liệu: bệnh lý, thư viện bài tập, món ăn Việt Nam */
(function () {
  "use strict";

  /* ---------- PAR-Q+ (sàng lọc trước khi tập) ---------- */
  const PARQ = [
    { id: "q_heart", text: "Bác sĩ từng nói bạn có bệnh tim hoặc huyết áp cao?" },
    { id: "q_chest", text: "Bạn bị đau ngực khi nghỉ, khi sinh hoạt hoặc khi vận động?" },
    { id: "q_dizzy", text: "Trong 12 tháng qua bạn từng choáng, mất thăng bằng hoặc ngất?" },
    { id: "q_chronic", text: "Bạn đang có bệnh mạn tính khác (ngoài tim/huyết áp) được chẩn đoán?" },
    { id: "q_meds", text: "Bạn đang dùng thuốc điều trị bệnh mạn tính?" },
    { id: "q_joint", text: "Có xương/khớp/cơ nào đau nặng hơn khi vận động (trong 12 tháng)?" },
    { id: "q_doctor", text: "Bác sĩ từng dặn chỉ được vận động có giám sát y tế?" }
  ];

  /* ---------- Bệnh lý / chấn thương: luật cho bài tập + dinh dưỡng ---------- */
  const CONDITIONS = [
    { id: "hypertension", group: "Tim mạch – chuyển hoá", name: "Tăng huyết áp",
      avoid: ["nin_tho", "max"], rpeCap: 7,
      train: "Thở ra khi đẩy/kéo, KHÔNG nín thở (Valsalva). Không tập tối đa 1RM. Không đứng dậy đột ngột sau bài nằm.",
      food: "Muối < 5 g/ngày (≈ 2.000 mg natri): bớt nước chấm, mì gói, đồ muối. Tăng rau xanh, chuối, khoai (kali) — chế độ DASH." },
    { id: "heart", group: "Tim mạch – chuyển hoá", name: "Bệnh tim mạch (đã chẩn đoán)", redFlag: true,
      avoid: ["nin_tho", "max", "hiit"], rpeCap: 6, zoneCap: 2,
      train: "BẮT BUỘC bác sĩ tim mạch cho phép. Chỉ tập vùng nhịp tim 1–2, không HIIT, không thi đấu Pickleball cường độ cao.",
      food: "Hạn chế mỡ bão hoà (mỡ động vật, đồ chiên), tăng cá béo 2 bữa/tuần, muối < 5 g." },
    { id: "diabetes", group: "Tim mạch – chuyển hoá", name: "Tiểu đường type 2 / tiền tiểu đường",
      train: "Đo đường huyết trước tập; < 5,6 mmol/L thì ăn thêm 15–20 g tinh bột. Mang theo kẹo/sữa. Đi bộ 10–15' sau bữa chính giúp hạ đường huyết.",
      food: "Ưu tiên tinh bột GI thấp (gạo lứt, yến mạch, khoai lang), ăn rau → đạm → tinh bột. Bỏ nước ngọt, trà sữa, nước ép." },
    { id: "lipid", group: "Tim mạch – chuyển hoá", name: "Mỡ máu cao",
      food: "Chất xơ ≥ 30 g/ngày (yến mạch, đậu, rau), cá béo, dầu ô liu; bớt da gà, nội tạng, đồ chiên rán." },
    { id: "fattyliver", group: "Tim mạch – chuyển hoá", name: "Gan nhiễm mỡ",
      food: "Giảm 7–10% cân nặng cải thiện rõ gan. Không rượu bia, bớt đường fructose (nước ngọt, bánh kẹo)." },
    { id: "gout", group: "Tim mạch – chuyển hoá", name: "Gout / acid uric cao",
      food: "Hạn chế nội tạng, hải sản có vỏ, thịt đỏ, bia; uống ≥ 2,5 L nước. Giảm cân từ từ (giảm quá nhanh làm tăng acid uric)." },
    { id: "thyroid", group: "Tim mạch – chuyển hoá", name: "Suy giáp",
      food: "TDEE có thể thấp hơn công thức 5–10% — app sẽ tự hiệu chỉnh theo cân nặng thực tế sau 2 tuần." },
    { id: "pcos", group: "Tim mạch – chuyển hoá", name: "Buồng trứng đa nang (PCOS)",
      food: "Ưu tiên tập kháng lực + tinh bột GI thấp, đạm mỗi bữa giúp ổn định insulin." },
    { id: "kidney", group: "Tim mạch – chuyển hoá", name: "Bệnh thận mạn", redFlag: true, proteinCap: 0.8,
      food: "KHÔNG ăn đạm cao: app giới hạn đạm 0,8 g/kg. Phải theo phác đồ bác sĩ thận." },
    { id: "lowback", group: "Cơ – xương – khớp", name: "Đau lưng dưới / thoát vị đĩa đệm",
      avoid: ["gap_cot_song", "hinge_nang"],
      train: "Không gập bụng (crunch/sit-up), không deadlift nặng giai đoạn đầu. Ưu tiên McGill Big 3: curl-up McGill, bird-dog, side plank. Giữ lưng trung tính." },
    { id: "knee", group: "Cơ – xương – khớp", name: "Đau gối / thoái hoá khớp gối",
      avoid: ["nhay", "squat_sau"],
      train: "Không bật nhảy. Squat xuống ghế (box squat) biên độ không đau. Đạp xe thay chạy. Pickleball: giày chuyên dụng, không lunge sâu đột ngột, có thể dùng băng gối." },
    { id: "shoulder", group: "Cơ – xương – khớp", name: "Đau vai / chấn thương chóp xoay",
      avoid: ["day_qua_dau"],
      train: "Thay đẩy qua đầu bằng landmine press. Kéo xà/lat pulldown tay cầm trung tính, biên độ không đau. Tập xoay ngoài với dây kháng lực mỗi buổi." },
    { id: "elbow", group: "Cơ – xương – khớp", name: "Đau khuỷu (tennis/pickleball elbow) / cổ tay",
      train: "Tập lệch tâm cổ tay (Tyler twist / wrist extension) 3×15. Kiểm tra cỡ cán vợt, quấn cán dày hơn. Giảm cầm nắm siết chặt." },
    { id: "neck", group: "Cơ – xương – khớp", name: "Thoái hoá đốt sống cổ",
      avoid: ["day_qua_dau"],
      train: "Không nhún vai nặng, không đẩy qua đầu nặng. Chin tuck 3×10 mỗi ngày." },
    { id: "ankle", group: "Cơ – xương – khớp", name: "Hay lật cổ chân / đau gót, gân Achilles",
      avoid: ["nhay"],
      train: "Bắt buộc khởi động bắp chân. Nhón gót lệch tâm 3×12, đứng 1 chân 3×30s. Pickleball: giày đế bằng có đỡ cổ chân." },
    { id: "osteoporosis", group: "Cơ – xương – khớp", name: "Loãng xương",
      avoid: ["gap_cot_song", "nhay"],
      train: "Tập kháng lực RẤT có lợi nhưng tránh gập/xoắn cột sống có tạ. Không bật nhảy mạnh." },
    { id: "asthma", group: "Khác", name: "Hen suyễn",
      train: "Khởi động ≥ 15'. Mang thuốc xịt theo. Dừng ngay khi khò khè." },
    { id: "reflux", group: "Khác", name: "Trào ngược dạ dày",
      food: "Không tập trong 2 giờ sau bữa chính. Chia 5–6 bữa nhỏ, bớt cà phê, đồ chua cay, đồ chiên." },
    { id: "pregnant", group: "Khác", name: "Đang mang thai / sau sinh < 6 tháng", redFlag: true,
      avoid: ["nin_tho", "max", "hiit", "nhay"], rpeCap: 6, noDeficit: true,
      train: "Cần bác sĩ sản cho phép. Không nằm ngửa lâu sau 3 tháng đầu, không nín thở.",
      food: "KHÔNG ăn thâm hụt calo. App giữ mức duy trì." },
    { id: "eating", group: "Khác", name: "Từng rối loạn ăn uống", redFlag: true, noDeficit: true,
      food: "Không ăn kiêng gắt. Nên có chuyên gia tâm lý/dinh dưỡng đồng hành; app dùng mức thâm hụt nhẹ nhất." }
  ];

  /* ---------- Thư viện bài tập theo mẫu chuyển động ----------
     tags: các nhãn bị tránh theo bệnh lý (xem CONDITIONS.avoid)
     place: gym | home | both                                              */
  const EX = {
    squat: [
      { n: "Back Squat (gánh tạ đòn)", place: "gym", lvl: 2, tags: ["squat_sau"], cue: "Hít thở bụng, gồng bụng, đầu gối theo hướng mũi chân, xuống tới đùi song song." },
      { n: "Goblet Squat (ôm tạ đơn)", place: "both", lvl: 1, tags: ["squat_sau"], cue: "Ôm tạ sát ngực, ngực mở, đẩy gối ra ngoài, gót bám sàn." },
      { n: "Box Squat (ngồi chạm ghế)", place: "both", lvl: 1, tags: [], cue: "Ngồi chạm ghế nhẹ rồi đứng lên, biên độ không đau gối." },
      { n: "Leg Press (biên độ không đau)", place: "gym", lvl: 1, tags: [], cue: "Lưng dưới luôn áp đệm, không khoá gối khi duỗi." }
    ],
    hinge: [
      { n: "Romanian Deadlift (RDL)", place: "both", lvl: 1, tags: ["hinge_nang"], cue: "Đẩy hông ra sau, tạ sát đùi, lưng thẳng, căng đùi sau." },
      { n: "Trap-bar Deadlift", place: "gym", lvl: 2, tags: ["hinge_nang"], cue: "Gồng bụng, đẩy sàn bằng chân, khoá hông ở đỉnh." },
      { n: "Hip Thrust (đẩy hông)", place: "both", lvl: 1, tags: [], cue: "Cằm hơi cúi, siết mông ở đỉnh 1 giây, không ưỡn lưng." },
      { n: "Glute Bridge (cầu mông)", place: "home", lvl: 0, tags: [], cue: "Đẩy gót, siết mông, giữ 2 giây." }
    ],
    hpush: [
      { n: "Bench Press (đẩy ngực tạ đòn)", place: "gym", lvl: 2, tags: [], cue: "Bả vai khép xuống, tạ chạm giữa ngực, khuỷu ~45°." },
      { n: "Dumbbell Bench Press", place: "both", lvl: 1, tags: [], cue: "Hạ chậm 2–3 giây, đẩy lên chụm nhẹ." },
      { n: "Hít đất (Push-up)", place: "home", lvl: 0, tags: [], cue: "Người thẳng như tấm ván; khó thì chống tay lên ghế." }
    ],
    hpull: [
      { n: "Seated Cable Row", place: "gym", lvl: 1, tags: [], cue: "Kéo khuỷu ra sau, khép bả vai, không ngả người." },
      { n: "Chest-supported DB Row", place: "both", lvl: 1, tags: [], cue: "Ngực tì ghế dốc, kéo tạ về hông." },
      { n: "Kéo dây kháng lực (Band Row)", place: "home", lvl: 0, tags: [], cue: "Khép bả vai 1 giây ở cuối." }
    ],
    vpush: [
      { n: "Dumbbell Shoulder Press", place: "both", lvl: 1, tags: ["day_qua_dau"], cue: "Gồng bụng, không ưỡn lưng, đẩy thẳng lên." },
      { n: "Landmine Press (1 tay)", place: "gym", lvl: 1, tags: [], cue: "Đẩy chéo lên trước, an toàn cho vai." },
      { n: "Pike Push-up", place: "home", lvl: 1, tags: ["day_qua_dau"], cue: "Hông cao, đầu hạ xuống giữa hai tay." }
    ],
    vpull: [
      { n: "Lat Pulldown (tay cầm trung tính)", place: "gym", lvl: 1, tags: [], cue: "Kéo khuỷu xuống túi quần, ngực hướng lên." },
      { n: "Pull-up có hỗ trợ", place: "gym", lvl: 2, tags: [], cue: "Treo người, khép bả vai trước khi kéo." },
      { n: "Band Pulldown (dây kháng lực)", place: "home", lvl: 0, tags: [], cue: "Neo dây cao, kéo xuống ngang ngực." }
    ],
    single: [
      { n: "Bulgarian Split Squat", place: "both", lvl: 2, tags: ["squat_sau"], cue: "Chân sau gác ghế, thân hơi đổ trước, gối trước ổn định." },
      { n: "Step-up (bước lên bục thấp)", place: "both", lvl: 0, tags: [], cue: "Đẩy bằng gót chân trên bục, không bật chân dưới." },
      { n: "Reverse Lunge (lùi chân)", place: "both", lvl: 1, tags: ["squat_sau"], cue: "Lùi chân, gối sau gần chạm sàn — ít áp lực gối hơn lunge tiến." }
    ],
    core: [
      { n: "Dead Bug", place: "both", lvl: 0, tags: [], cue: "Lưng dưới áp sàn suốt bài, thở ra khi duỗi tay chân." },
      { n: "Plank nghiêng (Side Plank)", place: "both", lvl: 0, tags: [], cue: "Người thẳng, hông không rơi." },
      { n: "Pallof Press (chống xoay)", place: "both", lvl: 1, tags: [], cue: "Đẩy dây thẳng trước ngực, không để thân xoay — rất tốt cho Pickleball." },
      { n: "Bird-dog", place: "both", lvl: 0, tags: [], cue: "Duỗi tay–chân đối diện, hông không lệch." }
    ],
    carry: [
      { n: "Farmer Carry (xách tạ đi bộ)", place: "both", lvl: 0, tags: [], cue: "Đứng thẳng, vai hạ, đi 30–40 m." },
      { n: "Suitcase Carry (xách 1 bên)", place: "both", lvl: 1, tags: [], cue: "Không nghiêng người về bên tạ." }
    ],
    calf: [
      { n: "Nhón gót lệch tâm (Calf Raise)", place: "both", lvl: 0, tags: [], cue: "Lên nhanh, hạ chậm 3 giây — bảo vệ gân Achilles khi chơi Pickleball." }
    ],
    cuff: [
      { n: "Xoay ngoài vai với dây (External Rotation)", place: "both", lvl: 0, tags: [], cue: "Khuỷu kẹp sát người, xoay cẳng tay ra ngoài chậm." },
      { n: "Face Pull", place: "both", lvl: 0, tags: [], cue: "Kéo dây về ngang mắt, tách hai tay — chỉnh vai tròn." }
    ]
  };

  /* ---------- Bài sửa tư thế theo lỗi ---------- */
  const CORRECTIVE = {
    forward_head: { name: "Đầu đưa ra trước", ex: ["Chin tuck (thu cằm) 3×10, giữ 3s", "Kéo giãn cơ ức đòn chũm 2×30s mỗi bên", "Face pull 3×15"] },
    round_shoulder: { name: "Vai tròn / gù lưng trên", ex: ["Wall angel (thiên thần dựa tường) 3×10", "Giãn cơ ngực ở khung cửa 2×30s", "Band pull-apart 3×15", "Xoay ngoài vai với dây 2×15"] },
    hip_forward: { name: "Hông đẩy ra trước (sway-back)", ex: ["Dead bug 3×8 mỗi bên", "Glute bridge 3×12", "Giãn cơ gấp hông quỳ 1 gối 2×40s"] },
    lordosis: { name: "Ưỡn thắt lưng (mông chổng, bụng đẩy ra)", ex: ["Nghiêng chậu sau (posterior pelvic tilt) nằm ngửa 3×12, giữ 3s", "Giãn cơ gấp hông quỳ 1 gối, siết mông 2×40s mỗi bên", "Dead bug 3×8 mỗi bên — lưng dưới ép sàn", "Glute bridge 3×12", "Giãn lưng dưới: ôm gối vào ngực 2×30s"] },
    hip_back: { name: "Hông lùi ra sau / ưỡn thắt lưng", ex: ["Giãn cơ gấp hông 2×40s", "Dead bug 3×8", "Cat–cow 2×10", "Plank 3×30s (siết mông)"] },
    knee_hyper: { name: "Gối duỗi quá (khoá gối)", ex: ["Tập đứng hơi chùng gối (micro-bend)", "Nhón gót + RDL nhẹ 3×12", "Đứng 1 chân hơi chùng gối 3×30s"] },
    knee_flex: { name: "Gối khuỵu khi đứng", ex: ["Giãn đùi sau + bắp chân 2×40s", "Duỗi gối với dây (TKE) 3×15", "Glute bridge 3×12"] },
    lean_forward: { name: "Cả thân đổ về trước", ex: ["Tập đứng dồn trọng tâm giữa bàn chân", "Giãn bắp chân 2×40s", "Hip hinge với gậy 3×10"] },
    lean_back: { name: "Thân ngả ra sau", ex: ["Dead bug 3×8", "Plank 3×30s", "Tập đứng dựa tường: gót–mông–lưng–đầu chạm tường 3×1'"] },
    sit_slouch: { name: "Ngồi gù / đổ người", ex: ["Đặt màn hình ngang tầm mắt", "Mỗi 30' đứng dậy 1', làm 5 lần chin tuck", "Thoracic extension trên ghế 2×10", "Ngồi dựa lưng có gối đỡ thắt lưng"] },
    sit_lean_back: { name: "Ngồi ngả ra sau, đầu chúi trước", ex: ["Ngồi sát lưng ghế, hông chạm đáy ghế", "Chin tuck 3×10", "Hạ ghế để bàn chân đặt phẳng sàn, gối ~90°"] }
  };

  /* ---------- Món ăn Việt Nam (1 khẩu phần thường gặp) ----------
     [tên, khẩu phần, gram, kcal, đạm, tinh bột, béo, xơ]                    */
  const FOODS = [
    ["Phở bò tái", "1 tô vừa", 550, 450, 25, 60, 10, 2],
    ["Phở gà", "1 tô vừa", 550, 420, 26, 58, 8, 2],
    ["Bún chả Hà Nội", "1 suất", 450, 620, 28, 70, 25, 3],
    ["Bún bò Huế", "1 tô", 600, 560, 30, 62, 18, 3],
    ["Bún riêu cua", "1 tô", 550, 430, 20, 58, 12, 3],
    ["Bún thịt nướng", "1 tô", 400, 520, 24, 66, 17, 3],
    ["Cơm tấm sườn", "1 đĩa", 400, 620, 30, 78, 20, 2],
    ["Cơm tấm sườn bì chả", "1 đĩa", 480, 800, 38, 85, 33, 2],
    ["Cơm trắng", "1 bát", 150, 195, 4, 43, 0.4, 0.6],
    ["Cơm gạo lứt", "1 bát", 150, 165, 4, 34, 1.3, 2.7],
    ["Cơm rang dưa bò", "1 đĩa", 400, 680, 25, 80, 28, 3],
    ["Cơm gà xối mỡ", "1 đĩa", 400, 750, 35, 75, 34, 1],
    ["Bánh mì thịt", "1 ổ", 200, 450, 18, 55, 17, 2],
    ["Bánh mì trứng ốp", "1 ổ, 2 trứng", 190, 420, 18, 50, 16, 2],
    ["Xôi xéo", "1 gói", 250, 550, 12, 90, 15, 3],
    ["Xôi gà", "1 gói", 280, 600, 25, 85, 17, 2],
    ["Bánh cuốn", "1 đĩa", 300, 380, 14, 60, 9, 2],
    ["Mì Quảng", "1 tô", 450, 540, 28, 65, 18, 3],
    ["Hủ tiếu Nam Vang", "1 tô", 550, 480, 26, 64, 12, 2],
    ["Bánh xèo", "1 cái + rau", 250, 450, 14, 40, 26, 3],
    ["Gỏi cuốn tôm thịt", "2 cuốn", 200, 220, 14, 30, 4, 2],
    ["Chả giò (nem rán)", "3 cái", 120, 360, 12, 24, 24, 2],
    ["Mì tôm (gói)", "1 gói 75g", 75, 350, 7, 45, 15, 2],
    ["Ức gà luộc/áp chảo", "100 g", 100, 165, 31, 0, 3.6, 0],
    ["Đùi gà (bỏ da)", "100 g", 100, 175, 26, 0, 7.5, 0],
    ["Thịt bò nạc", "100 g", 100, 190, 27, 0, 9, 0],
    ["Thịt lợn nạc", "100 g", 100, 145, 21, 0, 6.5, 0],
    ["Thịt ba chỉ", "100 g", 100, 520, 9, 0, 53, 0],
    ["Cá hồi", "100 g", 100, 208, 20, 0, 13, 0],
    ["Cá basa/cá rô phi", "100 g", 100, 120, 20, 0, 4, 0],
    ["Tôm luộc", "100 g", 100, 100, 22, 0, 1, 0],
    ["Trứng gà", "1 quả", 50, 72, 6.3, 0.4, 4.8, 0],
    ["Lòng trắng trứng", "1 quả", 33, 17, 3.6, 0.2, 0.1, 0],
    ["Đậu phụ", "100 g", 100, 95, 10, 2, 5.5, 0.5],
    ["Sữa chua không đường", "1 hộp 100g", 100, 60, 4, 6, 2.5, 0],
    ["Sữa tươi không đường", "1 hộp 220ml", 220, 140, 7, 10, 8, 0],
    ["Whey protein", "1 muỗng 30g", 30, 120, 24, 3, 1.5, 0],
    ["Yến mạch", "40 g khô", 40, 150, 5, 27, 2.8, 4],
    ["Khoai lang luộc", "1 củ 200g", 200, 172, 3, 40, 0.2, 6],
    ["Ngô luộc", "1 bắp", 200, 190, 6, 40, 2.5, 4],
    ["Rau luộc/xào ít dầu", "1 đĩa", 200, 70, 4, 10, 2, 5],
    ["Salad trộn dầu giấm", "1 đĩa", 200, 140, 3, 10, 10, 4],
    ["Canh rau", "1 bát", 250, 40, 2, 6, 1, 2],
    ["Chuối", "1 quả", 120, 105, 1.3, 27, 0.4, 3],
    ["Táo", "1 quả", 180, 95, 0.5, 25, 0.3, 4.4],
    ["Cam", "1 quả", 150, 70, 1.4, 17, 0.2, 3],
    ["Xoài", "1 quả", 300, 180, 2.5, 45, 1, 5],
    ["Hạt điều/hạnh nhân", "1 nắm 30g", 30, 175, 5, 8, 14, 2],
    ["Bơ đậu phộng", "1 thìa 16g", 16, 95, 4, 3, 8, 1],
    ["Cà phê sữa đá", "1 ly", 200, 150, 3, 25, 4, 0],
    ["Cà phê đen không đường", "1 ly", 200, 5, 0.3, 0, 0, 0],
    ["Bạc xỉu", "1 ly", 250, 220, 5, 32, 8, 0],
    ["Trà sữa trân châu", "1 ly size M", 500, 450, 4, 75, 15, 0],
    ["Nước ngọt có ga", "1 lon 330ml", 330, 140, 0, 35, 0, 0],
    ["Bia", "1 lon 330ml", 330, 145, 1.5, 11, 0, 0],
    ["Nước mía", "1 ly", 300, 180, 0, 45, 0, 0],
    ["Sinh tố bơ", "1 ly", 350, 380, 5, 40, 22, 6],
    ["Bánh bao nhân thịt", "1 cái", 150, 330, 12, 48, 10, 2],
    ["Lẩu (1 người)", "1 suất", 600, 650, 40, 45, 32, 5],
    ["Thịt kho trứng", "1 phần", 200, 450, 25, 8, 35, 0],
    ["Cá kho tộ", "1 phần", 150, 260, 24, 8, 14, 0],
    ["Gà rán", "2 miếng", 200, 560, 36, 20, 36, 1],
    ["Pizza", "2 miếng", 220, 560, 24, 66, 22, 4]
  ];

  window.HT_DATA = { PARQ, CONDITIONS, EX, CORRECTIVE, FOODS };
})();
