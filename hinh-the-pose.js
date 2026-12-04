/* Thay đổi hình thể — chấm tư thế bằng MediaPipe Pose (chạy ngay trên máy, ảnh không gửi đi đâu)
   Đứng: tai – vai – hông – gối – mắt cá chân trên 1 đường dọi (Kendall).
   Ngồi: tai – vai – hông trên 1 đường thẳng đứng.                                          */
const VER = "1.3.0";
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task";

const SEG_MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";

let landmarkerP = null, segP = null, visionP = null;
const vision = () => (visionP ||= import(`${CDN}/vision_bundle.mjs`).then(async (v) => ({ v, files: await v.FilesetResolver.forVisionTasks(`${CDN}/wasm`) })));
// Tách hình người (đường viền lưng/mông/bụng) — chạy CPU vì đọc mask từ GPU hỏng trên nhiều máy
function getSegmenter() {
  if (!segP) {
    segP = vision().then(({ v, files }) => v.ImageSegmenter.createFromOptions(files, {
      baseOptions: { modelAssetPath: SEG_MODEL, delegate: "CPU" }, runningMode: "IMAGE", outputCategoryMask: true, outputConfidenceMasks: false
    }));
    segP.catch(() => { segP = null; });
  }
  return segP;
}
function getLandmarker() {
  if (!landmarkerP) {
    landmarkerP = (async () => {
      const { v, files } = await vision();
      const make = (delegate) => v.PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: "IMAGE",
        numPoses: 1,
        minPoseDetectionConfidence: 0.3,
        minPosePresenceConfidence: 0.3,
        minTrackingConfidence: 0.3
      });
      try { return await make("GPU"); } catch (_) { return await make("CPU"); }
    })();
    landmarkerP.catch(() => { landmarkerP = null; });
  }
  return landmarkerP;
}

export function preload() { getLandmarker().catch(() => {}); }

/* Đường viền lưng từ mask người (ảnh nghiêng). Trả về các tỉ lệ theo chiều dài thân (vai→hông):
   lumbar = mông nhô sau so với chỗ lõm thắt lưng · glute = mông so với lưng trên · upper = lưng trên gồ so với gáy
   Kiểm trên 5 kiểu đứng Kendall: chuẩn lumbar≈0,11 · ưỡn 0,24 | gù upper 0,26 vs ≤0,17 | sway-back lưng trên sau mông 0,12 */
async function backContour(img, pt, fwd, W, H) {
  const seg = await getSegmenter();
  let mask = null, mw = 0, mh = 0;
  seg.segment(img, (r) => { const m = r.categoryMask; mw = m.width; mh = m.height; mask = m.getAsUint8Array().slice(); });
  if (!mask || !mw) return null;
  const sx = mw / W, sy = mh / H;
  const sh = { x: pt.shoulder.x * sx, y: pt.shoulder.y * sy }, hp = { x: pt.hip.x * sx, y: pt.hip.y * sy }, kn = { x: pt.knee.x * sx, y: pt.knee.y * sy };
  const T = hp.y - sh.y;
  if (T < 40) return null;
  const cx = (y) => y < hp.y ? sh.x + (hp.x - sh.x) * (y - sh.y) / T : hp.x + (kn.x - hp.x) * (y - hp.y) / ((kn.y - hp.y) || 1);
  const run = (y) => {
    y = Math.round(y); const c = Math.round(cx(y)); if (y < 0 || y >= mh || c < 0 || c >= mw) return null;
    const row = y * mw; if (!mask[row + c]) return null;
    let a = c, b = c; while (a > 0 && mask[row + a - 1]) a--; while (b < mw - 1 && mask[row + b + 1]) b++;
    return { a, b };
  };
  const back = (y) => { const e = run(y); return e ? (hp.x - (fwd > 0 ? e.a : e.b)) * fwd / T : NaN; };
  // Kiểm chất lượng mask: đủ hàng liền, bề rộng hợp lý, không nhảy cóc
  let good = 0, tot = 0, prev = null, jumps = 0;
  for (let y = sh.y - 0.2 * T; y <= kn.y; y += T / 60) {
    tot++; const e = run(y); if (!e) { prev = null; continue; }
    const w = (e.b - e.a) / T; if (w < 0.15 || w > 1.4) { prev = null; continue; }
    good++; const v = back(y); if (prev !== null && Math.abs(v - prev) > 0.09) jumps++; prev = v;
  }
  if (good / tot < 0.9 || jumps > 2) return null;
  const arg = (y0, y1, better) => { let best = null; for (let y = Math.round(y0); y <= y1; y++) { const v = back(y); if (!isNaN(v) && (!best || better(v, best.v))) best = { y, v }; } return best; };
  const U = arg(sh.y, sh.y + 0.5 * T, (a, b) => a > b);
  const G = arg(hp.y - 0.15 * T, hp.y + 0.5 * T, (a, b) => a > b);
  if (!U || !G || G.y <= U.y) return null;
  // Mông phải là đỉnh thật gần ngang hông (mẫu chuẩn: −0,02…+0,06 thân). Đỉnh dính mép vùng tìm = quần áo rộng/váy xoè → bỏ đo
  const gpos = (G.y - hp.y) / T;
  if (gpos < -0.12 || gpos > 0.3) return null;
  const Lw = arg(U.y, G.y, (a, b) => a < b);
  const Nv = back(sh.y - 0.18 * T);
  if (!Lw || isNaN(Nv)) return null;
  const line = [];
  for (let y = sh.y - 0.18 * T; y <= hp.y + 0.6 * T; y += T / 40) { const e = run(y); if (e) line.push({ x: (fwd > 0 ? e.a : e.b) / mw, y: y / mh }); }
  const P = (o) => { const e = run(o.y); return e ? { x: (fwd > 0 ? e.a : e.b) / mw, y: o.y / mh } : null; };
  return { lumbar: G.v - Lw.v, glute: G.v - U.v, upper: U.v - Nv, line, marks: { U: P(U), L: P(Lw), G: P(G) } };
}

