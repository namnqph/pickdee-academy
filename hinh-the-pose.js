/* Thay đổi hình thể — chấm tư thế bằng MediaPipe Pose (chạy ngay trên máy, ảnh không gửi đi đâu)
   Đứng: tai – vai – hông – gối – mắt cá chân trên 1 đường dọi (Kendall).
   Ngồi: tai – vai – hông trên 1 đường thẳng đứng.                                          */
const VER = "1.3.0";
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task";

let landmarkerP = null;
function getLandmarker() {
  if (!landmarkerP) {
    landmarkerP = (async () => {
      const vision = await import(`${CDN}/vision_bundle.mjs`);
      const files = await vision.FilesetResolver.forVisionTasks(`${CDN}/wasm`);
      const make = (delegate) => vision.PoseLandmarker.createFromOptions(files, {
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
    base: { x: base.x / W }, W, H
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
function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
