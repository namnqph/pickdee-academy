/* Thay đổi hình thể — KỸ THUẬT TỪNG BÀI: hình người động (SVG tự vẽ) + cách tập bằng lời thường.
   Góc đoạn chi (độ): 0 = hướng lên, 90 = về phía trước (người quay mặt sang phải), 180 = xuống, 270 = ra sau.
   Đoạn: tr thân (hông→vai), hd đầu, th đùi, sh cẳng chân, ft bàn chân, ua cánh tay, fa cẳng tay; th2/sh2/ft2/ua2/fa2 = chân/tay phía xa. */
(function () {
  "use strict";
  const LEN = { tr: 50, hd: 13, th: 44, sh: 42, ft: 13, ua: 29, fa: 27 };
  const N = { tr: 0, hd: 0, th: 180, sh: 180, ft: 90, ua: 180, fa: 180 };
  const GROUND = 162;

  function fk(p, root, at) {
    const a = { ...N, ...p };
    ["th", "sh", "ft", "ua", "fa"].forEach((k) => { if (a[k + "2"] == null) a[k + "2"] = a[k]; });
    const v = (deg, L) => { const r = (deg * Math.PI) / 180; return [Math.sin(r) * L, -Math.cos(r) * L]; };
    const add = (P, d) => [P[0] + d[0], P[1] + d[1]];
    const J = { hip: [0, 0] };
    J.sho = add(J.hip, v(a.tr, LEN.tr));
    J.head = add(J.sho, v(a.hd, LEN.hd + 9));
    J.knee = add(J.hip, v(a.th, LEN.th)); J.ank = add(J.knee, v(a.sh, LEN.sh)); J.toe = add(J.ank, v(a.ft, LEN.ft));
    J.knee2 = add(J.hip, v(a.th2, LEN.th)); J.ank2 = add(J.knee2, v(a.sh2, LEN.sh)); J.toe2 = add(J.ank2, v(a.ft2, LEN.ft));
    J.elb = add(J.sho, v(a.ua, LEN.ua)); J.hand = add(J.elb, v(a.fa, LEN.fa));
    J.elb2 = add(J.sho, v(a.ua2, LEN.ua)); J.hand2 = add(J.elb2, v(a.fa2, LEN.fa));
    const o = J[root || "ank"];
    const dx = at[0] - o[0], dy = at[1] - o[1];
    for (const k in J) J[k] = [J[k][0] + dx, J[k][1] + dy];
    return J;
  }
  const lerp = (A, B, t) => { const o = {}; const ks = new Set([...Object.keys(A), ...Object.keys(B)]); ks.forEach((k) => { const a = A[k] ?? B[k], b = B[k] ?? A[k]; let d = b - a; o[k] = a + d * t; }); return o; };
  const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);

  /* đạo cụ: kiểu gắn vào khớp (bar, db, kb, tbar) hoặc tĩnh (rect, line) hoặc dây (band: khớp → điểm cố định) */
  function props(F, list) {
    let s = "";
    (list || []).forEach((p) => {
      const J = p.at ? F[p.at] : null;
      if (p.k === "plate" && J) s += `<circle cx="${J[0] + (p.dx || 0)}" cy="${J[1] + (p.dy || 0)}" r="${p.r || 13}" class="pp"/><circle cx="${J[0] + (p.dx || 0)}" cy="${J[1] + (p.dy || 0)}" r="2.5" class="pd"/>`;
      if (p.k === "db" && J) { const r = ((p.rot || 0) * Math.PI) / 180, c = Math.cos(r) * 8, sn = Math.sin(r) * 8; s += `<line x1="${J[0] - c}" y1="${J[1] - sn}" x2="${J[0] + c}" y2="${J[1] + sn}" class="pdb"/><circle cx="${J[0] - c}" cy="${J[1] - sn}" r="4.5" class="pd"/><circle cx="${J[0] + c}" cy="${J[1] + sn}" r="4.5" class="pd"/>`; }
      if (p.k === "bar" && J) s += `<line x1="${J[0] - (p.w || 26)}" y1="${J[1]}" x2="${J[0] + (p.w || 26)}" y2="${J[1]}" class="pdb"/>`;
      if (p.k === "band" && J) s += `<line x1="${J[0]}" y1="${J[1]}" x2="${p.to[0]}" y2="${p.to[1]}" class="pband"/>`;
      if (p.k === "rod" && J) { const dx = J[0] - p.to[0], dy = J[1] - p.to[1], L = Math.hypot(dx, dy) || 1, e = p.ext || 12; s += `<line x1="${p.to[0]}" y1="${p.to[1]}" x2="${J[0] + (dx / L) * e}" y2="${J[1] + (dy / L) * e}" class="pdb"/>`; }
      if (p.k === "plat" && J) { const r = (p.ang * Math.PI) / 180, c = Math.sin(r) * 16, sn = -Math.cos(r) * 16; s += `<line x1="${J[0] - c}" y1="${J[1] - sn}" x2="${J[0] + c}" y2="${J[1] + sn}" class="pdb"/>`; }
      if (p.k === "rect") s += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="3" class="pr"/>`;
      if (p.k === "line") s += `<line x1="${p.p[0]}" y1="${p.p[1]}" x2="${p.p[2]}" y2="${p.p[3]}" class="pr2"/>`;
    });
    return s;
  }
  function draw(F, P) {
    const L = (a, b, c) => `<line x1="${F[a][0].toFixed(1)}" y1="${F[a][1].toFixed(1)}" x2="${F[b][0].toFixed(1)}" y2="${F[b][1].toFixed(1)}" class="${c}"/>`;
    const hd = F.head;
    return `<line x1="0" y1="${GROUND}" x2="240" y2="${GROUND}" class="gr"/>${props(F, (P.props || []).filter((p) => p.back))}` +
      L("hip", "knee2", "lb") + L("knee2", "ank2", "lb") + L("ank2", "toe2", "lb") + L("sho", "elb2", "lb") + L("elb2", "hand2", "lb") +
      L("hip", "sho", "lt") + `<circle cx="${hd[0].toFixed(1)}" cy="${hd[1].toFixed(1)}" r="9" class="hd"/>` +
      L("hip", "knee", "lf") + L("knee", "ank", "lf") + L("ank", "toe", "lf") + L("sho", "elb", "lf") + L("elb", "hand", "lf") +
      props(F, (P.props || []).filter((p) => !p.back)) +
      (P.mark ? P.mark.map((m) => `<circle cx="${(F[m][0]).toFixed(1)}" cy="${(F[m][1]).toFixed(1)}" r="7" class="mk"/>`).join("") : "");
  }
  const SVGCSS = `.gr{stroke:currentColor;opacity:.25;stroke-width:2}.lt,.lf,.lb{stroke-linecap:round;fill:none}.lt{stroke:var(--label,#111);stroke-width:7}.lf{stroke:var(--label,#111);stroke-width:6}.lb{stroke:var(--label,#111);opacity:.32;stroke-width:6}.hd{fill:var(--label,#111)}.pp{fill:none;stroke:#ff6b2c;stroke-width:4}.pd{fill:#ff6b2c}.pdb{stroke:#ff6b2c;stroke-width:4;stroke-linecap:round}.pband{stroke:#2bb673;stroke-width:2.5;stroke-dasharray:5 4}.pr{fill:currentColor;opacity:.16}.pr2{stroke:currentColor;opacity:.3;stroke-width:4;stroke-linecap:round}.mk{fill:#ff3b30;opacity:.28}`;

  /* ---------- tư thế đầu (A) và cuối (B) từng bài ---------- */
  const AK = [118, 156];
  const POSE = {
    "Back Squat (gánh tạ đòn)": { root: "ank", at: AK, A: { ua: 240, fa: 25 }, B: { tr: 42, hd: 28, th: 97, sh: 208, ua: 280, fa: 65 }, props: [{ k: "plate", at: "sho", dx: -4, dy: 2 }], mark: ["knee"] },
    "Goblet Squat (ôm tạ đơn)": { root: "ank", at: AK, A: { ua: 175, fa: 15 }, B: { tr: 28, hd: 12, th: 95, sh: 208, ua: 200, fa: 40 }, props: [{ k: "db", at: "hand", rot: 90 }] },
    "Box Squat (ngồi chạm ghế)": { root: "ank", at: AK, A: { ua: 90, fa: 90 }, B: { tr: 35, hd: 22, th: 92, sh: 200, ua: 105, fa: 105 }, props: [{ k: "rect", x: 52, y: 118, w: 40, h: 44, back: 1 }] },
    "Leg Press (biên độ không đau)": { root: "hip", at: [84, 128], A: { tr: 300, hd: 310, th: 60, sh: 60, ft: 330, ua: 130, fa: 100 }, B: { tr: 300, hd: 310, th: 15, sh: 105, ft: 330, ua: 130, fa: 100 }, props: [{ k: "line", p: [88, 134, 38, 106], back: 1 }, { k: "rect", x: 60, y: 132, w: 50, h: 30, back: 1 }, { k: "plat", at: "ank", ang: 150 }] },
    "Romanian Deadlift (RDL)": { root: "ank", at: AK, A: {}, B: { tr: 72, hd: 68, th: 168, sh: 186, ua: 182, fa: 182 }, props: [{ k: "plate", at: "hand" }], mark: ["hip"] },
    "Trap-bar Deadlift": { root: "ank", at: AK, A: {}, B: { tr: 45, hd: 35, th: 110, sh: 202, ua: 182, fa: 182 }, props: [{ k: "plate", at: "hand", r: 11 }] },
    "Hip Thrust (đẩy hông)": { root: "sho", at: [66, 112], A: { tr: 300, hd: 320, th: 60, sh: 161, ua: 200, fa: 250 }, B: { tr: 270, hd: 310, th: 90, sh: 180, ua: 200, fa: 250 }, props: [{ k: "rect", x: 20, y: 114, w: 50, h: 48, back: 1 }, { k: "plate", at: "hip", r: 11, dy: -12 }], mark: ["hip"] },
    "Glute Bridge (cầu mông)": { root: "sho", at: [58, 152], A: { tr: 272, hd: 272, th: 52, sh: 160, ua: 95, fa: 95 }, B: { tr: 250, hd: 268, th: 70, sh: 175, ua: 100, fa: 100 }, mark: ["hip"] },
    "Bench Press (đẩy ngực tạ đòn)": { root: "sho", at: [78, 108], A: { tr: 270, hd: 270, th: 100, sh: 180, ua: 0, fa: 0 }, B: { tr: 270, hd: 270, th: 100, sh: 180, ua: 150, fa: 5 }, props: [{ k: "rect", x: 40, y: 112, w: 92, h: 8, back: 1 }, { k: "rect", x: 80, y: 118, w: 8, h: 44, back: 1 }, { k: "plate", at: "hand" }] },
    "Dumbbell Bench Press": { root: "sho", at: [78, 108], A: { tr: 270, hd: 270, th: 100, sh: 180, ua: 0, fa: 0 }, B: { tr: 270, hd: 270, th: 100, sh: 180, ua: 150, fa: 5 }, props: [{ k: "rect", x: 40, y: 112, w: 92, h: 8, back: 1 }, { k: "rect", x: 80, y: 118, w: 8, h: 44, back: 1 }, { k: "db", at: "hand" }] },
    "Hít đất (Push-up)": { root: "toe", at: [30, 160], A: { tr: 69, hd: 75, th: 249, sh: 249, ft: 200, ua: 180, fa: 180 }, B: { tr: 82, hd: 85, th: 262, sh: 262, ft: 200, ua: 260, fa: 129 }, mark: ["hip"] },
    "Seated Cable Row": { root: "hip", at: [90, 128], A: { tr: 5, hd: 5, th: 82, sh: 100, ua: 90, fa: 90 }, B: { tr: 0, hd: 0, th: 82, sh: 100, ua: 215, fa: 95 }, props: [{ k: "rect", x: 66, y: 130, w: 46, h: 32, back: 1 }, { k: "band", at: "hand", to: [225, 120] }] },
    "Chest-supported DB Row": { root: "ank", at: [70, 156], A: { tr: 50, hd: 60, th: 195, sh: 185, ua: 180, fa: 180 }, B: { tr: 50, hd: 60, th: 195, sh: 185, ua: 255, fa: 175 }, props: [{ k: "line", p: [88, 140, 150, 72], back: 1 }, { k: "db", at: "hand" }] },
    "Kéo dây kháng lực (Band Row)": { root: "ank", at: AK, A: { th: 172, sh: 186, ua: 90, fa: 90 }, B: { th: 172, sh: 186, ua: 215, fa: 92 }, props: [{ k: "band", at: "hand", to: [228, 96] }] },
    "Dumbbell Shoulder Press": { root: "ank", at: AK, A: { ua: 165, fa: 5 }, B: { ua: 3, fa: 0 }, props: [{ k: "db", at: "hand" }] },
    "Landmine Press (1 tay)": { root: "ank", at: AK, A: { tr: 10, th: 190, sh: 175, ua: 165, fa: 20 }, B: { tr: 12, th: 190, sh: 175, ua: 55, fa: 50 }, props: [{ k: "rod", at: "hand", to: [232, 160], ext: 8 }] },
    "Pike Push-up": { root: "toe", at: [64, 160], A: { tr: 130, hd: 150, th: 215, sh: 215, ft: 150, ua: 160, fa: 160 }, B: { tr: 150, hd: 165, th: 210, sh: 215, ft: 150, ua: 95, fa: 200 } },
    "Lat Pulldown (tay cầm trung tính)": { root: "hip", at: [110, 126], A: { tr: 350, hd: 355, th: 90, sh: 180, ua: 8, fa: 4 }, B: { tr: 345, hd: 350, th: 90, sh: 180, ua: 192, fa: 12 }, props: [{ k: "rect", x: 88, y: 128, w: 42, h: 34, back: 1 }, { k: "bar", at: "hand", w: 18 }, { k: "band", at: "hand", to: [114, 6] }] },
    "Pull-up có hỗ trợ": { root: "hand", at: [122, 26], A: { tr: 0, hd: 0, th: 185, sh: 200, ua: 2, fa: 0 }, B: { tr: 5, hd: 0, th: 190, sh: 205, ua: 196, fa: 8 }, props: [{ k: "line", p: [80, 26, 164, 26], back: 1 }] },
    "Band Pulldown (dây kháng lực)": { root: "ank", at: AK, A: { ua: 15, fa: 8 }, B: { ua: 195, fa: 14 }, props: [{ k: "band", at: "hand", to: [140, 4] }] },
    "Bulgarian Split Squat": { root: "ank", at: [150, 156], A: { tr: 8, th: 176, sh: 182, th2: 205, sh2: 255, ft2: 180 }, B: { tr: 18, hd: 10, th: 100, sh: 205, th2: 178, sh2: 268, ft2: 180 }, props: [{ k: "rect", x: 26, y: 120, w: 50, h: 42, back: 1 }], mark: ["knee"] },
    "Step-up (bước lên bục thấp)": { root: "ank", at: [150, 124], A: { tr: 15, hd: 10, th: 115, sh: 200, th2: 190, sh2: 180 }, B: { tr: 0, th: 180, sh: 180, th2: 170, sh2: 215 }, props: [{ k: "rect", x: 128, y: 130, w: 70, h: 32, back: 1 }] },
    "Reverse Lunge (lùi chân)": { root: "ank", at: [140, 156], A: { th2: 182, sh2: 180 }, B: { tr: 6, th: 98, sh: 195, th2: 198, sh2: 272, ft2: 180 } },
    "Dead Bug": { root: "hip", at: [112, 152], A: { tr: 270, hd: 272, th: 0, sh: 90, ua: 0, fa: 0, ft: 0 }, B: { tr: 270, hd: 272, th: 82, sh: 84, ft: 10, ua: 285, fa: 280, th2: 0, sh2: 90, ft2: 0, ua2: 0, fa2: 0 } },
    "Plank nghiêng (Side Plank)": { root: "elb", at: [150, 158], A: { tr: 62, hd: 70, th: 258, sh: 262, ft: 180, ua: 182, fa: 90 }, B: { tr: 70, hd: 74, th: 250, sh: 250, ft: 175, ua: 182, fa: 90 }, mark: ["hip"] },
    "Pallof Press (chống xoay)": { root: "ank", at: AK, A: { th: 172, sh: 186, ua: 165, fa: 15 }, B: { th: 172, sh: 186, ua: 92, fa: 90 }, props: [{ k: "band", at: "hand", to: [20, 92] }] },
    "Bird-dog": { root: "knee", at: [78, 160], A: { tr: 90, hd: 95, th: 180, sh: 270, ft: 180, ua: 180, fa: 180 }, B: { tr: 90, hd: 92, th: 180, sh: 270, ft: 180, ua: 85, fa: 85, th2: 272, sh2: 272, ft2: 180, ua2: 180, fa2: 180 } },
    "Farmer Carry (xách tạ đi bộ)": { root: "hip", at: [118, 70], A: { th: 162, sh: 178, th2: 198, sh2: 200 }, B: { th: 198, sh: 200, th2: 162, sh2: 178 }, props: [{ k: "db", at: "hand", rot: 0 }] },
    "Suitcase Carry (xách 1 bên)": { root: "hip", at: [118, 70], A: { th: 162, sh: 178, th2: 198, sh2: 200 }, B: { th: 198, sh: 200, th2: 162, sh2: 178 }, props: [{ k: "db", at: "hand", rot: 0 }] },
    "Nhón gót lệch tâm (Calf Raise)": { root: "toe", at: [128, 136], A: { ft: 68 }, B: { ft: 122 }, props: [{ k: "rect", x: 112, y: 138, w: 70, h: 24, back: 1 }], mark: ["ank"] },
    "Face Pull": { root: "ank", at: AK, A: { th: 172, sh: 186, ua: 75, fa: 75 }, B: { th: 172, sh: 186, ua: 262, fa: 35 }, props: [{ k: "band", at: "hand", to: [228, 46] }] },
    "Xoay ngoài vai với dây (External Rotation)": { root: "ank", at: AK, A: { ua: 180, fa: 90 }, B: { ua: 180, fa: 135 }, props: [{ k: "band", at: "hand", to: [228, 108] }] }
  };

  /* ---------- cách tập bằng lời thường ---------- */
  const T = {
    "Back Squat (gánh tạ đòn)": { goal: "Bài vua cho đùi trước, mông và sức mạnh toàn thân.", setup: ["Đòn đặt ngang giá cao bằng ngực trên.", "Chui vào, đòn nằm trên khối cơ vai sau (không đè lên xương cổ).", "Hai tay nắm rộng hơn vai, khép bả vai lại để tạo 'kệ' đỡ tạ.", "Bước lùi 2–3 bước, chân rộng bằng vai, mũi chân xoè nhẹ 15–30°."], steps: ["Hít sâu vào bụng, gồng bụng như sắp bị đấm.", "Đồng thời đẩy hông ra sau và gập gối, gối đi theo hướng mũi chân.", "Xuống tới khi đùi ngang sàn (hoặc thấp nhất mà lưng vẫn thẳng).", "Đạp cả bàn chân xuống sàn, đứng lên, ngực và hông lên cùng lúc."], breath: "Hít vào và nín nhẹ trước khi xuống — thở ra khi đã qua đoạn khó nhất lúc đứng lên.", feel: "Đùi trước và mông làm việc chính; lưng chỉ giữ cứng.", err: [["Gối sụp vào trong", "Nghĩ 'đẩy gối ra ngoài', giảm tạ."], ["Gót nhấc khỏi sàn", "Dồn trọng tâm vào giữa bàn chân; giãn bắp chân; kê đế gót mỏng tạm thời."], ["Hông lên trước ngực khi đứng ('chổng mông')", "Giảm tạ, nghĩ 'đẩy lưng trên lên vào đòn'."], ["Lưng dưới cụp ở đáy", "Chỉ xuống tới chỗ lưng còn thẳng."]], easy: "Goblet Squat hoặc Box Squat.", hard: "Tăng tạ 2,5 kg khi làm đủ số lần trên cả các hiệp.", stop: "Đau nhói ở gối, lưng dưới hoặc tê lan xuống chân." },
    "Goblet Squat (ôm tạ đơn)": { goal: "Học squat đúng: tạ phía trước giúp thân thẳng tự nhiên.", setup: ["Ôm 1 tạ đơn dọc sát ngực, hai tay đỡ đầu tạ.", "Chân rộng bằng vai, mũi chân xoè nhẹ."], steps: ["Gồng bụng, ngực mở.", "Ngồi thẳng xuống giữa hai gót, khuỷu tay đi vào giữa hai đầu gối.", "Xuống sâu nhất có thể mà lưng vẫn thẳng, gót không nhấc.", "Đạp sàn đứng lên, siết mông ở trên cùng."], breath: "Hít vào khi xuống, thở ra khi đứng lên.", feel: "Đùi trước, mông; bụng giữ chặt.", err: [["Tạ rời xa ngực, người đổ trước", "Kẹp tạ sát xương ức suốt bài."], ["Gối chụm vào", "Dùng khuỷu đẩy nhẹ gối ra ở đáy."], ["Nhấc gót", "Dồn lực giữa bàn chân, xuống chậm hơn."]], easy: "Box Squat — ngồi chạm ghế.", hard: "Tạ nặng hơn, hoặc dừng 2 giây ở đáy.", stop: "Đau gối khi xuống sâu → giảm biên độ." },
    "Box Squat (ngồi chạm ghế)": { goal: "Squat an toàn cho người mới, người đau gối: ghế giới hạn độ sâu.", setup: ["Ghế/bục cao ngang gối, đặt ngay sau gót.", "Đứng cách ghế nửa bước, chân rộng bằng vai, tay duỗi trước."], steps: ["Đẩy hông ra sau như ngồi xuống ghế.", "Chạm ghế thật nhẹ (không ngồi phịch xuống, không thả lỏng).", "Đạp sàn đứng lên, siết mông."], breath: "Hít vào khi ngồi, thở ra khi đứng.", feel: "Mông và đùi sau nhiều hơn squat thường.", err: [["Ngồi phịch, thả hết lực", "Chỉ 'hôn' nhẹ mặt ghế rồi lên."], ["Dùng đà lắc người để đứng", "Đứng lên chậm, đều."]], easy: "Ghế cao hơn.", hard: "Ghế thấp dần, cầm tạ đơn ở ngực.", stop: "Đau gối dù ghế đã cao." },
    "Leg Press (biên độ không đau)": { goal: "Tập đùi nặng mà lưng được ghế đỡ.", setup: ["Lưng và mông áp hết vào đệm.", "Chân giữa bàn đạp, rộng bằng vai.", "Tay nắm tay cầm bên hông."], steps: ["Mở khoá an toàn, hạ bàn đạp chậm 2–3 giây.", "Hạ tới khi gối gần 90° hoặc trước khi mông bắt đầu nhấc khỏi đệm.", "Đạp lên bằng cả bàn chân, dừng trước khi khoá thẳng gối."], breath: "Hít vào khi hạ, thở ra khi đạp.", feel: "Đùi trước, mông.", err: [["Mông cuộn lên khỏi đệm ở đáy", "Giảm biên độ — đây là chỗ hại lưng nhất."], ["Duỗi khoá thẳng gối", "Luôn để gối hơi chùng ở trên."], ["Gối chụm", "Gối theo hướng mũi chân."]], easy: "Giảm tạ, giảm biên độ.", hard: "Tăng tạ, hạ chậm 4 giây.", stop: "Đau lưng dưới hoặc đau gối." },
    "Romanian Deadlift (RDL)": { goal: "Tập đùi sau và mông — giúp chạy, bật, đổi hướng mạnh và bảo vệ lưng.", setup: ["Cầm tạ trước đùi, chân rộng bằng hông.", "Gối hơi chùng (khoảng 15–20°) và giữ nguyên góc đó suốt bài."], steps: ["Đẩy hông lùi ra sau như dùng mông đóng cửa phía sau.", "Tạ trượt sát đùi rồi sát ống chân, lưng thẳng, cổ theo lưng.", "Xuống tới khi đùi sau căng hết mức (thường tạ tới giữa ống chân).", "Đẩy hông về trước để đứng lên, siết mông."], breath: "Hít vào khi gập xuống, thở ra khi đứng lên.", feel: "Đùi sau căng như dây đàn khi xuống, mông siết khi lên. Không mỏi lưng dưới.", err: [["Cong lưng để với tạ xuống thấp", "Chỉ xuống tới chỗ lưng còn thẳng."], ["Gập gối nhiều thành squat", "Giữ góc gối cố định, chỉ hông di chuyển."], ["Tạ xa chân", "Tạ luôn chạm nhẹ đùi/ống chân."], ["Ngửa cổ nhìn gương", "Mắt nhìn sàn cách 1–2 m."]], easy: "Tạ nhẹ / gậy, tập trước gương nhìn nghiêng.", hard: "Tăng tạ; RDL 1 chân.", stop: "Đau lưng dưới (mỏi đùi sau là bình thường)." },
    "Trap-bar Deadlift": { goal: "Nâng tạ nặng từ sàn an toàn hơn đòn thẳng — sức mạnh toàn thân.", setup: ["Đứng giữa khung tạ, tay cầm ngang giữa bàn chân.", "Gập hông và gối, nắm chặt tay cầm, lưng thẳng, ngực mở."], steps: ["Hít sâu, gồng bụng, 'kéo chùng' tạ (căng tay trước khi nhấc).", "Đẩy sàn ra xa bằng hai chân.", "Đứng thẳng, siết mông — không ngửa người ra sau.", "Hạ xuống theo đường cũ, có kiểm soát."], breath: "Hít và nín trước mỗi lần nhấc, thở ra ở trên cùng.", feel: "Đùi, mông, lưng giữ cứng; tay chỉ là móc treo.", err: [["Giật tạ", "Kéo chùng tay trước, nhấc êm."], ["Cong lưng", "Giảm tạ, gồng bụng trước khi kéo."], ["Ngửa ra sau ở đỉnh", "Đứng thẳng là đủ, siết mông."]], easy: "Nâng từ bục cao.", hard: "Tăng tạ.", stop: "Đau lưng dưới, tê chân." },
    "Hip Thrust (đẩy hông)": { goal: "Bài tốt nhất cho mông — làm mông tròn, khoẻ, đỡ lưng dưới.", setup: ["Lưng trên (ngang bả vai) tựa mép ghế.", "Tạ/đòn đặt ngang nếp hông, có đệm.", "Bàn chân rộng bằng hông, đặt sao cho ở trên cùng cẳng chân thẳng đứng."], steps: ["Cằm hơi cúi, mắt nhìn về trước (không ngửa cổ).", "Đạp gót, đẩy hông lên tới khi thân và đùi thành một đường thẳng.", "Siết mông thật chặt 1 giây ở trên.", "Hạ chậm xuống."], breath: "Thở ra khi đẩy lên, hít vào khi hạ.", feel: "Mông bỏng rát. Nếu thấy đùi sau chuột rút → bàn chân gần mông hơn; thấy đùi trước → chân xa hơn.", err: [["Ưỡn lưng thay vì đẩy hông", "Cằm cúi, xương sườn khép xuống, dừng khi thân thẳng."], ["Đẩy bằng mũi chân", "Đạp gót, có thể nhấc nhẹ mũi chân."]], easy: "Glute Bridge dưới sàn.", hard: "Tăng tạ, giữ đỉnh 3 giây, 1 chân.", stop: "Đau lưng dưới → giảm độ cao, siết bụng hơn." },
    "Glute Bridge (cầu mông)": { goal: "Đánh thức cơ mông 'lười' — tốt cho người ngồi nhiều, đau lưng.", setup: ["Nằm ngửa, gối co, bàn chân rộng bằng hông, gót cách mông 1 bàn tay.", "Tay xuôi theo thân."], steps: ["Ép lưng dưới xuống sàn trước.", "Đạp gót, nâng hông lên tới khi vai–hông–gối thẳng hàng.", "Siết mông giữ 2 giây.", "Hạ từng đốt lưng xuống."], breath: "Thở ra khi nâng, hít vào khi hạ.", feel: "Mông (không phải lưng dưới).", err: [["Ưỡn lưng để nâng cao", "Nâng tới khi thẳng hàng là đủ."], ["Gối đổ vào trong", "Kẹp gối bằng dây/đệm, đẩy ra."]], easy: "Biên độ nhỏ hơn.", hard: "1 chân, hoặc đặt tạ lên hông.", stop: "Chuột rút đùi sau → kéo gót gần mông hơn." },
    "Bench Press (đẩy ngực tạ đòn)": { goal: "Sức mạnh thân trên: ngực, vai trước, tay sau.", setup: ["Nằm, mắt ngay dưới đòn.", "Khép bả vai lại và kéo xuống (như nhét vào túi quần sau).", "Bàn chân đạp chắc sàn, mông chạm ghế.", "Nắm đòn rộng hơn vai một chút, cổ tay thẳng."], steps: ["Nhấc đòn ra, giữ trên vai.", "Hạ chậm chạm giữa ngực (ngang núm vú), khuỷu tạo góc ~45° với thân.", "Đẩy lên và hơi về phía mặt, khoá tay ở trên."], breath: "Hít vào khi hạ, thở ra khi đẩy qua đoạn khó.", feel: "Ngực, vai trước, tay sau.", err: [["Khuỷu bè 90° (vai đau)", "Khép khuỷu ~45°."], ["Bả vai nhô lên", "Giữ khép bả vai suốt bài."], ["Nảy đòn khỏi ngực", "Chạm nhẹ rồi đẩy."], ["Mông nhấc khỏi ghế", "Giảm tạ."]], easy: "Dumbbell Bench Press hoặc hít đất.", hard: "Tăng tạ 1,25–2,5 kg.", stop: "Đau nhói trước vai. Tập nặng luôn có người đỡ." },
    "Dumbbell Bench Press": { goal: "Đẩy ngực với tạ đơn: biên độ tự nhiên, an toàn cho vai, cân hai bên.", setup: ["Ngồi cuối ghế, tạ trên đùi, nằm xuống kéo tạ theo lên ngực.", "Khép bả vai, chân đạp sàn."], steps: ["Đẩy tạ lên trên ngực.", "Hạ chậm 2–3 giây xuống ngang ngực, khuỷu ~45°.", "Đẩy lên, hai tạ chụm nhẹ ở trên."], breath: "Hít vào khi hạ, thở ra khi đẩy.", feel: "Ngực căng ở dưới, siết ở trên.", err: [["Hạ quá sâu đau vai", "Dừng khi khuỷu ngang thân."], ["Hai tay lệch nhau", "Đi đều 2 bên, tạ nhẹ hơn."]], easy: "Tạ nhẹ, ghế dốc lên nhẹ.", hard: "Tạ nặng hơn, hạ 4 giây.", stop: "Đau trước vai." },
    "Hít đất (Push-up)": { goal: "Ngực, vai, tay sau và bụng — tập ở đâu cũng được.", setup: ["Tay rộng hơn vai một chút, ngay dưới vai.", "Người thẳng từ đầu tới gót như tấm ván: siết mông, gồng bụng."], steps: ["Hạ ngực xuống gần sàn, khuỷu chếch ~45° về sau.", "Đẩy sàn ra xa, giữ người thẳng.", "Lên tới khi tay thẳng, đẩy thêm chút cho bả vai tách nhẹ."], breath: "Hít vào khi hạ, thở ra khi đẩy.", feel: "Ngực, tay sau; bụng giữ người thẳng.", err: [["Võng hông", "Siết mông + bụng; khó thì chống tay lên ghế."], ["Chổng mông", "Hạ hông thành 1 đường thẳng."], ["Chỉ cúi đầu xuống", "Ngực chạm trước, cổ theo lưng."]], easy: "Chống tay lên bàn/ghế, hoặc quỳ gối.", hard: "Chân gác cao, hạ 3 giây, mặc áo tạ.", stop: "Đau cổ tay → nắm tay cầm/tạ đơn để cổ tay thẳng." },
    "Seated Cable Row": { goal: "Lưng giữa, bả vai — chống gù, vai tròn.", setup: ["Ngồi, chân đạp tấm chắn, gối hơi chùng.", "Lưng thẳng, ngực mở, tay duỗi cầm tay kéo."], steps: ["Kéo khuỷu ra sau sát thân, tay cầm về bụng.", "Khép hai bả vai lại 1 giây.", "Duỗi tay ra chậm, để bả vai trượt ra trước nhẹ."], breath: "Thở ra khi kéo, hít vào khi duỗi.", feel: "Giữa hai bả vai, lưng xô.", err: [["Ngả người ra sau lấy đà", "Thân đứng yên, giảm tạ."], ["Nhún vai lên tai", "Vai hạ xuống, kéo bằng khuỷu."]], easy: "Giảm tạ.", hard: "Tăng tạ, giữ 2 giây ở cuối.", stop: "Đau lưng dưới → ngồi thẳng hơn, giảm tạ." },
    "Chest-supported DB Row": { goal: "Kéo lưng mà lưng dưới được nghỉ — ngực tì ghế.", setup: ["Ghế dốc 30–45°, nằm sấp ngực tì ghế.", "Hai tay thả thẳng cầm tạ."], steps: ["Kéo khuỷu ra sau về phía hông.", "Khép bả vai ở trên 1 giây.", "Hạ chậm, duỗi hẳn tay."], breath: "Thở ra khi kéo, hít vào khi hạ.", feel: "Lưng giữa, sau vai.", err: [["Nhấc ngực khỏi ghế", "Ngực dính ghế suốt bài."], ["Kéo bằng cổ tay/bắp tay", "Nghĩ 'khuỷu đi ra sau'."]], easy: "Tạ nhẹ hơn.", hard: "Tạ nặng hơn, giữ đỉnh 2 giây.", stop: "Đau vai." },
    "Kéo dây kháng lực (Band Row)": { goal: "Bài kéo lưng tại nhà, chống gù.", setup: ["Neo dây ngang ngực (khung cửa, cột).", "Lùi ra tới khi dây căng, đứng chùng gối, gồng bụng."], steps: ["Kéo khuỷu ra sau sát thân.", "Khép bả vai giữ 1 giây.", "Thả chậm về."], breath: "Thở ra khi kéo.", feel: "Giữa hai bả vai.", err: [["Nhún vai", "Vai xa tai."], ["Ngả người", "Thân đứng yên."]], easy: "Đứng gần neo hơn (dây chùng).", hard: "Dây cứng hơn / lùi xa hơn.", stop: "Đau vai." },
    "Dumbbell Shoulder Press": { goal: "Vai khoẻ, tròn đầy; đẩy qua đầu ổn định.", setup: ["Đứng hoặc ngồi ghế có tựa, tạ ngang vai, lòng bàn tay hướng trước hoặc hướng vào nhau.", "Gồng bụng, siết mông."], steps: ["Đẩy tạ thẳng lên trên, hơi chụm ở đỉnh.", "Đầu 'chui' nhẹ ra trước khi tạ qua mặt.", "Hạ chậm về ngang vai."], breath: "Thở ra khi đẩy.", feel: "Vai, tay sau.", err: [["Ưỡn lưng để đẩy", "Siết mông + bụng, giảm tạ, có thể ngồi tựa."], ["Đẩy tạ ra trước mặt", "Tạ đi thẳng trên vai."]], easy: "Landmine Press.", hard: "Tạ nặng hơn, đứng 1 chân.", stop: "Đau nhói trong vai khi tay lên cao." },
    "Landmine Press (1 tay)": { goal: "Đẩy chéo lên — thân thiện với vai đau/vai cứng.", setup: ["Một đầu đòn cắm góc tường/khe, đầu kia cầm ngang vai.", "Đứng so le chân, gồng bụng."], steps: ["Đẩy đòn lên và ra trước tới khi tay thẳng.", "Đẩy thêm cho bả vai trượt ra trước.", "Hạ chậm về vai."], breath: "Thở ra khi đẩy.", feel: "Vai trước, ngực trên, cơ quanh bả vai.", err: [["Xoay thân theo tạ", "Hông và vai hướng thẳng trước."], ["Ưỡn lưng", "Siết bụng."]], easy: "Đòn không lắp tạ.", hard: "Thêm tạ.", stop: "Đau vai." },
    "Pike Push-up": { goal: "Đẩy qua đầu bằng trọng lượng cơ thể — tập vai tại nhà.", setup: ["Tư thế hít đất rồi đi chân lại gần, hông cao thành chữ V ngược.", "Tay rộng bằng vai."], steps: ["Gập khuỷu, hạ đỉnh đầu xuống phía trước hai tay (tạo tam giác đầu–hai tay).", "Đẩy sàn ra xa trở lại chữ V."], breath: "Hít vào khi hạ, thở ra khi đẩy.", feel: "Vai, tay sau.", err: [["Khuỷu bè ngang", "Khuỷu chếch về sau."], ["Hông tụt thành hít đất", "Giữ hông cao."]], easy: "Biên độ ngắn.", hard: "Chân gác lên ghế.", stop: "Đau cổ/vai, chóng mặt." },
    "Lat Pulldown (tay cầm trung tính)": { goal: "Lưng xô — lưng rộng, eo trông nhỏ hơn; tiền đề kéo xà.", setup: ["Chỉnh đệm đùi giữ chân chặt.", "Nắm tay cầm (lòng bàn tay hướng vào nhau), ngồi ngả nhẹ ra sau 10–15°."], steps: ["Kéo bả vai xuống trước.", "Kéo khuỷu xuống 'túi quần', tay cầm về ngực trên.", "Thả lên chậm tới khi tay duỗi hẳn."], breath: "Thở ra khi kéo.", feel: "Hai bên lưng dưới nách.", err: [["Ngả người nhiều lấy đà", "Giữ góc ngả cố định."], ["Kéo bằng tay, nhún vai", "Bắt đầu bằng hạ bả vai."]], easy: "Giảm tạ.", hard: "Tăng tạ, thả lên 3 giây.", stop: "Đau vai." },
    "Pull-up có hỗ trợ": { goal: "Kéo xà — bài lưng mạnh nhất bằng trọng lượng cơ thể.", setup: ["Dùng máy hỗ trợ hoặc dây kháng lực quàng gối/chân.", "Nắm xà rộng bằng vai, treo thẳng tay."], steps: ["Kéo bả vai xuống (người nhích lên chút).", "Kéo khuỷu xuống sườn, ngực hướng về xà.", "Cằm qua xà, hạ chậm 2–3 giây."], breath: "Thở ra khi kéo.", feel: "Lưng xô, tay trước.", err: [["Đu người lấy đà", "Gồng bụng, chân hơi trước."], ["Chỉ lên nửa", "Kéo hết, hạ hết."]], easy: "Hỗ trợ nhiều hơn; chỉ hạ chậm (nhảy lên rồi hạ 5 giây).", hard: "Giảm hỗ trợ.", stop: "Đau khuỷu, vai." },
    "Band Pulldown (dây kháng lực)": { goal: "Kéo xô tại nhà.", setup: ["Neo dây trên cao (khung cửa).", "Quỳ hoặc đứng, tay duỗi cầm dây."], steps: ["Hạ bả vai, kéo khuỷu xuống sườn.", "Tay về ngang ngực, giữ 1 giây.", "Thả chậm lên."], breath: "Thở ra khi kéo.", feel: "Hai bên lưng.", err: [["Gập người xuống", "Thân thẳng."]], easy: "Dây nhẹ.", hard: "Dây cứng hơn.", stop: "Đau vai." },
    "Bulgarian Split Squat": { goal: "Đùi + mông từng chân, sửa lệch hai bên, rất tốt cho Pickleball.", setup: ["Mu bàn chân sau gác ghế cao ngang gối.", "Chân trước cách ghế khoảng 1 bước dài."], steps: ["Thân hơi đổ trước, hạ thẳng xuống, gối sau đi về sàn.", "Xuống tới khi đùi trước gần ngang sàn.", "Đạp cả bàn chân trước để đứng lên."], breath: "Hít vào khi xuống, thở ra khi lên.", feel: "Đùi trước + mông chân trước; đùi trước chân sau căng.", err: [["Gối trước đổ vào trong", "Gối theo ngón chân 2–3."], ["Chân trước quá gần, gót nhấc", "Bước xa hơn."], ["Mất thăng bằng", "Vịn tường/cột 1 tay."]], easy: "Reverse Lunge, hoặc vịn tay.", hard: "Cầm tạ đơn 2 tay.", stop: "Đau gối trước." },
    "Step-up (bước lên bục thấp)": { goal: "Đùi, mông từng chân — giống leo cầu thang, dễ áp dụng đời sống.", setup: ["Bục/bậc cao 20–40 cm, vững chắc.", "Đặt cả bàn chân lên bục."], steps: ["Dồn trọng lượng lên chân trên bục.", "Đạp gót đứng thẳng lên — chân dưới không bật đẩy.", "Bước xuống chậm, có kiểm soát."], breath: "Thở ra khi bước lên.", feel: "Mông và đùi chân trên bục.", err: [["Bật chân dưới lấy đà", "Nhấc mũi chân dưới lên để chỉ chân trên làm."], ["Gối đổ vào", "Gối theo mũi chân."]], easy: "Bục thấp hơn.", hard: "Bục cao hơn, cầm tạ.", stop: "Đau gối." },
    "Reverse Lunge (lùi chân)": { goal: "Đùi + mông từng chân, ít áp lực gối hơn lunge bước tới.", setup: ["Đứng thẳng, chân rộng bằng hông, tay chống hông hoặc cầm tạ."], steps: ["Lùi một chân ra sau một bước dài.", "Hạ gối sau gần chạm sàn, gối trước ở trên cổ chân.", "Đạp chân trước để về vị trí đứng."], breath: "Hít vào khi hạ, thở ra khi lên.", feel: "Mông, đùi chân trước.", err: [["Bước hẹp như trên dây", "Hai chân cách nhau bằng hông."], ["Thân đổ nhiều", "Ngực mở, hơi đổ nhẹ là được."]], easy: "Vịn ghế.", hard: "Cầm tạ đơn.", stop: "Đau gối." },
    "Dead Bug": { goal: "Bụng sâu giữ lưng ổn định — nền móng chống đau lưng.", setup: ["Nằm ngửa, tay duỗi thẳng lên trần.", "Hông và gối gập 90° (cẳng chân song song sàn)."], steps: ["Ép lưng dưới xuống sàn (không còn khe hở).", "Từ từ duỗi tay một bên ra sau đầu + chân đối diện ra trước.", "Dừng khi lưng sắp nhấc, đưa về, đổi bên."], breath: "Thở ra dài khi duỗi tay–chân.", feel: "Bụng dưới gồng; KHÔNG thấy lưng dưới.", err: [["Lưng dưới cong lên", "Duỗi ít hơn, đặt chân cao hơn."], ["Làm nhanh", "Mỗi bên 3–4 giây."]], easy: "Chỉ duỗi chân.", hard: "Cầm tạ nhẹ ở tay.", stop: "Đau lưng." },
    "Plank nghiêng (Side Plank)": { goal: "Bụng bên, mông nhỏ — giữ hông ổn định khi đổi hướng.", setup: ["Nằm nghiêng, khuỷu ngay dưới vai.", "Chân duỗi chồng lên nhau (khó) hoặc co gối (dễ)."], steps: ["Nâng hông lên tới khi đầu–hông–chân thẳng hàng.", "Giữ, thở đều.", "Đổi bên."], breath: "Thở đều, không nín.", feel: "Hông và eo bên dưới.", err: [["Hông rơi", "Đẩy hông lên trần, giữ ngắn hơn."], ["Người đổ ra trước/sau", "Như kẹp giữa 2 tấm kính."]], easy: "Co gối, chống gối.", hard: "Nâng chân trên.", stop: "Đau vai bên chống." },
    "Pallof Press (chống xoay)": { goal: "Bụng chống xoay — rất quan trọng cho cú đánh Pickleball và bảo vệ lưng.", setup: ["Neo dây ngang ngực bên cạnh người.", "Đứng nghiêng với neo, hai tay cầm dây ở giữa ngực, chân rộng bằng vai."], steps: ["Đẩy hai tay thẳng ra trước ngực.", "Giữ 2 giây, không để dây kéo người xoay.", "Thu tay về ngực. Đổi bên."], breath: "Thở ra khi đẩy.", feel: "Bụng bên, bụng sâu.", err: [["Người xoay theo dây", "Lùi gần neo, dây nhẹ hơn."], ["Nhún vai", "Vai hạ."]], easy: "Dây nhẹ, quỳ 2 gối.", hard: "Giữ lâu hơn, đứng gần nhau hai chân.", stop: "Đau lưng." },
    "Bird-dog": { goal: "Giữ lưng ổn định khi tay chân cử động — tốt cho đau lưng.", setup: ["Quỳ 4 điểm: tay dưới vai, gối dưới hông.", "Lưng phẳng như mặt bàn."], steps: ["Duỗi một tay ra trước + chân đối diện ra sau.", "Giữ 2 giây, hông không lệch, lưng không võng.", "Thu về, đổi bên."], breath: "Thở ra khi duỗi.", feel: "Mông, lưng dưới nhẹ, bụng.", err: [["Hông xoay lệch", "Tưởng tượng có ly nước trên lưng."], ["Nhấc chân quá cao làm võng lưng", "Chỉ cao ngang hông."]], easy: "Chỉ duỗi chân.", hard: "Kéo khuỷu chạm gối giữa mỗi lần.", stop: "Đau cổ tay → chống nắm tay." },
    "Farmer Carry (xách tạ đi bộ)": { goal: "Sức nắm, vai, bụng, dáng đứng — 'bài tập đời sống'.", setup: ["Hai tay xách 2 tạ nặng bên hông.", "Đứng thẳng, vai hạ, ngực mở."], steps: ["Đi bộ bước ngắn, đều 30–40 m.", "Không để tạ đánh vào đùi, không nghiêng.", "Đặt tạ xuống bằng cách gập gối, lưng thẳng."], breath: "Thở đều.", feel: "Cẳng tay, vai, bụng.", err: [["Nhún vai/gù", "Vai xuống, ngực mở."], ["Bước dài lắc lư", "Bước ngắn."]], easy: "Tạ nhẹ, quãng ngắn.", hard: "Tạ nặng, đi xa hơn.", stop: "Đau lưng." },
    "Suitcase Carry (xách 1 bên)": { goal: "Bụng bên chống nghiêng — giữ thân thẳng như cầm vali.", setup: ["Một tay xách 1 tạ, tay kia tự do.", "Đứng thẳng."], steps: ["Đi 20–30 m, người không nghiêng về bên tạ.", "Đổi tay, đi lại."], breath: "Thở đều.", feel: "Eo bên KHÔNG cầm tạ.", err: [["Nghiêng về phía tạ", "Tạ nhẹ hơn, nghĩ 'đỉnh đầu kéo lên trần'."]], easy: "Tạ nhẹ.", hard: "Tạ nặng.", stop: "Đau lưng." },
    "Nhón gót lệch tâm (Calf Raise)": { goal: "Bắp chân và gân gót (Achilles) khoẻ — phòng chấn thương khi chạy, nhảy, Pickleball.", setup: ["Đứng mũi chân trên mép bậc, gót ra ngoài.", "Vịn tường giữ thăng bằng."], steps: ["Nhón lên cao nhất bằng 2 chân (1 giây).", "Hạ thật chậm 3 giây cho gót xuống thấp hơn bậc.", "Khi khoẻ: lên 2 chân, hạ 1 chân."], breath: "Thở đều.", feel: "Bắp chân căng khi hạ.", err: [["Nảy nhanh", "Hạ 3 giây, đếm thành tiếng."], ["Đổ cổ chân ra ngoài", "Dồn lực ngón cái."]], easy: "Đứng trên sàn phẳng.", hard: "1 chân, cầm tạ.", stop: "Đau nhói gân gót." },
    "Face Pull": { goal: "Sau vai và cơ xoay ngoài — sửa vai tròn, vai khoẻ để đánh/đẩy.", setup: ["Dây/rope neo cao ngang mắt.", "Cầm 2 đầu, lòng bàn tay úp, lùi cho dây căng."], steps: ["Kéo dây về mặt, khuỷu cao ngang vai.", "Cuối động tác tách 2 tay ra hai bên tai, như khoe bắp tay.", "Giữ 1 giây, thả chậm."], breath: "Thở ra khi kéo.", feel: "Sau vai, giữa bả vai.", err: [["Khuỷu thấp thành kéo cáp ngực", "Khuỷu ngang vai."], ["Ngả người", "Thân đứng yên, nhẹ tạ."]], easy: "Dây nhẹ.", hard: "Giữ 2 giây cuối.", stop: "Đau vai." },
    "Xoay ngoài vai với dây (External Rotation)": { goal: "Cơ chóp xoay — 'dây an toàn' của khớp vai khi đánh bóng.", setup: ["Neo dây ngang khuỷu, đứng nghiêng.", "Khuỷu kẹp sát sườn (kẹp khăn cuộn), gập 90°."], steps: ["Xoay cẳng tay ra ngoài, khuỷu không rời sườn.", "Giữ 1 giây, về chậm."], breath: "Thở đều.", feel: "Sau vai, sâu bên trong.", err: [["Khuỷu rời thân", "Kẹp khăn dưới nách."], ["Dây quá nặng", "Bài này luôn nhẹ, 15–20 lần."]], easy: "Không dây.", hard: "Dây cứng hơn.", stop: "Đau nhói vai." }
  };

  /* ---------- ảnh người thật (AI vẽ, 2 khung đầu/cuối động tác) → img/hinh-the/ex/<id>-a|b.webp ---------- */
  const PHOTO = {
    "Back Squat (gánh tạ đòn)": "back_squat",
    "Goblet Squat (ôm tạ đơn)": "goblet",
    "Box Squat (ngồi chạm ghế)": "box_squat",
    "Leg Press (biên độ không đau)": "leg_press",
    "Romanian Deadlift (RDL)": "rdl",
    "Trap-bar Deadlift": "trapbar",
    "Hip Thrust (đẩy hông)": "hip_thrust",
    "Glute Bridge (cầu mông)": "glute_bridge",
    "Bench Press (đẩy ngực tạ đòn)": "bench",
    "Dumbbell Bench Press": "db_bench",
    "Hít đất (Push-up)": "pushup",
    "Seated Cable Row": "cable_row",
    "Chest-supported DB Row": "cs_row",
    "Kéo dây kháng lực (Band Row)": "band_row",
    "Dumbbell Shoulder Press": "db_ohp",
    "Landmine Press (1 tay)": "landmine",
    "Pike Push-up": "pike",
    "Lat Pulldown (tay cầm trung tính)": "lat_pd",
    "Pull-up có hỗ trợ": "pullup",
    "Band Pulldown (dây kháng lực)": "band_pd",
    "Bulgarian Split Squat": "bulgarian",
    "Step-up (bước lên bục thấp)": "stepup",
    "Reverse Lunge (lùi chân)": "rev_lunge",
    "Dead Bug": "deadbug",
    "Plank nghiêng (Side Plank)": "side_plank",
    "Pallof Press (chống xoay)": "pallof",
    "Bird-dog": "birddog",
    "Farmer Carry (xách tạ đi bộ)": "farmer",
    "Suitcase Carry (xách 1 bên)": "suitcase",
    "Nhón gót lệch tâm (Calf Raise)": "calf",
    "Face Pull": "facepull",
    "Xoay ngoài vai với dây (External Rotation)": "ext_rot"
  };
  const IMG = (id, k) => `/img/hinh-the/ex/${id}-${k}.webp?v=1`;
  function photo(name) {
    const id = PHOTO[name]; if (!id) return figure(name);
    return `<div class="techph" role="img" aria-label="Ảnh động bài ${name.replace(/"/g, "")}: tư thế đầu và cuối"><img src="${IMG(id, "a")}" alt="" decoding="async"><img class="b" src="${IMG(id, "b")}" alt="" decoding="async"><span class="tag a">Bắt đầu</span><span class="tag b">Kết thúc</span></div>`;
  }
  const thumb = (name) => (PHOTO[name] ? `<img class="techthumb" src="${IMG(PHOTO[name], "b")}" alt="" loading="lazy" decoding="async">` : "");
  /* ảnh bài sửa tư thế: khoá = id trong HT_DATA.PT.FIX (có bài dùng lại ảnh bài tạ) */
  const FIXPH = { chin_tuck: "chin_tuck", dead_bug: "deadbug", glute_bridge: "glute_bridge", side_plank: "side_plank", rdl: "rdl", face_pull: "facepull", calf: "calf_wall" };
  "neck_stretch wall_angel doorway_stretch band_pull thoracic_ext ppt hip_flexor knee_chest cat_cow hamstring march wall_stand tke seated_ext".split(" ").forEach((k) => (FIXPH[k] = k));
  function fixId(f) {
    if (f.id) return f.id;
    const FIX = (window.HT_DATA && window.HT_DATA.PT && window.HT_DATA.PT.FIX) || {}, n = String(f.name || "").toLowerCase();
    return Object.keys(FIX).find((k) => FIX[k].name.toLowerCase() === n) || "";
  }
  function fixPhoto(f) {
    const id = FIXPH[fixId(f)]; if (!id) return "";
    return `<div class="techph fixph" role="img" aria-label="Ảnh bài ${String(f.name || "").replace(/"/g, "")}: tư thế đầu và cuối"><img src="${IMG(id, "a")}" alt="" loading="lazy" decoding="async"><img class="b" src="${IMG(id, "b")}" alt="" loading="lazy" decoding="async"><span class="tag a">Bắt đầu</span><span class="tag b">Kết thúc</span></div>`;
  }

  /* ---------- hoạt hoạ ---------- */
  const live = new Set();
  let raf = 0;
  function tick(now) {
    live.forEach((o) => {
      if (!o.svg.isConnected) { live.delete(o); return; }
      const P = o.P, per = o.per;
      const u = ((now - o.t0) % per) / per; // 0..1: A→B (40%) giữ (10%) B→A (40%) giữ (10%)
      let t = u < 0.4 ? u / 0.4 : u < 0.5 ? 1 : u < 0.9 ? 1 - (u - 0.5) / 0.4 : 0;
      o.g.innerHTML = draw(fk(lerp(P.A, P.B, ease(t)), P.root, P.at), P);
    });
    raf = live.size ? requestAnimationFrame(tick) : 0;
  }
  function figure(name) {
    const P = POSE[name]; if (!P) return "";
    const F = fk(P.A, P.root, P.at), FB = fk(P.B, P.root, P.at);
    // khung hình vừa người + đạo cụ (bài nằm thì khung thấp, không chừa trống)
    let top = Math.min(...[F, FB].flatMap((X) => Object.values(X).map((j) => j[1]))) - 12;
    (P.props || []).forEach((p) => { if (p.k === "rect") top = Math.min(top, p.y - 4); if (p.k === "band" || p.k === "rod") top = Math.min(top, p.to[1] - 4); if (p.k === "line") top = Math.min(top, p.p[1] - 4, p.p[3] - 4); if (p.k === "plate") top -= 4; });
    top = Math.max(-30, Math.min(top, GROUND - 70));
    return `<svg class="techfig" data-fig="${encodeURIComponent(name)}" viewBox="0 ${top.toFixed(0)} 240 ${(GROUND + 6 - top).toFixed(0)}" role="img" aria-label="Hình động bài ${name.replace(/"/g, "")}"><style>${SVGCSS}</style><g>${draw(F, P)}</g></svg>`;
  }
  function start(root) {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    (root || document).querySelectorAll("svg.techfig[data-fig]").forEach((svg) => {
      const P = POSE[decodeURIComponent(svg.dataset.fig)]; if (!P) return;
      if (reduce) { svg.querySelector("g").innerHTML = draw(fk(P.B, P.root, P.at), P); return; }
      live.add({ svg, g: svg.querySelector("g"), P, t0: performance.now(), per: P.per || 3600 });
    });
    if (live.size && !raf) raf = requestAnimationFrame(tick);
  }

  window.PD_TECH = { figure, photo, thumb, fixPhoto, start, POSE, PHOTO, T, has: (n) => !!T[n] };
})();