const IDX = { nose: 0, ear: [7, 8], shoulder: [11, 12], hip: [23, 24], knee: [25, 26], ankle: [27, 28] };

function band(v, ok, mild) {
  const a = Math.abs(v);
  return a <= ok ? "ok" : a <= mild ? "mild" : "bad";
}
const r1 = (v) => Math.round(v * 10) / 10;

export async function analyze(img, mode /* stand | sit */) {
  const lm = await getLandmarker();
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
  let res = lm.detect(img);
  let L = res && res.landmarks && res.landmarks[0];
  if (!L) {
    // thử lại: đệm ảnh thành hình vuông (bộ dò người làm việc tốt hơn với khung vuông)
    const S = Math.max(W, H), cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const cx = cv.getContext("2d"); cx.fillStyle = "#808080"; cx.fillRect(0, 0, S, S);
    const ox = (S - W) / 2, oy = (S - H) / 2; cx.drawImage(img, ox, oy, W, H);
    res = lm.detect(cv);
    const L2 = res && res.landmarks && res.landmarks[0];
    if (L2) L = L2.map((p) => ({ ...p, x: (p.x * S - ox) / W, y: (p.y * S - oy) / H }));
  }
  if (!L) return { ok: false, error: "Không thấy người trong ảnh. Chụp rõ toàn thân, nền gọn, đủ sáng." };
  // Đi bộ / chạy / bê vật: máy chỉ dò khung xương để vẽ, phần đánh giá do PT-AI làm
  if (mode === "ai") return { ok: true, mode, score: null, pass: null, metrics: [], issues: [], low: [], notSide: false, points: [], base: null, W, H, contour: null, skeleton: L.map((q) => ({ x: q.x, y: q.y, v: q.visibility ?? 1 })) };

  const P = (i) => ({ x: L[i].x * W, y: L[i].y * H, v: L[i].visibility ?? 1 });
  const keys = mode === "sit" ? ["ear", "shoulder", "hip"] : ["ear", "shoulder", "hip", "knee", "ankle"];
  // Chọn bên người gần máy (độ thấy rõ cao hơn)
  const vis = (s) => keys.reduce((a, k) => a + P(IDX[k][s]).v, 0);
  const side = vis(0) >= vis(1) ? 0 : 1;
  // Điểm = trung bình 2 bên theo độ rõ (ảnh hơi xéo vẫn ra đúng giữa khớp, không bắt nhầm vai phía sau)
  const pt = {};
  keys.forEach((k) => {
    const a = P(IDX[k][0]), b = P(IDX[k][1]);
    const wa = Math.max(0.05, a.v), wb = Math.max(0.05, b.v);
    pt[k] = { x: (a.x * wa + b.x * wb) / (wa + wb), y: (a.y * wa + b.y * wb) / (wa + wb), v: Math.max(a.v, b.v) };
  });
  const low = keys.filter((k) => pt[k].v < 0.45);

  // Có phải ảnh nghiêng không: 2 vai gần trùng nhau theo chiều ngang
  const sh0 = P(11), sh1 = P(12), hp0 = P(23), hp1 = P(24);
  const torso = Math.hypot((sh0.x + sh1.x) / 2 - (hp0.x + hp1.x) / 2, (sh0.y + sh1.y) / 2 - (hp0.y + hp1.y) / 2) || 1;
  const shoulderSpread = Math.abs(sh0.x - sh1.x) / torso;
  const notSide = shoulderSpread > 0.42;
  const NAMES = { ear: "tai", shoulder: "vai", hip: "hông", knee: "đầu gối", ankle: "mắt cá chân" };
  const miss = keys.filter((k) => pt[k].v < 0.3 || pt[k].y > H * 1.01 || pt[k].y < 0 || pt[k].x < 0 || pt[k].x > W);
  if (miss.length) return { ok: false, error: `Chưa thấy rõ ${miss.map((k) => NAMES[k]).join(", ")}. Lùi máy xa hơn để thấy trọn người${mode === "sit" ? " từ đầu tới hông" : " từ đầu tới bàn chân"}, vén tóc để lộ tai, đủ sáng.` };
  if (shoulderSpread > 0.6) return { ok: false, error: "Ảnh đang chụp chính diện. Hãy xoay người NGHIÊNG 90° so với máy (vai hướng vào máy) rồi chụp lại." };

  // Hướng mặt: mũi ở phía trước tai
  const nose = P(IDX.nose);
  const fwd = nose.x >= pt.ear.x ? 1 : -1;

  const base = mode === "sit" ? pt.hip : pt.ankle;
  const span = Math.max(1, base.y - pt.ear.y);
  const dev = {};
  keys.forEach((k) => (dev[k] = ((pt[k].x - base.x) * fwd / span) * 100));
  const ang = (a, b) => (Math.atan2((a.x - b.x) * fwd, b.y - a.y) * 180) / Math.PI; // a so với b, + = về trước

  const metrics = [];
  const issues = [];
  let ct = null;
  const NAME = { ear: "Tai", shoulder: "Vai", hip: "Hông", knee: "Đầu gối", ankle: "Mắt cá chân" };

  if (mode === "stand") {
    const T = { ear: [3.5, 6.5], shoulder: [3.5, 6], hip: [3, 5.5], knee: [3, 5] };
    ["ear", "shoulder", "hip", "knee"].forEach((k) => {
      const d = k === "knee" ? dev[k] - 1 : dev[k]; // gối chuẩn hơi trước đường dọi
      metrics.push({ key: k, label: NAME[k], value: r1(dev[k]), unit: "%", state: band(d, T[k][0], T[k][1]),
        hint: dev[k] > 0 ? "lệch ra trước" : "lệch ra sau" });
    });
    metrics.push({ key: "ankle", label: NAME.ankle, value: 0, unit: "%", state: "ok", hint: "điểm gốc đường dọi" });
    const head = ang(pt.ear, pt.shoulder);
    metrics.push({ key: "head", label: "Góc đầu–vai", value: r1(head), unit: "°", state: band(head - 4, 10, 18), hint: "so với phương thẳng đứng" });
    const kneeA = 180 - Math.abs(angle3(pt.hip, pt.knee, pt.ankle));
    // gối ở sau đường hông–mắt cá = duỗi quá
    const kneeSide = cross(pt.hip, pt.ankle, pt.knee) * fwd;

    const st = (k) => metrics.find((m) => m.key === k).state;
    if (st("head") !== "ok" || (st("ear") !== "ok" && dev.ear - dev.shoulder > 2.5)) issues.push(issue("forward_head", worst(st("head"), st("ear"))));
    if (st("shoulder") !== "ok" && dev.shoulder > 0) issues.push(issue("round_shoulder", st("shoulder")));
    if (st("hip") !== "ok") issues.push(issue(dev.hip > 0 ? "hip_forward" : "hip_back", st("hip")));
    if (kneeSide < 0 && kneeA > 4) issues.push(issue("knee_hyper", kneeA > 8 ? "bad" : "mild"));
    else if (dev.knee > 5) issues.push(issue("knee_flex", dev.knee > 8 ? "bad" : "mild"));
    // Đường viền lưng: ưỡn thắt lưng / gù lưng trên / sway-back (5 điểm thẳng hàng không thấy được)
    try { ct = await backContour(img, pt, fwd, W, H); } catch (_) { ct = null; }
    if (ct) {
      const lum = ct.lumbar * 100, glu = ct.glute * 100, up = ct.upper * 100, sway = -glu;
      metrics.push({ key: "lumbar", label: "Cong thắt lưng", value: r1(lum), unit: "%", state: glu > 5 ? band(lum, 14, 19) : "ok", hint: "mông nhô sau so với eo lưng" });
      metrics.push({ key: "upper", label: "Lưng trên", value: r1(up), unit: "%", state: band(Math.max(0, up), 19, 23), hint: "độ gồ lưng trên so với gáy" });
      metrics.push({ key: "sway", label: "Lưng trên – mông", value: r1(sway), unit: "%", state: band(Math.max(0, sway), 7, 12), hint: sway > 0 ? "lưng trên lùi sau mông" : "mông sau lưng trên" });
      const st2 = (k) => metrics.find((m) => m.key === k).state;
      const add = (key, sev) => { const o = issues.find((i) => i.key === key); if (o) o.sev = worst(o.sev, sev); else issues.push(issue(key, sev)); };
      if (st2("lumbar") !== "ok") { const i = issues.findIndex((x) => x.key === "hip_back"); if (i >= 0) issues.splice(i, 1); add("lordosis", st2("lumbar")); }
      if (st2("upper") !== "ok") add("round_shoulder", st2("upper"));
      if (st2("sway") !== "ok") add("hip_forward", st2("sway"));
    }
    const whole = (dev.ear + dev.shoulder + dev.hip) / 3;
    if (Math.abs(whole) > 4 && issues.length === 0) issues.push(issue(whole > 0 ? "lean_forward" : "lean_back", Math.abs(whole) > 7 ? "bad" : "mild"));
  } else {
    const head = ang(pt.ear, pt.shoulder), trunk = ang(pt.shoulder, pt.hip);
    metrics.push({ key: "ear", label: NAME.ear, value: r1(dev.ear), unit: "%", state: band(dev.ear, 7, 13), hint: dev.ear > 0 ? "trước hông" : "sau hông" });
    metrics.push({ key: "shoulder", label: NAME.shoulder, value: r1(dev.shoulder), unit: "%", state: band(dev.shoulder, 6, 11), hint: dev.shoulder > 0 ? "trước hông" : "sau hông" });
    metrics.push({ key: "hip", label: NAME.hip, value: 0, unit: "%", state: "ok", hint: "điểm gốc" });
    metrics.push({ key: "head", label: "Góc đầu–vai", value: r1(head), unit: "°", state: band(head - 4, 12, 22), hint: "so với phương thẳng đứng" });
    metrics.push({ key: "trunk", label: "Góc thân", value: r1(trunk), unit: "°", state: band(trunk, 8, 15), hint: trunk > 0 ? "đổ về trước" : "ngả ra sau" });
    const st = (k) => metrics.find((m) => m.key === k).state;
    if (trunk > 8 || (st("shoulder") !== "ok" && dev.shoulder > 0)) issues.push(issue("sit_slouch", worst(st("trunk"), st("shoulder"))));
    else if (trunk < -8 && head > 10) issues.push(issue("sit_lean_back", worst(st("trunk"), st("head"))));
    if (st("head") !== "ok") issues.push(issue("forward_head", st("head")));
  }

  const pen = { ok: 0, mild: 8, bad: 18 };
  const score = Math.max(0, Math.min(100, Math.round(100 - metrics.reduce((a, m) => a + pen[m.state], 0))));
  const pass = metrics.every((m) => m.state === "ok");

  return {
    ok: true, mode, score, pass, notSide, low: low.map((k) => NAME[k]), side: side === 0 ? "trái" : "phải",
    facing: fwd > 0 ? "phải" : "trái", metrics, issues,
    points: keys.map((k) => ({ key: k, label: NAME[k], x: pt[k].x / W, y: pt[k].y / H, state: (metrics.find((m) => m.key === k) || {}).state || "ok" })),
    base: { x: base.x / W }, W, H, contour: ct ? { line: ct.line, marks: ct.marks } : null
  };
}

