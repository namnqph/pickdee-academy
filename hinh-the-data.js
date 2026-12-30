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
      avoid: ["gap_cot_song", "hinge_nang", "xoay_manh"],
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
      avoid: ["gap_cot_song", "nhay", "xoay_manh"],
      train: "Tập kháng lực RẤT có lợi nhưng tránh gập/xoắn cột sống có tạ. Không bật nhảy mạnh." },
    { id: "asthma", group: "Khác", name: "Hen suyễn",
      train: "Khởi động ≥ 15'. Mang thuốc xịt theo. Dừng ngay khi khò khè." },
    { id: "reflux", group: "Khác", name: "Trào ngược dạ dày",
      food: "Không tập trong 2 giờ sau bữa chính. Chia 5–6 bữa nhỏ, bớt cà phê, đồ chua cay, đồ chiên." },
    { id: "pregnant", group: "Khác", name: "Đang mang thai / sau sinh < 6 tháng", redFlag: true,
      avoid: ["nin_tho", "max", "hiit", "nhay", "xoay_manh"], rpeCap: 6, noDeficit: true,
      train: "Cần bác sĩ sản cho phép. Không nằm ngửa lâu sau 3 tháng đầu, không nín thở.",
      food: "KHÔNG ăn thâm hụt calo. App giữ mức duy trì." },
    { id: "eating", group: "Khác", name: "Từng rối loạn ăn uống", redFlag: true, noDeficit: true,
      food: "Không ăn kiêng gắt. Nên có chuyên gia tâm lý/dinh dưỡng đồng hành; app giữ mức ăn duy trì, KHÔNG thâm hụt." }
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
    ],
    // Pickleball: di chuyển ngang + hãm đà + xoay hông (sân Pickleball 80% là bước ngang, dừng gấp, xoay thân)
    pbx: [
      { n: "Bước ngang với dây kháng lực (Band Lateral Walk)", place: "both", lvl: 0, tags: [], cue: "Dây quanh gối/cổ chân, gối hơi chùng, bước ngang không kéo lê chân — giữ gối thẳng hướng mũi chân." },
      { n: "Lunge ngang (Lateral Lunge)", place: "both", lvl: 1, tags: ["squat_sau"], cue: "Bước ngang rộng, đẩy hông ra sau, gối thẳng hướng mũi chân, đạp mạnh về giữa — tập đúng động tác chạy ngang đỡ bóng." },
      { n: "Ném bóng tạ xoay hông (Med-ball Rotational Throw)", place: "both", lvl: 1, tags: ["xoay_manh"], cue: "Đứng nghiêng vào tường, xoay từ HÔNG rồi mới tới vai, ném mạnh dứt khoát — đúng chuỗi lực cú forehand/drive. Bóng 2–4 kg." }
    ],
    // cẳng tay: phòng đau khuỷu (pickleball elbow) — lệch tâm duỗi cổ tay
    forearm: [
      { n: "Duỗi cổ tay lệch tâm (Eccentric Wrist Extension)", place: "both", lvl: 0, tags: [], cue: "Cẳng tay tì đùi, tay kia giúp nâng tạ 1–3 kg lên, rồi tự hạ CHẬM 3–4 giây. Hơi mỏi được, đau nhói thì dừng." }
    ]
  };

  /* ---------- Bài sửa tư thế theo lỗi ---------- */
  const CORRECTIVE = {
    forward_head: { name: "Đầu đưa ra trước", ex: ["Chin tuck (thu cằm) 3×10, giữ 3s", "Kéo giãn cơ ức đòn chũm 2×30s mỗi bên", "Face pull 3×15"] },
    round_shoulder: { name: "Vai tròn / gù lưng trên", ex: ["Wall angel (thiên thần dựa tường) 3×10", "Giãn cơ ngực ở khung cửa 2×30s", "Band pull-apart 3×15", "Xoay ngoài vai với dây 2×15"] },
    hip_forward: { name: "Hông đẩy ra trước (sway-back)", ex: ["Dead bug 3×8 mỗi bên", "Glute bridge 3×12", "Giãn cơ gấp hông quỳ 1 gối 2×40s"] },
    lordosis: { name: "Ưỡn thắt lưng (mông chổng, bụng đẩy ra)", ex: ["Nghiêng chậu sau (posterior pelvic tilt) nằm ngửa 3×12, giữ 3s", "Giãn cơ gấp hông quỳ 1 gối, siết mông 2×40s mỗi bên", "Dead bug 3×8 mỗi bên — lưng dưới ép sàn", "Glute bridge 3×12", "Giãn lưng dưới: ôm gối vào ngực 2×30s"] },
    flat_back: { name: "Nghi lưng phẳng (mất đường cong thắt lưng)", ex: ["Cat–cow 2×10", "Nâng gối nằm ngửa 3×10/bên", "Giãn đùi sau 2×40s"] },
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
    ["Pizza", "2 miếng", 220, 560, 24, 66, 22, 4],
    // ĐỒ UỐNG — người Việt uống nhiều, calo "ẩn" hay bị bỏ sót
    ["Nước lọc", "1 chai 500ml", 500, 0, 0, 0, 0, 0],
    ["Trà đá / trà xanh không đường", "1 cốc", 250, 0, 0, 0, 0, 0],
    ["Trà vải / trà đào Cozy đóng chai", "1 chai 455ml", 455, 73, 0, 18, 0, 0],
    ["Trà chanh", "1 cốc", 350, 130, 0, 33, 0, 0],
    ["Trà tắc / trà đào", "1 ly", 400, 180, 0, 45, 0, 0],
    ["Trà sữa trân châu size L", "1 ly", 700, 650, 5, 105, 22, 0],
    ["Cà phê muối", "1 ly", 250, 200, 3, 28, 8, 0],
    ["Cà phê đen đá có đường", "1 ly", 200, 60, 0.3, 15, 0, 0],
    ["Nước ngọt ăn kiêng (Coke Zero, Pepsi Black)", "1 lon 330ml", 330, 2, 0, 0, 0, 0],
    ["Nước tăng lực Sting", "1 chai 330ml", 330, 150, 0, 38, 0, 0],
    ["Red Bull / Number 1", "1 lon 250ml", 250, 110, 0, 28, 0, 0],
    ["Nước dừa tươi", "1 quả", 300, 60, 0.6, 14, 0.2, 0],
    ["Nước cam vắt", "1 ly", 250, 110, 2, 26, 0.3, 0.5],
    ["Nước ép ổi / táo / dứa", "1 ly", 250, 120, 0.5, 30, 0.2, 0.5],
    ["Nước chanh muối / soda chanh", "1 ly", 300, 120, 0, 30, 0, 0],
    ["Nước sấu / nước mơ", "1 ly", 300, 150, 0, 38, 0, 0],
    ["Sinh tố xoài", "1 ly", 350, 250, 3, 55, 2, 3],
    ["Sinh tố dâu / việt quất", "1 ly", 350, 220, 3, 48, 2, 4],
    ["Sữa đậu nành có đường", "1 bịch 200ml", 200, 140, 6, 18, 5, 1],
    ["Sữa đặc pha (nâu đá, bạc sỉu nhà)", "2 thìa 40g", 40, 130, 3, 22, 3.5, 0],
    ["Milo / sữa lúa mạch", "1 hộp 180ml", 180, 130, 4, 22, 3, 0.5],
    ["Sữa chua uống", "1 chai 180ml", 180, 130, 3, 25, 2, 0],
    ["Yakult", "1 chai 65ml", 65, 50, 1, 12, 0, 0],
    ["Nước yến", "1 lọ 190ml", 190, 90, 0.5, 22, 0, 0],
    ["Bia hơi / bia tươi", "1 cốc 450ml", 450, 180, 1.8, 14, 0, 0],
    ["Rượu vang đỏ", "1 ly", 150, 125, 0.1, 4, 0, 0],
    ["Rượu mạnh (whisky, vodka)", "1 chén 30ml", 30, 70, 0, 0, 0, 0],
    ["Rượu trắng (rượu quê ~40 độ)", "1 chén 30ml", 30, 70, 0, 0, 0, 0],
    ["Soju", "1 chai 360ml", 360, 400, 0, 20, 0, 0],
    ["Nước gạo rang / nước ngô", "1 chai 500ml", 500, 160, 1, 38, 0.5, 0],
    ["Whey pha nước", "1 muỗng 30g", 30, 120, 24, 3, 1.5, 0],
    // TOPPING & phần thêm của đồ uống pha chế (trà sữa, sinh tố, nước ép)
    ["Trân châu đen", "1 phần", 50, 100, 0, 25, 0, 0],
    ["Trân châu trắng / sợi", "1 phần", 50, 80, 0, 20, 0, 0],
    ["Thạch (dừa, konjac)", "1 phần", 40, 40, 0, 10, 0, 0],
    ["Pudding trứng", "1 phần", 50, 90, 2, 12, 4, 0],
    ["Kem cheese (macchiato)", "1 lớp", 40, 120, 2, 6, 10, 0],
    ["Sữa đặc thêm vào đồ uống", "1 thìa", 20, 65, 1.5, 11, 1.7, 0],
    ["Siro đường thêm vào đồ uống", "1 bơm", 15, 50, 0, 13, 0, 0],
    // MÓN NHÀ NẤU (30/12) — phần 1 người ăn
    ["Rau muống xào tỏi", "1 đĩa nhỏ", 150, 112, 4, 6, 8, 3],
    ["Rau muống luộc", "1 đĩa nhỏ", 150, 38, 4, 5, 0.3, 3],
    ["Rau cải xào", "1 đĩa nhỏ", 150, 103, 3, 7, 7, 3],
    ["Rau cải luộc", "1 đĩa nhỏ", 150, 35, 3, 5, 0.3, 3],
    ["Bắp cải luộc", "1 đĩa nhỏ", 150, 40, 2, 8, 0, 3],
    ["Bí / bầu luộc", "1 đĩa nhỏ", 150, 24, 1, 5, 0, 2],
    ["Su su, cà rốt luộc", "1 đĩa nhỏ", 150, 50, 1.5, 11, 0, 3],
    ["Đậu cô ve xào", "1 đĩa nhỏ", 150, 123, 4, 11, 7, 4],
    ["Thịt bò xào rau", "1 đĩa nhỏ", 150, 208, 18, 7, 12, 2],
    ["Thịt lợn luộc", "1 lòng bàn tay", 100, 209, 23, 0, 13, 0],
    ["Thịt lợn rang / rim", "1 lòng bàn tay", 100, 270, 22, 5, 18, 0],
    ["Thịt băm rim / chả viên", "1 lòng bàn tay", 100, 249, 19, 5, 17, 0],
    ["Sườn xào chua ngọt", "3 miếng", 150, 325, 18, 16, 21, 0],
    ["Sườn nướng", "1 miếng", 100, 247, 24, 4, 15, 0],
    ["Thịt lợn nướng", "1 lòng bàn tay", 100, 266, 24, 2, 18, 0],
    ["Đậu phụ rán", "1 miếng", 50, 96, 5.5, 1.5, 7.5, 0.5],
    ["Đậu phụ sốt cà chua", "3 miếng", 150, 188, 12, 8, 12, 2],
    ["Cá rán", "1 khúc", 100, 226, 21, 4, 14, 0],
    ["Cá hấp / luộc", "1 khúc", 100, 120, 22, 0, 3.5, 0],
    ["Tôm rim", "1 lòng bàn tay", 100, 162, 21, 6, 6, 0],
    ["Mực xào", "1 đĩa nhỏ", 150, 175, 20, 8, 7, 1],
    ["Gà luộc", "3 miếng", 100, 217, 25, 0, 13, 0],
    ["Gà rang gừng / gà kho", "3 miếng", 100, 243, 23, 4, 15, 0],
    ["Đùi gà rán", "1 cái", 120, 290, 28, 4, 18, 0],
    ["Vịt luộc", "3 miếng", 100, 278, 20, 0, 22, 0],
    ["Vịt quay", "3 miếng", 100, 327, 20, 1, 27, 0],
    ["Trứng rán / ốp la", "1 quả", 55, 95, 6.3, 0.5, 7.5, 0],
    ["Trứng vịt lộn", "1 quả", 70, 182, 13.6, 4, 12.4, 0],
    ["Giò lụa", "2 khoanh", 50, 114, 10.5, 1, 7.6, 0],
    ["Chả lợn rán", "2 miếng", 50, 152, 8, 3, 12, 0],
    ["Xúc xích", "1 cây", 50, 149, 6, 2, 13, 0],
    ["Lạp xưởng", "1 cái", 40, 188, 7, 4, 16, 0],
    ["Nem chua", "1 cái", 20, 29, 4, 1, 1, 0],
    ["Ruốc (chà bông)", "1 thìa", 10, 35, 4.5, 1.5, 1.2, 0],
    ["Canh chua cá", "1 bát", 250, 91, 8, 8, 3, 1],
    ["Canh rau nấu thịt / tôm", "1 bát", 250, 71, 6, 5, 3, 2],
    ["Canh khoai nấu xương", "1 bát", 250, 137, 8, 15, 5, 2],
    ["Cà muối / dưa chua", "1 đĩa nhỏ", 50, 12, 0.7, 2.3, 0, 1],
    ["Rau sống", "1 đĩa", 100, 20, 1.5, 3.5, 0, 2],
    // MÓN QUÁN
    ["Miến gà", "1 tô", 500, 391, 24, 58, 7, 2],
    ["Miến xào", "1 đĩa", 350, 503, 18, 65, 19, 3],
    ["Bún đậu mắm tôm", "1 suất", 450, 649, 28, 60, 33, 4],
    ["Bún cá", "1 tô", 550, 449, 25, 58, 13, 3],
    ["Bún mọc", "1 tô", 550, 428, 22, 58, 12, 2],
    ["Mì xào bò", "1 đĩa", 400, 617, 26, 72, 25, 4],
    ["Phở xào bò", "1 đĩa", 400, 645, 27, 78, 25, 3],
    ["Phở cuốn", "4 cái", 250, 319, 20, 44, 7, 2],
    ["Mì tôm trứng", "1 bát", 350, 412, 13, 45, 20, 2],
    ["Cháo trắng", "1 bát", 250, 118, 2.5, 27, 0, 0.5],
    ["Cháo thịt / cháo gà", "1 bát to", 400, 278, 16, 40, 6, 1],
    ["Cháo sườn", "1 bát", 350, 296, 11, 45, 8, 1],
    ["Cháo lòng", "1 bát", 400, 348, 20, 40, 12, 1],
    // BÁNH, ĂN VẶT
    ["Bánh giò", "1 cái", 170, 303, 9, 33, 15, 1],
    ["Bánh chưng / bánh tét", "1 miếng", 150, 315, 9, 45, 11, 2],
    ["Bánh tráng trộn", "1 phần", 100, 332, 8, 48, 12, 3],
    ["Bánh bao chay", "1 cái", 80, 180, 5, 37, 1.3, 1],
    ["Quẩy", "1 cái", 40, 161, 3, 17, 9, 0.5],
    ["Bánh mì không", "1 ổ", 80, 214, 7, 43, 1.6, 2],
    ["Bánh mì sandwich", "1 lát", 30, 80, 2.7, 15, 1, 0.8],
    ["Bánh ngọt / bông lan", "1 miếng", 80, 293, 4, 40, 13, 1],
    ["Bánh quy", "3 cái", 30, 146, 2, 20, 6.5, 0.5],
    ["Kem que", "1 que", 70, 151, 2, 19, 7.5, 0],
    ["Chè đậu", "1 cốc", 300, 283, 6, 58, 3, 5],
    ["Khoai tây chiên", "1 phần", 100, 313, 3.5, 41, 15, 4],
    ["Sắn luộc", "1 khúc", 150, 231, 1.8, 55, 0.4, 3],
    ["Lạc rang / luộc", "1 nắm", 30, 180, 7.5, 5, 14.5, 2.5],
    ["Sữa chua có đường", "1 hộp", 100, 100, 3.3, 15, 3, 0],
    ["Phô mai", "1 miếng", 17, 49, 1.6, 1, 4.3, 0],
    // HOA QUẢ
    ["Dưa hấu", "1 miếng to", 300, 95, 1.8, 21, 0.4, 1.2],
    ["Đu đủ", "1 đĩa", 200, 80, 1, 19, 0, 3.4],
    ["Thanh long", "nửa quả", 200, 109, 2, 24, 0.6, 4],
    ["Ổi", "1 quả", 200, 137, 5, 25, 1.9, 10],
    ["Nho", "1 chùm nhỏ", 150, 106, 1, 25, 0.2, 1.4],
    ["Bưởi", "3 múi", 200, 82, 1.5, 19, 0, 3],
    ["Dứa", "3 miếng", 150, 79, 0.8, 19, 0, 2],
    ["Nhãn / vải", "10 quả", 100, 68, 1, 16, 0, 1.2],
    ["Quả bơ", "nửa quả", 100, 168, 2, 8.5, 14, 6.7],
    ["Sầu riêng", "1 múi", 80, 127, 1.2, 21, 4.3, 3],
    // THÀNH PHẦN để sửa món
    ["Bánh phở", "1 phần", 200, 284, 6, 64, 0.5, 1.5],
    ["Bún tươi", "1 phần", 200, 221, 3.4, 51, 0.4, 1.5],
    ["Xôi trắng", "1 phần", 200, 338, 7, 76, 0.7, 2],
    ["Đậu xanh hấp", "2 thìa", 40, 50, 3.5, 9, 0, 2],
    ["Nước dùng xương", "1 tô", 350, 52, 3, 2, 3.5, 0],
    ["Riêu cua", "1 phần", 60, 81, 8, 2, 4.5, 0],
    ["Chả trứng hấp", "1 miếng", 60, 121, 8, 3, 8.5, 0],
    ["Bì lợn", "1 phần", 30, 45, 6, 1.5, 1.7, 0],
    ["Pate", "1 thìa", 15, 48, 2, 0.7, 4.1, 0],
    ["Lạc rang giã", "1 thìa", 10, 62, 2.6, 1.6, 5, 0.8],
    ["Dầu ăn / mỡ hành", "1 thìa nhỏ", 5, 45, 0, 0, 5, 0],
    ["Nước chấm chua ngọt", "1 bát nhỏ", 80, 60, 1, 14, 0, 0],
    ["Nước kho thịt", "2 thìa", 30, 28, 1, 6, 0, 0],
    ["Mayonnaise", "1 thìa", 15, 99, 0, 0, 11, 0],
    ["Tương ớt / tương cà", "1 thìa", 15, 14, 0, 3.5, 0, 0],
    ["Đường", "1 thìa nhỏ", 5, 20, 0, 5, 0, 0]
  ];
  // Món nhiều thành phần: [tên trong FOODS, số phần]. Tổng phải khớp dòng món ở trên (test soát ±10% calo) → sửa thành phần không làm số nhảy vô lý
  const RECIPES = {
    "Phở bò tái": [["Bánh phở", 0.9], ["Thịt bò nạc", 0.6], ["Nước dùng xương", 1], ["Rau sống", 0.5]],
    "Phở gà": [["Bánh phở", 0.9], ["Ức gà luộc/áp chảo", 0.7], ["Nước dùng xương", 1]],
    "Bún chả Hà Nội": [["Bún tươi", 1], ["Thịt lợn nướng", 1.2], ["Nước chấm chua ngọt", 1], ["Rau sống", 0.7]],
    "Bún bò Huế": [["Bún tươi", 1.1], ["Thịt bò nạc", 0.6], ["Giò lụa", 1], ["Nước dùng xương", 1], ["Dầu ăn / mỡ hành", 1]],
    "Bún riêu cua": [["Bún tươi", 1], ["Riêu cua", 1], ["Đậu phụ rán", 1], ["Nước dùng xương", 0.8]],
    "Bún thịt nướng": [["Bún tươi", 1], ["Thịt lợn nướng", 0.7], ["Nước chấm chua ngọt", 1], ["Lạc rang giã", 1]],
    "Cơm tấm sườn": [["Cơm trắng", 1.6], ["Sườn nướng", 1], ["Dầu ăn / mỡ hành", 1], ["Nước chấm chua ngọt", 0.3]],
    "Cơm tấm sườn bì chả": [["Cơm trắng", 1.6], ["Sườn nướng", 1], ["Chả trứng hấp", 1], ["Bì lợn", 1], ["Dầu ăn / mỡ hành", 1], ["Nước chấm chua ngọt", 0.5]],
    "Cơm rang dưa bò": [["Cơm trắng", 2], ["Thịt bò nạc", 0.5], ["Dầu ăn / mỡ hành", 4], ["Cà muối / dưa chua", 1]],
    "Cơm gà xối mỡ": [["Cơm trắng", 2], ["Đùi gà rán", 1], ["Dầu ăn / mỡ hành", 1.5]],
    "Bánh mì thịt": [["Bánh mì không", 1], ["Giò lụa", 0.8], ["Thịt lợn nạc", 0.3], ["Pate", 1], ["Dầu ăn / mỡ hành", 1], ["Cà muối / dưa chua", 0.5]],
    "Bánh mì trứng ốp": [["Bánh mì không", 1], ["Trứng rán / ốp la", 2]],
    "Xôi xéo": [["Xôi trắng", 1], ["Đậu xanh hấp", 1], ["Dầu ăn / mỡ hành", 3]],
    "Xôi gà": [["Xôi trắng", 1], ["Đùi gà (bỏ da)", 0.8], ["Dầu ăn / mỡ hành", 2.5]],
    "Mì Quảng": [["Bánh phở", 1], ["Thịt lợn nạc", 0.6], ["Tôm luộc", 0.3], ["Trứng gà", 0.5], ["Lạc rang giã", 1], ["Dầu ăn / mỡ hành", 1]],
    "Hủ tiếu Nam Vang": [["Bánh phở", 0.95], ["Thịt lợn nạc", 0.6], ["Tôm luộc", 0.4], ["Nước dùng xương", 1], ["Dầu ăn / mỡ hành", 0.7]],
    "Mì tôm trứng": [["Mì tôm (gói)", 1], ["Trứng gà", 1]],
    "Thịt kho trứng": [["Thịt ba chỉ", 0.4], ["Thịt lợn nạc", 0.6], ["Trứng gà", 1.5], ["Nước kho thịt", 1]]
  };
  // gợi ý sẵn theo bữa khi chưa gõ gì (đứng sau "Món hay ăn" của chính người dùng)
  const QUICK = {
    sang: ["Phở bò tái", "Bún riêu cua", "Bánh mì trứng ốp", "Xôi xéo", "Bánh cuốn", "Cháo thịt / cháo gà", "Mì tôm trứng", "Trứng gà", "Sữa tươi không đường"],
    chieu: ["Sữa chua không đường", "Chuối", "Táo", "Ổi", "Khoai lang luộc", "Ngô luộc", "Bánh ngọt / bông lan", "Trà sữa trân châu", "Cà phê sữa đá"],
    com: ["Cơm trắng", "Rau muống luộc", "Rau muống xào tỏi", "Thịt lợn rang / rim", "Thịt lợn luộc", "Gà luộc", "Cá rán", "Đậu phụ rán", "Trứng rán / ốp la", "Canh rau", "Giò lụa"]
  };

  /* ---------- Bộ não PT trong máy: lỗi tư thế → vùng, cơ căng/yếu, rủi ro, bài sửa (có cách làm) ----------
     Chạy hoàn toàn trên điện thoại, không giới hạn lượt. Kiến thức: Kendall (4 kiểu đứng), Janda (chéo trên/chéo dưới). */
  const FIX = {
    chin_tuck: { name: "Thu cằm (chin tuck)", dose: "3×10, giữ 3 giây", how: "Đứng/ngồi thẳng, kéo cằm lùi thẳng ra sau như tạo \"cằm đôi\", mắt vẫn nhìn ngang. Không cúi gật đầu xuống.", why: "Đưa đầu về trên vai, kích hoạt cơ gập cổ sâu" },
    neck_stretch: { name: "Giãn cơ cổ bên – sau", dose: "2×30 giây mỗi bên", how: "Nghiêng tai về vai, tay cùng bên kéo nhẹ đầu, vai bên kia thả xuống. Xoay mũi về nách để giãn phía sau cổ.", why: "Nhả cơ thang trên, cơ dưới chẩm đang căng" },
    wall_angel: { name: "Thiên thần dựa tường (wall angel)", dose: "3×10, chậm", how: "Gót, mông, lưng, đầu chạm tường; tay hình chữ W rồi trượt lên chữ Y, giữ cổ tay và khuỷu chạm tường. Không ưỡn lưng dưới để bù.", why: "Mở ngực, tăng sức cơ thang giữa – dưới" },
    doorway_stretch: { name: "Giãn ngực ở khung cửa", dose: "2×40 giây", how: "Cẳng tay đặt lên khung cửa, khuỷu ngang vai, bước 1 chân lên trước tới khi căng ngực. Siết nhẹ bụng, không ưỡn lưng.", why: "Nhả cơ ngực kéo vai tròn ra trước" },
    band_pull: { name: "Kéo dây kháng lực (band pull-apart)", dose: "3×15", how: "Tay duỗi trước ngực cầm dây, kéo dây sang 2 bên tới ngực bằng cách khép 2 bả vai. Vai không nhún lên tai.", why: "Tăng sức cơ giữa lưng giữ vai về sau" },
    thoracic_ext: { name: "Duỗi lưng trên trên con lăn/khăn cuộn", dose: "2×10 lần", how: "Nằm ngửa, đặt con lăn (hoặc khăn cuộn) ngang lưng trên dưới bả vai, tay đỡ đầu, ngả ra sau nhẹ rồi về. Không đặt dưới thắt lưng.", why: "Giảm gù, lấy lại độ duỗi lưng trên" },
    face_pull: { name: "Face pull với dây", dose: "3×15", how: "Buộc dây ngang mặt, kéo về phía trán, khuỷu mở cao, cuối động tác xoay tay ra sau như khoe cơ tay. Giữ 1 giây.", why: "Tăng sức xoay ngoài vai và cơ lưng trên" },
    ppt: { name: "Nghiêng chậu sau nằm ngửa", dose: "3×12, giữ 3 giây", how: "Nằm ngửa co gối, siết bụng dưới + mông để ép lưng dưới sát sàn, thở đều. Không nhấc mông lên, không nín thở.", why: "Học đưa chậu về trung tính, giảm ưỡn" },
    hip_flexor: { name: "Giãn cơ gấp hông quỳ 1 gối", dose: "2×40 giây mỗi bên", how: "Quỳ 1 gối, siết mông bên gối quỳ, đẩy hông nhẹ ra trước tới khi căng trước đùi/háng. Không ưỡn lưng – thân giữ thẳng đứng.", why: "Nhả cơ gấp hông đang kéo chậu nghiêng trước" },
    dead_bug: { name: "Dead bug (bọ ngửa)", dose: "3×8 mỗi bên", how: "Nằm ngửa, tay chỉ trần, gối 90°. Duỗi tay – chân đối bên xuống gần sàn rồi về. Lưng dưới luôn ép sàn; lưng bị bật lên thì giảm biên độ.", why: "Tăng cơ bụng sâu giữ chậu và thắt lưng" },
    glute_bridge: { name: "Cầu mông (glute bridge)", dose: "3×12, giữ 2 giây trên cùng", how: "Nằm ngửa co gối, siết mông đẩy hông lên tới khi vai – hông – gối thẳng. Dùng mông, không ưỡn lưng để đẩy cao hơn.", why: "Tăng sức cơ mông – cơ đối kháng với ưỡn và gối khoá" },
    knee_chest: { name: "Ôm gối vào ngực", dose: "2×30 giây", how: "Nằm ngửa, ôm 2 gối vào ngực, thở chậm cho lưng dưới duỗi ra.", why: "Giãn cơ dựng sống thắt lưng đang căng" },
    cat_cow: { name: "Mèo – bò (cat–cow)", dose: "2×10 nhịp chậm", how: "Chống tay gối, hít vào võng lưng ngẩng đầu, thở ra cong tròn lưng cúi đầu. Chuyển động từng đốt.", why: "Lấy lại độ linh hoạt cột sống" },
    hamstring: { name: "Giãn đùi sau", dose: "2×40 giây mỗi bên", how: "Gác gót lên ghế thấp, lưng thẳng, gập ở hông nghiêng thân ra trước tới khi căng sau đùi. Không cong lưng để với.", why: "Nhả đùi sau đang kéo chậu nghiêng sau" },
    march: { name: "Nâng gối đứng/nằm (marching)", dose: "3×10 mỗi bên", how: "Nằm ngửa lưng dưới áp sàn (hoặc đứng tựa tường), nâng gối lên 90° chậm rồi hạ, giữ chậu không lệch.", why: "Tăng sức cơ gấp hông, kéo chậu về trung tính" },
    wall_stand: { name: "Đứng tập dựa tường", dose: "3 lần × 1 phút / ngày", how: "Gót cách tường 5 cm; mông, lưng trên, đầu chạm tường; luồn được bàn tay sau thắt lưng là vừa. Ghi nhớ cảm giác rồi bước ra giữ nguyên.", why: "Tập lại cảm giác đứng thẳng trên đường dọi" },
    side_plank: { name: "Plank nghiêng", dose: "3×20–30 giây mỗi bên", how: "Chống khuỷu dưới vai, người thẳng từ đầu tới gót, hông không xệ.", why: "Tăng cơ chéo bụng giữ thân trên không ngả" },
    micro_bend: { name: "Đứng chùng gối nhẹ", dose: "Nhắc mình suốt ngày", how: "Khi đứng lâu, mở khoá gối một chút (gối hơi mềm), dồn trọng tâm giữa bàn chân.", why: "Bỏ thói quen khoá gối ra sau" },
    rdl: { name: "Gập hông giữ lưng thẳng (RDL nhẹ)", dose: "3×12", how: "Đứng, gối hơi chùng, đẩy mông ra sau, thân đổ trước lưng thẳng tới khi căng đùi sau rồi đứng lên bằng mông.", why: "Tăng sức đùi sau – mông giữ gối không khoá" },
    calf: { name: "Giãn bắp chân vào tường", dose: "2×40 giây mỗi bên", how: "Tay chống tường, chân sau thẳng gót bám sàn, đẩy hông ra trước tới khi căng bắp chân.", why: "Nhả bắp chân đang căng" },
    tke: { name: "Duỗi gối với dây (TKE)", dose: "3×15", how: "Dây vòng sau gối buộc trước mặt, gối hơi gập rồi duỗi thẳng chống lại dây, siết đùi trước 1 giây.", why: "Tăng sức cơ đùi trước giữ gối duỗi đủ" },
    sit_reset: { name: "Đặt lại tư thế ngồi", dose: "Mỗi 30 phút", how: "Lùi mông sát lưng ghế, hai bàn chân phẳng sàn, thu cằm nhẹ, vai thả xuống, màn hình ngang mắt.", why: "Thói quen ngồi đúng thay vì sửa một lần" },
    seated_ext: { name: "Duỗi lưng trên trên ghế", dose: "2×10", how: "Ngồi sát lưng ghế, tay đan sau đầu, ngả lưng trên ra sau qua mép ghế, mắt nhìn lên. Lưng dưới giữ tựa ghế.", why: "Ngược lại tư thế gù khi ngồi lâu" },
    stand_break: { name: "Đứng dậy vận động", dose: "1–2 phút mỗi 30–45 phút", how: "Đứng dậy, vươn tay qua đầu, 5 lần thu cằm, 5 lần xoay vai ra sau, đi lại vài bước.", why: "Ngồi lâu một tư thế là nguyên nhân chính gây gù" }
  };
  const ISSUE = {
    forward_head: { area: "Đầu – cổ", tight: "Cơ dưới chẩm, cơ ức đòn chũm, cơ thang trên", weak: "Cơ gập cổ sâu, cơ thang giữa – dưới", risk: "đau cổ vai gáy, mỏi đầu, tê tay khi để lâu", fix: ["chin_tuck", "neck_stretch", "face_pull"] },
    round_shoulder: { area: "Lưng trên – vai", tight: "Cơ ngực lớn/bé, cơ lưng xô, cơ thang trên", weak: "Cơ thang giữa – dưới, cơ trám, cơ xoay ngoài vai", risk: "gù tăng dần, đau giữa hai bả vai, vai dễ bị chèn ép khi vung vợt qua đầu", fix: ["thoracic_ext", "wall_angel", "doorway_stretch", "band_pull"] },
    lordosis: { area: "Thắt lưng – chậu", tight: "Cơ gấp hông (thắt lưng chậu, thẳng đùi), cơ dựng sống thắt lưng", weak: "Cơ bụng sâu, cơ mông lớn, cơ đùi sau", risk: "đau mỏi thắt lưng khi đứng lâu, dồn lực vào lưng dưới khi đập bóng/smash", fix: ["ppt", "hip_flexor", "dead_bug", "glute_bridge", "knee_chest"] },
    hip_back: { area: "Thắt lưng – chậu", tight: "Cơ gấp hông, cơ dựng sống thắt lưng", weak: "Cơ bụng sâu, cơ mông", risk: "mỏi thắt lưng khi đứng lâu", fix: ["ppt", "hip_flexor", "dead_bug", "glute_bridge"] },
    hip_forward: { area: "Chậu – hông", tight: "Cơ đùi sau, cơ bụng trên (chéo trong)", weak: "Cơ gấp hông, cơ chéo ngoài bụng, cơ mông nhỡ", risk: "dồn tải lên khớp háng và thắt lưng dưới, gối hay bị khoá", fix: ["wall_stand", "march", "dead_bug", "hamstring", "side_plank"] },
    flat_back: { area: "Thắt lưng – chậu", tight: "Cơ đùi sau, cơ bụng", weak: "Cơ gấp hông, cơ dựng sống thắt lưng", risk: "lưng dưới mất độ đàn hồi, đĩa đệm chịu lực kém khi bật nhảy", fix: ["cat_cow", "march", "hamstring", "wall_stand"] },
    knee_hyper: { area: "Gối", tight: "Cơ bắp chân, cơ tứ đầu", weak: "Cơ đùi sau, cơ mông", risk: "dây chằng sau gối bị kéo giãn, đau gối khi đứng lâu và khi tiếp đất", fix: ["micro_bend", "rdl", "glute_bridge"] },
    knee_flex: { area: "Gối", tight: "Cơ đùi sau, cơ bắp chân, cơ gấp hông", weak: "Cơ tứ đầu, cơ mông", risk: "mỏi đùi trước, đau bánh chè khi đứng lâu", fix: ["hamstring", "calf", "tke", "glute_bridge"] },
    lean_forward: { area: "Toàn thân", tight: "Cơ bắp chân, cơ gấp hông", weak: "Cơ mông, cơ dựng sống", risk: "dồn trọng tâm lên mũi chân, mỏi lưng và bắp chân", fix: ["wall_stand", "calf", "rdl"] },
    lean_back: { area: "Toàn thân", tight: "Cơ dựng sống, cơ bụng trên", weak: "Cơ bụng sâu, cơ gấp hông", risk: "dồn trọng tâm về gót, mỏi lưng dưới", fix: ["wall_stand", "dead_bug", "side_plank"] },
    sit_slouch: { area: "Lưng – thân khi ngồi", tight: "Cơ ngực, cơ bụng trên, cơ đùi sau", weak: "Cơ dựng sống ngực, cơ thang giữa – dưới", risk: "gù lưng trên, đau cổ vai gáy và thắt lưng sau giờ làm việc", fix: ["sit_reset", "seated_ext", "stand_break", "chin_tuck"] },
    sit_lean_back: { area: "Lưng – thân khi ngồi", tight: "Cơ dưới chẩm, cơ gấp hông", weak: "Cơ bụng sâu, cơ gập cổ sâu", risk: "trượt mông ra mép ghế làm lưng dưới tròn, đầu chúi về màn hình", fix: ["sit_reset", "chin_tuck", "stand_break"] }
  };
  const DESK_Q = [
    { id: "screen", q: "Mép trên màn hình ngang hoặc hơi thấp hơn tầm mắt?", fix: "Kê màn hình/laptop cao lên (giá đỡ hoặc chồng sách) để mép trên ngang mắt; laptop thì dùng thêm bàn phím rời.", area: "Màn hình" },
    { id: "feet", q: "Hai bàn chân đặt phẳng sàn, gối khoảng 90°?", fix: "Chỉnh ghế để đùi song song sàn; chân không chạm sàn thì kê một cái hộp/bục để chân.", area: "Ghế – chân" },
    { id: "back", q: "Lưng tựa được vào ghế, có đỡ thắt lưng?", fix: "Ngồi lùi sát lưng ghế; ghế không có đỡ thắt lưng thì kê một gối nhỏ/khăn cuộn sau eo.", area: "Tựa lưng" }
  ];
  /* Bản đồ mất cân bằng cơ — viết cho NGƯỜI THƯỜNG đọc. Mỗi cơ: [vùng, tên dễ hiểu + chỗ nằm, tên chuyên môn, nó đang làm gì]
     short = cơ bị co rút (căng, ngắn lại) → cần kéo giãn · long = cơ bị kéo dài ra, yếu, lười → cần tập khoẻ
     story = kể chuyện gì đang xảy ra bằng lời thường */
  const NECK_DEEP = ["Cổ", "Cơ sâu phía trước cổ", "cơ gập cổ sâu", "bị lười, yếu nên không giữ được cằm thu về"];
  const MID_BACK = ["Lưng trên", "Cơ giữa hai bả vai", "cơ thang giữa – dưới, cơ trám", "bị kéo căng ra và yếu dần, bả vai bị banh rộng ra hai bên"];
  const UP_ERECT = ["Lưng trên", "Cơ dọc hai bên sống lưng trên", "cơ dựng sống đoạn ngực", "bị kéo dài ra nên lưng trên gồ tròn"];
  const HIP_FRONT = ["Trước hông", "Cơ trước hông (ở nếp gấp giữa bụng và đùi)", "cơ thắt lưng chậu – iliopsoas"];
  const LOW_BACK = ["Lưng dưới", "Cơ lưng dưới (hai bên cột sống, ngang eo)", "cơ dựng sống thắt lưng, cơ vuông thắt lưng"];
  const CORE = ["Bụng", "Cơ bụng lớp sâu (ôm quanh bụng như chiếc đai)", "cơ ngang bụng, cơ bụng dưới"];
  const GLUTE = ["Mông", "Cơ mông", "cơ mông lớn, mông nhỡ"];
  const HAM = ["Đùi sau", "Cơ đùi sau", "nhóm cơ đùi sau – hamstring"];
  const CALF = ["Bắp chân", "Cơ bắp chân", "cơ bụng chân, cơ dép"];
  const CHEST = ["Ngực", "Cơ ngực", "cơ ngực lớn, ngực bé", "bị co rút, kéo vai cuộn vào trong"];
  const ABS_UP = ["Bụng", "Cơ bụng phần trên", "cơ bụng thẳng phần trên"];
  const MB = {
    forward_head: {
      story: "Đầu của bạn đang chồm ra phía trước vai. Đầu người nặng khoảng 5 kg — cứ chồm ra trước vài phân là cổ và vai phải gồng gánh nặng gấp 2–3 lần, nên rất hay mỏi cổ, cứng gáy.",
      short: [["Gáy", "Cơ sau gáy (sát chân tóc)", "cơ dưới chẩm", "bị co rút vì phải ngửa đầu lên cho mắt vẫn nhìn thẳng"], ["Cổ", "Cơ hai bên cổ phía trước", "cơ ức đòn chũm, cơ bậc thang", "bị co ngắn, kéo đầu chồm ra trước"], ["Vai", "Cơ trên vai (chỗ hay mỏi, hay phải bóp)", "cơ thang trên, cơ nâng vai", "phải gồng cả ngày để đỡ đầu nên cứng và hay đau"]],
      long: [NECK_DEEP, MID_BACK]
    },
    round_shoulder: {
      story: "Vai bạn đang cuộn về phía trước và lưng trên cong tròn (gù). Phía trước ngực bị co rút kéo vai vào, còn phía sau lưng bị kéo căng ra và yếu dần.",
      short: [CHEST, ["Nách – sườn", "Cơ dưới nách (hai bên sườn lưng)", "cơ lưng xô", "bị co ngắn, kéo vai xuống và xoay tay vào trong"], [...ABS_UP, "kéo ngực trũng xuống, giữ lưng ở thế gù"]],
      long: [MID_BACK, UP_ERECT, ["Vai", "Cơ phía sau vai", "cơ xoay ngoài vai", "yếu nên cánh tay cứ bị xoay vào trong"]]
    },
    lordosis: {
      story: "Xương chậu (phần hông) của bạn đang nghiêng đổ về phía trước — giống một chậu nước bị nghiêng làm nước đổ ra phía trước. Vì vậy lưng dưới cong võng vào nhiều, mông chổng ra sau, bụng bị đẩy ra trước.",
      short: [[...HIP_FRONT, "bị co rút (rất hay gặp ở người ngồi nhiều), kéo chậu đổ ra trước"], ["Đùi trước", "Cơ đùi trước", "cơ thẳng đùi", "bị co ngắn, cùng kéo chậu đổ ra trước"], [...LOW_BACK, "bị co rút, kéo lưng dưới cong võng vào — hay mỏi lưng khi đứng lâu"]],
      long: [[...CORE, "bị lười, yếu nên bụng bị đẩy ra trước, không giữ được chậu"], [...GLUTE, "bị “ngủ quên”, gần như không làm việc khi đứng và đi"], [...HAM, "bị kéo căng dài ra và yếu đi"]]
    },
    hip_back: {
      story: "Hông của bạn hơi lùi ra sau, kéo lưng dưới cong vào nhiều hơn bình thường.",
      short: [[...HIP_FRONT, "bị co rút, kéo chậu đổ ra trước"], [...LOW_BACK, "bị co rút, kéo lưng dưới cong vào"]],
      long: [[...CORE, "yếu, không giữ được chậu"], [...GLUTE, "yếu, ít làm việc"]]
    },
    hip_forward: {
      story: "Hông của bạn đang đẩy ra phía trước, còn ngực và vai lại ngả ra sau — kiểu đứng “xõng hông”, dựa cả người vào khớp hông thay vì dùng cơ. Đứng vậy thấy đỡ mỏi nên rất dễ thành thói quen.",
      short: [[...HAM, "bị co rút, kéo mông cụp xuống"], [...ABS_UP, "bị co ngắn, kéo ngực xẹp xuống và ngả ra sau"]],
      long: [[...HIP_FRONT, "bị kéo căng vì hông cứ đẩy ra trước"], ["Bụng", "Cơ bụng hai bên eo", "cơ chéo bụng ngoài", "yếu nên không giữ được thân trên thẳng"], UP_ERECT, [...GLUTE, "yếu nên để hông trôi ra trước"]]
    },
    flat_back: {
      story: "Lưng dưới của bạn gần như thẳng đuột, mất độ cong tự nhiên. Độ cong này như chiếc lò xo giúp giảm sốc khi đi, chạy, nhảy — mất nó thì lưng chịu lực kém hơn.",
      short: [[...HAM, "bị co rút, kéo mông cụp xuống làm lưng dưới thẳng đuột"], ["Bụng", "Cơ bụng", "cơ bụng thẳng", "bị co ngắn, giữ hông ở thế cụp"]],
      long: [[...HIP_FRONT, "yếu, không kéo lại được độ cong lưng"], [...LOW_BACK, "bị kéo dài ra, lưng dưới mất độ cong"]]
    },
    knee_hyper: {
      story: "Gối của bạn đang bị “khoá” — duỗi thẳng quá mức, ưỡn ra sau. Đứng kiểu này là dựa vào khớp và dây chằng thay vì dùng cơ, lâu ngày dễ đau gối.",
      short: [["Đùi trước", "Cơ đùi trước", "cơ tứ đầu đùi", "gồng đẩy gối ưỡn ra sau"], [...CALF, "bị co ngắn, kéo cẳng chân ra sau"]],
      long: [["Đùi sau", "Cơ đùi sau (đoạn sát sau gối)", "cơ đùi sau, cơ khoeo", "yếu nên không giữ được gối hơi chùng"], [...GLUTE, "yếu nên để khớp gối gánh thay"]]
    },
    knee_flex: {
      story: "Gối của bạn hơi khuỵu khi đứng, không duỗi hết. Cơ đùi trước phải gồng liên tục nên nhanh mỏi đùi, đau quanh xương bánh chè.",
      short: [[...HAM, "bị co ngắn, kéo gối gập"], [...CALF, "bị co ngắn"], [...HIP_FRONT, "bị co ngắn, kéo hông gập theo"]],
      long: [["Đùi trước", "Cơ đùi trước phía trong (ngay trên gối)", "cơ rộng trong", "yếu nên không duỗi thẳng được gối"], [...GLUTE, "yếu nên không duỗi thẳng được hông"]]
    },
    lean_forward: {
      story: "Cả người bạn đang hơi đổ về phía trước, dồn trọng lượng lên mũi chân. Bắp chân và lưng phải gồng liên tục để bạn không ngã tới.",
      short: [[...CALF, "bị co ngắn, đẩy trọng lượng lên mũi chân"], [...HIP_FRONT, "bị co ngắn, kéo thân ra trước"]],
      long: [[...GLUTE, "yếu nên không kéo thân về thẳng"], [...LOW_BACK, "phải gồng níu người lại cả ngày nên mỏi và yếu dần"]]
    },
    lean_back: {
      story: "Cả người bạn đang hơi ngả về phía sau, dồn trọng lượng xuống gót chân.",
      short: [[...LOW_BACK, "bị co ngắn, kéo thân ngả ra sau"], [...ABS_UP, "bị co ngắn"]],
      long: [[...CORE, "yếu, không giữ thân thẳng trên hông"], [...HIP_FRONT, "bị kéo dài ra"]]
    },
    sit_slouch: {
      story: "Khi ngồi, bạn đổ người về trước và lưng cong tròn như con tôm. Ngồi vậy nhiều giờ mỗi ngày thì phía trước người (ngực, bụng, hông) co rút lại, còn phía sau lưng bị kéo căng và yếu dần — lâu thành gù, đau cổ vai gáy.",
      short: [CHEST, [...ABS_UP, "bị co ngắn, gập ngực xuống"], [...HAM, "kéo mông cụp xuống khi ngồi làm lưng dưới tròn"], [...HIP_FRONT, "ngồi lâu nên co rút lại"]],
      long: [UP_ERECT, [...LOW_BACK, "bị kéo dài ra, lưng dưới tròn khi ngồi"], MID_BACK, NECK_DEEP]
    },
    sit_lean_back: {
      story: "Bạn ngồi ngả ra sau, trượt mông ra mép ghế rồi lại chồm đầu về phía màn hình. Lưng dưới bị tròn, còn cổ phải gập để gánh đầu.",
      short: [["Gáy", "Cơ sau gáy (sát chân tóc)", "cơ dưới chẩm", "bị co rút vì phải ngửa đầu nhìn màn hình"], ["Cổ", "Cơ hai bên cổ phía trước", "cơ ức đòn chũm", "bị co ngắn, kéo đầu chồm ra trước"], [...HAM, "kéo mông cụp xuống khi trượt ra mép ghế"]],
      long: [[...CORE, "thả lỏng hoàn toàn, không giữ thân"], NECK_DEEP, [...LOW_BACK, "bị kéo dài, lưng dưới tròn"]]
    }
  };
  const PT = { FIX, ISSUE, DESK_Q, MB };


  /* ---------- Thực phẩm bổ sung gợi ý (link tiếp thị liên kết Shopee) ----------
     link: dán link s.shopee.vn/... của anh Nam. Link trống → app chỉ hiện lời khuyên, không hiện nút mua. */
  const SUPP = {
    whey: { name: "Whey Protein", dose: "1 muỗng (~30 g bột) ≈ 24 g đạm · ~120 kcal", link: "https://s.shopee.vn/4LLWBHuDYi" },
    plant: { name: "Whey vegan (đạm thực vật)", dose: "1 muỗng ≈ 20–24 g đạm · ~120 kcal", link: "https://s.shopee.vn/2BH1bPL0fA" },
    omega3: { name: "Dầu cá Omega-3", dose: "Tổng EPA + DHA 250–500 mg/ngày (đọc nhãn, không phải số mg dầu cá)", link: "https://s.shopee.vn/9pgSjDytf0" },
    algae: { name: "Omega-3 từ tảo (cho người ăn chay/dị ứng cá)", dose: "EPA + DHA 250–500 mg/ngày", link: "" },
    d3k2: { name: "Vitamin D3 + K2", dose: "D3 1.000–2.000 IU/ngày, uống trong bữa có chất béo — không quá 4.000 IU", link: "https://s.shopee.vn/9V3cKjaf13" }
  };

  window.HT_DATA = { PARQ, CONDITIONS, EX, CORRECTIVE, FOODS, RECIPES, QUICK, PT, SUPP };
})();