function issue(key, sev) { return { key, sev }; }
function worst(...s) { return s.includes("bad") ? "bad" : s.includes("mild") ? "mild" : "ok"; }
function angle3(a, b, c) {
  const v1 = Math.atan2(a.y - b.y, a.x - b.x), v2 = Math.atan2(c.y - b.y, c.x - b.x);
  let d = ((v1 - v2) * 180) / Math.PI;
  d = ((d + 540) % 360) - 180;
  return d;
}
function cross(a, b, p) { // p nằm bên nào của đường a→b (chuẩn hoá theo trục x)
  const t = (p.y - a.y) / ((b.y - a.y) || 1);
  const xOnLine = a.x + (b.x - a.x) * t;
  return p.x - xOnLine;
}

/* Vẽ ảnh + đường dọi + 5 điểm lên canvas */
export function draw(canvas, img, r) {
  const maxW = 900;
  const scale = Math.min(1, maxW / r.W);
  canvas.width = Math.round(r.W * scale);
  canvas.height = Math.round(r.H * scale);
  const c = canvas.getContext("2d");
  c.drawImage(img, 0, 0, canvas.width, canvas.height);
  const X = (x) => x * canvas.width, Y = (y) => y * canvas.height;
  const u = canvas.width / 400;
  const COL = { ok: "#30d158", mild: "#ffc934", bad: "#ff453a" };

  if (r.skeleton) { drawSkeleton(c, r.skeleton, X, Y, u); return; }
  // đường dọi chuẩn
  c.save();
  c.setLineDash([8 * u, 6 * u]);
  c.lineWidth = 2.5 * u;
  c.strokeStyle = "rgba(255,255,255,.95)";
  c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 4 * u;
  const top = Math.max(0, Y(r.points[0].y) - 40 * u);
  const bot = Math.min(canvas.height, Y(r.points[r.points.length - 1].y) + 20 * u);
  c.beginPath(); c.moveTo(X(r.base.x), top); c.lineTo(X(r.base.x), bot); c.stroke();
  c.restore();

  // đường viền lưng (từ mask người)
  if (r.contour && r.contour.line.length > 3) {
    c.save(); c.lineWidth = 2.5 * u; c.strokeStyle = "rgba(100,210,255,.95)"; c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 3 * u;
    c.beginPath(); r.contour.line.forEach((p, i) => (i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y)))); c.stroke();
    const mk = r.contour.marks, sm = (k) => (r.metrics.find((m) => m.key === k) || {}).state || "ok";
    [["U", ["upper", "sway"]], ["L", ["lumbar"]], ["G", ["lumbar", "sway"]]].forEach(([k, mk2]) => { const p = mk[k]; if (!p) return; c.beginPath(); c.fillStyle = COL[worst(...mk2.map(sm))]; c.strokeStyle = "#fff"; c.lineWidth = 1.5 * u; c.arc(X(p.x), Y(p.y), 4.5 * u, 0, Math.PI * 2); c.fill(); c.stroke(); });
    c.restore();
  }

  // đường nối các điểm thật
  c.lineWidth = 3 * u; c.strokeStyle = "rgba(255,201,52,.9)";
  c.beginPath();
  r.points.forEach((p, i) => (i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y))));
  c.stroke();

  c.font = `600 ${12 * u}px -apple-system, system-ui, sans-serif`;
  r.points.forEach((p) => {
    c.beginPath(); c.fillStyle = COL[p.state]; c.strokeStyle = "#fff"; c.lineWidth = 2 * u;
    c.arc(X(p.x), Y(p.y), 7 * u, 0, Math.PI * 2); c.fill(); c.stroke();
    const tx = X(p.x) + 12 * u, ty = Y(p.y) + 4 * u;
    const w = c.measureText(p.label).width + 10 * u;
    c.fillStyle = "rgba(0,0,0,.6)";
    roundRect(c, tx - 4 * u, ty - 13 * u, w, 18 * u, 6 * u); c.fill();
    c.fillStyle = "#fff"; c.fillText(p.label, tx + 1 * u, ty);
  });
}
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [7, 11], [8, 12]];
function drawSkeleton(c, L, X, Y, u) {
  c.save(); c.lineCap = "round"; c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 3 * u;
  c.lineWidth = 3 * u; c.strokeStyle = "rgba(255,201,52,.9)";
  BONES.forEach(([a, b]) => { if (L[a].v < 0.3 || L[b].v < 0.3) return; c.beginPath(); c.moveTo(X(L[a].x), Y(L[a].y)); c.lineTo(X(L[b].x), Y(L[b].y)); c.stroke(); });
  c.fillStyle = "#fff";
  [7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach((i) => { if (L[i].v < 0.3) return; c.beginPath(); c.arc(X(L[i].x), Y(L[i].y), 4 * u, 0, Math.PI * 2); c.fill(); });
  c.restore();
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
