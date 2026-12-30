/* Thay đổi hình thể — PT + chuyên gia dinh dưỡng (pickdee.vn/hinh-the)
   Toàn bộ dữ liệu lưu trên máy người dùng (localStorage). Ảnh tư thế chấm ngay trên máy.
   Ảnh món ăn gửi Edge `body-food-scan` (Gemini) rồi bỏ, không lưu.                              */
(function () {
  "use strict";
  const D = window.HT_DATA;
  const SB_URL = "https://snxztjsluhdibrklougo.supabase.co";
  const SB_KEY = "sb_publishable_DvbmLROzxKtDU_V9ACO4-Q_hUSDjmK0";
  const KEY = "pd_hinhthe_v1";
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =============== Tiện ích =============== */
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n0 = (x) => (x == null || isNaN(x) ? "–" : Math.round(x).toLocaleString("vi-VN"));
  const n1 = (x) => (x == null || isNaN(x) ? "–" : (Math.round(x * 10) / 10).toLocaleString("vi-VN"));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dk = (d = new Date()) => d.toLocaleDateString("sv-SE");
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const fmtDate = (s) => { const d = typeof s === "string" ? new Date(s + "T00:00:00") : s; return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }); };
  const fmtDM = (s) => { const d = typeof s === "string" ? new Date(s + "T00:00:00") : s; return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }); };
  const WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const uid = () => Math.random().toString(36).slice(2, 10);

  const ICON = {
    chev: '<svg class="chev" viewBox="0 0 8 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m1.5 1.5 5 5-5 5"/></svg>',
    x: '<svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m2 2 8 8M10 2l-8 8"/></svg>',
    cam: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.8l1.4-2h6.6l1.4 2h1.8A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="13" r="3.6"/></svg>',
    plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="#ff3b30" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="#c99a00" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5h.01"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="#34c759" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="m8 12.5 2.6 2.6L16 9.5"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="opacity:.5"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>'
  };

  /* =============== Trạng thái =============== */
  const DEF = {
    v: 1, created: dk(),
    profile: { sex: "m", age: "", height: "", weight: "", waist: "", neck: "", hip: "", bf: "", rhr: "", sleep: "7", job: "sit", afMode: "auto", af: 1.375 },
    health: { parq: {}, conds: [], injuries: "", meds: "", allergy: "", diet: "all" },
    goal: { type: "fat_loss", targetW: "", targetWaist: "", deadline: "", why: "", startW: "", startDate: "" },
    train: { sports: ["strength", "cardio", "pickleball"], days: 4, minutes: 60, place: "gym", level: 0, pbLevel: 1, steps: "", week: null, cyc: 1 },
    dayOv: {},
    sync: { device: "", phone: "", token: "", last: 0, pulled: 0 }, dev: {},
    posture: {}, food: {}, water: {}, weights: [], waists: [], photos: [], inbody: [], backup: {}, cloud: {}, log: {}, kcalAdj: 0, adjLog: [], seen: {}, labels: [], sleep: {}
  };
  let S = load();
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!raw) return structuredClone(DEF);
      const s = structuredClone(DEF);
      for (const k of Object.keys(raw)) s[k] = raw[k] && typeof raw[k] === "object" && !Array.isArray(raw[k]) && DEF[k] && !Array.isArray(DEF[k]) ? Object.assign(s[k], raw[k]) : raw[k];
      if (s.posture && s.posture.sit) { if (!s.posture.sit_relax) s.posture.sit_relax = s.posture.sit; delete s.posture.sit; } // thẻ "Ngồi máy tính" cũ → Ngồi thả lỏng
      return s;
    } catch (_) { return structuredClone(DEF); }
  }
  let saveT = 0;
  function saveNow() { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} if (typeof cloudSoon === "function") cloudSoon(); }
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(S)); }
      catch (e) { toast("Bộ nhớ máy đầy — hãy xoá bớt ảnh món ăn cũ"); }
      if (typeof cloudSoon === "function") cloudSoon();
    }, 120);
  }
  /* ===== Thêm vào Màn hình chính (giữ dữ liệu NGAY TRÊN MÁY) =====
     Safari iPhone xoá dữ liệu web nếu 7 ngày không mở trang; app mở từ biểu tượng Màn hình chính thì không bị.
     iPhone: app ngoài MH chính có bộ nhớ RIÊNG, tách Safari → chuyển bằng bộ nhớ tạm (Chép ở Safari → Dán trong app).
     Android: cài app dùng chung dữ liệu với Chrome → chỉ cần bấm Cài. */
  const isStandalone = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const isIPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if (typeof render === "function" && tab === "today") render(); });
  const XFER = "PICKDEE-HT1:";
  const b64e = (t) => { const u = new TextEncoder().encode(t); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const b64d = (b) => new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
  const showInstall = () => !isStandalone() && (isIPhone() || installEvt) && !(S.seen && S.seen.a2hs);
  function installCard() {
    return `<div class="card a2hs"><div style="display:flex;gap:12px;align-items:center"><img src="/img/hinh-the/icon-180.png?v=2" alt="" width="52" height="52" style="border-radius:12px;flex:none"><div><b>Thêm app ra Màn hình chính</b><p class="small mt0" style="margin-top:2px">Mở bằng biểu tượng thì dữ liệu được giữ lâu dài — không lo phải nhập lại.</p></div></div><div class="btns mt12"><button class="btn sec" data-act="a2hsLater">Để sau</button><button class="btn" data-act="a2hs">Thêm ngay</button></div></div>`;
  }
  const SHARE_IC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-3px"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/></svg>';
  async function a2hs() {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => ({})); if (r.outcome === "accepted") { S.seen.a2hs = 1; save(); render(); toast("Đã cài — mở app PickDee PT từ màn hình chính"); } installEvt = null; return; }
    const has = !!calc();
    Sheet.open("Thêm ra Màn hình chính", `<div style="display:flex;justify-content:center"><img src="/img/hinh-the/icon-180.png?v=2" alt="Biểu tượng app" width="84" height="84" style="border-radius:19px;box-shadow:0 6px 20px rgba(0,0,0,.18)"></div>
      <ol class="techl mt12" style="font-size:.95rem">
        ${has ? `<li><b>Chép dữ liệu</b> để mang sang app: <button class="btn small mt8" data-act="xferCopy">Chép dữ liệu</button> <span class="small" id="xMsg"></span></li>` : ""}
        <li>Bấm nút <b>Chia sẻ</b> ${SHARE_IC} ở thanh dưới (hoặc trên) của Safari.</li>
        <li>Kéo xuống, chọn <b>"Thêm vào MH chính"</b> → bấm <b>Thêm</b>.</li>
        <li>Mở app <b>PickDee PT</b> từ biểu tượng mới${has ? ", bấm <b>\"Dán dữ liệu từ Safari\"</b> — xong, không phải nhập lại." : "."}</li>
      </ol><p class="hint mt12">Dữ liệu chỉ nằm trên điện thoại của bạn, không gửi lên máy chủ.</p>`);
  }
  async function xferCopy(btn) {
    const msg = $("#xMsg");
    // gói CẢ ảnh Before–After (IndexedDB) — Safari và app ngoài MH chính là 2 kho riêng, không mang ảnh là mất ảnh
    const txt = () => packAll().then((pk) => XFER + b64e(JSON.stringify(pk)));
    try {
      if (window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ "text/plain": txt().then((t) => new Blob([t], { type: "text/plain" })) })]);
      else await navigator.clipboard.writeText(await txt());
      btn.textContent = "✓ Đã chép"; if (msg) msg.textContent = S.photos.length ? `(gồm ${S.photos.length} ảnh)` : "";
    }
    catch (_) { if (msg) msg.textContent = "Không chép được — dùng Sao lưu ra file ở mục Chỉ số."; }
  }
  async function xferPaste() {
    let t = "";
    try { t = await navigator.clipboard.readText(); } catch (_) { toast("Chưa đọc được — bấm \"Dán\" khi iPhone hỏi"); return; }
    t = (t || "").trim();
    if (!t.startsWith(XFER)) { toast("Chưa có dữ liệu — mở Safari, bấm \"Chép dữ liệu\" trước"); return; }
    try { const j = JSON.parse(b64d(t.slice(XFER.length))); const n = await restoreAll(j, true); Sheet.close(); tab = "today"; render(); toast("Đã chuyển dữ liệu từ Safari" + (n ? ` (${n} ảnh)` : "")); try { navigator.clipboard.writeText(""); } catch (_) {} }
    catch (_) { toast("Dữ liệu chép bị hỏng — chép lại ở Safari"); }
  }
  const getP = (p) => p.split(".").reduce((o, k) => (o == null ? o : o[k]), S);
  const setP = (p, v) => { const ks = p.split("."); let o = S; ks.slice(0, -1).forEach((k) => (o = o[k] ??= {})); o[ks.at(-1)] = v; save(); };
  const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);

  /* =============== Lò xo (damping + response kiểu Apple) =============== */
  function spring({ from, to, velocity = 0, damping = 1, response = 0.35, onUpdate, onDone }) {
    const k = Math.pow((2 * Math.PI) / response, 2), c = (4 * Math.PI * damping) / response;
    let x = from, v = velocity, last = performance.now(), id = 0, alive = true;
    const step = (now) => {
      if (!alive) return;
      const dt = Math.min(0.034, (now - last) / 1000); last = now;
      for (let i = 0; i < 4; i++) { const h = dt / 4; const a = -k * (x - to) - c * v; v += a * h; x += v * h; }
      if (Math.abs(v) < 2 && Math.abs(x - to) < 0.5) { x = to; onUpdate(x); alive = false; onDone && onDone(); return; }
      onUpdate(x); id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return { stop() { alive = false; cancelAnimationFrame(id); }, get value() { return x; }, get velocity() { return v; } };
  }
  const project = (v, d = 0.998) => ((v / 1000) * d) / (1 - d);
  const rubber = (o, dim, c = 0.55) => (o * dim * c) / (dim + c * Math.abs(o));

  /* =============== Sheet kéo thả =============== */
  const Sheet = {
    el: null, scrim: null, y: 0, h: 0, anim: null, onClose: null,
    open(title, html, opts = {}) {
      if (this.el) this.destroy(true);
      const scrim = document.createElement("div"); scrim.className = "scrim";
      const el = document.createElement("section"); el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", title);
      el.innerHTML = `<div class="sheet-head"><div class="bar-row"><span style="width:30px"></span><h2>${esc(title)}</h2><button class="x" data-act="sheetClose" aria-label="Đóng">${ICON.x}</button></div></div><div class="sheet-body">${html}</div>`;
      document.body.append(scrim, el);
      this.el = el; this.scrim = scrim; this.onClose = opts.onClose || null;
      document.documentElement.style.overflow = "hidden";
      scrim.addEventListener("click", () => this.close());
      this.h = el.getBoundingClientRect().height;
      if (RM) { el.style.transform = "none"; el.style.opacity = "0"; el.style.transition = scrim.style.transition = "opacity .2s ease"; requestAnimationFrame(() => { el.style.opacity = "1"; scrim.style.opacity = "1"; }); }
      else { this.set(this.h); this.to(0, 0, 1, 0.38); }
      this.bindDrag(el.querySelector(".sheet-head"));
      return el.querySelector(".sheet-body");
    },
    body() { return this.el && this.el.querySelector(".sheet-body"); },
    set(y) { this.y = y; this.el.style.transform = `translateY(${y}px)`; this.scrim.style.opacity = String(clamp(1 - y / this.h, 0, 1)); },
    to(t, v, damping, response, done) {
      this.anim && this.anim.stop();
      this.anim = spring({ from: this.y, to: t, velocity: v, damping, response, onUpdate: (y) => this.el && this.set(y), onDone: done });
    },
    close(v = 0) {
      if (!this.el) return;
      const cb = this.onClose; this.onClose = null;
      if (RM) { this.el.style.opacity = "0"; this.scrim.style.opacity = "0"; setTimeout(() => this.destroy(), 200); }
      else this.to(this.h + 24, Math.max(v, 0), 1, 0.3, () => this.destroy());
      cb && cb();
    },
    destroy(silent) {
      this.anim && this.anim.stop();
      if (silent && this.onClose) { const cb = this.onClose; this.onClose = null; cb(); }
      this.el && this.el.remove(); this.scrim && this.scrim.remove();
      this.el = this.scrim = null;
      document.documentElement.style.overflow = "";
      if (Cam.stream) Cam.stop();
    },
    bindDrag(head) {
      let start = 0, y0 = 0, hist = [], drag = false;
      head.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button") || RM) return;
        drag = true; head.setPointerCapture(e.pointerId);
        this.anim && this.anim.stop();          // bắt lại giữa chừng: đi tiếp từ vị trí đang hiện
        start = e.clientY; y0 = this.y; hist = [{ y: e.clientY, t: e.timeStamp }];
        this.h = this.el.getBoundingClientRect().height;
      });
      head.addEventListener("pointermove", (e) => {
        if (!drag) return;
        let y = y0 + (e.clientY - start);
        if (y < 0) y = rubber(y, this.h);
        this.set(y);
        hist.push({ y: e.clientY, t: e.timeStamp }); if (hist.length > 6) hist.shift();
      });
      const end = (e) => {
        if (!drag) return; drag = false;
        const a = hist[0], b = hist[hist.length - 1];
        const v = b && a && b.t > a.t ? ((b.y - a.y) / (b.t - a.t)) * 1000 : 0;
        const landing = this.y + project(v);
        if (landing > this.h * 0.45 && v > -50) this.close(v);
        else this.to(0, v, 0.8, 0.3);
      };
      head.addEventListener("pointerup", end); head.addEventListener("pointercancel", end);
    }
  };

  let toastT = 0;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2300);
    try { navigator.vibrate && navigator.vibrate(8); } catch (_) {}
  }

  /* =============== Bộ máy tính toán =============== */
  const AF = [
    { v: 1.2, t: "Ít vận động", d: "Ngồi nhiều, không tập" },
    { v: 1.375, t: "Nhẹ", d: "Tập 1–3 buổi/tuần" },
    { v: 1.55, t: "Vừa", d: "Tập 3–5 buổi/tuần" },
    { v: 1.725, t: "Nhiều", d: "Tập 6–7 buổi/tuần" },
    { v: 1.9, t: "Rất nhiều", d: "Lao động nặng + tập" }
  ];
  const GOALS = {
    fat_loss: { t: "Giảm mỡ", d: "Giữ cơ, giảm mỡ — vóc dáng săn chắc" },
    weight_loss: { t: "Giảm cân", d: "Giảm số cân nhanh hơn, an toàn" },
    muscle: { t: "Tăng cơ", d: "Tăng cơ nạc, hạn chế tích mỡ" },
    recomp: { t: "Siết cơ", d: "Vừa giảm mỡ vừa tăng cơ (giữ cân)" },
    maintain: { t: "Duy trì", d: "Giữ cân, cải thiện sức khoẻ, thể lực" }
  };
  /* Calo buổi tập = phần đốt THÊM so với ngồi yên: (MET − 1) × kg × giờ.
     TDEE đã có BMR nên không cộng MET gộp (sẽ trùng phần nghỉ). MET theo Compendium of Physical Activities 2024 (ước tính ±20%). */
  const NEAT = { sit: 1.2, stand: 1.35, labor: 1.55 }; // hệ số sinh hoạt KHÔNG gồm buổi tập
  function metOf(kind, o = {}) {
    if (kind === "strength") return (+S.train.level || 0) === 0 ? 3.5 : 5;
    if (kind === "cardio") return o.interval ? 7 : 5.5;
    if (kind === "pb") return [4, 4.5, 5.5][+S.train.pbLevel || 0] || 4.5;
    return 1;
  }
  const kindMin = (kind) => kind === "pb" ? Math.max(60, +S.train.minutes || 60) : kind === "cardio" ? clamp(+S.train.minutes || 45, 30, 60) : +S.train.minutes || 60;
  const exKcal = (kind, min, w, o) => Math.round(Math.max(0, metOf(kind, o) - 1) * w * (min / 60));
  // số đo đồng hồ → calo đốt thêm: Garmin/“tổng calo” gồm cả phần nghỉ → trừ BMR theo phút
  function watchNet(L, bmr) { const W = L && L.watch; if (!W) return null; return Math.max(0, Math.round(W.type === "total" ? W.kcal - (bmr / 1440) * W.min : W.kcal)); }
  // đồng hồ hiệu chỉnh ước tính: ≥3 buổi có số đo trong 6 tuần → nhân hệ số thật/ước tính
  function watchRatio(bmr) {
    const from = dk(addDays(new Date(), -42)); let a = 0, b = 0, n = 0;
    Object.entries(S.log).forEach(([d, L]) => { if (d >= from && L && L.watch && L.est > 0) { a += watchNet(L, bmr); b += L.est; n++; } });
    return n >= 3 && b > 0 ? { r: clamp(a / b, 0.6, 1.6), n } : null;
  }

  function condObjs() { return D.CONDITIONS.filter((c) => S.health.conds.includes(c.id)); }
  function parqYes() { return D.PARQ.filter((q) => S.health.parq[q.id] === "y"); }

  function adaptive(formulaTdee) {
    // TDEE thực tế = calo ăn trung bình − (độ dốc cân nặng × 7.700)
    const today = new Date();
    const from = dk(addDays(today, -21));
    const ws = S.weights.filter((w) => w.d >= from).sort((a, b) => a.d.localeCompare(b.d));
    const days = [];
    for (let i = 1; i <= 21; i++) { const k = dk(addDays(today, -i)); const k2 = dayTotals(k).kcal; if (k2 >= Math.max(800, formulaTdee * 0.4)) days.push(k2); } // ngày ghi thiếu bữa (< 40% TDEE) làm TDEE thực tế thấp giả → bỏ
    if (ws.length < 4 || days.length < 10) return null;
    const t0 = new Date(ws[0].d).getTime();
    const xs = ws.map((w) => (new Date(w.d).getTime() - t0) / 864e5), ys = ws.map((w) => w.kg);
    const span = xs.at(-1); if (span < 10) return null;
    const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
    const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / (xs.reduce((a, x) => a + (x - mx) ** 2, 0) || 1);
    const intake = days.reduce((a, b) => a + b) / days.length;
    let obs = intake - slope * 7700;
    obs = clamp(obs, formulaTdee * 0.8, formulaTdee * 1.3); // thích nghi chuyển hoá thật hiếm khi > 15–20%; lệch hơn thường do ghi thiếu
    const conf = clamp(days.length / 21, 0, 1) * clamp(span / 21, 0, 1);
    return { obs: Math.round(obs), conf, slopeWeek: slope * 7, intake: Math.round(intake), days: days.length };
  }

  /* ----- Giấc ngủ: tự nhập (giờ đi ngủ/thức dậy) hoặc Garmin qua Sức khoẻ. Khoá = ngày THỨC DẬY ----- */
  const fmtH = (h) => { const m = Math.round(h * 60); return Math.floor(m / 60) + " giờ" + (m % 60 ? " " + (m % 60) + " phút" : ""); };
  function sleepOf(d) {
    const m = (S.sleep || {})[d]; if (m && m.h) return { h: m.h, src: "tay", bed: m.bed, wake: m.wake };
    const v = (S.dev || {})[d]; if (v && v.sl) return { h: v.sl / 60, src: "garmin" };
    return null;
  }
  function sleepWeek(end = dk()) {
    const out = []; for (let i = 0; i < 7; i++) { const d = dk(addDays(new Date(end + "T12:00:00"), -i)); const x = sleepOf(d); if (x) out.push(x.h); }
    return out.length ? { avg: out.reduce((a, b) => a + b, 0) / out.length, n: out.length } : null;
  }
  function calc() {
    const p = S.profile, g = S.goal;
    const w = num(p.weight), h = num(p.height), a = num(p.age);
    if (!w || !h || !a) return null;
    const male = p.sex === "m";
    const bmi = w / (h / 100) ** 2;
    let bfNavy = null;
    const wa = num(p.waist), ne = num(p.neck), hi = num(p.hip);
    if (wa && ne && (male || hi)) {
      bfNavy = male
        ? 495 / (1.0324 - 0.19077 * Math.log10(wa - ne) + 0.15456 * Math.log10(h)) - 450
        : 495 / (1.29579 - 0.35004 * Math.log10(wa + hi - ne) + 0.221 * Math.log10(h)) - 450;
      if (!isFinite(bfNavy) || bfNavy < 3 || bfNavy > 60) bfNavy = null;
    }
    const bf = num(p.bf) ?? bfNavy;
    const lbm = bf != null ? w * (1 - bf / 100) : null;
    const mifflin = 10 * w + 6.25 * h - 5 * a + (male ? 5 : -161);
    const katch = lbm ? 370 + 21.6 * lbm : null;
    const bmr = Math.round(katch ? (mifflin + katch) / 2 : mifflin);
    const manual = p.afMode !== "auto";
    const neat = NEAT[p.job] || 1.2;
    const wk = baseWeek();
    const exWeekEst = wk.reduce((a, k) => a + (k === "rest" ? 0 : exKcal(k, kindMin(k), w)), 0);
    const wr = watchRatio(bmr);
    const exDay = Math.round((exWeekEst * (wr ? wr.r : 1)) / 7);
    const af = manual ? +p.af || 1.375 : Math.round(((bmr * neat + exDay) / bmr) * 100) / 100;
    const tdeeF = Math.round(manual ? bmr * af : bmr * neat + exDay);
    // có đồng hồ: trộn 60% số đồng hồ + 40% công thức (đồng hồ hay lệch 10–20%), chặn trong 75–135% công thức
    const dv = syncOn() ? deviceTdee(bmr) : null;
    const tdeeB = dv ? Math.round(tdeeF * 0.4 + clamp(dv.tdee, tdeeF * 0.75, tdeeF * 1.35) * 0.6) : tdeeF;
    const ad = adaptive(tdeeB);
    const tdee = ad ? Math.round(tdeeB * (1 - 0.7 * ad.conf) + ad.obs * 0.7 * ad.conf) : tdeeB;
    const conds = condObjs();
    const noDeficit = conds.some((c) => c.noDeficit);
    const eating = conds.some((c) => c.id === "eating");

    // ---- Tốc độ & hạn ----
    const lvl = +S.train.level || 0;
    const type = g.type;
    const tw = num(g.targetW);
    const today = new Date();
    let rate; // kg/tuần
    const lossMax = -0.01 * w, gainMax = 0.005 * w;
    if (type === "fat_loss") rate = -clamp(0.006 * w, 0.25, 0.9);
    else if (type === "weight_loss") rate = -clamp(0.0085 * w, 0.35, 1.0);
    else if (type === "muscle") rate = (lvl === 0 ? 0.0035 : lvl === 1 ? 0.0025 : 0.0015) * w;
    else rate = 0;
    if (eating && rate < 0) rate = Math.max(rate, -0.0035 * w);
    const gout = conds.some((c) => c.id === "gout");
    if (gout && rate < 0) rate = Math.max(rate, -0.5); // giảm nhanh làm tăng acid uric → lên cơn gout
    const teen = a < 18;
    if (teen && rate < 0) rate = Math.max(rate, -0.004 * w); // còn đang lớn: chỉ thâm hụt nhẹ
    if (noDeficit && rate < 0) rate = 0;
    const flags = [];
    let deadline = g.deadline ? new Date(g.deadline + "T00:00:00") : null;
    let suggestDeadline = null;
    const diff = tw != null ? tw - w : null;
    if (diff != null && (type === "recomp" || type === "maintain")) { /* giữ cân */ }
    else if (diff != null && Math.abs(diff) >= 0.3) {
      if ((diff < 0 && rate > 0) || (diff > 0 && rate < 0)) flags.push({ lv: "y", t: `Cân mục tiêu ${n1(tw)} kg ngược với mục tiêu "${GOALS[type].t}". Kiểm tra lại.` });
      if (deadline && deadline > today) {
        const weeks = (deadline - today) / 6048e5;
        const need = diff / weeks;
        if (need < lossMax || need > gainMax) {
          const safe = need < 0 ? Math.max(lossMax, gout ? -0.5 : -Infinity, teen ? -0.004 * w : -Infinity, eating ? -0.0035 * w : -Infinity) : gainMax;
          suggestDeadline = addDays(today, Math.ceil((diff / safe) * 7));
          flags.push({ lv: "r", t: `Hạn ${fmtDate(deadline)} cần ${n1(Math.abs(need))} kg/tuần — vượt ngưỡng an toàn (${n1(Math.abs(safe))} kg/tuần). Đề xuất hạn: <b>${fmtDate(suggestDeadline)}</b>.` });
          rate = safe;
          deadline = suggestDeadline; // lộ trình theo hạn an toàn, không hứa hạn không đạt được
        } else if ((need < 0 && !noDeficit) || need > 0) rate = need < 0 ? Math.max(need, gout ? -0.5 : -Infinity, teen ? -0.004 * w : -Infinity, eating ? -0.0035 * w : -Infinity) : need;
      } else {
        deadline = rate ? addDays(today, Math.ceil((diff / rate) * 7)) : null;
      }
    }
    if (noDeficit && rate < 0) rate = 0;

    // ---- Calo mục tiêu ----
    let delta = rate < 0 ? (rate * 7700) / 7 : (rate * 5500) / 7;
    if (type === "recomp") delta = bf != null && bf > (male ? 18 : 26) ? -0.12 * tdee : -0.05 * tdee;
    delta = clamp(delta, teen ? -300 : -1000, 500);
    if (teen && delta < 0) flags.push({ lv: "y", t: `Dưới 18 tuổi cơ thể còn phát triển: app chỉ cho thâm hụt tối đa 300 kcal/ngày. Ưu tiên vận động + bỏ nước ngọt/đồ chiên hơn là ăn ít.` });
    let kcal = tdee + delta + (S.kcalAdj || 0);
    const floor = Math.max(male ? 1500 : 1200, Math.round(bmr * 0.95));
    if (kcal < floor) { kcal = floor; flags.push({ lv: "y", t: `Calo đã chạm sàn an toàn ${n0(floor)} kcal (không ăn thấp hơn BMR). Tăng vận động thay vì ăn ít hơn.` }); }
    if (noDeficit) kcal = Math.max(kcal, tdee);
    if (conds.some((c) => c.id === "pregnant")) flags.push({ lv: "y", t: `Mang thai 3 tháng giữa cần ăn <b>thêm ~340 kcal</b>, 3 tháng cuối <b>+450</b>, cho con bú <b>+400–500 kcal</b>/ngày so với mức duy trì — app đang để mức duy trì, hỏi bác sĩ sản để cộng thêm (dùng nút chỉnh calo).` });
    kcal = Math.round(kcal / 10) * 10;
    const realRate = type === "recomp" ? 0 : (kcal - tdee) * 7 / (kcal < tdee ? 7700 : 5500);

    // ---- Macro ----
    const lean = bf != null && bf < (male ? 15 : 23);
    // thừa cân: tính đạm theo cân ở BMI 25 — mỡ không cần đạm (ISSN/Helms). Người đo mỡ thấp (cơ nhiều) giữ cân thật
    const refW = bmi > 25 && !(bf != null && bf < (male ? 20 : 28)) ? 25 * (h / 100) ** 2 : w;
    let pgk = { fat_loss: lean ? 2.3 : 2.0, weight_loss: 1.8, muscle: 1.8, recomp: 2.2, maintain: 1.6 }[type];
    const kidney = conds.find((c) => c.proteinCap);
    if (kidney) pgk = kidney.proteinCap;
    const protein = Math.round(pgk * refW);
    let fat = Math.round(Math.max(0.8 * refW, (0.25 * kcal) / 9));
    let carbs = Math.round((kcal - protein * 4 - fat * 9) / 4);
    if (carbs < 80) { fat = Math.round(Math.max(0.6 * refW, (kcal - protein * 4 - 80 * 4) / 9)); carbs = Math.round((kcal - protein * 4 - fat * 9) / 4); }
    const fiber = Math.max(Math.round((14 * kcal) / 1000), conds.some((c) => c.id === "lipid" || c.id === "diabetes") ? 30 : 0);
    const trainH = wk.reduce((a, k) => a + (k === "rest" ? 0 : kindMin(k)), 0) / 60 / 7;
    let water = Math.round((35 * w + 600 * trainH) / 50) * 50;
    if (gout) water = Math.max(water, 2500);
    const fluidDr = conds.some((c) => c.id === "kidney" || c.id === "heart");
    if (fluidDr) flags.push({ lv: "y", t: `Bệnh thận/tim có thể phải <b>giới hạn nước</b>: lượng nước ${n0(water)} ml là cho người khoẻ — uống theo chỉ định bác sĩ.` });
    const hrmax = Math.round(208 - 0.7 * a);
    const rhr = num(p.rhr);
    const zone = (lo, hi) => (rhr ? [Math.round(rhr + (hrmax - rhr) * lo), Math.round(rhr + (hrmax - rhr) * hi)] : [Math.round(hrmax * lo), Math.round(hrmax * hi)]);
    if (conds.some((c) => c.id === "hypertension" || c.id === "heart") && S.health.parq.q_meds === "y") flags.push({ lv: "y", t: `Thuốc huyết áp/tim (nhất là nhóm chẹn beta) làm nhịp tim thấp hơn thật — vùng nhịp tim của app có thể sai. Dùng <b>thang gắng sức</b>: vùng 2 = vẫn nói trọn câu được.` });
    const zones = { z1: zone(0.5, 0.6), z2: zone(0.6, 0.7), z3: zone(0.7, 0.8), z4: zone(0.8, 0.9), z5: zone(0.9, 1.0) };

    // ---- Mốc ----
    const weeksTotal = deadline ? Math.max(1, Math.round((deadline - today) / 6048e5)) : 12;
    const fatShare = realRate < 0 ? (lean ? 0.75 : 0.85) : lvl === 0 ? 0.45 : 0.55; // phần cân thay đổi là mỡ
    const fm0 = bf != null ? w * bf / 100 : null;
    const miles = [];
    const stepW = weeksTotal <= 12 ? 2 : 4;
    for (let wk = stepW; wk <= Math.min(weeksTotal, 52); wk += stepW) miles.push(wk);
    if (miles.at(-1) !== Math.min(weeksTotal, 52)) miles.push(Math.min(weeksTotal, 52));
    const milestones = miles.map((wk) => {
      const dw = realRate * wk;
      const kg = w + dw;
      const fm = fm0 != null ? fm0 + dw * fatShare : null;
      return { wk, date: addDays(today, wk * 7), kg, bf: fm != null ? (fm / kg) * 100 : null, waist: wa ? wa + dw * (realRate < 0 ? 0.9 : 0.3) : null };
    });
    if (type === "recomp") milestones.forEach((m) => { m.kg = w; if (fm0 != null) { m.bf = bf - m.wk * 0.12; } if (wa) m.waist = wa - m.wk * 0.18; });

    const steps = type === "muscle" ? 7000 : type === "maintain" ? 8000 : 9000;
    // ưu tiên giấc ngủ THẬT (đêm qua → trung bình 7 đêm) — con số khai trong hồ sơ chỉ dùng khi chưa có dữ liệu
    const sLast = sleepOf(dk()), sWk = sleepWeek();
    const sleep = sLast ? sLast.h : sWk ? sWk.avg : num(p.sleep) || 7;
    const sWhat = sLast ? "Đêm qua ngủ" : sWk ? `${sWk.n} đêm gần đây ngủ trung bình` : "Ngủ";
    if (sleep < 7) flags.push({ lv: sleep < 5.5 ? "r" : "y", t: `${sWhat} ${fmtH(sleep)} là thiếu: ngủ < 7 giờ làm cơ phục hồi kém, mất cơ nhiều hơn khi giảm cân và tăng thèm ăn. Mục tiêu 7–9 giờ.` });
    if (bmi >= 23 && type === "muscle") flags.push({ lv: "y", t: `BMI ${n1(bmi)} (chuẩn châu Á ≥ 23 là thừa cân). Cân nhắc "Siết cơ" trước để giảm mỡ rồi mới tăng cơ.` });
    if (bmi < 18.5 && (type === "fat_loss" || type === "weight_loss")) flags.push({ lv: "r", t: `BMI ${n1(bmi)} đang thiếu cân — KHÔNG nên giảm cân. Đề xuất "Tăng cơ".` });

    return { w, h, a, male, bmi, bf, bfNavy, lbm, mifflin: Math.round(mifflin), katch: katch && Math.round(katch), bmr, af, neat, exDay, exWeekEst, wr, manual, dv, tdeeF, tdee, ad, kcal, delta: kcal - tdee, rate: realRate,
      protein, fat, carbs, fiber, water, hrmax, zones, deadline, suggestDeadline, weeksTotal, milestones, flags, steps, refW, pgk, conds, type, tw, wa };
  }

  function bmiTag(b) {
    // Ngưỡng WHO cho người châu Á
    if (b < 18.5) return ["Thiếu cân", "mild"]; if (b < 23) return ["Bình thường", "ok"]; if (b < 25) return ["Thừa cân", "mild"]; if (b < 30) return ["Béo phì độ I", "bad"]; return ["Béo phì độ II", "bad"];
  }
  function bfTag(bf, male) {
    const t = male ? [6, 14, 18, 25] : [14, 21, 25, 32];
    if (bf < t[0]) return ["Rất thấp", "mild"]; if (bf < t[1]) return ["Vận động viên", "ok"]; if (bf < t[2]) return ["Săn chắc", "ok"]; if (bf < t[3]) return ["Trung bình", "mild"]; return ["Cao", "bad"];
  }

  /* =============== Lịch tập =============== */
  function avoidTags() { const s = new Set(); condObjs().forEach((c) => (c.avoid || []).forEach((t) => s.add(t))); return s; }
  function rpeCap() { return condObjs().reduce((m, c) => Math.min(m, c.rpeCap || 10), parqYes().length ? 7 : 10); }

  function pickEx(pattern, i) {
    const place = S.train.place, lvl = +S.train.level || 0, av = avoidTags();
    let pool = D.EX[pattern].filter((e) => (place === "both" || e.place === "both" || e.place === place) && e.lvl <= lvl + 1 && !e.tags.some((t) => av.has(t)));
    if (!pool.length) pool = D.EX[pattern].filter((e) => !e.tags.some((t) => av.has(t)));
    if (!pool.length) return null;
    // người mới: ưu tiên bài dễ
    pool = pool.slice().sort((a, b) => Math.abs(a.lvl - lvl) - Math.abs(b.lvl - lvl));
    return pool[i % pool.length];
  }

  const TEMPL = {
    A: { name: "Toàn thân A", p: ["squat", "hpush", "hpull", "hinge", "core", "calf"] },
    B: { name: "Toàn thân B", p: ["hinge", "vpush", "vpull", "single", "core", "carry"] },
    C: { name: "Toàn thân C", p: ["single", "hpush", "hpull", "hinge", "core", "cuff"] },
    U1: { name: "Thân trên A", p: ["hpush", "hpull", "vpush", "vpull", "cuff", "core"] },
    L1: { name: "Thân dưới A", p: ["squat", "hinge", "single", "calf", "core"] },
    U2: { name: "Thân trên B", p: ["vpull", "hpush", "hpull", "vpush", "cuff", "carry"] },
    L2: { name: "Thân dưới B", p: ["hinge", "single", "squat", "calf", "core"] }
  };
  const MAIN = ["squat", "hinge", "hpush", "hpull", "vpush", "vpull"];

  function rx(pattern, idx) {
    const g = S.goal.type, lvl = +S.train.level || 0, cap = rpeCap();
    const muscle = g === "muscle" || g === "recomp";
    const rpe = (lo, hi) => `RPE ${Math.min(lo, cap)}–${Math.min(hi, cap)}`;
    if (MAIN.includes(pattern)) {
      if (lvl === 0) return { sets: 3, reps: [10, 12], note: rpe(6, 7), rest: "90 giây" };
      if (muscle) return idx === 0 ? { sets: 4, reps: [6, 8], note: rpe(7, 9), rest: "2–3 phút" } : { sets: 3, reps: [8, 12], note: rpe(7, 9), rest: "90 giây" };
      return { sets: 3, reps: [8, 12], note: rpe(7, 8), rest: "60–90 giây" };
    }
    if (pattern === "single") return { sets: lvl ? 3 : 2, reps: [8, 12], per: "mỗi chân", note: rpe(6, 8), rest: "60 giây" };
    if (pattern === "core") return { sets: 3, reps: [8, 10], per: "mỗi bên / 30–45 giây", note: "kiểm soát, không nín thở", rest: "45 giây" };
    if (pattern === "carry") return { sets: 3, reps: [30, 40], unit: "m", note: "tạ nặng vừa", rest: "60 giây" };
    if (pattern === "calf") return { sets: 3, reps: [12, 15], note: "hạ chậm 3 giây", rest: "45 giây" };
    if (pattern === "cuff") return { sets: 2, reps: [12, 15], note: "nhẹ, chậm", rest: "30 giây" };
    if (pattern === "pbx") return { sets: lvl ? 3 : 2, reps: [6, 10], per: "mỗi bên", note: "nhanh, dứt khoát — dừng khi bắt đầu chậm đi", rest: "60 giây" };
    if (pattern === "forearm") return { sets: 3, reps: [12, 15], per: "mỗi tay", note: "hạ chậm 3–4 giây, hơi mỏi được, đau nhói thì dừng", rest: "30 giây" };
    return { sets: 3, reps: [10, 12], note: "", rest: "60 giây" };
  }

  // ước tính phút của 1 bài: số hiệp × (thời gian làm + nghỉ); bài "mỗi bên/mỗi chân" làm gấp đôi
  const restSec = (r) => { const m = String(r || "").match(/(\d+)(?:–(\d+))?\s*(phút|giây)/); if (!m) return 60; const v = m[2] ? (+m[1] + +m[2]) / 2 : +m[1]; return m[3] === "phút" ? v * 60 : v; };
  const itemMin = (it) => (it.sets * ((/mỗi (bên|chân|tay)/.test(it.per || "") ? 70 : 40) + restSec(it.rest))) / 60;
  // tuần GIẢM TẢI: cứ 6 tuần (người mới 8 tuần) tính từ ngày bắt đầu kế hoạch → 1 tuần nhẹ cho gân, khớp, thần kinh hồi phục
  function deloadInfo(ref = new Date()) {
    const st = S.goal.startDate; if (!st) return null;
    const per = (+S.train.level || 0) === 0 ? 8 : 6;
    const wk = Math.round((mondayOf(ref) - mondayOf(new Date(st + "T12:00:00"))) / (7 * 864e5)) + 1; // tuần thứ wk (1 = tuần đầu)
    if (wk < 1) return null;
    return { wk, per, on: wk % per === 0, next: per - (wk % per) };
  }
  const isDeload = (ref) => { const x = deloadInfo(ref); return !!(x && x.on); };
  function strengthSession(key, rotate, o = {}) {
    const t = TEMPL[key];
    const pb = S.train.sports.includes("pickleball");
    const ids = S.health.conds;
    let pats = t.p.filter((p) => !(p === "calf" && !pb && key.startsWith("A")));
    // người chơi Pickleball: buổi B/C/thân dưới thêm 1 bài bước ngang/xoay hông; buổi A/thân trên thêm cẳng tay (phòng đau khuỷu)
    if (pb && ["B", "C", "L1", "L2"].includes(key)) pats.splice(Math.max(1, pats.indexOf("core")), 0, "pbx");
    if ((pb && ["A", "U1"].includes(key)) || ids.includes("elbow")) pats.push("forearm");
    if (o.prePb) pats = pats.filter((p) => p !== "calf"); // nhón gót lệch tâm gây mỏi bắp chân → không tập hôm trước khi đánh
    let items = [];
    pats.forEach((p, i) => {
      const e = pickEx(p, rotate + (p === "core" ? i : 0));
      if (!e) return;
      const r = rx(p, i);
      items.push({ id: key + "-" + p, pattern: p, name: e.n, cue: e.cue, ...r, lower: ["squat", "hinge", "single"].includes(p), main: MAIN.includes(p) });
    });
    if (o.prePb) items.forEach((it) => { if (it.lower) it.note = `RPE ≤ 7 · mai đánh Pickleball, chừa sức cho chân`; });
    if (o.deload) items.forEach((it) => { it.sets = Math.max(2, it.sets - 1); if (it.main || it.lower) it.note = "nhẹ: tạ ~85–90% lần trước, dừng khi còn 3–4 lần"; });
    let cardioFinisher = (S.goal.type === "fat_loss" || S.goal.type === "weight_loss") && S.train.sports.includes("cardio") && !o.deload;
    // vừa thời gian người dùng chọn: bỏ bài phụ ít quan trọng nhất trước (luôn giữ ≥ 3 bài)
    const budget = +S.train.minutes || 60;
    const prio = (it) => it.main ? 0 : it.pattern === "single" ? 1 : it.pattern === "pbx" ? 2 : it.pattern === "forearm" ? (ids.includes("elbow") ? 2 : 4) : it.pattern === "cuff" ? (ids.includes("shoulder") ? 2 : 4) : it.pattern === "core" ? 3 : it.pattern === "calf" ? (pb ? 3 : 5) : 5;
    const total = () => 13 + (cardioFinisher ? 15 : 0) + items.reduce((a, it) => a + itemMin(it), 0); // 8' khởi động + 5' thả lỏng
    if (cardioFinisher && total() > budget + 3) cardioFinisher = false;
    let cut = 0;
    while (total() > budget + 3 && items.length > 3) {
      let k = 0; items.forEach((it, i) => { if (prio(it) >= prio(items[k])) k = i; });
      items.splice(k, 1); cut++;
    }
    return { kind: "strength", key, title: t.name, items, cardioFinisher, min: kindMin("strength"), deload: !!o.deload, prePb: !!o.prePb, cut };
  }

  // lịch tự động theo số buổi + bộ môn → mảng 7 ngày (CN=0): "strength" | "cardio" | "pb" | "rest"
  /* ===== Đồng bộ đồng hồ =====
     iPhone: Apple Watch / Garmin / Huawei / Xiaomi… đều ghi vào Apple Sức khoẻ → Phím tắt "PickDee Sync" (tự chạy mỗi tối)
     gửi calo vận động, calo nghỉ, bước, cân, phút tập lên Edge body-sync theo MÃ ĐỒNG BỘ ngẫu nhiên → app tự lấy về.
     Android: web không đọc được dữ liệu → nhập tay sau buổi tập. */
  const SYNC_URL = SB_URL + "/functions/v1/body-sync";
  // Phím tắt mới "PickDee Garmin" (tên KHÔNG dấu: tên có dấu bị macOS lưu dạng NFD → gọi theo tên báo "không tìm thấy").
  // Mã đồng bộ được iPhone hỏi 1 lần LÚC CÀI (câu hỏi nhập) → không phải sửa Phím tắt. Người cài bản cũ "PickDee Sync" giữ tên cũ.
  const scName = () => S.sync.scName || (S.sync.last ? "PickDee Sync" : "PickDee Garmin");
  // link iCloud Phím tắt theo hãng — bản Garmin lọc Nguồn = Connect (tránh cộng đôi bước iPhone + Garmin)
  const SC_LINKS = { garmin: "https://www.icloud.com/shortcuts/e74b7aff2055479da886d6499d8ebaef" };
  const scLink = () => SC_LINKS[S.sync.device] || "";
  const DEVS = [["none", "Không dùng"], ["apple", "Apple Watch"], ["garmin", "Garmin"], ["other", "Hãng khác"]];
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const hasWatch = () => S.sync.device && S.sync.device !== "none";
  const syncOn = () => hasWatch() && S.sync.phone === "ios";
  function syncToken() {
    if (!S.sync.token) { const A = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; S.sync.token = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => A[x % A.length]).join(""); save(); }
    return S.sync.token;
  }
  // nút "Cập nhật từ đồng hồ": chạy Phím tắt, mã đồng bộ truyền thẳng vào Phím tắt → người dùng không phải chép/dán mã
  const scRun = () => `shortcuts://run-shortcut?name=${encodeURIComponent(scName())}&input=text&text=${syncToken()}`;
  // nút ↻ Cập nhật cho Garmin: Phím tắt "PickDee Cap nhat" tự MỞ Garmin Connect → chờ 25s cho Connect lấy số từ đồng hồ đẩy sang Sức khoẻ
  // → gửi số → báo. (iOS gần như không cho Connect chạy nền: 07/12 Sức khoẻ đứng 322 bước từ 08:44 tới 20:08 dù bật Làm mới nền.)
  // Mặc định bật cho máy đã cài bản cũ "PickDee Sync" (anh Nam — Phím tắt mới tự đồng bộ iCloud sang iPhone); người khác bật trong Đồng hồ.
  const SC_FAST = "PickDee Cap nhat";
  const scFastOn = () => S.sync.device === "garmin" && (S.sync.cn ?? !!S.sync.last);
  // 07/12 22h anh chốt: chạy Phím tắt bằng nút/link thì iPhone LUÔN hiện thanh "đang chạy" sát camera, không tắt được
  // → nút ↻ chỉ MỞ Garmin Connect (gcm-ciq://); tự động hoá "Khi Connect bị đóng" chạy PickDee Sync NGẦM gửi số.
  const scUpd = () => (scFastOn() ? "gcm-ciq://" : scRun());
  // chọn bài tập đồng hồ khớp buổi theo lịch: cùng môn trước; không có thì mọi bài ≥20 phút (đã tập môn khác vẫn tính là có tập)
  const WK_NAME = { pb: "Pickleball", strength: "Tập sức mạnh", cardio: "Cardio", mobility: "Giãn cơ", other: "Bài tập" };
  function pickWorkouts(xs, kind) {
    let m = xs.filter((w) => w.k === kind);
    if (!m.length) m = xs.filter((w) => w.k !== "mobility" && (w.m || 0) >= 20);
    if (!m.length) return null;
    const kc = m.reduce((z, w) => z + (w.kc || 0), 0), mi = m.reduce((z, w) => z + (w.m || 0), 0);
    return { kc: kc || null, m: mi || null, n: m.map((w) => WK_NAME[w.k] || w.n).join(" + ") };
  }
  const wkLine = (xs) => (xs || []).map((w) => `${WK_NAME[w.k] || w.n}${w.m ? " " + w.m + " phút" : ""}${w.kc ? " · " + n0(w.kc) + " kcal" : ""}`).join(", ");
  const hm = (ts) => new Date(ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  // 08/12: Phím tắt chạy mỗi lần đóng Zalo/FB nhưng số chỉ đổi khi Connect đẩy số mới sang Sức khoẻ → hiện thêm "đã kiểm" để người dùng biết vẫn đang tự đồng bộ
  const devAtLine = (day) => { const a = S.sync.at && S.sync.at[day], l = S.sync.last || 0; if (!a) return "đồng bộ " + hm(l); return "số mới lúc " + hm(a) + (l - a > 2 * 60e3 && dk(new Date(l)) === day ? " · đã kiểm " + hm(l) : ""); };
  // số đồng hồ hôm nay đứng yên ≥90' trong giờ thức (7–23h) dù Phím tắt vẫn chạy → nhắc mở app đồng hồ
  const devStale = (day) => { const a = S.sync.at && S.sync.at[day]; const h = new Date().getHours(); return !!a && h >= 7 && h < 23 && Date.now() - a > 90 * 60e3 && (S.sync.last || 0) > a; };
  async function pullSync(force) {
    if (!syncOn() || !S.sync.token) return false;
    if (!force && Date.now() - (S.sync.pulled || 0) < 10 * 60e3) return false;
    S.sync.pulled = Date.now();
    try {
      const j = await (await fetch(SYNC_URL + "?read=1&t=" + encodeURIComponent(S.sync.token) + (rmd().push ? "&p=" + pushTok() : ""))).json();
      if (!j.ok) return false;
      let changed = false, newest = 0;
      (j.days || []).forEach((x) => {
        const v = { a: x.active_kcal, r: x.resting_kcal, s: x.steps, w: x.weight_kg != null ? +x.weight_kg : null, e: x.exercise_min, sl: x.sleep_min || null, x: Array.isArray(x.workouts) && x.workouts.length ? x.workouts : null };
        if (JSON.stringify(S.dev[x.day]) !== JSON.stringify(v)) { S.dev[x.day] = v; changed = true; }
        newest = Math.max(newest, Date.parse(x.updated_at) || 0);
        // data_at = lúc số đồng hồ thật sự tăng (khác giờ chạy Phím tắt) → biết Garmin Connect chưa đẩy số mới sang Sức khoẻ
        const da = Date.parse(x.data_at) || 0; if (da) { S.sync.at ||= {}; if (S.sync.at[x.day] !== da) { S.sync.at[x.day] = da; changed = true; } }
        // cân từ cân thông minh/Sức khoẻ: chỉ thêm ngày chưa tự ghi tay
        if (v.w && !S.weights.some((w) => w.d === x.day)) { S.weights.push({ d: x.day, kg: v.w, src: "dev" }); changed = true; }
        // đồng hồ ghi có tập (≥20 phút tập hoặc ≥350 kcal vận động) vào ngày có lịch → tự đánh dấu buổi đã tập
        try {
          const sd = buildPlan().sess[new Date(x.day + "T12:00:00").getDay()];
          const L = S.log[x.day];
          // bài tập bấm trên đồng hồ (Pickleball / sức mạnh / cardio) → đánh dấu đúng buổi + dùng calo THẬT của buổi
          const wm = sd && sd.kind !== "rest" && v.x ? pickWorkouts(v.x, sd.kind) : null;
          if (wm && !(L && L.undone)) {
            const N = (S.log[x.day] ||= { sets: {} });
            const W = { kcal: wm.kc, min: wm.m || sd.min || 60, hr: null, type: "active", src: "dev", n: wm.n };
            if (!N.done) { N.done = true; N.auto = true; changed = true; }
            if (wm.kc && (!N.watch || N.watch.src === "dev") && JSON.stringify(N.watch) !== JSON.stringify(W)) { N.watch = W; N.est = sessionKcal(sd); changed = true; }
          } else if (sd && sd.kind !== "rest" && !(L && (L.done || L.undone)) && ((v.e || 0) >= 20 || (v.a || 0) >= 350)) { const N = (S.log[x.day] ||= { sets: {} }); N.done = true; N.auto = true; changed = true; }
        } catch (_) {}
      });
      if (changed) { S.weights.sort((a, b) => a.d.localeCompare(b.d)); const lw = S.weights.at(-1); if (lw && lw.src === "dev") S.profile.weight = String(lw.kg); }
      if (newest) {
        // số về sau lần bấm "Mở Garmin": có phải nhờ bấm "Lấy số" không → biết máy này đã cài Tự động hoá chưa
        if (S.sync.goAt && newest > S.sync.goAt) { S.sync.man = (S.sync.runAt || 0) > S.sync.goAt ? 1 : 0; S.sync.goAt = 0; changed = true; }
        S.sync.last = newest;
      }
      // PickDee bật giúp từ máy chủ (body_sync_ping.ui); người dùng đã tự chọn thì giữ lựa chọn của họ
      if (j.ui === "simple" && S.simple == null) { S.simple = 1; changed = true; }
      // 17/12: Phím tắt có chạy nhưng Sức khoẻ rỗng → app nói đúng chỗ hỏng (Garmin Connect), không đổ cho Phím tắt
      const ck = Date.parse(j.checked_at) || 0; if (ck && ck !== S.sync.empty) { S.sync.empty = ck; changed = true; }
      save(); if (changed) render(); guideDraw();
      return true;
    } catch (_) { return false; }
  }
  // TDEE từ đồng hồ: ≥7 ngày đeo đủ trong 14 ngày (bỏ hôm nay vì chưa hết ngày) → (calo nghỉ + calo vận động) × 1,08 (năng lượng tiêu hoá)
  function deviceTdee(bmr) {
    const xs = [];
    for (let i = 1; i <= 14; i++) { const v = S.dev[dk(addDays(new Date(), -i))]; if (v && v.a != null && (v.a >= 80 || (v.s || 0) >= 2000)) xs.push(v); }
    if (xs.length < 7) return null;
    const rs = xs.filter((v) => v.r > 500);
    const rest = rs.length >= 5 ? rs.reduce((a, v) => a + v.r, 0) / rs.length : bmr;
    const act = xs.reduce((a, v) => a + v.a, 0) / xs.length;
    return { tdee: Math.round((rest + act) * 1.08), days: xs.length, rest: Math.round(rest), act: Math.round(act) };
  }

  function autoWeek() {
    const t = S.train; const days = clamp(+t.days || 3, 2, 7);
    const sp = new Set(t.sports.length ? t.sports : ["strength", "cardio", "pickleball"]);
    const g = S.goal.type;
    let R = 0, P = 0, C = 0;
    if (sp.has("strength")) R = g === "muscle" ? Math.min(4, Math.max(2, days - (sp.has("pickleball") && days > 3 ? 1 : 0))) : Math.min(3, Math.max(2, Math.round(days / 2)));
    R = Math.min(R, days);
    if (sp.has("pickleball") && days >= 3 && R >= days) R = days - 1; // đã chọn Pickleball thì luôn có ≥ 1 buổi đánh
    let rem = days - R;
    if (sp.has("pickleball")) P = sp.has("cardio") && rem >= 2 ? Math.min(rem - 1, 2) : Math.min(rem, 3);
    rem -= P;
    if (sp.has("cardio")) C = rem; else if (sp.has("pickleball")) { P += rem; } else if (sp.has("strength") && R < 4) { R += Math.min(rem, 4 - R); }
    rem = days - R - P - C; C += Math.max(0, rem);
    // Xếp ngày: kháng lực xen kẽ, Pickleball ưu tiên thứ 7
    let SLOTS = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 6], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [1, 2, 3, 4, 5, 6, 0] }[days];
    if (P && !SLOTS.includes(6)) SLOTS = [...SLOTS.slice(0, -1), 6]; // có Pickleball: ngày tập cuối dời sang T7 (người chơi hay đánh cuối tuần)
    const seq = [], others = [...Array(P).fill("pb"), ...Array(C).fill("cardio")];
    let rs = R;
    while (rs || others.length) {
      if (rs) { seq.push("strength"); rs--; }
      if (others.length && (R >= 4 ? seq.length % 2 === 0 || !rs : true)) seq.push(others.shift());
    }
    const week = Array(7).fill("rest");
    SLOTS.forEach((d, i) => (week[d % 7] = seq[i] || "rest"));
    // xếp lại các buổi trong những ngày tập (ngày nghỉ giữ nguyên) theo điểm phạt nhỏ nhất:
    // tạ toàn thân 2 ngày liền (cơ chưa hồi 48h) · tạ 3 ngày liền (tách thân trên/dưới) · tạ sát hôm đánh Pickleball · Pickleball không vào T7
    const pen = (w) => { let x = 0; for (let d = 0; d < 7; d++) { const a = w[d], n = w[(d + 1) % 7], n2 = w[(d + 2) % 7];
      if (a === "strength" && n === "strength") x += R >= 4 ? (n2 === "strength" ? 5 : 0) : 10;
      if (a === "strength" && n === "pb") x += 1; if (a === "pb" && n === "pb") x += 0.5; }
      if (P && w[6] !== "pb") x += 2; return x; };
    const vals = SLOTS.map((d) => week[d % 7]);
    let best = week.slice(), bp = pen(week);
    const perm = (arr, used, cur) => { if (cur.length === arr.length) { const w = Array(7).fill("rest"); SLOTS.forEach((d, i) => (w[d % 7] = cur[i])); const q = pen(w); if (q < bp) { bp = q; best = w; } return; }
      const seen = new Set(); arr.forEach((v, i) => { if (used[i] || seen.has(v)) return; seen.add(v); used[i] = 1; cur.push(v); perm(arr, used, cur); cur.pop(); used[i] = 0; }); };
    perm(vals, [], []);
    return best;
  }
  // lịch CỐ ĐỊNH của người dùng (nếu đã tự chỉnh), không thì lịch tự động
  function baseWeek() { const w = S.train.week; return Array.isArray(w) && w.length === 7 ? w.slice() : autoWeek(); }
  const mondayOf = (ref) => addDays(ref, -((ref.getDay() + 6) % 7));
  const dateOfDay = (d, ref = new Date()) => addDays(mondayOf(ref), (d + 6) % 7);
  // lịch tuần chứa ngày ref: lịch cố định + đổi riêng từng ngày (S.dayOv[yyyy-mm-dd])
  function buildPlan(ref = new Date()) {
    const base = baseWeek(), kinds = base.slice(), ov = S.dayOv || {};
    for (let d = 0; d < 7; d++) { const k = ov[dk(dateOfDay(d, ref))]; if (k) kinds[d] = k; }
    const order = [1, 2, 3, 4, 5, 6, 0];
    const R = kinds.filter((k) => k === "strength").length;
    const KEYS = R >= 4 ? ["U1", "L1", "U2", "L2"] : ["A", "B", "C"];
    const sess = {}; let rot = 0, ci = 0; const dl = isDeload(ref);
    const prePbOf = (d) => kinds[d] === "strength" && kinds[(d + 1) % 7] === "pb";
    const allPre = R > 0 && order.filter(prePbOf).length >= R; // ngày tạ nào cũng sát hôm đánh → không hạ cường độ (không thì chân không bao giờ được tập nặng)
    order.forEach((d) => {
      const v = kinds[d];
      sess[d] = v === "pb" ? pbSession() : v === "cardio" ? cardioSession(ci++, dl) : v === "strength" ? strengthSession(KEYS[rot % KEYS.length], rot++, { deload: dl, prePb: prePbOf(d) && !allPre }) : restSession(d);
      sess[d].changed = kinds[d] !== base[d]; sess[d].baseKind = base[d];
    });
    const cnt = (k) => kinds.filter((x) => x === k).length;
    return { days: 7 - cnt("rest"), R, P: cnt("pb"), C: cnt("cardio"), sess, kinds, base, deload: dl };
  }

  function cardioSession(i, deload) {
    const c = calc(); const av = avoidTags(); const lvl = +S.train.level || 0;
    const z2 = c ? c.zones.z2 : [110, 130];
    const knee = av.has("nhay");
    const min = kindMin("cardio");
    const mode = knee ? "Đạp xe / máy elliptical / bơi" : "Đi bộ dốc, chạy chậm hoặc đạp xe";
    const intervals = !deload && i % 2 === 1 && lvl >= 1 && !av.has("hiit") && !parqYes().length && (S.goal.type === "fat_loss" || S.goal.type === "weight_loss");
    return intervals
      ? { kind: "cardio", title: "Cardio ngắt quãng", items: [
          { name: "Khởi động vùng 1–2", rx: "8 phút tăng dần" },
          { name: "8 hiệp: 1 phút nhanh (vùng 4) / 2 phút chậm (vùng 2)", rx: c ? `Nhanh ${c.zones.z4[0]}–${c.zones.z4[1]} bpm · chậm ${z2[0]}–${z2[1]} bpm` : "" },
          { name: "Thả lỏng + giãn cơ", rx: "6–8 phút" }], note: mode, min: 38, interval: true }
      : { kind: "cardio", title: "Cardio vùng 2 (đốt mỡ, tim khoẻ)", items: [
          { name: mode, rx: `${min} phút ở nhịp tim ${z2[0]}–${z2[1]} bpm (vẫn nói chuyện được nhưng hơi hụt hơi)` },
          { name: "Giãn cơ bắp chân, đùi sau, gập hông", rx: "5 phút" }], note: "", min };
  }

  function pbSession() {
    const pl = +S.train.pbLevel || 0;
    const drills = pl === 0
      ? ["Dink thẳng + chéo sân: 5' (tay mềm, vợt trước người)", "Giao bóng + trả giao bóng sâu: 5'", "Di chuyển split-step mỗi khi đối thủ chạm bóng: 5'"]
      : pl === 1
        ? ["Third shot drop từ cuối sân: 8'", "Dink chéo có chủ đích (chân trái/phải đối thủ): 6'", "Reset bóng ở vùng chuyển tiếp: 6'"]
        : ["Đổi nhịp dink → speed-up có kiểm soát: 8'", "Phòng thủ tay nhanh (hand battle) 2 người: 6'", "Erne / ATP tình huống: 6'"];
    const av = avoidTags();
    return { kind: "pb", title: "Pickleball", min: kindMin("pb"), items: [
      { name: "Khởi động động 10'", rx: "Xoay khớp, chạy ngang (lateral shuffle), lunge xoay thân, xoay cổ tay – vai, 10 nhón gót nhanh" },
      { name: "Kỹ thuật 20'", rx: drills.join(" · ") },
      condObjs().some((x) => x.zoneCap)
        ? { name: "Đánh nhẹ 30–40'", rx: "Đánh tập/rally nhẹ, KHÔNG thi đấu tính điểm; giữ nhịp tim ≤ vùng 2" + (calc() ? ` (≤ ${calc().zones.z2[1]} bpm)` : "") + ", nghỉ ngay khi tức ngực/chóng mặt" }
        : { name: "Đánh trận 40–60'", rx: "Đánh đôi; giữ nhịp tim vùng 2–3, nghỉ uống nước giữa game" },
      { name: "Thả lỏng 5–8'", rx: "Giãn bắp chân/Achilles, đùi trước, cẳng tay, vai" }],
      note: (av.has("nhay") ? "Gối/cổ chân yếu: không lao lunge sâu, ưu tiên đánh đôi, mang băng hỗ trợ. " : "") + "Giày Pickleball/tennis đế bằng — KHÔNG đi giày chạy bộ (dễ lật cổ chân)." };
  }
  function restSession(d) {
    const issues = postureIssues();
    return { kind: "rest", title: "Nghỉ / hồi phục chủ động", items: [
      { name: `Đi bộ ${n0(calc()?.steps || 8000)} bước`, rx: "Rải đều trong ngày" },
      ...(issues.length || aiFixes().length ? [{ name: "Bài sửa tư thế (10')", rx: (aiFixes().length ? aiFixes().slice(0, 3).map((f) => f.name) : issues.slice(0, 2).map((k) => D.CORRECTIVE[k].ex[0])).join(" · ") }] : []),
      { name: "Giãn cơ / mobility 10'", rx: "Hông, ngực, bắp chân, cột sống ngực" }] };
  }
  function postureIssues() {
    const set = new Set();
    Object.values(S.posture || {}).forEach((r) => (r.issues || []).forEach((i) => set.add(i.key)));
    return [...set];
  }
  function warmup() {
    const iss = postureIssues();
    const af = aiFixes();
    const corr = af.length ? af.slice(0, 3).map((f) => `${f.name} ${f.dose}`) : iss.slice(0, 3).map((k) => D.CORRECTIVE[k].ex[0]);
    return ["5' đạp xe/đi bộ nhanh", "Cat–cow 8, World's greatest stretch 4/bên, Glute bridge 10", ...corr, "1–2 hiệp làm quen nhẹ cho bài đầu"];
  }
  // ước tính calo đốt THÊM của buổi (đã hiệu chỉnh theo đồng hồ nếu có ≥3 buổi đo)
  function sessionKcal(s) {
    const c = calc(); if (!c || s.kind === "rest") return null;
    const e = exKcal(s.kind, s.min || kindMin(s.kind), c.w, { interval: s.interval });
    return Math.round(e * (c.wr ? c.wr.r : 1));
  }
  // calo thật của buổi đã tập: số đồng hồ nếu có, không thì ước tính (chỉ khi đã bấm hoàn thành)
  function doneKcal(dateKey, s) { const L = S.log[dateKey]; if (!L || !L.done || !s || s.kind === "rest") return 0; const c = calc(); const w = c ? watchNet(L, c.bmr) : null; return w != null ? w : sessionKcal(s) || 0; }

  // Số đồng hồ TỰ LƯU khi nhập (không cần bấm nút). loud = lúc rời ô: báo lỗi nếu số sai.
  function watchStat(L, c) {
    const W = L.watch; if (!W || !c) return "";
    return `✓ Đã tự lưu · tính vào app <b>${n0(watchNet(L, c.bmr))} kcal đốt thêm</b>${W.type === "total" ? ` (đã trừ ${n0((c.bmr / 1440) * W.min)} kcal cơ thể tự đốt khi nghỉ)` : ""} · buổi tập đã đánh dấu hoàn thành`;
  }
  function autoWatch(wkey, loud) {
    const [key, d] = wkey.split("|"), st = $("#wStat"); if (!$("#wK")) return;
    const s = buildPlan(dateOfDay(+d)).sess[+d];
    const kc = num($("#wK").value), mi = num($("#wM").value) || (s && s.min) || 60, hr = num($("#wH").value), type = $("#wType").value;
    const bad = (m) => { if (st) st.innerHTML = loud ? `<span style="color:var(--orange)">${m}</span>` : ""; };
    if (!$("#wK").value.trim()) return bad("");
    if (!kc || kc < 10 || kc > 3000) return bad("Calo không hợp lệ (10–3.000) — chưa lưu");
    if (mi < 5 || mi > 400) return bad("Số phút tập 5–400 — chưa lưu");
    if (hr && (hr < 50 || hr > 220)) return bad("Nhịp tim không hợp lệ (50–220) — chưa lưu");
    const c = calc(); const net = c ? watchNet({ watch: { kcal: kc, min: mi, type } }, c.bmr) : kc;
    if (net / mi > 20) return bad("Calo quá cao so với thời gian — kiểm tra lại loại calo. Chưa lưu");
    const L = (S.log[key] ||= { sets: {} }), was = L.watch;
    L.watch = { kcal: kc, min: mi, hr: hr || null, type }; L.est = s ? sessionKcal(s) : null; L.done = true; delete L.undone;
    save(); render(); if (st) st.innerHTML = watchStat(L, c);
    document.querySelectorAll(`[data-act="doneSession:${key}"]`).forEach((b) => (b.textContent = "✓ Đã hoàn thành — bỏ đánh dấu"));
    if (loud && !was) toast("Đã tự lưu số đồng hồ · " + n0(net) + " kcal");
  }
  /* lịch sử tạ để gợi ý tăng tiến */
  function lastLog(exName, before) {
    const ds = Object.keys(S.log).filter((d) => d < before).sort().reverse();
    for (const d of ds) { const e = S.log[d] && S.log[d].sets && S.log[d].sets[exName]; if (e && (e.kg || e.reps) && !isDeload(new Date(d + "T12:00:00"))) return { d, ...e }; }
    return null;
  }
  function suggestion(it, d) {
    const L = lastLog(it.name, d); if (!L) return "";
    const kg = +L.kg || 0, reps = +L.reps || 0, top = it.reps[1];
    if (it.unit === "m" || it.pattern === "core") return `Lần trước (${fmtDM(L.d)}): ${L.kg ? L.kg + " kg · " : ""}${L.reps || "–"} — giữ form, tăng nhẹ.`;
    if (reps >= top && kg) { const st = kg < 20 ? 1 : 2.5, inc = Math.max(st, Math.round((kg * (it.lower ? 0.05 : 0.04)) / st) * st); return `Lần trước ${kg} kg × ${reps}: đạt đỉnh → hôm nay thử <b>${kg + inc} kg</b> × ${it.reps[0]}`; } // +4–5%: tạ đơn 10 kg không nhảy lên 15 kg
    if (kg && reps && reps < it.reps[0] - 2) return `Lần trước ${kg} kg × ${reps}: thấp hơn mức ${it.reps[0]} lần — hôm nay <b>giảm còn ${Math.round(kg * 0.9 * 2) / 2} kg</b>, làm đủ số lần đúng kỹ thuật`;
    if (kg) return `Lần trước ${kg} kg × ${reps}: giữ ${kg} kg, cố thêm 1–2 lần`;
    return `Lần trước ${reps} lần: thử ${Math.min(reps + 2, top + 5)} lần`;
  }

  /* =============== Dinh dưỡng =============== */
  const MEALS = [["sang", "Bữa sáng"], ["trua", "Bữa trưa"], ["chieu", "Bữa phụ"], ["toi", "Bữa tối"]];
  function dayTotals(d) {
    const arr = S.food[d] || [];
    return arr.reduce((a, m) => ({ kcal: a.kcal + m.kcal, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f, fiber: a.fiber + (m.fiber || 0) }), { kcal: 0, p: 0, c: 0, f: 0, fiber: 0 });
  }
  function mealGuess() { if (wantMeal) return wantMeal; const h = new Date().getHours(); return h < 10 ? "sang" : h < 14 ? "trua" : h < 17 ? "chieu" : "toi"; }
  /* =============== Bữa ăn chuẩn + NHẮC GHI BỮA ===============
     Mỗi bữa có tỷ lệ calo + giờ nhắc. Quá giờ nhắc mà chưa ghi/chưa đánh dấu → thẻ nhắc đầu "Hôm nay"
     + thông báo đẩy (Edge body-meal-push, chỉ gửi "đã ghi bữa X" — không gửi món ăn lên máy chủ). */
  const SLOTS = [
    { id: "sang", lbl: "bữa sáng", sh: 0.25, due: "09:30", win: "6:30–9:00" },
    { id: "trua", lbl: "bữa trưa", sh: 0.35, due: "13:30", win: "11:00–13:00" },
    { id: "chieu", lbl: "bữa phụ", sh: 0.1, due: "16:30", win: "15:00–16:00", opt: 1 },
    { id: "toi", lbl: "bữa tối", sh: 0.3, due: "20:30", win: "18:00–20:00" }
  ];
  let wantMeal = null; // bấm "Chụp" từ thẻ nhắc → món lưu đúng vào bữa đó
  const rmd = () => (S.remind ||= { phu: false, push: false, times: {} });
  const slotDue = (s) => { const t = (rmd().times || {})[s.id] || s.due; const [h, m] = t.split(":").map(Number); return h + m / 60; };
  const slotsOn = () => { const c = calc(), auto = c && c.conds.some((x) => x.id === "reflux" || x.id === "diabetes"); return SLOTS.filter((s) => !s.opt || rmd().phu || auto); };
  const mealMark = (d) => ((S.mealMark ||= {})[d] ||= {});
  const mealDone = (d, id) => (S.food[d] || []).some((f) => f.meal === id) || !!(S.mealMark && S.mealMark[d] && S.mealMark[d][id]);
  const hasCond = (c, id) => c.conds.some((x) => x.id === id);
  function missedSlots(d = dk()) {
    const now = new Date(), hr = now.getHours() + now.getMinutes() / 60;
    return slotsOn().filter((s) => hr >= slotDue(s) && !mealDone(d, s.id));
  }
  // lời nhắc theo bệnh lý — vì sao KHÔNG được bỏ bữa / quên ghi
  function whyMeal(c) {
    if (hasCond(c, "diabetes")) return "Với tiểu đường, bỏ hoặc trễ bữa dễ <b>tụt đường huyết</b> (nhất là khi đang uống thuốc/tiêm insulin) rồi ăn bù làm đường huyết vọt lên.";
    if (hasCond(c, "reflux")) return "Dạ dày rỗng lâu làm <b>trào ngược nặng hơn</b> — ăn bữa nhỏ, đúng giờ.";
    if (hasCond(c, "gout")) return "Nhịn đói làm <b>tăng acid uric</b>, dễ lên cơn gout.";
    if (hasCond(c, "pregnant")) return "Mang thai/sau sinh cần ăn đủ và đều bữa — không để đói lâu.";
    if (hasCond(c, "eating")) return "Ăn đều đặn, đủ bữa quan trọng hơn con số calo.";
    if (hasCond(c, "kidney")) return "Bệnh thận cần kiểm soát lượng đạm và muối <b>từng bữa</b> — ghi lại để không vượt.";
    if (hasCond(c, "hypertension") || hasCond(c, "heart")) return "Ghi từng bữa để kiểm soát <b>muối</b> — nước chấm, đồ kho, mì gói là nguồn muối lớn nhất.";
    return "Không ghi thì app không biết bạn đã ăn gì — gợi ý bữa sau và số thâm hụt sẽ sai.";
  }
  function remindCard(c) {
    const today = dk(), miss = missedSlots(today);
    let h = scanJobsCard();
    if (miss.length) {
      // nhắc bữa GẦN NHẤT vừa quá giờ (23h không còn đòi "chụp bữa sáng"); ghi xong bữa đó thì thẻ lùi về bữa trước
      const s = miss[miss.length - 1], names = miss.map((x) => x.lbl).join(", ");
      const hr = new Date().getHours(), late = hr >= 22 || hr < 4;
      const msg = late
        ? `Cuối ngày rồi — ghi bù ${miss.length > 1 ? "từng bữa" : s.lbl} trước khi ngủ (bấm <b>Đã ăn, quên chụp</b> nếu không còn ảnh), để số calo hôm nay và gợi ý ngày mai không sai.`
        : `Đã quá giờ ${s.lbl} (${s.win}). ${whyMeal(c)}`;
      h += `<div class="card" style="border:1.5px solid ${late ? "var(--orange)" : "var(--red)"}"><h3 style="color:${late ? "var(--orange)" : "var(--red)"}">${late ? "📝" : "⏰"} Chưa ghi ${names}</h3>
        <p class="small mt8">${msg}</p>
        <div class="btns mt12" style="flex-wrap:wrap"><button class="btn small" data-act="mealSnap:${s.id}">${ICON.cam} Chụp ${s.lbl}</button><button class="btn small sec" data-act="mealAte:${s.id}">Đã ăn, quên chụp</button><button class="btn small sec" data-act="mealSkip:${s.id}">Bỏ bữa này</button></div>
        ${pushOK() && !rmd().push ? `<p class="hint mt12">🔔 <a href="#" data-act="pushOn" style="color:var(--accent);font-weight:600">Bật thông báo</a> để được nhắc cả khi đã đóng app.</p>` : ""}</div>`;
    }
    // hôm qua ghi thiếu
    const y = dk(addDays(new Date(), -1)), ys = slotsOn().filter((s) => !s.opt);
    const yDone = ys.filter((s) => mealDone(y, s.id)).length;
    if (!miss.length && S.food[y] !== undefined && yDone < ys.length && S.seen.ymiss !== today) h += `<div class="coach"><span class="av" style="background:var(--fill)">📝</span><div><p><b>Hôm qua mới ghi ${yDone}/${ys.length} bữa chính.</b> Ghi đủ 3 bữa thì gợi ý và theo dõi bệnh lý mới chuẩn.</p></div></div>`;
    return h;
  }
  /* ----- Gợi ý 1 bữa ăn CHUẨN (đủ nhóm, có gram/bát, tính đúng tổng) ----- */
  /* Chế độ ăn + dị ứng: đọc cả lựa chọn chế độ ăn lẫn chữ khách gõ (ăn chay, hải sản, sữa, trứng…) */
  function restr() {
    const t = (S.health.allergy || "").toLowerCase().normalize("NFC"), d = S.health.diet || "all", has = (re) => re.test(t);
    const vegan = d === "vegan" || has(/thuần chay|thuan chay|vegan|chay trường/);
    const veg = vegan || d === "veg" || has(/(ăn|an) chay|^chay\b|[,;\s]chay\b|vegetarian/);
    const sea = has(/hải sản|hai san|seafood/);
    return {
      veg, vegan,
      noFish: veg || sea || has(/(^|[^a-zà-ỹ])cá([^a-zà-ỹ]|$)/),
      noShell: veg || sea || has(/tôm|cua|ghẹ|ốc|sò|nghêu|ngao|hến|mực|giáp xác|shellfish/),
      noBeef: veg || has(/(^|[^a-zà-ỹ])bò([^a-zà-ỹ]|$)/), noPork: veg || has(/lợn|heo/), noChicken: veg || has(/(^|[^a-zà-ỹ])gà([^a-zà-ỹ]|$)/),
      noEgg: vegan || has(/trứng/), noDairy: vegan || has(/sữa|lactose|lactoza|whey/), noSoy: has(/đậu nành|đậu phụ|đậu hũ|tàu hũ|soy/),
      noGluten: has(/gluten|lúa mì|celiac/), noNuts: has(/hạt|lạc|đậu phộng|óc chó|hạnh nhân|điều/)
    };
  }
  /* THỰC ĐƠN: [tên, kcal, đạm (mỗi 100 g chín, ĐÃ gồm dầu khi nấu), nhãn lọc, cách nấu]. Lượng do buildMeal chọn để món nào cũng về sát mức calo của bữa.
     Nhãn: meat/chicken/pork/beef/fish/shell/egg/soy/gluten/dairy = dị ứng, chế độ ăn · red = gout · salt = món kho/nước dùng mặn · acid = chua · gi = tinh bột hấp thu nhanh · nopreg = tránh khi mang thai */
  const MAINS = [
    ["ức gà áp chảo", 165, 30, "meat chicken", "Thái dày 1 đốt tay, ướp chút muối, tiêu 10 phút.|Quét 1 thìa cà phê dầu, áp chảo lửa vừa mỗi mặt 4–5 phút.|Để nghỉ 3 phút rồi thái."],
    ["gà luộc bỏ da", 175, 27, "meat chicken", "Cho gà vào nước lạnh với gừng, chút muối.|Sôi thì hạ nhỏ lửa 15–20 phút, tắt bếp ủ thêm 10 phút.|Bỏ da rồi chặt miếng."],
    ["gà rang gừng bỏ da", 190, 25, "meat chicken", "Ướp gà với gừng thái sợi, chút muối 10 phút.|Rang với 1 thìa cà phê dầu tới khi săn.|Thêm ít nước, đậy vung 10 phút cho chín kỹ."],
    ["gà xào nấm", 145, 20, "meat chicken", "Thái mỏng thịt gà, ướp chút muối.|Xào gà với 1 thìa cà phê dầu cho chín.|Thêm nấm, đảo 3–4 phút."],
    ["gà hấp lá chanh bỏ da", 170, 27, "meat chicken", "Ướp gà với chút muối, lá chanh 15 phút.|Hấp 20–25 phút tới khi chín kỹ.|Bỏ da, rắc lá chanh thái chỉ."],
    ["gà kho sả bỏ da", 190, 25, "meat chicken salt", "Ướp gà với sả băm, chút muối.|Đảo săn với 1 thìa cà phê dầu.|Thêm nửa bát nước, kho nhỏ lửa 15 phút."],
    ["cá rô phi hấp gừng", 125, 21, "fish", "Khía cá, xát chút muối, nhét gừng và hành.|Hấp 12–15 phút khi nước đã sôi.|Rắc hành lá."],
    ["cá basa kho nhạt", 145, 19, "fish salt", "Ướp cá với chút muối, tiêu, hành 10 phút.|Thêm nước xâm xấp, đun sôi.|Kho nhỏ lửa 15 phút."],
    ["cá thu sốt cà chua", 175, 21, "fish acid nopreg", "Áp chảo cá với 1 thìa cà phê dầu mỗi mặt 3 phút.|Xào cà chua cho nhừ, thêm ít nước.|Cho cá vào om 7 phút."],
    ["cá hồi áp chảo", 210, 22, "fish", "Thấm khô cá, rắc chút muối, tiêu.|Áp mặt da trước, không cần thêm dầu, 4 phút.|Lật mặt, thêm 3–4 phút cho chín kỹ."],
    ["cá diêu hồng hấp hành", 130, 21, "fish", "Khía cá, xát chút muối và gừng.|Hấp 15 phút khi nước đã sôi.|Phủ hành lá, hấp thêm 1 phút."],
    ["cá quả kho nghệ", 150, 22, "fish salt", "Ướp cá với nghệ, chút muối, tiêu.|Thêm nước xâm xấp, đun sôi.|Kho nhỏ lửa 20 phút."],
    ["cá trắm nướng riềng", 165, 22, "fish", "Ướp cá với riềng giã, chút muối 20 phút.|Nướng nồi chiên không dầu 180 độ, 15 phút.|Lật mặt giữa chừng."],
    ["thịt lợn thăn luộc", 165, 25, "meat pork red", "Cho thịt vào nước lạnh với hành, chút muối.|Sôi thì hạ nhỏ lửa 20 phút, ủ thêm 10 phút.|Thái mỏng."],
    ["thịt lợn nạc rim nhạt", 190, 23, "meat pork red salt", "Thái miếng, ướp chút muối, tiêu, hành.|Đảo săn với 1 thìa cà phê dầu.|Thêm nửa bát nước, rim 12 phút."],
    ["thịt nạc băm sốt cà chua", 170, 18, "meat pork red acid", "Xào cà chua với 1 thìa cà phê dầu cho nhừ.|Cho thịt băm vào đảo tơi.|Thêm ít nước, đun 7 phút."],
    ["thịt nạc xào su su", 130, 14, "meat pork red", "Thái mỏng thịt, thái sợi su su.|Xào thịt chín với 1 thìa cà phê dầu.|Thêm su su, đảo 5 phút."],
    ["thịt viên hấp nấm", 160, 18, "meat pork red", "Trộn thịt nạc băm với nấm băm, hành, chút muối.|Vo viên bằng quả bóng bàn.|Hấp 15 phút."],
    ["thịt bò xào cần tỏi", 150, 18, "meat beef red", "Thái mỏng bò nạc, ướp tỏi 10 phút.|Xào bò lửa to với 1 thìa cà phê dầu cho chín.|Thêm cần tỏi, đảo 2 phút."],
    ["thịt bò xào hành tây", 160, 19, "meat beef red acid", "Thái mỏng bò nạc, ướp tỏi 10 phút.|Xào bò lửa to với 1 thìa cà phê dầu cho chín.|Thêm hành tây, đảo 2–3 phút."],
    ["thịt bò xào bông cải", 140, 17, "meat beef red", "Chần bông cải 1 phút.|Xào bò nạc lửa to với 1 thìa cà phê dầu cho chín.|Thêm bông cải, đảo 2 phút."],
    ["thịt bò hầm cà rốt", 145, 16, "meat beef red", "Chần bò nạc, thái miếng.|Hầm với gừng 60 phút, nồi áp suất 25 phút.|Thêm cà rốt, đun 15 phút."],
    ["tôm hấp gừng", 100, 22, "shell", "Rửa tôm, bỏ chỉ lưng.|Xếp gừng, hành dưới đáy nồi.|Hấp 6–8 phút tới khi tôm đỏ."],
    ["tôm rim nhạt", 135, 22, "shell salt", "Đảo tôm với 1 thìa cà phê dầu, hành khô.|Thêm chút muối, 3 thìa nước.|Rim 5 phút."],
    ["mực hấp gừng", 105, 18, "shell", "Làm sạch mực, khứa mình.|Xếp gừng, hành lên trên.|Hấp 6–7 phút."],
    ["mực xào cần tây", 125, 17, "shell", "Chần mực 30 giây.|Phi tỏi với 1 thìa cà phê dầu, xào mực 2 phút.|Thêm cần tây, đảo 2 phút."],
    ["trứng đúc thịt nạc", 185, 16, "meat pork red egg", "Đánh trứng với thịt nạc băm, hành lá, chút muối.|Láng 1 thìa cà phê dầu, đổ trứng vào.|Đậy vung lửa nhỏ, lật mặt cho chín đều."],
    ["trứng hấp nấm", 130, 11, "egg", "Đánh trứng với nấm băm, hành, ít nước.|Đổ vào bát, thêm chút muối.|Hấp 12–15 phút."],
    ["đậu phụ nhồi thịt nạc", 150, 14, "meat pork red soy", "Khoét đậu, nhồi thịt nạc băm trộn hành.|Áp chảo mặt thịt với 1 thìa cà phê dầu.|Thêm ít nước, om 10 phút."],
    ["đậu phụ sốt cà chua", 110, 9, "plant soy acid", "Áp chảo đậu với 1 thìa cà phê dầu.|Xào cà chua cho nhừ, thêm ít nước.|Cho đậu vào om 7 phút."],
    ["đậu phụ om nấm", 105, 9, "plant soy", "Thái đậu, thái nấm.|Xào nấm với 1 thìa cà phê dầu.|Cho đậu và ít nước, om 7 phút."],
    ["mì căn xào nấm", 145, 19, "plant gluten vegonly", "Xé mì căn, thái nấm.|Xào với 1 thìa cà phê dầu.|Thêm chút muối, đảo 5 phút."],
    ["tempeh áp chảo", 195, 19, "plant soy vegonly", "Thái lát mỏng, rắc chút muối.|Áp chảo với 1 thìa cà phê dầu.|Mỗi mặt 3 phút."],
    ["đậu lăng hầm cà rốt", 110, 8, "plant vegonly", "Rửa đậu lăng, thái cà rốt.|Đun với nước ngập 1 đốt tay.|Hầm 25 phút tới khi mềm."],
    ["đậu gà hầm bí đỏ", 125, 7, "plant vegonly", "Ngâm đậu gà qua đêm.|Luộc đậu 45 phút, nồi áp suất 20 phút.|Thêm bí đỏ, đun 10 phút."]
  ].map(([n, k, p, x, cook]) => ({ n, k, p, x: x.split(" "), cook }));
  /* THỰC ĐƠN HEALTHY (31/12): đạm nướng/hấp/áp chảo + salad hoặc rau củ + tinh bột nguyên cám + sốt nhẹ. Cùng cách ghi, cùng nhãn lọc với MAINS */
  const H_MAINS = [
    ["ức gà nướng sả", 160, 29, "meat chicken", "Ướp ức gà với sả băm, tỏi, chút muối 15 phút.|Nướng nồi chiên không dầu 180 độ, 15–18 phút, lật mặt giữa chừng.|Cắt chỗ dày nhất, thịt trắng hết là chín."],
    ["ức gà xé trộn rau thơm", 145, 28, "meat chicken", "Luộc ức gà 15 phút, ủ thêm 10 phút.|Xé sợi, bỏ da.|Trộn với hành tây, rau thơm, chút tiêu."],
    ["ức gà áp chảo tiêu đen", 165, 30, "meat chicken", "Thái dày 1 đốt tay, ướp tiêu đen, chút muối.|Quét 1 thìa cà phê dầu, áp chảo mỗi mặt 4–5 phút.|Để nghỉ 3 phút rồi thái."],
    ["ức gà nướng sữa chua", 155, 27, "meat chicken dairy", "Ướp ức gà với 2 thìa sữa chua không đường, tỏi, chút muối 30 phút.|Nướng 180 độ, 15–18 phút.|Lật mặt giữa chừng, nướng tới khi chín kỹ."],
    ["ức gà cuộn nấm hấp", 130, 22, "meat chicken", "Thái mỏng ức gà, rắc chút muối, tiêu.|Cuộn với nấm kim châm.|Hấp 12–15 phút tới khi chín kỹ."],
    ["cá hồi nướng chanh", 210, 22, "fish acid", "Rắc chút muối, tiêu, xếp lát chanh lên cá.|Nướng 180 độ, 12–15 phút.|Cá đục màu, tách thớ là chín."],
    ["cá basa nướng giấy bạc", 140, 19, "fish", "Ướp cá với gừng, hành, chút muối.|Gói kín giấy bạc.|Nướng 180 độ, 18–20 phút."],
    ["cá chẽm nướng thì là", 140, 23, "fish", "Ướp cá với thì là, tỏi, chút muối 10 phút.|Nướng 180 độ, 15 phút.|Lật mặt giữa chừng."],
    ["cá ngừ áp chảo", 160, 27, "fish nopreg", "Thấm khô cá, rắc chút muối, tiêu.|Quét 1 thìa cà phê dầu lên chảo.|Áp chảo mỗi mặt 4–5 phút cho chín kỹ."],
    ["cá rô phi nướng sả", 145, 23, "fish", "Ướp cá với sả băm, nghệ, chút muối 15 phút.|Nướng 180 độ, 15 phút.|Lật mặt giữa chừng."],
    ["thăn lợn nướng sả", 175, 25, "meat pork red", "Thái lát, ướp sả băm, tỏi, chút muối 20 phút.|Nướng 180 độ, 15 phút.|Lật mặt giữa chừng, nướng chín kỹ."],
    ["thịt nạc cuộn măng tây", 135, 17, "meat pork red", "Thái mỏng thịt thăn, cuộn quanh măng tây.|Quét 1 thìa cà phê dầu lên chảo.|Áp chảo 8–10 phút, lăn đều cho chín kỹ."],
    ["thăn lợn áp chảo tiêu đen", 185, 26, "meat pork red", "Thái dày 1 đốt tay, ướp tiêu đen, chút muối.|Áp chảo với 1 thìa cà phê dầu, mỗi mặt 4 phút.|Đậy vung thêm 2 phút cho chín kỹ."],
    ["thịt bò nạc áp chảo", 190, 27, "meat beef red", "Thấm khô bò, rắc tiêu, chút muối.|Quét 1 thìa cà phê dầu, áp chảo mỗi mặt 4–5 phút cho chín.|Để nghỉ 5 phút rồi thái mỏng."],
    ["bò nạc cuộn nấm kim châm", 140, 17, "meat beef red", "Trải lát bò mỏng, cuộn với nấm kim châm.|Quét 1 thìa cà phê dầu lên chảo.|Áp chảo 5–6 phút, lăn đều cho chín."],
    ["bò nạc xào ớt chuông", 145, 17, "meat beef red", "Thái mỏng bò, ướp tỏi 10 phút.|Xào lửa to với 1 thìa cà phê dầu cho chín.|Thêm ớt chuông, đảo 2 phút."],
    ["tôm nướng tỏi", 125, 23, "shell", "Rửa tôm, bỏ chỉ lưng, ướp tỏi băm.|Quét 1 thìa cà phê dầu.|Nướng 180 độ, 8 phút tới khi tôm đỏ."],
    ["tôm áp chảo ớt chuông", 110, 18, "shell", "Bóc vỏ tôm, bỏ chỉ lưng.|Áp chảo với 1 thìa cà phê dầu 3–4 phút tới khi đỏ.|Thêm ớt chuông, đảo 2 phút."],
    ["mực nướng sả", 120, 19, "shell", "Làm sạch mực, khứa mình, ướp sả băm.|Nướng 180 độ, 8–10 phút.|Lật mặt giữa chừng."],
    ["trứng cuộn cải bó xôi", 140, 10, "egg", "Chần cải bó xôi, vắt ráo, thái nhỏ.|Đánh cùng trứng, chút muối.|Láng 1 thìa cà phê dầu, rán lửa nhỏ cho chín rồi cuộn lại."],
    ["đậu phụ nướng sả", 120, 11, "plant soy", "Thái đậu miếng dày, thấm khô.|Ướp sả băm, chút muối 10 phút.|Nướng 190 độ, 12–15 phút."],
    ["trứng nướng nấm, cà chua", 125, 9, "egg acid", "Đánh trứng với nấm, cà chua thái nhỏ, chút muối.|Đổ vào khay đã láng chút dầu.|Nướng 170 độ, 15 phút cho chín hẳn."],
    ["đậu phụ áp chảo nấm", 110, 9, "plant soy", "Áp chảo đậu với 1 thìa cà phê dầu cho vàng.|Thêm nấm thái lát.|Đảo 4–5 phút."],
    ["tempeh nướng sả", 190, 19, "plant soy vegonly", "Thái lát mỏng, ướp sả băm, chút muối.|Quét chút dầu.|Nướng 180 độ, 12 phút."],
    ["mì căn nướng sả", 150, 20, "plant gluten vegonly", "Xé mì căn, ướp sả băm, chút muối.|Quét chút dầu.|Nướng 180 độ, 10 phút."],
    ["đậu lăng trộn rau thơm", 115, 9, "plant vegonly", "Rửa đậu lăng, luộc 20–25 phút tới khi mềm.|Để ráo.|Trộn với hành tây, rau thơm, chút muối."],
    ["đậu gà nướng nghệ", 160, 8, "plant vegonly", "Ngâm đậu gà qua đêm, luộc mềm 45 phút.|Trộn chút nghệ, muối, dầu.|Nướng 180 độ, 15 phút."]
  ].map(([n, k, p, x, cook]) => ({ n, k, p, x: x.split(" "), cook }));
  // 1 đĩa (~200 g), CHƯA gồm sốt: [tên, kcal, tên rau, nhãn]
  const H_VEGS = [["salad xà lách, dưa leo, cà chua", 40, "cà chua", "acid"], ["bông cải xanh và cà rốt hấp", 70, "bông cải", ""], ["salad bắp cải tím, cà rốt", 60, "bắp cải", ""], ["măng tây hấp", 45, "măng tây", ""], ["salad xà lách, dưa leo", 35, "xà lách", ""], ["đậu cô ve và cà rốt hấp", 70, "cô ve", ""], ["bí ngòi và ớt chuông nướng", 60, "ớt chuông", ""], ["cải bó xôi hấp", 45, "cải bó xôi", ""], ["salad xà lách, táo", 70, "táo", ""], ["súp lơ trắng và cà rốt hấp", 65, "súp lơ", ""]];
  const H_SAUCES = [["1 thìa cà phê dầu ô liu trộn rau", 40, 0, ""], ["2 thìa canh sốt sữa chua không đường", 25, 1, "dairy"], ["2 thìa canh sốt chanh, tỏi", 15, 0, "acid"], ["2 thìa canh sốt cà chua tươi", 15, 0, "acid"]];
  // big = chỉ dùng khi bữa không quá lớn (không ai ăn 3 bắp ngô một bữa)
  const H_CARBS = [["bát cơm gạo lứt", 165, 4, ""], ["củ khoai lang luộc (150 g)", 130, 2, "", 1], ["bát nui nguyên cám", 175, 6, "gluten"], ["bát bún gạo lứt", 140, 3, "gi"], ["bắp ngô luộc", 150, 5, "", 1]];
  // 1 đĩa rau (~200 g) · 1 bát canh (~250 ml). v = tên rau, để rau và canh trong một bữa không trùng nhau
  const VEGS = [["rau muống luộc", 45, "muống"], ["rau cải luộc", 45, "cải"], ["bắp cải luộc", 50, "bắp cải"], ["su su luộc", 50, "su su"], ["bông cải xanh hấp", 60, "bông cải"], ["đậu cô ve luộc", 60, "cô ve"], ["bí xanh luộc", 35, "bí xanh"], ["rau dền luộc", 45, "dền"], ["cải thìa hấp", 40, "cải"], ["cà rốt và su hào luộc", 65, "cà rốt"], ["rau lang luộc", 50, "rau lang"], ["mướp hấp", 40, "mướp"]];
  const SOUPS = [["canh bí xanh nấu tôm", 50, 5, "bí xanh", "shell"], ["canh rau ngót nấu thịt nạc", 65, 6, "ngót", "meat pork red nopreg"], ["canh mồng tơi", 30, 2, "mồng tơi", ""], ["canh cải xanh nấu gừng", 30, 2, "cải", ""], ["canh bí đỏ", 55, 2, "bí đỏ", ""], ["canh cà chua trứng", 60, 4, "cà chua", "egg acid"], ["canh rau dền", 30, 2, "dền", ""], ["canh bầu nấu tôm", 50, 5, "bầu", "shell"], ["canh nấm đậu phụ", 60, 5, "nấm", "soy"], ["canh su hào cà rốt", 45, 1, "cà rốt", ""], ["canh bắp cải nấu thịt nạc", 65, 6, "bắp cải", "meat pork red"], ["canh rau muống", 30, 2, "muống", ""]];
  // Bữa sáng: 1 phần vừa. Cỡ nhỏ = 3/4, to = 1 phần tư nữa
  const BREAKS = [
    ["bát", "phở gà", 410, 25, "meat chicken salt gi", "Trụng 1 vắt bánh phở.|Xếp ức gà xé, hành lá.|Chan nước dùng đã hớt mỡ, thêm giá."],
    ["phần", "khoai lang luộc kèm 1 quả trứng luộc", 300, 11, "egg", "Luộc khoai 25 phút.|Luộc trứng 10 phút."],
    ["bát", "cháo thịt nạc băm", 300, 16, "meat pork red gi", "Nấu nhừ gạo với nước.|Thêm thịt nạc băm, khuấy tơi, đun 5 phút.|Rắc hành lá."],
    ["phần", "bánh mì kẹp trứng, dưa leo", 350, 15, "egg gluten gi", "Áp chảo trứng với 1 thìa cà phê dầu.|Kẹp cùng dưa leo, rau thơm.|Không thêm bơ, pate."],
    ["bát", "bún cá", 400, 23, "fish salt acid gi", "Trụng bún.|Xếp cá hấp gỡ xương, thì là.|Chan nước dùng cà chua."],
    ["bát", "yến mạch nấu sữa với chuối", 330, 13, "dairy gluten", "Đun yến mạch với sữa không đường 5 phút.|Thái nửa quả chuối cho vào."],
    ["bát", "miến gà", 390, 24, "meat chicken salt", "Ngâm miến 10 phút rồi trụng.|Xếp ức gà xé, hành.|Chan nước dùng đã hớt mỡ."],
    ["đĩa", "bánh cuốn nhân thịt, ít hành mỡ", 360, 14, "meat pork red gi", "Mua ngoài: dặn ít hành mỡ, không lấy chả rán.|Chấm nhẹ, ăn kèm rau thơm."],
    ["phần", "bánh mì nguyên cám kẹp ức gà", 350, 27, "meat chicken gluten", "Áp chảo hoặc luộc ức gà, thái mỏng.|Kẹp cùng dưa leo, xà lách."],
    ["bát", "phở bò chín", 430, 26, "meat beef red salt gi", "Trụng 1 vắt bánh phở.|Xếp thịt bò chín, hành lá.|Chan nước dùng đã hớt mỡ."],
    ["phần", "cơm gạo lứt với cá hấp", 350, 24, "fish", "Hấp cá 12 phút với gừng.|Ăn cùng cơm gạo lứt và dưa leo."],
    ["bát", "bún mọc", 420, 21, "meat pork red salt gi", "Trụng bún.|Thả mọc vào nước dùng, đun 7 phút.|Thêm nấm, hành lá."],
    ["đĩa", "xôi đậu xanh", 390, 12, "plant gi", "Ngâm nếp và đậu 6 tiếng.|Hấp 30 phút.|Không chan mỡ hành."],
    ["bát", "cháo gà", 290, 18, "meat chicken gi", "Nấu nhừ gạo với nước.|Thêm ức gà xé, đun 5 phút.|Rắc hành lá."],
    ["bát", "bún nấm đậu phụ", 370, 14, "plant soy salt gi", "Trụng bún.|Xào nấm, đậu phụ với 1 thìa cà phê dầu.|Chan nước dùng rau củ."],
    ["phần", "cơm gạo lứt với đậu đỏ", 340, 11, "plant", "Ngâm đậu đỏ qua đêm.|Nấu cùng gạo lứt.|Ăn kèm dưa leo."],
    ["bát", "yến mạch nấu sữa đậu nành", 310, 13, "plant soy gluten", "Đun yến mạch với sữa đậu nành không đường 5 phút.|Thêm vài lát trái cây."]
  ].map(([u, n, k, p, x, cook]) => ({ u, n, k, p, x: x.split(" "), cook }));
  const H_BREAKS = BREAKS.filter((x) => /^(khoai lang|yến mạch|bánh mì nguyên cám|cơm gạo lứt)/.test(x.n)).concat([
    ["phần", "bánh mì nguyên cám kẹp trứng, xà lách", 320, 16, "egg gluten", "Áp chảo trứng với 1 thìa cà phê dầu cho chín.|Kẹp cùng xà lách, dưa leo.|Không thêm bơ, sốt béo."],
    ["bát", "sữa chua không đường với yến mạch, trái cây", 280, 13, "dairy gluten", "Cho yến mạch vào sữa chua.|Để tủ lạnh 20 phút cho mềm, hoặc để qua đêm.|Thêm vài miếng trái cây."],
    ["phần", "trứng cuộn rau củ kèm khoai lang luộc", 310, 14, "egg", "Luộc khoai 25 phút.|Đánh trứng với cà rốt, hành thái nhỏ.|Rán với 1 thìa cà phê dầu cho chín rồi cuộn."],
    ["phần", "bún gạo lứt trộn ức gà, rau thơm", 350, 26, "meat chicken gi", "Luộc ức gà, xé sợi.|Trụng bún gạo lứt, để ráo.|Trộn với rau thơm, dưa leo."],
    ["phần", "ngô luộc kèm 1 quả trứng luộc", 260, 11, "egg", "Luộc ngô 20 phút.|Luộc trứng 10 phút."],
    ["phần", "khoai lang luộc với ức gà xé", 320, 24, "meat chicken", "Luộc khoai 25 phút.|Luộc ức gà 15 phút, ủ 10 phút rồi xé.|Ăn kèm dưa leo."],
    ["phần", "bánh mì nguyên cám kẹp cá ngừ, dưa leo", 330, 24, "fish gluten nopreg salt", "Chọn cá ngừ hộp ngâm nước, để ráo.|Kẹp cùng dưa leo, xà lách.|Không thêm sốt béo."]
  ].map(([u, n, k, p, x, cook]) => ({ u, n, k, p, x: x.split(" "), cook })));
  // chữ khách tự gõ ở ô dị ứng ("nấm, cà chua, thịt bò") → bỏ mọi món có chữ đó trong tên hoặc cách nấu
  function avoidWords() {
    return (S.health.allergy || "").toLowerCase().normalize("NFC").split(/[,;./+\n]|\s(?:và|với|hoặc)\s/).map((w) => { let x = w.trim(), y; while ((y = x.replace(/^(bị|dị ứng|không ăn được|không ăn|không|kiêng|ghét|với|các|món|đồ|thịt|rau|quả)\s+/, "")) !== x) x = y; return x; }).filter((w) => w.length > 1 && !/^(ăn chay|chay|không|ko|k)$/.test(w));
  }
  function dishOk(c, tags, text) {
    const R = restr(), h = (t) => tags.includes(t), words = avoidWords(), T = " " + text.toLowerCase().replace(/[^\p{L}\d]+/gu, " ") + " ";
    if ((R.veg && (h("meat") || h("fish") || h("shell"))) || (R.noFish && h("fish")) || (R.noShell && h("shell")) || (R.noBeef && h("beef")) || (R.noPork && h("pork")) || (R.noChicken && h("chicken")) || (R.noEgg && h("egg")) || (R.noDairy && h("dairy")) || (R.noSoy && h("soy")) || (R.noGluten && h("gluten"))) return false;
    if (words.some((w) => (w === "thịt" && h("meat")) || T.includes(" " + w + " "))) return false;
    const is = (...a) => a.some((x) => hasCond(c, x));
    return !((is("gout") && (h("red") || h("shell"))) || (is("lipid", "heart", "fattyliver") && h("pork")) || (is("hypertension", "heart", "kidney") && h("salt")) || (is("reflux") && h("acid")) || (is("pregnant") && h("nopreg")) || (is("diabetes", "pcos") && h("gi")));
  }
  // xếp xen kẽ gà → cá → lợn → bò → tôm mực → trứng đậu, để hai bữa liền nhau không cùng loại
  function mixMains(L) {
    const g = [["chicken"], ["fish"], ["egg", "soy", "plant"], ["pork"], ["shell"], ["beef"]].map(() => []), key = (x) => x.x.includes("chicken") ? 0 : x.x.includes("fish") ? 1 : x.x.includes("shell") ? 4 : x.x.includes("beef") ? 5 : x.x.includes("egg") || x.x.includes("soy") || x.x.includes("plant") ? 2 : 3;
    L.forEach((x) => g[key(x)].push(x));
    const out = []; for (let i = 0; out.length < L.length; i++) g.forEach((a) => a[i] && out.push(a[i]));
    return out;
  }
  const dayNo = (d) => Math.round(Date.parse(d + "T00:00:00Z") / 864e5);
  const altOf = (d, id) => ((S.seen.mealAlt || {})[d + ":" + id] || 0);
  function altNext(d, id) { const o = S.seen.mealAlt || {}, n = {}; for (const k in o) if (k.slice(0, 10) >= dk()) n[k] = o[k]; n[d + ":" + id] = altOf(d, id) + 1; S.seen.mealAlt = n; save(); }
  // Kiểu bữa: "" = cơm nhà, "h" = healthy. Chọn ở ngày nào thì bữa đó các ngày sau theo luôn, tới khi đổi lại
  function kindOf(d, id) {
    const o = S.seen.mealKind || {}; let best = "";
    for (const k in o) if (k.slice(11) === id && k.slice(0, 10) <= d && k > best) best = k;
    return best ? o[best] : "";
  }
  function setKind(d, id, v) {
    const o = S.seen.mealKind || {}, t = dk(), n = {};
    for (const k in o) { const s = k.slice(11), at = k.slice(0, 10); if (at > t || !Object.keys(o).some((j) => j.slice(11) === s && j.slice(0, 10) <= t && j > k)) n[k] = o[k]; }
    n[d + ":" + id] = v === "h" ? "h" : ""; S.seen.mealKind = n; save();
  }
  const kindSeg = (d, s) => { if (s.id === "chieu") return ""; const h = kindOf(d, s.id) === "h"; return `<div class="seg s-kind" role="group" aria-label="Kiểu ${s.lbl}">${[["", s.id === "sang" ? "Món quen" : "Cơm nhà"], ["h", "Healthy"]].map(([v, t]) => `<button class="${h === !!v ? "on" : ""}" aria-pressed="${h === !!v}" data-act="mealKind:${d}:${s.id}:${v}">${t}</button>`).join("")}<span class="thumb" style="width:calc((100% - 4px) / 2);transform:translateX(${h ? 100 : 0}%)"></span></div>`; };
  // món thứ i trong vòng; đổi món thì nhảy tới món khác, tránh món của các bữa sát bên
  function pick(L, i, alt, near) {
    const n = L.length; if (!alt || n < 2) return L[i % n];
    const skip = new Set(); if (n > near * 2 + 3) for (let j = -near; j <= near; j++) skip.add((((i + j) % n) + n) % n); else skip.add(i % n);
    const o = []; for (let j = 1; j < n; j++) if (!skip.has((i + j) % n)) o.push(L[(i + j) % n]); o.push(L[i % n]);
    return o[(alt - 1) % o.length];
  }
  function mealBudget(c, slot) {
    const today = dk(), tg = stampTarget(c), tt = dayTotals(today);
    const open = slotsOn().filter((s) => !mealDone(today, s.id));
    const unknown = missedSlots(today).filter((s) => s.id !== slot.id);
    let k, p, why;
    if (unknown.length || !open.length) { k = tg * slot.sh; p = c.protein * slot.sh; why = unknown.length ? `${unknown.map((x) => x.lbl).join(", ")} chưa ghi nên tính theo phần chuẩn` : ""; }
    else {
      const sum = open.reduce((a, s) => a + s.sh, 0);
      k = (tg - tt.kcal) * slot.sh / sum; p = (c.protein - tt.p) * slot.sh / sum;
      why = tt.kcal ? `chia phần còn lại (${n0(tg - tt.kcal)} kcal · ${n0(Math.max(0, c.protein - tt.p))} g đạm) cho ${open.length} bữa chưa ăn` : "";
    }
    k = clamp(k, tg * slot.sh * 0.6, tg * 0.42); p = clamp(p, slot.id === "chieu" ? 8 : 15, hasCond(c, "kidney") ? 25 : 55);
    return { k: Math.round(k / 10) * 10, p: Math.round(p), why, over: tt.kcal >= tg };
  }
  function buildMeal(c, slot, day = dk(), b = mealBudget(c, slot)) {
    const it = [], dia = hasCond(c, "diabetes"), R = restr();
    const MILK = R.noDairy ? (R.noSoy ? null : "1 ly sữa đậu nành không đường (220 ml)") : "1 ly sữa tươi không đường (220 ml)";
    const add = (t, k, p, cook) => it.push({ t, k: Math.round(k), p: Math.round(p), cook });
    const no = dayNo(day), alt = altOf(day, slot.id), healthy = kindOf(day, slot.id) === "h", kid = hasCond(c, "kidney");
    // điểm càng thấp càng tốt: sát calo trước, đủ đạm sau
    const score = (k, p) => Math.abs(k - b.k) + Math.max(0, k - b.k) * 0.5 + Math.max(0, b.p - p) * (kid ? 0 : 1.5) + (kid ? Math.max(0, p - b.p) * 6 : 0);
    if (slot.id === "chieu") {
      if (!R.noDairy) add(dia ? "1 hộp sữa chua không đường" : "1 hộp sữa chua ít đường", 70, 4);
      if ((b.p > 10 || R.noDairy) && MILK) add(MILK, 130, 7);
      if (b.k > 230) add(dia ? "1 quả táo hoặc ổi (thay chuối)" : "1 quả chuối", 90, 1);
      if (b.k > 330 && !R.noNuts) add("1 nắm hạt (15 g: hạnh nhân, óc chó)", 90, 3);
    } else if (slot.id === "sang") {
      let L = (healthy ? H_BREAKS : BREAKS).filter((x) => dishOk(c, x.x, x.n + " " + x.cook));
      const big = L.filter((x) => x.k * 1.25 + (x.x.includes("egg") ? 130 : 280) >= b.k * 0.88); if (big.length) L = big; // mức cao: bỏ món quá nhẹ
      if (!L.length) L.push({ u: "phần", n: "khoai lang luộc", k: 260, p: 4, x: [], cook: "Luộc khoai 25 phút." });
      const d = pick(L, no, alt, 1), sides = [[null, 0, 0]];
      if (!d.x.includes("egg") && dishOk(c, ["egg"], "trứng")) { sides.push(["1 quả trứng luộc", 75, 6]); if (b.k > 450) sides.push(["2 quả trứng luộc", 150, 12]); }
      if (MILK && dishOk(c, [R.noDairy ? "soy" : "dairy"], "sữa")) sides.push([MILK, 130, 7]);
      const fr = [["1 quả ổi nhỏ", 70], ["1 quả táo nhỏ", 75], ["2 múi bưởi", 55], ["1 quả chuối", 100]].filter((x) => dishOk(c, /bưởi/.test(x[0]) ? ["acid"] : /chuối/.test(x[0]) ? ["gi"] : [], x[0]));
      if (fr.length) sides.push([...fr[no % fr.length], 1]);
      let best = null;
      for (const [w, q] of [["nhỏ", 0.75], ["vừa", 1], ["to", 1.25]]) for (let a = 0; a < sides.length; a++) for (let e = a; e < sides.length; e++) {
        if ((e === a && a) || (sides[a][0] && sides[e][0] && /trứng/.test(sides[a][0]) && /trứng/.test(sides[e][0]))) continue;
        const k = d.k * q + sides[a][1] + sides[e][1], v = score(k, d.p * q + sides[a][2] + sides[e][2]) + (a ? 12 : 0) + (e ? 4 : 0);
        if (!best || v < best.v) best = { v, w, q, sd: [sides[a], sides[e]] };
      }
      add(`1 ${d.u} ${best.w} ${d.n}`, d.k * best.q, d.p * best.q, d.cook);
      best.sd.forEach((x) => x[0] && add(x[0], x[1], x[2]));
    } else {
      const n = 2 * no + (slot.id === "toi" ? 1 : 0), L = mixMains((healthy ? H_MAINS : MAINS).filter((x) => dishOk(c, x.x, x.n + " " + x.cook) && (R.veg || !x.x.includes("vegonly"))));
      if (!L.length) L.push({ n: "món đạm bạn ăn được", k: 150, p: 15, x: ["plant"], cook: "" });
      const pr = pick(L, n, alt, 3), clash = (v) => pr.n.includes(v), rich = pr.k >= 185; // món đậm calo → rau, canh nhẹ
      const V = (healthy ? H_VEGS : VEGS).filter((x) => dishOk(c, (x[3] || "").split(" "), x[0]) && !clash(x[2]) && !(rich && x[1] > 50)), vg = V.length ? V[(n + alt) % V.length] : ["rau bạn ăn được", 50, ""];
      const C = healthy ? H_SAUCES.filter((x) => dishOk(c, x[3].split(" "), x[0])) : SOUPS.filter((x) => dishOk(c, x[4].split(" "), x[0]) && !clash(x[3]) && x[3] !== vg[2] && !(rich && x[1] > 35)), sp = C.length ? C[(n + alt) % C.length] : null;
      const HC = healthy ? H_CARBS.filter((x) => dishOk(c, x[3].split(" "), x[0]) && !(x[4] && b.k > 600)) : [];
      const home = dia ? (no % 2 ? ["bát cơm gạo lứt", 165, 4] : ["củ khoai lang luộc (150 g)", 130, 2]) : ["bát cơm trắng (bát ăn cơm vừa)", 195, 4];
      // healthy: xoay vòng loại tinh bột, nhưng loại nào khớp calo hơn hẳn thì được chọn trước
      const cbs = HC.length ? HC.map((_, j) => HC[(n + alt + j) % HC.length]) : [home];
      // chọn cỡ món chính (nửa lòng bàn tay = 50 g) + cơm (nửa bát) sao cho tổng sát mức calo — số tính đúng bằng lượng app ghi ra
      const k0 = vg[1] + (sp ? sp[1] : 0), p0 = 3 + (sp ? sp[2] : 0), top = pr.x.includes("plant") ? 300 : b.k > 800 ? 250 : 200;
      let best = null;
      for (let g = kid ? 50 : 100; g <= top; g += 50) for (let q = 0.5; q <= (dia ? 1.5 : b.k > 800 ? 3.5 : 2.5); q += 0.5) cbs.forEach((cb, j) => {
        const k = k0 + pr.k * g / 100 + cb[1] * q, v = score(k, p0 + pr.p * g / 100 + cb[2] * q) + (j ? 20 + j : 0);
        if (!best || v < best.v) best = { v, g, q, cb };
      });
      const cb = best.cb;
      add(`${best.g} g ${pr.n}`, pr.k * best.g / 100, pr.p * best.g / 100, pr.cook);
      add(`1 đĩa ${vg[0]}`, vg[1], 3);
      if (sp) add(healthy ? sp[0] : `1 bát ${sp[0]}`, sp[1], sp[2]);
      add(`${best.q.toString().replace(".", ",")} ${cb[0]}`, cb[1] * best.q, cb[2] * best.q);
    }
    const tk = it.reduce((a, x) => a + x.k, 0), tp = it.reduce((a, x) => a + x.p, 0);
    const notes = [];
    if (dia) notes.push("Ăn theo thứ tự <b>rau → đạm → tinh bột</b>, đi bộ 10–15' sau ăn.");
    if (hasCond(c, "hypertension") || hasCond(c, "heart") || hasCond(c, "kidney")) notes.push("<b>Ít muối:</b> không chấm thêm nước mắm/xì dầu, bỏ nước kho.");
    if (hasCond(c, "reflux") && slot.id === "toi") notes.push("Ăn xong <b>trước 19:30</b>, không nằm trong 2–3 giờ sau ăn, tránh chua cay.");
    if (hasCond(c, "gout")) notes.push("Tránh nội tạng, hải sản có vỏ, bia; uống thêm nước.");
    if (hasCond(c, "lipid") || hasCond(c, "fattyliver")) notes.push("Bỏ da, mỡ; không chiên rán.");
    if (S.health.allergy || R.veg) notes.push(`Đã tránh: ${esc([R.vegan ? "đồ động vật (thuần chay)" : R.veg ? "thịt, cá (ăn chay)" : "", /^\s*(ăn\s*)?(thuần\s*)?chay\s*$/i.test(S.health.allergy || "") ? "" : S.health.allergy].filter(Boolean).join(" · "))}.`);
    if (R.vegan) notes.push("Thuần chay: cần bổ sung <b>vitamin B12</b> (viên uống), ăn kèm đậu + ngũ cốc để đủ đạm.");
    return { b, it, tk, tp, notes };
  }
  function mealPlanCard(c) {
    const today = dk(), hr = new Date().getHours() + new Date().getMinutes() / 60;
    const on = slotsOn();
    const slot = on.find((s) => !mealDone(today, s.id) && hr < slotDue(s) + 1.5) || null;
    if (!slot) return "";
    const m = buildMeal(c, slot);
    if (m.b.over) return `<div class="sect">Gợi ý ${slot.lbl}</div><div class="card"><p class="small">Hôm nay đã ăn đủ calo mục tiêu. Nếu đói: <b>1–2 đĩa rau luộc + ${restr().veg ? "100 g đậu phụ hoặc mì căn" : "100 g ức gà/cá hoặc 2 lòng trắng trứng"}</b> (~150 kcal) — no mà không vượt nhiều.</p></div>`;
    return `<div class="sect">Gợi ý ${slot.lbl} <span class="muted" style="text-transform:none;letter-spacing:0">· nên ăn ${slot.win}</span></div><div class="card">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><h3>~${n0(m.tk)} kcal · ${n0(m.tp)} g đạm</h3><button class="btn small sec" data-act="mealSwap:${slot.id}">Đổi món</button></div>${kindSeg(today, slot)}
      ${m.b.why ? `<p class="hint">Mục tiêu bữa ~${n0(m.b.k)} kcal · ${m.b.p} g đạm — ${m.b.why}.</p>` : `<p class="hint">Mục tiêu bữa ~${n0(m.b.k)} kcal · ${m.b.p} g đạm.</p>`}
      <div class="list mt8">${m.it.map((x) => `<div class="row"><span class="t"><b style="font-weight:500">${x.t}</b></span><span class="v" style="white-space:nowrap">${n0(x.k)}<small class="muted"> kcal${x.p ? " · " + x.p + " g" : ""}</small></span></div>`).join("")}</div>
      ${m.notes.length ? `<p class="small mt8">${m.notes.join(" ")}</p>` : ""}
      <div class="btns mt12"><button class="btn small" data-act="mealSnap:${slot.id}">${ICON.cam} Ăn xong chụp lại</button></div></div>`;
  }

  /* ----- Gợi ý THỰC PHẨM BỔ SUNG (whey / omega-3 / D3K2) — đọc nhật ký ăn thật, lọc bệnh lý + thuốc + dị ứng -----
     Ăn đủ thì KHÔNG gợi ý. Link Shopee (tiếp thị liên kết) lấy từ HT_DATA.SUPP; link trống thì chỉ hiện lời khuyên. */
  const FATFISH = /cá hồi|cá thu|cá ngừ|cá mòi|cá trích|cá nục|cá saba|cá chim|salmon|mackerel|sardine|tuna/i;
  function suppAdvice(c) {
    const R = restr(), t = (S.health.meds || "").toLowerCase();
    const anticoag = /chống đông|đông máu|warfarin|sintrom|acenocoumarol|aspirin|clopidogrel|plavix|xarelto|rivaroxaban|apixaban|eliquis|dabigatran|pradaxa/.test(t);
    const days = [], today = dk();
    for (let i = 1; i <= 7; i++) { const d = dk(addDays(new Date(), -i)), a = S.food[d] || []; if (a.length >= 2) days.push({ d, a }); }
    const known = days.length >= 3;
    const pAvg = known ? days.reduce((x, y) => x + dayTotals(y.d).p, 0) / days.length : null;
    const fish = Object.keys(S.food).filter((d) => d < today && d >= dk(addDays(new Date(), -7))).reduce((n, d) => n + S.food[d].filter((m) => FATFISH.test(m.name || "")).length, 0);
    const out = [], stop = [];
    if (hasCond(c, "pregnant") || hasCond(c, "kidney")) {
      stop.push(hasCond(c, "kidney") ? "Bệnh thận mạn: <b>không tự uống whey/đạm bổ sung</b>, vitamin D cũng theo chỉ định bác sĩ thận." : "Đang mang thai/sau sinh: dùng loại bổ sung <b>bác sĩ sản kê</b>, không tự mua thêm.");
      return { out, stop, known };
    }
    const pGap = known && pAvg < c.protein * 0.85;
    out.push({ k: R.vegan || R.noDairy ? "plant" : "whey", hit: pGap,
      why: pGap ? `7 ngày qua bạn ăn trung bình <b>${n0(pAvg)} g đạm/ngày</b>, mục tiêu ${c.protein} g — thiếu ~${n0(c.protein - pAvg)} g. Ưu tiên thêm thịt/cá/trứng/đậu vào bữa; khó ăn thêm thì 1 muỗng sau buổi tập là đủ bù.`
        : `Mục tiêu ${c.protein} g đạm/ngày. Ăn đủ từ bữa chính thì <b>không cần</b>; chỉ dùng khi bận, ăn không kịp, hoặc ngay sau buổi tập.`,
      warn: R.noDairy && !R.vegan ? "Bạn tránh sữa nên gợi ý đạm thực vật thay whey." : (R.noSoy ? "Chọn loại đạm đậu Hà Lan (pea), tránh soy." : "") });
    if (anticoag) stop.push("Bạn đang dùng thuốc <b>chống đông/aspirin</b>: KHÔNG tự uống omega-3 liều cao và vitamin K2 — hỏi bác sĩ trước.");
    else {
      const fGap = known ? fish < 2 : false;
      out.push({ k: R.noFish || R.veg ? "algae" : "omega3", hit: fGap,
        why: (known ? `7 ngày qua bạn ăn cá béo (cá hồi, thu, ngừ, nục, mòi…) <b>${fish} lần</b> — nên 2 lần/tuần. ` : "Nên ăn cá béo (cá hồi, thu, ngừ, nục, mòi) 2 lần/tuần. ") + (fGap ? "Chưa đủ thì 1 viên omega-3 mỗi ngày bù được." : "Ăn đủ thì không cần viên uống."),
        warn: hasCond(c, "heart") || hasCond(c, "lipid") ? "Có bệnh tim/mỡ máu: hỏi bác sĩ liều phù hợp." : "" });
      out.push({ k: "d3k2", hit: hasCond(c, "osteoporosis"),
        why: hasCond(c, "osteoporosis") ? "Loãng xương: vitamin D giúp hấp thu canxi — <b>nên xét nghiệm vitamin D</b> rồi uống theo bác sĩ." : "Hợp người <b>làm văn phòng, ít ra nắng</b> (chơi pickleball ngoài trời thường đã đủ). Chắc nhất là xét nghiệm vitamin D trước.",
        warn: "" });
    }
    return { out, stop, known };
  }
  function suppItem(x) {
    const P = D.SUPP[x.k];
    return `<div class="row" style="align-items:flex-start"><span class="t"><b>${P.name}</b><small>${x.why.replace(/<b>/g, '<b style="display:inline;font-weight:600;color:var(--label)">')}</small><small class="muted">Liều: ${P.dose}</small>${x.warn ? `<small style="color:var(--orange)">${x.warn}</small>` : ""}</span>${P.link ? `<a class="btn small sec" style="flex:none;text-decoration:none;white-space:nowrap" href="${P.link}" target="_blank" rel="sponsored noopener">Xem Shopee</a>` : ""}</div>`;
  }
  const SUPP_FOOT = `<p class="hint mt8">Thực phẩm bổ sung không thay thế bữa ăn, không phải thuốc chữa bệnh. Nút “Xem Shopee” là link tiếp thị liên kết của PickDee — giá với bạn không đổi.</p>`;
  function suppCard(c) { // tab Dinh dưỡng — luôn hiện, có giải thích khi nào KHÔNG cần
    const A = suppAdvice(c);
    return `<div class="sect">Bổ sung — chỉ khi ăn chưa đủ</div><div class="card">${A.stop.map((t) => `<p class="small" style="color:var(--orange)">⚠️ ${t}</p>`).join("")}${A.out.length ? `<div class="list mt8">${A.out.map(suppItem).join("")}</div>` : ""}${A.known ? "" : `<p class="hint mt8">Ghi bữa ăn ≥ 3 ngày để app biết bạn thiếu gì thật.</p>`}${SUPP_FOOT}</div>`;
  }
  function suppTodayCard(c) { // trang Hôm nay — CHỈ hiện khi nhật ký cho thấy thiếu thật, ẩn được 7 ngày
    if (S.seen.suppHide && S.seen.suppHide > dk()) return "";
    const A = suppAdvice(c), hit = A.out.filter((x) => x.hit && x.k !== "d3k2");
    if (!hit.length) return "";
    return `<div class="sect">Bạn đang thiếu</div><div class="card"><div class="list">${hit.map(suppItem).join("")}</div>${SUPP_FOOT}<div class="btns mt8"><button class="btn small ghost" data-act="suppHide">Ẩn 7 ngày</button></div></div>`;
  }
  /* ----- Thông báo đẩy nhắc bữa (chạy cả khi đóng app) ----- */
  const PUSH_URL = SB_URL + "/functions/v1/body-meal-push";
  const VAPID = "BBTX2lpI1qdfCnsbAgEARxkgYeAPqmME7OnaGmx4rFzLMrhiAzK2xDS9fsswouwp4YPtEtX8TIQF68IEn6zSbgI";
  const PUSH_LIVE = true; // Edge body-meal-push + bảng body_meal_push + cron 5' đã lên prod 05/12
  const pushOK = () => PUSH_LIVE && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const pushTok = () => (rmd().tok ||= Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => (b % 36).toString(36)).join(""));
  const pushTimes = () => Object.fromEntries(slotsOn().map((s) => [s.id, (rmd().times || {})[s.id] || s.due]));
  const pushFlags = () => { const c = calc(); return c ? c.conds.map((x) => x.id).filter((x) => ["diabetes", "reflux", "gout", "kidney", "hypertension", "heart", "pregnant"].includes(x)).join(",") : ""; };
  function pushPost(body) { return fetch(PUSH_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ t: pushTok() }, body)), keepalive: true }).then((r) => r.json()).catch(() => ({ ok: false })); }
  function pushMark() { if (!rmd().push) return; const d = dk(); pushPost({ act: "mark", d, meals: slotsOn().filter((s) => mealDone(d, s.id)).map((s) => s.id) }); }
  async function pushOn() {
    if (!pushOK()) { toast("Máy này chưa hỗ trợ thông báo"); return; }
    if (isIPhone() && !isStandalone()) { toast("iPhone: Thêm vào Màn hình chính rồi mở app từ biểu tượng mới bật được thông báo"); return; }
    const perm = await Notification.requestPermission();
    if (perm !== "granted") { toast("Bạn chưa cho phép thông báo — vào Cài đặt > Thông báo > PickDee PT để bật"); return; }
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
      await navigator.serviceWorker.ready;
      const k = atob(VAPID.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (VAPID.length % 4)) % 4));
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(k, (ch) => ch.charCodeAt(0)) });
      const r = await pushPost({ act: "sub", sub: sub.toJSON(), times: pushTimes(), flags: pushFlags(), d: dk(), meals: slotsOn().filter((s) => mealDone(dk(), s.id)).map((s) => s.id) });
      if (!r.ok) throw new Error(r.error || "lỗi máy chủ");
      rmd().push = true; save(); render(); if (Sheet.el && Sheet.el.dataset.bell) bellSheet(); toast("Đã bật — quá giờ ăn mà chưa ghi, app sẽ nhắc");
    } catch (e) { toast("Chưa bật được: " + (e.message || e)); }
  }
  // 09/12: app ghi "đang bật" nhưng máy chủ 0 đăng ký (Apple báo thiết bị hết hạn → máy chủ xoá, app không biết) → mỗi lần mở app tự đăng ký lại, ≤ 1 lần/3 giờ
  async function pushHeal(force) {
    const r = rmd();
    if (!r.push || !pushOK() || (isIPhone() && !isStandalone())) return;
    if (Notification.permission !== "granted") { if (Notification.permission === "denied") { r.push = false; save(); render(); } return; }
    if (!force && Date.now() - (r.healAt || 0) < 3 * 3600e3) return;
    try {
      const reg = (await navigator.serviceWorker.getRegistration("/")) || (await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }));
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) { const k = atob(VAPID.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (VAPID.length % 4)) % 4)); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(k, (ch) => ch.charCodeAt(0)) }); }
      const res = await pushPost({ act: "sub", sub: sub.toJSON(), times: pushTimes(), flags: pushFlags(), d: dk(), meals: slotsOn().filter((s) => mealDone(dk(), s.id)).map((s) => s.id) });
      if (res.ok) { r.healAt = Date.now(); save(); }
    } catch (e) { console.warn("pushHeal", e); }
  }
  function pushOff() { pushPost({ act: "off" }); rmd().push = false; save(); render(); if (Sheet.el && Sheet.el.dataset.bell) bellSheet(); toast("Đã tắt thông báo nhắc bữa"); }
  function remindSettings() {
    const r = rmd();
    return `<div class="sect">Nhắc ghi bữa</div><div class="card">
      <p class="small">Quá giờ dưới đây mà chưa chụp/ghi bữa, app nhắc ngay ở màn Hôm nay${r.push ? " và gửi thông báo lên điện thoại" : ""}.</p>
      <div class="list mt8">${SLOTS.map((s) => `<div class="field"><label>${s.lbl[0].toUpperCase() + s.lbl.slice(1)}${s.opt ? ` <small class="muted">${slotsOn().includes(s) ? "(bật)" : "(tắt)"}</small>` : ""}</label><input type="time" data-rtime="${s.id}" value="${(r.times || {})[s.id] || s.due}"></div>`).join("")}</div>
      <div class="btns mt12" style="flex-wrap:wrap"><button class="btn small sec" data-act="remPhu">${r.phu ? "Tắt" : "Bật"} nhắc bữa phụ</button>${r.push ? `<button class="btn small sec" data-act="pushOff">Tắt thông báo</button>` : pushOK() ? `<button class="btn small" data-act="pushOn">🔔 Bật thông báo điện thoại</button>` : ""}</div>
      ${pushOK() && !r.push && isIPhone() && !isStandalone() ? `<p class="hint mt8">iPhone chỉ nhận thông báo khi mở app từ biểu tượng ngoài Màn hình chính.</p>` : ""}</div>`;
  }

  /* =============== Chuông thông báo (góc trên phải) =============== */
  const BELL_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.5a6 6 0 0 1 12 0c0 4.6 1.6 6.3 2.3 7a.6.6 0 0 1-.4 1H4.1a.6.6 0 0 1-.4-1c.7-.7 2.3-2.4 2.3-7Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>';
  const ACCT_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6"/></svg>';
  /* ----- Tài khoản PickDee PT (RIÊNG, không dính tài khoản Học viện/Shop): SĐT + mật khẩu = đăng nhập (quên → mã qua EMAIL / mã khôi phục); dữ liệu mã hoá trên máy chủ ----- */
  function acctSheet() {
    const C = S.cloud || {};
    if (!cloudOn()) {
      return Sheet.open("Tài khoản", `<div class="card" style="text-align:center"><p style="font-size:2.4rem;margin:4px 0">👤</p><h3>Chưa đăng nhập</h3><p class="small mt8">Đăng nhập bằng <b>số điện thoại + mật khẩu</b>. Dữ liệu (ảnh, InBody, cân, nhật ký) được <b>mã hoá</b> và tự sao lưu; đổi máy chỉ cần đăng nhập lại là có đủ.</p><p class="hint mt8">Tài khoản riêng của app PickDee PT — không dùng chung với Học viện/Shop PickDee.</p></div><button class="btn" data-act="acctLogin">Đăng nhập / Tạo tài khoản</button>${simpleSwitch()}`);
    }
    setTimeout(acctState, 50);
    return Sheet.open("Tài khoản", `<div class="card" id="acctBox"><h3>👤 ${esc(maskPhone(C.phone))}</h3><p class="small mt8">Đã đăng nhập · sao lưu ${C.err ? `<span style="color:var(--orange)">đang chờ gửi lại</span>` : `<span style="color:var(--green)">tự động</span>`}${C.last ? ` · lần gần nhất ${new Date(C.last).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}` : ""}</p><p class="hint mt8">Tài khoản riêng của app PickDee PT.</p></div>
      ${C.pw ? "" : `<div class="warn">${ICON.warn}<div>Chưa có <b>mật khẩu</b> — đặt ngay (kèm email) để lần sau đăng nhập tức thì và lấy lại được khi quên.</div></div><button class="btn mb8" data-act="pwSet">Đặt mật khẩu</button>`}
      <button class="btn sec" data-act="cNow">Sao lưu ngay</button>
      ${C.pw ? `<button class="btn sec mt8" data-act="pwSet">Đổi mật khẩu</button>` : ""}
      <div class="list mt12"><button class="row" data-act="emailSet"><span class="t"><b>Email khôi phục</b><small>${C.email ? esc(C.email) : "Chưa có — thêm để quên mật khẩu vẫn vào được ngay"}</small></span>${ICON.chev}</button><button class="row" data-act="newRc"><span class="t"><b>${C.rc ? "Tạo mã khôi phục mới" : "Tạo mã khôi phục"}</b><small>${C.rc ? "Đã có mã · tạo mới thì mã cũ hết dùng" : "Chưa có — dãy 12 ký tự để vào lại khi quên mật khẩu"}</small></span>${ICON.chev}</button></div>
      ${simpleSwitch()}
      <button class="btn sec mt8" style="color:var(--red)" data-act="acctOut">Đăng xuất</button>`);
  }
  function acctOutSheet() {
    if (!S.cloud.pw) return pwSetSheet("out");
    Sheet.open("Đăng xuất?", `<p class="mt0">App sẽ <b>sao lưu lần cuối</b> rồi <b>xoá dữ liệu khỏi máy này</b> (ảnh, InBody, cân, nhật ký ăn…). Đăng nhập lại bằng số <b>${esc(maskPhone(S.cloud.phone))}</b> + mật khẩu là lấy về đủ.</p><p class="small mt8" id="oMsg"></p><div class="btns mt12"><button class="btn sec" data-act="sheetClose">Huỷ</button><button class="btn" style="background:var(--red);color:#fff" id="oGo" data-act="acctOutYes">Đăng xuất</button></div>`);
  }
  async function acctOut() {
    const msg = $("#oMsg"), go = $("#oGo"); go.disabled = true; msg.style.color = ""; msg.textContent = "Đang sao lưu lần cuối…";
    // LUẬT: không được để mất dữ liệu — chưa sao lưu xong thì KHÔNG xoá
    const ok = await cloudSync(true, (i, n) => { msg.textContent = `Đang gửi ảnh ${i}/${n}…`; });
    if (!ok) { go.disabled = false; msg.style.color = "var(--red)"; msg.textContent = "Chưa sao lưu được (" + (S.cloud.err || "mất mạng") + ") — chưa đăng xuất để không mất dữ liệu. Kiểm tra mạng rồi thử lại."; return; }
    try { if (rmd().push) await pushPost({ act: "off" }); } catch (_) {}
    try { await PDB.clear(); } catch (_) {}
    localStorage.removeItem(KEY); S = structuredClone(DEF); S.seen.a2hs = 1; save();
    syncAppBadge(0); Sheet.close(); tab = "today"; render(); toast("Đã đăng xuất");
  }
  const plainTxt = (h) => String(h).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  function bellItems() {
    const c = calc(), out = [], d = dk();
    const safe = (f) => { try { f(); } catch (e) { console.warn("bell", e); } };
    safe(() => { if (cloudOn() && S.cloud.pw === 0) out.push({ k: "pw:" + d, av: "🔐", t: "<b>Đặt mật khẩu + email cho tài khoản</b> — đổi máy, cài lại app là đăng nhập lại ngay; quên mật khẩu thì nhận mã qua email.", act: ["Đặt mật khẩu", "pwSet"], red: 1 }); });
    if (!c) return out;
    safe(() => missedSlots(d).forEach((s) => out.push({ k: "meal:" + d + ":" + s.id, av: "⏰", t: `<b>Chưa ghi ${s.lbl}</b> — đã quá giờ (${s.win}).`, act: ["Chụp " + s.lbl, "mealSnap:" + s.id], red: 1 })));
    safe(() => { if (new Date().getHours() >= 5 && !sleepOf(d)) out.push({ k: "sl:" + d, av: "😴", t: "<b>Đêm qua bạn ngủ mấy giờ?</b> Ghi giờ đi ngủ – thức dậy (hoặc đeo Garmin khi ngủ) — ngủ đủ là lúc cơ bắp phục hồi và phát triển.", act: ["Ghi giấc ngủ", "sleepLog"] }); });
    safe(() => { const why = needBackup(); if (why) out.push({ k: "bk:" + d, av: "💾", t: `<b>Sao lưu dữ liệu</b> — ${why}`, act: ["Sao lưu", "backup"], red: 1 }); });
    safe(() => coachMessages().forEach((m) => { if (m.av === "💡" || m.av === "✅" || m.av === "👋") return; out.push({ k: "co:" + d + ":" + m.av, av: m.av, t: m.t, act: m.act }); }));
    safe(() => (c.flags || []).forEach((f) => out.push({ k: "fl:" + plainTxt(f.t).slice(0, 60), av: f.lv === "r" ? "⛔" : "⚠️", t: f.t, red: f.lv === "r", act: flagAct(f.t) })));
    return out;
  }
  // nút cho từng cảnh báo — bấm là tới đúng chỗ sửa
  function flagAct(t) {
    const x = plainTxt(t);
    if (/^(Ngủ|Đêm qua ngủ|\d+ đêm gần đây)/.test(x)) return ["Ghi giấc ngủ", "sleepLog"];
    if (/Hạn |Cân mục tiêu|BMI|Dưới 18 tuổi|Calo đã chạm sàn/.test(x)) return ["Xem mục tiêu", "wizard:2"];
    if (/Thuốc|thận|Mang thai/.test(x)) return ["Xem sức khoẻ", "wizard:1"];
    return ["Xem chi tiết", "tab:body"];
  }
  const bellSeen = () => (S.seen.bell2 ||= []);
  function updateBell() {
    const box = $("#navAct"); if (!box) return;
    if (simpleOn()) { box.innerHTML = `<button class="bell press acct" data-act="profile" aria-label="Hồ sơ của tôi">${ACCT_SVG}</button>`; syncAppBadge(missedSlots().length ? 1 : 0); return; }
    let n = 0; try { const seen = new Set(bellSeen()); n = bellItems().filter((x) => !seen.has(x.k)).length; } catch (e) { console.warn("bell", e); }
    syncAppBadge(n);
    box.innerHTML = `${simpleSet() && peek ? `<button class="chip on" style="height:36px" data-act="sBack">‹ Về bản đơn giản</button>` : ""}<button class="bell press acct" data-act="profile" aria-label="Hồ sơ của tôi">${ACCT_SVG}${cloudOn() && S.cloud.pw !== 0 ? "" : '<span class="adot"></span>'}</button><button class="bell press" data-act="bell" aria-label="Thông báo${n ? ` — ${n} mới` : ""}">${BELL_SVG}${n ? `<span class="bdg">${n > 9 ? "9+" : n}</span>` : ""}</button>`;
  }
  // số đỏ trên biểu tượng app ngoài màn hình chính = số chưa đọc trên chuông (sw.js đọc cache "pd-badge" khi có thông báo mới lúc app đóng)
  function syncAppBadge(n) {
    try { if ("setAppBadge" in navigator) (n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (_) {}
    try { if (window.caches) caches.open("pd-badge").then((c) => c.put("/__pd_badge", new Response(String(n)))).catch(() => {}); } catch (_) {}
  }
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", (e) => { if (e.data && e.data.type === "PICKDEE_BADGE_RESYNC") updateBell(); });
  function bellSheet() {
    const items = bellItems(), seen = new Set(bellSeen()), r = rmd();
    const unread = items.filter((x) => !seen.has(x.k)).length;
    const list = items.length
      ? `${unread ? `<div style="display:flex;justify-content:space-between;align-items:center;margin:0 4px 8px"><small class="muted">${unread} chưa đọc</small><button class="btn small sec" data-act="bellReadAll">✓ Đánh dấu tất cả đã đọc</button></div>` : ""}<div class="list">${items.map((m) => `<div class="coach press" data-bk="${esc(m.k)}"${m.act ? ` data-act="${m.act[1]}" style="cursor:pointer"` : ""}><span class="av" style="background:${m.red ? "rgba(255,59,48,.16)" : "var(--fill)"}">${m.av}</span><div style="flex:1"><p>${seen.has(m.k) ? "" : '<span class="bdot"></span>'}${m.t}</p>${m.act ? `<div class="act"><button class="btn small ${m.red ? "" : "sec"}" data-act="${m.act[1]}">${m.act[0]}</button></div>` : ""}</div></div>`).join("")}</div>`
      : `<div class="card" style="text-align:center"><p style="font-size:2rem;margin:4px 0">🔔</p><p class="small">Không có thông báo nào — bạn đang làm tốt!</p></div>`;
    const push = !pushOK() ? "" : r.push
      ? `<div class="card"><p class="small">🔔 Thông báo điện thoại <b style="color:var(--green)">đang bật</b> — quá giờ ăn mà chưa ghi, app gửi nhắc cả khi đã đóng app.</p><div class="btns mt8"><button class="btn small sec" data-act="pushOff">Tắt thông báo điện thoại</button></div></div>`
      : `<div class="card"><p class="small">Bật thông báo để được nhắc ghi bữa cả khi đã đóng app.</p>${isIPhone() && !isStandalone() ? `<p class="hint mt8">iPhone chỉ nhận thông báo khi mở app từ biểu tượng ngoài Màn hình chính.</p>` : ""}<div class="btns mt8"><button class="btn small" data-act="pushOn">🔔 Bật thông báo điện thoại</button></div></div>`;
    const body = Sheet.open("Thông báo", list + push, { onClose: () => updateBell() });
    body.closest(".sheet").dataset.bell = "1";
    // chỉ thông báo anh BẤM vào mới thành "đã xem" (mất chấm đỏ + bớt số trên chuông)
    body.addEventListener("click", (e) => {
      const row = e.target.closest("[data-bk]"); if (!row) return;
      const k = row.dataset.bk; if (!bellSeen().includes(k)) { S.seen.bell2 = [...bellSeen(), k].slice(-300); save(); }
      const dot = row.querySelector(".bdot"); if (dot) dot.remove();
      updateBell();
    });
  }
  setInterval(() => { if (!document.hidden) updateBell(); }, 60e3);

  /* =============== Lời Coach (tự động) =============== */
  function coachMessages() {
    const c = calc(); const out = [];
    const today = dk(); const hr = new Date().getHours();
    if (!c) return [{ av: "👋", t: "<b>Chào bạn, mình là Coach PickDee.</b> Cho mình 3 phút điền hồ sơ để tính BMR, TDEE và lên kế hoạch riêng cho bạn.", act: ["Bắt đầu", "wizard"] }];
    if (parqYes().length || c.conds.some((x) => x.redFlag)) out.push({ av: "🩺", t: `<b>An toàn trước tiên:</b> hồ sơ có ${parqYes().length ? parqYes().length + " câu sàng lọc trả lời CÓ" : ""}${c.conds.some((x) => x.redFlag) ? " bệnh lý cần bác sĩ" : ""}. Hãy xin bác sĩ xác nhận trước khi tập cường độ cao — lịch tập đã tự giới hạn RPE ≤ ${rpeCap()}.` });
    if (!Object.keys(S.posture).length) out.push({ av: "📐", t: "<b>Chưa kiểm tra tư thế.</b> Chụp 1 ảnh nghiêng khi đứng — mình sẽ đo 5 điểm tai–vai–hông–gối–mắt cá và thêm bài sửa vào khởi động.", act: ["Kiểm tra ngay", "tab:posture"] });
    const lastW = S.weights.slice().sort((a, b) => b.d.localeCompare(a.d))[0];
    if (!lastW || (new Date(today) - new Date(lastW.d)) / 864e5 >= 3) out.push({ av: "⚖️", t: "<b>Cân sáng nay:</b> sau khi đi vệ sinh, trước khi ăn. Cân đều mỗi sáng giúp app tự hiệu chỉnh TDEE thật của bạn.", act: ["Nhập cân nặng", "weigh"] });
    const lwa = (S.waists || []).at(-1);
    if (["fat_loss", "recomp", "weight_loss"].includes(S.goal.type) && lastW && lastW.d === today && (!lwa || (new Date(today) - new Date(lwa.d)) / 864e5 >= 7)) out.push({ av: "📏", t: "<b>Đo vòng eo tuần này:</b> thước dây ngang rốn, thở ra nhẹ. Cân có thể đứng yên do nước, nhưng eo nhỏ lại là đang mất mỡ thật.", act: ["Ghi vòng eo", "weigh"] });
    const tt = dayTotals(today);
    const s = buildPlan().sess[new Date().getDay()];
    if (s.kind !== "rest" && !(S.log[today] && S.log[today].done)) out.push({ av: "🏋️", t: `<b>Hôm nay: ${esc(s.title)}.</b> ${s.kind === "strength" ? s.items.length + " bài, ~" + S.train.minutes + " phút." : ""} Đốt thêm ước tính ~${n0(sessionKcal(s))} kcal.`, act: ["Xem buổi tập", "session:" + new Date().getDay()] });
    const ad = c.ad;
    if (ad) {
      const target = c.rate;
      const actual = ad.slopeWeek;
      const off = actual - target;
      if (Math.abs(off) > 0.2 && !(S.seen.adj === today)) {
        const fix = clamp(Math.round((-off * 7700) / 7 / 50) * 50, -300, 300);
        out.push({ av: "🔁", t: `<b>Hiệu chỉnh tự động:</b> 3 tuần qua bạn ${actual < 0 ? "giảm" : "tăng"} ${n1(Math.abs(actual))} kg/tuần, kế hoạch là ${n1(target)} kg/tuần. TDEE thật ≈ ${n0(ad.obs)} kcal. Đề xuất ${fix > 0 ? "+" : ""}${fix} kcal/ngày.`, act: ["Áp dụng", "adj:" + fix] });
      } else out.push({ av: "✅", t: `<b>Đúng lộ trình.</b> TDEE đo thực tế ≈ ${n0(ad.obs)} kcal (dữ liệu ${ad.days} ngày). Cứ giữ nhịp này.` });
    }
    const wt = S.water[today] || 0;
    if (hr >= 14 && wt < c.water * 0.5) out.push({ av: "💧", t: `<b>Mới uống ${n0(wt)} ml / ${n0(c.water)} ml.</b> Uống 1 ly 250 ml ngay bây giờ.`, act: ["+250 ml", "water:250"] });
    if (!out.length || out.length < 2) out.push({ av: "💡", t: tipOfDay() });
    return out;
  }
  function tipOfDay() {
    const tips = [
      "<b>Mỗi bữa 1 lòng bàn tay đạm</b> (thịt/cá/trứng/đậu phụ) giúp no lâu và giữ cơ.",
      "<b>Tăng tiến dần:</b> khi làm đủ số lần trên cùng của khoảng (ví dụ 12/12) ở tất cả hiệp → tăng tạ buổi sau.",
      "<b>Ngủ 7–9 giờ</b> quan trọng ngang chế độ ăn: thiếu ngủ làm tăng hormone đói ghrelin.",
      "<b>Pickleball 60' đánh đôi</b> đốt ~350–450 kcal — tính là cardio vùng 2–3.",
      "<b>Nước chấm, nước sốt, dầu xào</b> có thể thêm 150–300 kcal/bữa mà bạn không thấy.",
      "<b>Đi bộ 10' sau bữa</b> giúp hạ đường huyết và tiêu hoá tốt hơn.",
      "<b>Cân dao động 0,5–1,5 kg/ngày</b> là do nước. Nhìn đường xu hướng, đừng nhìn 1 ngày."
    ];
    return tips[new Date().getDate() % tips.length];
  }

  /* =============== CHẾ ĐỘ ĐƠN GIẢN (30/12) ===============
     Cho người không rành công nghệ: 1 màn hình, chữ to, lời thường. Bật ở Tài khoản (S.simple), máy khác giữ nguyên.
     "Bản đầy đủ" chỉ mở tạm (peek) — rời app vài phút là về màn đơn giản. Cảnh báo dị ứng/sức khoẻ KHÔNG bị giấu. */
  let peek = false;
  // chưa ai chọn: hồ sơ lập từ 30/12/2026 (người mới) tự vào bản đơn giản; hồ sơ cũ giữ giao diện đầy đủ
  const simpleSet = () => S.simple != null ? !!S.simple : (S.created || "") >= "2026-12-30";
  const simpleOn = () => simpleSet() && !peek && !!calc();
  const callName = () => String(S.profile.name || "").trim().replace(/\s+/g, " ").slice(0, 30);
  const hello = (t) => t + (callName() ? ", " + esc(callName()) : "");
  const capF = (s) => s[0].toUpperCase() + s.slice(1);
  const hrNow = () => { const n = new Date(); return n.getHours() + n.getMinutes() / 60; };
  // bữa mà ảnh chụp LÚC NÀY sẽ ghi vào: vừa quá giờ chưa lâu thì vẫn là bữa đó
  function simpleSlot() {
    const m = missedSlots().at(-1);
    return m && hrNow() - slotDue(m) < 1.5 ? m : SLOTS.find((s) => s.id === mealGuess());
  }
  const slotsLeft = () => slotsOn().filter((s) => !mealDone(dk(), s.id) && hrNow() < slotDue(s) + 1.5);
  const nextSlot = () => slotsLeft()[0] || null;
  // "120 g ức gà" → "ức gà: 1 miếng bằng lòng bàn tay"
  function plainFood(t) {
    if (/^dầu ăn/.test(t)) return "";
    if (/whey/.test(t)) return "1 hộp sữa chua Hy Lạp";
    let x = t.replace(/(\p{L})\s*\/\s*(\p{L})/gu, "$1 hoặc $2").replace(/\s*~?\d+\s*(g|ml)(?=[):])/g, "").replace(/\(\s*:\s*/g, "(").replace(/\s*\(\s*\)/g, "").replace(/\s*\(bát ăn cơm vừa\)/, "");
    const g = x.match(/^(\d+) g (.+)/);
    if (g) { const n = Math.max(0.5, Math.round(+g[1] / 100 * 2) / 2); return `${capF(g[2])}: ${n === 0.5 ? "nửa lòng bàn tay" : n === 1 ? "bằng 1 lòng bàn tay" : `bằng ${String(n).replace(".", ",")} lòng bàn tay`}`; }
    x = x.replace(/^0,5 (× )?/, "Nửa ").replace(/^([\d,]+) × /, "$1 phần ");
    // số lượng đứng đầu, đúng đơn vị: "Nửa bánh mì (1 ổ nhỏ)" → "Nửa ổ bánh mì nhỏ"
    const Q = "^(?:(Nửa|[\\d,]+)(?: phần)? )?";
    x = x.replace(new RegExp(Q + "(bánh mì|khoai lang luộc) \\(1 (ổ|củ)( nhỏ)?\\)"), (_, q, n, u, s) => `${q || 1} ${u} ${n}${s || ""}`)
      .replace(new RegExp(Q + "bánh mì nguyên cám \\(2 lát\\)"), (_, q) => `${q === "Nửa" ? 1 : q ? String(q).replace(",", ".") * 2 : 2} lát bánh mì nguyên cám`)
      .replace(new RegExp(Q + "yến mạch"), (_, q) => `${q || 1} bát yến mạch`);
    return capF(x);
  }
  // Cùng thực đơn với "nên ăn gì?"; thẻ chính chỉ nêu món chính, cơm đứng đầu
  const simpleMeal = (c, s) => buildMeal(c, s);
  function simpleDishes(c, s) {
    const a = simpleMeal(c, s).it.map((x) => plainFood(x.t)).filter((t) => t && !/^1 bát canh/i.test(t))
      .map((t) => t.replace(/\s*\([^()\d]*,[^()]*\)/, "").replace(/(rau xanh) luộc.*/, "$1")), rice = a.findIndex((t) => /^(nửa|[\d,]+) (bát|củ|bắp) /i.test(t));
    if (rice > 0) a.unshift(a.splice(rice, 1)[0]);
    return a.length ? a.slice(0, 5) : ["1 phần trái cây"];
  }
  function simpleAmount(c) {
    const today = dk(), tg = stampTarget(c), tt = dayTotals(today), left = tg - tt.kcal, s = nextSlot(), miss = missedSlots(today);
    const ahead = `<button class="s-kg s-ahead" data-act="sMenu"><b>Xem trước các bữa sau</b>${ICON.chev}</button>`;
    const box = (a, b, d) => `<div class="card s-amt"><p class="s-lb">${a}</p><p class="s-big">${b}</p>${d ? `<p class="s-sub">${d}</p>` : ""}${hasCond(c, "eating") ? "" : `<div style="margin-top:14px">${bar(tt.kcal / tg, left < -150 ? "var(--orange)" : "var(--green)")}</div>`}${ahead}</div>`;
    if (hasCond(c, "eating")) return box("Hôm nay", "Ăn đủ bữa nhé", "Ăn đều, đúng giờ là tốt nhất.");
    if (s) {
      const b = mealBudget(c, s);
      if (b.over) return box("Hôm nay", "Đã ăn đủ rồi", `Nếu đói ${s.lbl}, ăn rau luộc với chút ${restr().veg ? "đậu phụ" : "thịt nạc hoặc cá"} là vừa.`);
      const m = simpleDishes(c, s);
      return `<div class="card s-amt"><p class="s-lb">${capF(s.lbl)} nên ăn</p><ul class="s-dish">${m.map((t) => `<li>${t}</li>`).join("")}</ul>${ahead}</div>`;
    }
    if (miss.length) return box("Hôm nay", "Chưa tính được", `Vì chưa ghi ${miss.map((x) => x.lbl).join(", ")}.`);
    if (left < -150) return box("Hôm nay", "Ăn hơi nhiều", "Không sao cả. Mai ăn như bình thường, không cần nhịn.");
    if (left < 200) return box("Hôm nay", "Ăn vừa đủ", "Tốt lắm, hôm nay không cần ăn thêm.");
    return box("Hôm nay", "Ăn hơi ít", `Nếu còn đói, ăn thêm 1 quả ${hasCond(c, "diabetes") ? "ổi" : "chuối"}${restr().noEgg ? "" : " hoặc 1 quả trứng luộc"}.`);
  }
  /* Bấm thông báo 21:00 (?sync=1) → 1 màn chỉ có 1 nút, tự chuyển bước: Mở Garmin → chờ → (Lấy số nếu máy chưa có Tự động hoá) → Xong */
  let guideAt = 0;
  function guideOpen() { guideAt = Date.now(); Sheet.open("Cập nhật từ đồng hồ", ""); Sheet.el.dataset.guide = "1"; guideDraw(); }
  function guideDraw() {
    if (!Sheet.el || !Sheet.el.dataset.guide) return;
    const go = S.sync.goAt || 0, last = S.sync.last || 0, ago = Date.now() - go, st = (S.dev[dk()] || {}).s;
    const box = (t, d, b) => { Sheet.body().innerHTML = `<div class="card s-task"><h3>${t}</h3><p class="s-sub">${d}</p></div>${b}`; };
    const link = (h, act, t) => `<a class="btn s-cam" style="text-decoration:none" data-act="${act}" href="${h}">${t}</a>`;
    if (!go && last > guideAt - 10 * 60e3) return box("✅ Xong rồi", st != null ? `Hôm nay đã đi ${n0(st)} bước.` : "Đã có số mới từ đồng hồ.", `<button class="btn s-cam" data-act="sheetClose">Xong</button>`);
    if (!scFastOn()) return box("⌚ Lấy số hôm nay", "Bấm nút, chờ vài giây rồi quay lại đây.", link(scRun(), "sRun", "Lấy số"));
    if (go > last && ago < 30 * 60e3) {
      if ((S.sync.empty || 0) > go) return box("⌚ Đồng hồ chưa gửi số", "Mở Garmin lại, chờ lâu hơn một chút rồi quay lại đây.", link(scUpd(), "sGo", "Mở Garmin"));
      return S.sync.man || ago >= SYNC_WAIT ? box("⌚ Còn 1 bước nữa", "Bấm Lấy số, chờ vài giây rồi quay lại đây.", link(scRun(), "sRun", "Lấy số"))
        : box("⌚ Đang chờ số từ đồng hồ", "Khoảng 1 phút là xong. Cứ để màn hình này mở nhé.", "");
    }
    box("⌚ Lấy số hôm nay", "Bấm nút, chờ khoảng 25 giây rồi quay lại đây.", link(scUpd(), "sGo", "Mở Garmin"));
  }
  const SYNC_WAIT = 80e3; // Tự động hoá gửi số trong 15–40s; app hỏi máy chủ lần cuối ở giây 75
  // ĐÚNG 1 việc — việc quan trọng nhất lúc này
  function simpleTask(c) {
    const today = dk(), hr = hrNow(), sk = (S.seen.sTask && S.seen.sTask.d === today ? S.seen.sTask.k : []);
    const card = (ic, t, d, b) => `<div class="card s-task"><p class="s-lb">Việc nên làm bây giờ</p><h3><span aria-hidden="true">${ic}</span> ${t}</h3><p class="s-sub">${d}</p>${b ? `<div class="btns mt12">${b}</div>` : ""}</div>`;
    const btn = (a, t, sec) => `<button class="btn ${sec ? "sec" : ""}" data-act="${a}">${t}</button>`;
    const f = scanJobs().find((j) => j.fail || (j.res && !j.res.is_food));
    if (f) return card("📷", "Có 1 ảnh chưa xem được", `Ảnh chụp lúc ${hm(f.t)} chưa rõ món.`, btn("sFail:" + f.id, "Chọn ăn ít hay nhiều"));
    const m = missedSlots(today).at(-1);
    if (m) return card("🍚", `Chưa ghi ${m.lbl}`, "Còn đồ ăn thì bấm nút Chụp món ăn. Ăn xong rồi thì bấm bên dưới.", btn("mealAte:" + m.id, "Đã ăn rồi") + btn("mealSkip:" + m.id, "Không ăn", 1));
    const last = S.sync.last || 0, ev = new Date(); ev.setHours(19, 0, 0, 0);
    if (syncOn() && last && !sk.includes("w") && ((hr >= 19 && last < +ev) || Date.now() - last > 26 * 3600e3)) {
      const link = (href, act, t) => `<a class="btn" style="text-decoration:none" data-act="${act}" href="${href}">${t}</a>` + btn("sSkip:w", "Để sau", 1);
      const go = S.sync.goAt || 0, ago = Date.now() - go;
      // Máy chưa cài Tự động hoá: mở Garmin xong số không tự về → app đưa luôn nút chạy Phím tắt, không bắt đi cài
      if (scFastOn() && go > last && ago < 30 * 60e3 && !((S.sync.empty || 0) > go)) return S.sync.man || ago >= SYNC_WAIT
        ? card("⌚", "Còn 1 bước nữa", "Bấm Lấy số, chờ vài giây rồi quay lại đây.", link(scRun(), "sRun", "Lấy số"))
        : card("⌚", "Đang chờ số từ đồng hồ", "Khoảng 1 phút là xong. Cứ để màn hình này mở nhé.");
      return scFastOn() ? card("⌚", "Lấy số từ đồng hồ", "Bấm nút, chờ khoảng 25 giây rồi quay lại đây.", link(scUpd(), "sGo", "Mở Garmin"))
        : card("⌚", "Lấy số từ đồng hồ", "Bấm nút rồi chờ vài giây.", link(scUpd(), "sRun", "Lấy số"));
    }
    if (hr < 11 && !sk.includes("c") && !hasCond(c, "eating") && !(S.weights || []).some((x) => x.d > dk(addDays(new Date(), -7)))) return card("⚖️", "Cân thử một lần", "Cả tuần chưa cân. Cân buổi sáng, trước khi ăn.", btn("weigh", "Ghi cân nặng") + btn("sSkip:c", "Để sau", 1));
    const st = S.dev[today] && S.dev[today].s;
    if (hr >= 6 && hr < 21 && !sk.includes("d") && !(st >= 7000)) return card("🚶", "Đi bộ nhẹ 15 phút", `${st != null ? `Hôm nay đã đi ${n0(st)} bước. ` : ""}Đi thong thả sau bữa ăn. Thấy mệt hoặc đau thì dừng.`, btn("sSkip:d", "Đã đi rồi"));
    return `<div class="card s-task"><h3><span aria-hidden="true">✅</span> Không còn việc gì</h3><p class="s-sub">${hr >= 21 || hr < 5 ? "Nghỉ ngơi và ngủ sớm nhé." : "Hôm nay làm tốt lắm."}</p></div>`;
  }
  const redFlags = (c) => (c.flags || []).filter((f) => f.lv === "r");
  // 3 số trong ngày + 1 dòng cân nặng. Rối loạn ăn uống: không hiện số nào
  function simpleStats(c) {
    if (hasCond(c, "eating")) return "";
    const today = dk(), dv = S.dev[today], last = S.sync.last, tw = num(S.goal.targetW), kg = latestW();
    const cell = (n, l) => `<div><b>${n}</b><span>${l}</span></div>`;
    const lw = S.weights.reduce((a, w) => (!a || w.d > a.d ? w : a), null);
    const up = c.type === "muscle", aim = tw && kg != null && (up || (isLoss(c) && c.a >= 18 && !c.conds.some((x) => x.noDeficit)));
    const gap = aim ? Math.round((up ? tw - kg : kg - tw) * 10) / 10 : 0;
    const note = kg == null ? "Bấm để ghi lần đầu" : [aim ? (gap > 0 ? `Mục tiêu ${n1(tw)} kg, còn ${n1(gap)} kg` : `Đã đạt mục tiêu ${n1(tw)} kg`) : "", lw.d !== today ? `cân ngày ${fmtDM(lw.d)}` : "cân hôm nay"].filter(Boolean).join(" · ");
    const at = dv && dv.s != null && last && dk(new Date(last)) === today ? new Date(last).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "";
    return `<div class="card s-stat"><div class="s-nums">${cell(n0(dayTotals(today).kcal), "calo đã ăn")}${cell(n0(spentDay(today, c).soFar), "calo đã đốt")}${cell(n0(dv && dv.s), at ? `bước, lúc ${at}` : "bước chân")}</div>`
      + `<button class="s-kg" data-act="weigh"><span><b>Cân nặng${kg != null ? ` ${n1(kg)} kg` : ""}</b><small>${capF(note)}</small></span>${ICON.chev}</button></div>`;
  }
  function vSimple() {
    const c = calc(), today = dk(), h = new Date().getHours(); foodDay = today;
    const eat = S.food[today] || [], rf = redFlags(c), wait = scanJobs().some((j) => !j.res && !j.fail);
    const row = (a, t, d) => `<button class="row" data-act="${a}"><span class="t"><b>${t}</b>${d ? `<small>${d}</small>` : ""}</span>${ICON.chev}</button>`;
    return head(hello(h < 11 ? "Chào buổi sáng" : h < 14 ? "Chào buổi trưa" : h < 18 ? "Chào buổi chiều" : "Chào buổi tối"))
      + (callName() ? "" : `<button class="chip s-name" data-act="sName">${ICON.plus} Thêm tên của bạn</button>`)
      + simpleAmount(c)
      + `<button class="btn s-cam" data-act="mealSnap:${simpleSlot().id}">${ICON.cam} Chụp món ăn</button><button class="btn sec s-type" data-act="sType">Nhập món ăn</button>`
      + (wait ? `<p class="s-sub" style="text-align:center;margin:-4px 0 14px"><span class="spinner" style="width:16px;height:16px"></span> Đang xem ảnh vừa chụp, xong sẽ tự ghi.</p>` : "")
      + simpleStats(c)
      + simpleTask(c)
      + `<div class="list">${row("sEaten", "Hôm nay đã ăn", eat.length ? esc(eat.map((x) => x.name.replace(/ \(ước lượng.*/, "")).join(", ")) : "Chưa ghi món nào")}${rf.length ? row("sHealth", "⚠️ Lưu ý sức khoẻ", "Nên đọc một lần") : ""}${row("sMore", "Xem thêm")}</div>`
      + (showInstall() ? installCard() : "");
  }
  // Xem trước để đi chợ, chuẩn bị: các bữa còn lại hôm nay + cả ngày mai. Món ngày mai giữ nguyên khi sang ngày, chỉ lượng chỉnh theo bữa đã ăn
  function simpleMenu(again) {
    const c = calc(), today = dk(), tm = dk(addDays(new Date(), 1)), kc = Math.max(c.kcal, floorK(c)), notes = new Set(), hide = hasCond(c, "eating");
    const cardOf = (s, m, d) => {
      m.notes.forEach((n) => notes.add(n));
      if (m.b.over) return `<div class="card s-meal"><p class="s-lb">${capF(s.lbl)}</p><p class="s-sub">Hôm nay đã ăn đủ. Nếu đói thì ăn rau luộc với chút ${restr().veg ? "đậu phụ" : "thịt nạc hoặc cá"}.</p></div>`;
      const ck = m.it.find((x) => x.cook);
      return `<div class="card s-meal" data-k="${m.tk}" data-b="${m.b.k}"><div class="s-mh"><p class="s-lb">${capF(s.lbl)}${hide ? "" : ` · ${n0(Math.round(m.tk / 10) * 10)} calo`}</p>${s.id === "chieu" ? "" : `<button class="btn small sec" data-act="sSwap:${d}:${s.id}">Đổi món</button>`}</div>${kindSeg(d, s)}<ul class="s-dish">${m.it.map((x) => plainFood(x.t)).filter(Boolean).map((t) => `<li>${t}</li>`).join("")}</ul>${ck ? `<details class="s-cook"><summary>Cách nấu món chính</summary><ol>${ck.cook.split("|").map((x) => `<li>${x}</li>`).join("")}</ol></details>` : ""}</div>`;
    };
    const now = slotsLeft().map((s) => cardOf(s, simpleMeal(c, s), today)).join("");
    const next = slotsOn().map((s) => cardOf(s, buildMeal(c, s, tm, { k: Math.round(clamp(kc * s.sh, 0, kc * 0.42) / 10) * 10, p: clamp(c.protein * s.sh, s.id === "chieu" ? 8 : 15, hasCond(c, "kidney") ? 25 : 55), why: "", over: false }), tm)).join("");
    const html = `${hide ? "" : `<p class="hint">Đổi kiểu hay đổi món, app đều tự chỉnh lượng để giữ mức calo.</p>`}${now ? `<div class="sect">Hôm nay</div>${now}` : ""}<div class="sect">Ngày mai</div>${next}<p class="hint">Lượng ngày mai có thể thay đổi chút ít theo bữa đã ăn.</p>${notes.size ? `<div class="warn y">${ICON.info}<div>${[...notes].join(" ")}</div></div>` : ""}`;
    if (!again || !Sheet.el) return Sheet.open("Chuẩn bị các bữa sau", html);
    const y = Sheet.body().scrollTop, z = Sheet.el.scrollTop; Sheet.body().innerHTML = html; Sheet.body().scrollTop = y; Sheet.el.scrollTop = z;
  }
  function simpleEaten() {
    const a = S.food[dk()] || [];
    Sheet.open("Hôm nay đã ăn", (a.length ? `<div class="list">${a.map((m) => `<button class="meal press" data-act="editFood:${m.id}" style="width:100%;text-align:left">${m.thumb ? `<img src="${m.thumb}" alt="">` : `<span class="ph">🍽️</span>`}<span class="t"><b>${esc(m.name)}</b><small>${(MEALS.find((x) => x[0] === m.meal) || [, ""])[1]} · ${n0(m.kcal)} calo</small></span>${ICON.chev}</button>`).join("")}</div><p class="hint">Bấm vào món để sửa hoặc xoá.</p>` : `<p class="s-sub">Chưa ghi món nào.</p>`)
      + `<button class="btn sec mt12" data-act="sType">Nhập thêm món</button>`);
  }
  function simpleMore() {
    const d = new Date().getDay(), s = buildPlan().sess[d];
    const row = (a, t, x) => `<button class="row" data-act="${a}"><span class="t"><b>${t}</b><small>${x}</small></span>${ICON.chev}</button>`;
    Sheet.open("Xem thêm", `<div class="list">${row("weigh", "Ghi cân nặng", `Lần gần nhất: ${n1(latestW() ?? calc().w)} kg`)}${row("sleepLog", "Ghi giấc ngủ", "Đêm qua ngủ mấy giờ")}${row("session:" + d, "Bài tập hôm nay", esc(s.title))}${row("bell", "Thông báo", "Các lời nhắc của app")}${row("profile", "Hồ sơ của tôi", "Tên, sức khoẻ, mục tiêu, tài khoản")}${row("sFull", "Mở bản đầy đủ", "Nhiều số liệu hơn, tự quay về màn hình này sau")}</div>`);
  }
  const simpleSwitch = () => calc() ? "" : `<div class="list mt12"><button class="row" data-act="sToggle"><span class="t"><b>${simpleSet() ? "Tắt" : "Bật"} chế độ đơn giản</b><small>${simpleSet() ? "Quay về giao diện đầy đủ" : "Một màn hình, chữ to, lời dễ hiểu"}</small></span>${ICON.chev}</button></div>`;
  // Kết quả chụp: ĐÃ tự lưu; mọi lần chỉnh sau đó cập nhật đúng dòng đã lưu, không thêm dòng mới
  function simpleSave(pf) {
    const d = pf.d, on = d.items.filter((_, i) => pf.keep[i]), m = (k) => Math.round(d.items.reduce((a, it, i) => a + (pf.keep[i] ? (it[k] || 0) * pf.mult[i] : 0), 0));
    pf.day ||= foodDay;
    const e = { meal: pf.meal, name: d.meal_name || on.map((x) => x.name).join(", "), kcal: m("kcal"), p: m("protein"), c: m("carbs"), f: m("fat"), fiber: m("fiber"), src: "ai", thumb: pf.thumb, items: on.map((x) => x.name), parts: packParts(partsOf(pf)), ...(pf.note ? { note: pf.note } : {}) };
    const old = pf.savedId && (S.food[pf.day] || []).find((x) => x.id === pf.savedId);
    if (old) { const mv = old.meal !== e.meal; Object.assign(old, e); if (mv && S.mealMark && S.mealMark[pf.day]) delete S.mealMark[pf.day][e.meal]; save(); if (mv) pushMark(); }
    else { foodDay = pf.day; pf.savedId = uid(); addEntry(Object.assign({ id: pf.savedId }, e)); }
    return e;
  }
  function simpleResult() {
    const pf = pendingFood, d = pf.d, body = Sheet.body(); if (!body) return;
    if (pf.justRecalc) pf.size = 1; // tính lại thì khẩu phần về "ăn hết"
    const st = body.scrollTop, e = simpleSave(pf), sz = pf.size || 1;
    Sheet.el.querySelector("h2").textContent = "Đã ghi xong";
    body.innerHTML = `<div class="pose-shot" style="max-height:220px"><img src="${pf.img}" alt="" style="object-fit:cover;max-height:220px"></div>
      <div class="card s-amt"><p class="s-lb">${ICON.ok.replace("<svg", '<svg width="18" height="18" style="display:inline-block;vertical-align:-3px"')} Đã tự lưu</p><p class="s-big" style="font-size:1.5rem">${esc(e.name)}</p>${hasCond(calc(), "eating") ? "" : `<p class="s-sub">Khoảng <b>${n0(e.kcal)} calo</b></p>`}</div>
      ${(d.warnings || []).map((w) => `<div class="warn">${ICON.warn}<div>${esc(w)}</div></div>`).join("")}
      ${(d.questions || []).length ? `<div class="card">${d.questions.map((q) => `<p style="margin:0 0 8px"><b>${esc(q.q)}</b></p><div class="chips s-chips">${q.options.map((o) => `<button class="chip ${pf.peopleAns === o || (pf.ans || []).includes(o) ? "on" : ""}" data-act="fans" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`).join("")}</div>` : ""}
      <textarea id="fNote" hidden>${esc(pf.note || "")}</textarea><button class="btn sec s-re" data-act="frecalc">Tính lại</button>
      <div class="card"><p style="margin:0 0 8px"><b>Đã ăn bao nhiêu trong ảnh?</b></p><div class="chips s-chips">${[[0.5, "Một nửa"], [1, "Ăn hết"], [1.5, "Ăn thêm nữa"]].map(([n, t]) => `<button class="chip ${sz === n ? "on" : ""}" data-act="sSize:${n}">${t}</button>`).join("")}</div>
        <p style="margin:6px 0 8px"><b>Bữa nào?</b></p><div class="chips s-chips" style="margin-bottom:0">${MEALS.map(([k, t]) => `<button class="chip ${pf.meal === k ? "on" : ""}" data-act="fmeal:${k}">${t.replace("Bữa ", "")}</button>`).join("")}</div></div>
      <button class="btn" data-act="closeSheet">Xong</button>
      <div class="btns mt12"><button class="btn sec" data-act="sEdit">Sai món, sửa lại</button><button class="btn sec" style="color:var(--red)" data-act="sDel">Xoá</button></div>`;
    body.scrollTop = st; pf.justRecalc = false; render();
  }
  // ảnh đọc xong lúc đã đóng app → tự lưu luôn vào đúng ngày, đúng bữa
  function simpleAutoSave() {
    const js = scanJobs().filter((j) => j.res && j.res.is_food); if (!js.length) return 0;
    js.forEach((j) => { const it = j.res.items; foodDay = j.day || dk(); simpleSave({ d: j.res, thumb: j.thumb, meal: j.meal || mealGuess(), mult: it.map(() => 1), keep: it.map(() => true) }); });
    S.scanJobs = scanJobs().filter((j) => !js.includes(j)); foodDay = dk(); save(); return js.length;
  }
  function simpleAte(id) {
    const s = SLOTS.find((x) => x.id === id), k = stampTarget(calc()) * s.sh, hide = hasCond(calc(), "eating");
    Sheet.open(`${capF(s.lbl)} ăn cỡ nào?`, `<div class="list">${[["Ăn ít", 0.7], ["Ăn vừa", 1], ["Ăn nhiều", 1.35]].map(([n, m]) => `<button class="row" style="min-height:64px" data-act="mealEst:${id}:${m}"><span class="t"><b>${n}</b>${hide ? "" : `<small>Cả bữa khoảng ${n0(Math.round(k * m / 10) * 10)} calo</small>`}</span>${ICON.chev}</button>`).join("")}</div><button class="btn sec" data-act="addFoodFor:${id}">Nhập đúng món đã ăn</button>`);
  }
  /* =============== HỒ SƠ CỦA TÔI (30/12) — mọi thông tin người dùng ở 1 chỗ, mở bằng 👤 (cả 2 giao diện) =============== */
  function profileSheet() {
    const c = calc(); if (!c) return acctSheet();
    const n = callName(), DIET = { veg: "ăn chay", vegan: "ăn thuần chay" };
    const row = (a, t, x, tag = "") => `<button class="row" data-act="${a}"><span class="t"><b>${t}</b><small>${x}</small></span>${tag}${ICON.chev}</button>`;
    const heal = [...c.conds.map((x) => esc(x.name)), S.health.allergy ? "dị ứng/không ăn: " + esc(S.health.allergy) : "", DIET[S.health.diet] || ""].filter(Boolean).join(", ");
    const needPwd = cloudOn() && S.cloud.pw === 0;
    Sheet.open("Hồ sơ của tôi", `<div class="pf-top"><span class="pf-av">${n ? esc([...n.split(" ").at(-1)][0].toUpperCase()) : ACCT_SVG}</span><b>${esc(n) || "Chưa có tên"}</b><small>${c.male ? "Nam" : "Nữ"} · ${c.a} tuổi · ${c.h} cm · ${n1(latestW() ?? c.w)} kg</small></div>
      <div class="list">${row("pfEdit", "Thông tin cá nhân", n ? "Tên, tuổi, chiều cao" : "Thêm tên để app chào bạn")}${row("weigh", "Cân nặng", `${n1(latestW() ?? c.w)} kg`)}${row("wizard:1", "Sức khoẻ", heal || "Bệnh lý, dị ứng, chế độ ăn", parqYes().length ? '<span class="tag bad">Lưu ý</span>' : "")}${row("wizard:2", "Mục tiêu", GOALS[c.type].t + (num(S.goal.targetW) ? ` · tới ${n1(num(S.goal.targetW))} kg` : ""))}${row("wizard:3", "Lịch tập", `${S.train.days} buổi mỗi tuần`)}</div>
      <div class="list">${row("acct", "Tài khoản và sao lưu", !cloudOn() ? "Chưa đăng nhập" : `${esc(maskPhone(S.cloud.phone))} · ${needPwd ? "chưa đặt mật khẩu" : "tự sao lưu"}`, !cloudOn() || needPwd ? '<span class="tag mild">Cần làm</span>' : "")}${row("sToggle", simpleSet() ? "Tắt chế độ đơn giản" : "Bật chế độ đơn giản", simpleSet() ? "Quay về giao diện đầy đủ" : "Một màn hình, chữ to, lời dễ hiểu")}</div>`);
  }
  // sửa trên bản nháp, hợp lệ mới lưu (số sai giữa chừng không làm hỏng chỉ số)
  function profileEdit() {
    const p = S.profile, f = (id, t, v, u, o) => `<div class="field"><label for="${id}">${t}</label><input id="${id}" value="${esc(v ?? "")}" ${o}>${u ? `<span class="u">${u}</span>` : ""}</div>`;
    Sheet.open("Thông tin cá nhân", `<div class="list">${f("pfN", "Tên gọi", callName(), "", 'type="text" maxlength="30" autocomplete="given-name" autocapitalize="words" placeholder="Ví dụ: Lan"')}<div class="field"><label for="pfS">Giới tính</label><select id="pfS"><option value="f" ${p.sex === "f" ? "selected" : ""}>Nữ</option><option value="m" ${p.sex !== "f" ? "selected" : ""}>Nam</option></select></div>${f("pfA", "Tuổi", p.age, "tuổi", 'inputmode="numeric"')}${f("pfH", "Chiều cao", p.height, "cm", 'inputmode="decimal"')}${cloudOn() ? "" : f("pfP", "Số điện thoại", p.phone, "", 'type="tel" inputmode="tel" placeholder="09xx xxx xxx"')}</div><button class="btn" data-act="pfSave">Lưu</button><button class="btn sec mt8" data-act="wizard:0">Số đo khác (vòng eo, cổ…)</button>`);
  }
  function profileSave() {
    const v = (id) => (($("#" + id) || {}).value || "").trim(), a = num(v("pfA").replace(",", ".")), h = num(v("pfH").replace(",", ".")), ph = v("pfP");
    if (!(a >= 14 && a <= 90)) return toast("Tuổi từ 14 đến 90");
    if (!(h >= 120 && h <= 230)) return toast("Chiều cao từ 120 đến 230 cm");
    if (ph && !validPhone(ph)) return toast("Số điện thoại chưa đúng");
    Object.assign(S.profile, { name: v("pfN"), sex: v("pfS"), age: String(a), height: String(h) }); if (ph) S.profile.phone = validPhone(ph);
    save(); if (ph) cloudAuto(); render(); profileSheet(); toast("Đã lưu hồ sơ");
  }
  const SIMPLE_ACT = {
    profile: () => profileSheet(), pfEdit: () => profileEdit(), pfSave: () => profileSave(),
    sName: () => { Sheet.open("Tên của bạn", `<p class="s-sub" style="margin:0 0 12px">App sẽ chào bằng tên này mỗi khi mở.</p><div class="list"><div class="field"><label for="nmIn">Tên gọi</label><input id="nmIn" type="text" maxlength="30" autocomplete="given-name" autocapitalize="words" placeholder="Ví dụ: Lan" value="${esc(callName())}" style="width:60%"></div></div><button class="btn" data-act="sNameSave">Lưu</button>`); setTimeout(() => { const i = $("#nmIn"); i && i.focus(); }, RM ? 50 : 380); },
    sNameSave: () => { const v = $("#nmIn").value.trim(); if (!v) return toast("Nhập tên trước nhé"); S.profile.name = v; save(); Sheet.close(); render(); toast("Chào " + callName()); },
    sToggle: () => { S.simple = simpleSet() ? 0 : 1; peek = false; save(); Sheet.close(); render(); scrollTo(0, 0); toast(S.simple ? "Đã bật chế độ đơn giản" : "Đã về giao diện đầy đủ"); },
    sFull: () => { peek = true; tab = "today"; Sheet.close(); render(); scrollTo(0, 0); },
    sBack: () => { peek = false; Sheet.el && Sheet.close(); render(); scrollTo(0, 0); },
    sMenu: () => simpleMenu(), sEaten: () => simpleEaten(), sMore: () => simpleMore(),
    sGo: () => { S.sync.goAt = Date.now(); saveNow(); }, sRun: () => { S.sync.runAt = Date.now(); saveNow(); }, // rời app ngay → ghi liền
    sSwap: (d, id) => { altNext(d, id); render(); simpleMenu(true); },
    sHealth: () => Sheet.open("Lưu ý sức khoẻ", redFlags(calc()).map(warnBox).join("") + `<button class="btn" data-act="sheetClose">Đã đọc</button>`),
    sSkip: (k) => { const d = dk(), o = S.seen.sTask; S.seen.sTask = { d, k: [...(o && o.d === d ? o.k : []), k] }; save(); render(); },
    sFail: (id) => { const j = scanJobs().find((x) => x.id === id); S.scanJobs = scanJobs().filter((x) => x.id !== id); save(); render(); if (j && (j.day || dk()) === dk()) simpleAte(j.meal || simpleSlot().id); else toast("Đã bỏ qua ảnh cũ"); },
    sSize: (n) => { const pf = pendingFood; if (!pf) return; const r = +n / (pf.size || 1); pf.size = +n; pf.mult = pf.mult.map((x) => x * r); renderFoodResult(); },
    sEdit: () => { const pf = pendingFood; if (!pf) return; simpleSave(pf); const its = partsOf(pf); composer({ id: pf.savedId, day: pf.day, meal: pf.meal, name: pf.d.meal_name, names0: its.map((x) => x.name).join("|"), items: its, warn: (pf.d.warnings || []).slice(0, 3) }); },
    sDel: () => { const pf = pendingFood; if (pf && pf.savedId) S.food[pf.day] = (S.food[pf.day] || []).filter((x) => x.id !== pf.savedId); pendingFood = null; save(); Sheet.close(); render(); toast("Đã xoá"); }
  };

  /* =============== Khung hiển thị =============== */
  let tab = (location.hash || "").replace("#", "") || "today";
  if (!["today", "body", "posture", "train", "food"].includes(tab)) tab = "today";
  let foodDay = dk();
  const TITLES = { today: "Hôm nay", body: "Chỉ số & mục tiêu", posture: "Tư thế", train: "Tập luyện", food: "Dinh dưỡng" };

  function render() {
    const sm = simpleOn(); document.documentElement.classList.toggle("simple", sm);
    document.querySelectorAll(".tab").forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    $("#navTitle").textContent = sm ? TITLES.today : TITLES[tab];
    const html = sm ? vSimple() : { today: vToday, body: vBody, posture: vPosture, train: vTrain, food: vFood }[tab]();
    const app = $("#app");
    app.innerHTML = `<div class="view">${html}<p class="foot">Thông tin mang tính tham khảo, không thay thế chẩn đoán y khoa.<br>${cloudOn() ? "Dữ liệu lưu trên máy bạn + bản sao lưu mã hoá chỉ bạn mở được" : "Dữ liệu chỉ lưu trên máy bạn"} · PickDee Coach</p></div>`;
    requestAnimationFrame(() => app.querySelectorAll(".bar i[data-w]").forEach((i) => (i.style.transform = `scaleX(${i.dataset.w})`)));
    try { updateBell(); } catch (e) {}
    hydratePhotos();
    navObs();
  }
  function navObs() {
    const t = $("#app .large"); const nav = $("#nav");
    if (!t) { nav.classList.add("solid"); return; }
    if (window._io) window._io.disconnect();
    window._io = new IntersectionObserver(([e]) => nav.classList.toggle("solid", !e.isIntersecting), { rootMargin: "-56px 0px 0px 0px" });
    window._io.observe(t);
  }
  const head = (title, sub) => `<h1 class="large">${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}`;
  const bar = (v, color) => `<div class="bar"><i data-w="${clamp(v, 0, 1)}" style="background:${color};transform:scaleX(0)"></i></div>`;
  function ring(val, max, color, label, sub) {
    const r = 56, C = 2 * Math.PI * r, p = clamp(max ? val / max : 0, 0, 1);
    const over = val > max;
    return `<div class="ring"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="${r}" stroke="var(--fill)"/><circle cx="66" cy="66" r="${r}" stroke="${over ? "var(--red)" : color}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" style="transition:stroke-dashoffset .7s cubic-bezier(.2,.8,.2,1)"/></svg><div class="c"><b>${label}</b><small>${sub}</small></div></div>`;
  }
  function seg(path, opts, rerender) {
    const cur = String(getP(path)); const i = Math.max(0, opts.findIndex((o) => String(o[0]) === cur));
    return `<div class="seg" role="radiogroup">${opts.map((o) => `<button role="radio" aria-checked="${String(o[0]) === cur}" class="${String(o[0]) === cur ? "on" : ""}" data-act="seg" data-bind="${path}" data-val="${esc(o[0])}" ${rerender ? 'data-re="1"' : ""}>${o[1]}</button>`).join("")}<span class="thumb" style="width:calc((100% - 4px) / ${opts.length});transform:translateX(${i * 100}%)"></span></div>`;
  }
  function fld(label, path, unit = "", o = {}) {
    const v = getP(path) ?? "";
    return `<div class="field"><label for="f-${path}">${label}</label><input id="f-${path}" data-bind="${path}" type="${o.type || "number"}" inputmode="${o.type === "tel" ? "tel" : o.type === "date" || o.type === "text" ? "text" : "decimal"}" ${o.step ? `step="${o.step}"` : 'step="any"'} placeholder="${o.ph || ""}" value="${esc(v)}" ${o.min ? `min="${o.min}"` : ""}>${unit ? `<span class="u">${unit}</span>` : ""}</div>`;
  }
  const warnBox = (f) => `<div class="warn ${f.lv === "r" ? "" : f.lv === "g" ? "g" : "y"}">${f.lv === "r" ? ICON.warn : f.lv === "g" ? ICON.ok : ICON.info}<div>${f.t}</div></div>`;

  /* ----- Hôm nay ----- */
  function vToday() {
    const c = calc();
    const hi = new Date().getHours();
    const greet = hi < 11 ? "Chào buổi sáng" : hi < 14 ? "Chào buổi trưa" : hi < 18 ? "Chào buổi chiều" : "Chào buổi tối";
    let h = head(hello(greet), new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long" }));
    if (!c) {
      h += `<div class="hero"><h2>Huấn luyện viên cá nhân<br>+ chuyên gia dinh dưỡng<br>trong điện thoại của bạn</h2><p>BMR · TDEE · sàng lọc bệnh lý · chấm tư thế bằng ảnh · lịch tập kháng lực, cardio, Pickleball · chụp món ăn tính calo.</p><button class="btn" data-act="wizard">Bắt đầu đánh giá — 3 phút</button>${isStandalone() && isIPhone() ? `<button class="btn sec mt8" style="background:rgba(255,255,255,.14);color:#fff" data-act="xferPaste">Đã dùng trong Safari? Dán dữ liệu</button>` : ""}<button class="btn sec mt8" style="background:rgba(255,255,255,.14);color:#fff" data-act="cRestoreOpen">Đã sao lưu? Lấy lại dữ liệu</button></div>`;
      h += `<div class="list">${[["1", "Hồ sơ cơ thể", "Tuổi, chiều cao, cân nặng, số đo → BMR, TDEE, % mỡ"], ["2", "Sức khoẻ & bệnh lý", "Sàng lọc PAR-Q+, bệnh lý, chấn thương"], ["3", "Mục tiêu cụ thể", "Tăng cơ · giảm mỡ · giảm cân — có ngày, có số"], ["4", "Bộ môn & lịch", "Kháng lực · cardio · Pickleball"], ["5", "Tư thế & món ăn", "Chụp ảnh — máy tự chấm và tính calo"]].map((r) => `<div class="row"><span class="ico" style="background:var(--label);color:var(--bg2);font-weight:700">${r[0]}</span><span class="t"><b>${r[1]}</b><small>${r[2]}</small></span></div>`).join("")}</div>`;
      return h;
    }
    const today = dk(); const tt = dayTotals(today); const ex = doneKcal(today, buildPlan().sess[new Date().getDay()]);
    const tg = stampTarget(c); const left = tg - tt.kcal;
    h += `<div class="card"><div class="ring-wrap">${ring(tt.kcal, tg, "var(--accent)", n0(Math.abs(left)), left >= 0 ? "kcal còn lại" : "kcal vượt")}<div class="legend">
      <div><span>Mục tiêu</span><b>${n0(tg)}</b></div><div><span>Đã ăn</span><b>${n0(tt.kcal)}</b></div><div><span>Đã tập</span><b>${ex ? n0(ex) : "–"}</b></div>
      <div><span>Đạm</span><b>${n0(tt.p)}/${c.protein} g</b></div></div></div><p class="hint mt8">Mục tiêu calo đã tính sẵn các buổi tập trong tuần — ngày tập không cần ăn bù thêm.</p>${syncOn() && S.dev[today] ? `<p class="small mt8">⌚ Hôm nay: ${S.dev[today].s != null ? n0(S.dev[today].s) + " bước · " : ""}${S.dev[today].a != null ? n0(S.dev[today].a) + " kcal vận động" : ""}${S.dev[today].x ? `<br>🏅 ${wkLine(S.dev[today].x)}` : ""} <span class="muted">(${devAtLine(today)})</span> <a href="${scUpd()}" style="color:var(--accent);text-decoration:none;font-weight:600;white-space:nowrap">↻ Cập nhật</a></p>${devStale(today) ? `<p class="hint mt8" style="color:var(--accent)">⚠️ Đồng hồ chưa có số mới từ ${hm(S.sync.at[today])} — ${scFastOn() ? "bấm <b>↻ Cập nhật</b> để mở Garmin Connect, chờ ~25 giây cho đồng hồ đẩy số, rồi thoát Connect — số tự gửi về PickDee." : `mở ${S.sync.device === "garmin" ? "<b>Garmin Connect</b>" : "app của đồng hồ"} chờ đồng bộ xong, rồi bấm <b>Cập nhật</b>.`}</p>` : ""}` : syncOn() ? `<p class="small mt8">⌚ Hôm nay đồng hồ chưa gửi số <a href="${scUpd()}" style="color:var(--accent);text-decoration:none;font-weight:600;white-space:nowrap">↻ Cập nhật</a></p>` : ""}</div>`;
    h += remindCard(c);
    h += sleepCard();
    h += backupNag();
    h += mealPlanCard(c);
    h += suppTodayCard(c);
    h += energyCards(c);
    if (showInstall()) h += installCard();
    if (syncOn()) {
      if (!S.sync.last) h += `<button class="row card" style="width:100%" data-act="syncOpen"><span class="t"><b>⌚ Kết nối đồng hồ — làm 1 lần</b><small>Để app tự lấy calo, bước chân, cân nặng mỗi ngày</small></span>${ICON.chev}</button>`;
      else if (Date.now() - S.sync.last > 26 * 3600e3) h += `<a class="btn mt8" style="text-decoration:none;display:block;text-align:center" href="${scUpd()}">⌚ Cập nhật số từ đồng hồ</a><p class="hint" style="text-align:center">Đồng hồ chưa gửi số từ ${new Date(S.sync.last).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })} — ${(S.sync.empty || 0) > S.sync.last && S.sync.device === "garmin" ? `Phím tắt vẫn chạy (kiểm lúc ${hm(S.sync.empty)}) nhưng <b>Garmin Connect chưa gửi số sang Sức khoẻ</b>. Bấm nút trên, chờ Connect đồng bộ xong rồi thoát ra.` : "tự đồng bộ có thể đã tắt. Bấm 1 lần để lấy số."}</p>`;
      else h += `<p class="hint mt8" style="text-align:center">⌚ Tự đồng bộ đồng hồ · lần cuối ${new Date(S.sync.last).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })} · <a href="${scUpd()}" style="color:var(--accent);font-weight:600">Cập nhật ngay</a></p>`; // tự động hoá iPhone chạy khi đóng Connect → không cần nút to
    }
    h += `<div class="list">${coachMessages().map((m) => `<div class="coach"><span class="av" style="background:var(--fill)">${m.av}</span><div><p>${m.t}</p>${m.act ? `<div class="act"><button class="btn small ${m.act[1] === "wizard" ? "" : "sec"}" data-act="${m.act[1]}">${m.act[0]}</button></div>` : ""}</div></div>`).join("")}</div>`;
    const s = buildPlan().sess[new Date().getDay()];
    h += calCard();
    h += `<div class="sect">Buổi tập hôm nay</div><div class="list"><button class="row" data-act="session:${new Date().getDay()}"><span class="daybox today"><small>${WD[new Date().getDay()]}</small><b>${new Date().getDate()}</b></span><span class="t"><span class="kind k-${s.kind}">${kindName(s.kind)}</span><b>${esc(s.title)}</b><small>${s.kind === "rest" ? "Đi bộ + giãn cơ" : `${s.items.length} phần · ${kcalLabel(today, s)}`}${S.log[today] && S.log[today].done ? " · ✓ đã xong" : ""}</small></span>${ICON.chev}</button></div>`;
    h += `<div class="grid2"><button class="stat press" data-act="scanFood"><small>Ghi bữa ăn</small><b style="display:flex;align-items:center;gap:8px;font-size:1.25rem;margin-top:6px">${ICON.cam} Chụp món</b></button><button class="stat press" data-act="weigh"><small>Cân nặng</small><b>${n1(latestW() ?? c.w)}<em>kg</em></b></button></div>`;
    const wt = S.water[today] || 0;
    h += `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><div><h3>Nước</h3><p class="hint">${n0(wt)} / ${n0(c.water)} ml</p></div><button class="btn small sec" data-act="water:250">+250 ml</button></div><div class="water mt12">${Array.from({ length: Math.ceil(c.water / 250) }, (_, i) => `<i class="${i < wt / 250 ? "on" : ""}"></i>`).join("")}</div></div>`;
    return h;
  }
  const kindName = (k) => ({ strength: "Kháng lực", cardio: "Cardio", pb: "Pickleball", rest: "Hồi phục" }[k]);
  const latestW = () => { const w = S.weights.slice().sort((a, b) => b.d.localeCompare(a.d))[0]; return w ? w.kg : null; };

  /* ----- Chỉ số & mục tiêu ----- */
  function vBody() {
    const c = calc();
    let h = head("Chỉ số & mục tiêu", "BMR · TDEE · thành phần cơ thể · lộ trình");
    if (!c) return h + `<div class="card"><h3>Chưa có hồ sơ</h3><p class="hint">Điền hồ sơ để xem toàn bộ chỉ số.</p><button class="btn mt12" data-act="wizard">Điền hồ sơ</button></div>`;
    c.flags.forEach((f) => (h += warnBox(f)));
    const [bt, bs] = bmiTag(c.bmi);
    h += `<div class="grid2 w4">
      <div class="stat"><small>BMR</small><b>${n0(c.bmr)}<em>kcal</em></b><p>Năng lượng khi nằm yên</p></div>
      <div class="stat"><small>TDEE</small><b>${n0(c.tdee)}<em>kcal</em></b><p>${c.ad ? "Đã hiệu chỉnh thực tế" : c.dv ? `Có số đồng hồ ${c.dv.days} ngày` : c.manual ? "Hệ số vận động ×" + c.af : `Sinh hoạt ${n0(c.bmr * c.neat)} + tập ~${n0(c.exDay)}/ngày`}</p></div>
      <div class="stat"><small>BMI</small><b>${n1(c.bmi)}</b><p><span class="tag ${bs}">${bt}</span></p></div>
      <div class="stat"><small>% mỡ ${S.profile.bf ? "" : "(US Navy)"}</small><b>${c.bf != null ? n1(c.bf) + "<em>%</em>" : "–"}</b><p>${c.bf != null ? `<span class="tag ${bfTag(c.bf, c.male)[1]}">${bfTag(c.bf, c.male)[0]}</span>` : "Nhập vòng eo, cổ" + (c.male ? "" : ", mông")}</p></div>
    </div>`;
    h += `<div class="list">
      <div class="row"><span class="t"><b>Mifflin-St Jeor</b><small>Công thức BMR chính xác nhất cho đa số người</small></span><span class="v">${n0(c.mifflin)} kcal</span></div>
      ${c.katch ? `<div class="row"><span class="t"><b>Katch-McArdle</b><small>Dựa trên khối nạc ${n1(c.lbm)} kg</small></span><span class="v">${n0(c.katch)} kcal</span></div>` : ""}
      <div class="row"><span class="t"><b>Khối nạc (LBM)</b><small>Cơ, xương, nước — phải GIỮ khi giảm cân</small></span><span class="v">${c.lbm ? n1(c.lbm) + " kg" : "–"}</span></div>
      <div class="row"><span class="t"><b>Vòng eo / chiều cao</b><small>&lt; 0,5 là an toàn tim mạch</small></span><span class="v">${c.wa ? `<span class="tag ${c.wa / c.h < 0.5 ? "ok" : c.wa / c.h < 0.58 ? "mild" : "bad"}">${n1(c.wa / c.h)}</span>` : "–"}</span></div>
      <div class="row"><span class="t"><b>Nhịp tim tối đa</b><small>Tanaka 208 − 0,7 × tuổi</small></span><span class="v">${c.hrmax} bpm</span></div>
      ${c.ad ? `<div class="row"><span class="t"><b>TDEE thực tế (tự đo)</b><small>Từ ${c.ad.days} ngày ăn + cân nặng · công thức ${n0(c.tdeeF)}</small></span><span class="v">${n0(c.ad.obs)} kcal</span></div>` : `<div class="row"><span class="t"><b>TDEE thực tế</b><small>Ghi ăn ≥ 10 ngày + cân ≥ 4 lần trong 3 tuần → app tự đo</small></span><span class="v">Đang thu thập</span></div>`}
    </div>`;

    // Mục tiêu cụ thể
    const G = GOALS[c.type];
    const sign = c.rate < 0 ? "giảm" : "tăng";
    const endM = c.milestones.at(-1);
    h += `<h2 class="sect-h">Mục tiêu của bạn</h2><div class="card"><span class="tag" style="background:var(--accent);color:#111">${G.t}</span><p class="goalline mt8">${goalSentence(c)}</p>${S.goal.why ? `<p class="hint mt8">Lý do: “${esc(S.goal.why)}”</p>` : ""}<button class="btn sec small mt12" data-act="wizard:2">Sửa mục tiêu</button></div>`;
    h += `<div class="card"><h3>Mỗi ngày</h3><p class="hint">Tự tính lại khi cân nặng thay đổi</p>
      <div class="grid3 mt12"><div><small class="muted small">Calo</small><div style="font-size:1.5rem;font-weight:700;letter-spacing:-.02em">${n0(c.kcal)}</div><small class="muted small">${c.delta >= 0 ? "+" : ""}${n0(c.delta)} so với TDEE</small></div>
      <div><small class="muted small">Bước chân</small><div style="font-size:1.5rem;font-weight:700;letter-spacing:-.02em">${n0(c.steps)}</div><small class="muted small">bước/ngày</small></div>
      <div><small class="muted small">Nước</small><div style="font-size:1.5rem;font-weight:700;letter-spacing:-.02em">${n1(c.water / 1000)} L</div><small class="muted small">ngày có tập +0,5 L</small></div></div>${cycRange(c)}
      <div class="macro mt12">${[["Đạm", c.protein, "var(--red)", `${n1(c.pgk)} g/kg`], ["Tinh bột", c.carbs, "var(--accent)", ""], ["Chất béo", c.fat, "var(--blue)", ""]].map((m) => `<div><small><span>${m[0]}</span><b>${m[1]} g</b></small>${bar(1, m[2])}<small class="mt8" style="margin:6px 0 0">${m[3] || n0((m[1] * (m[0] === "Chất béo" ? 9 : 4) / c.kcal) * 100) + "% calo"}</small></div>`).join("")}</div>
      <p class="hint mt12">Chất xơ ≥ ${c.fiber} g · ngủ 7–9 giờ · ${c.rate ? `${sign} ~${n1(Math.abs(c.rate))} kg/tuần` : "giữ cân, đổi thành phần cơ thể"}</p></div>`;
    if (c.milestones.length) {
      h += `<div class="card"><h3>Lộ trình theo mốc</h3><p class="hint">Ước tính — app so với cân thật mỗi tuần và tự chỉnh</p><table class="tbl mt8"><tr><th>Tuần</th><th>Ngày</th><th>Cân</th>${c.bf != null ? "<th>% mỡ</th>" : ""}${c.wa ? "<th>Eo</th>" : ""}</tr>${c.milestones.map((m) => `<tr><td>${m.wk}</td><td>${fmtDM(m.date)}</td><td>${n1(m.kg)} kg</td>${c.bf != null ? `<td>${n1(m.bf)}%</td>` : ""}${c.wa ? `<td>${n1(m.waist)} cm</td>` : ""}</tr>`).join("")}</table></div>`;
    }
    h += `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><div><h3>Cân nặng</h3><p class="hint">${S.weights.length} lần ghi · đường vàng = xu hướng</p></div><button class="btn small" data-act="weigh">Ghi cân</button></div>${weightChart(c)}${waistLine()}</div>`;

    h += progressCards(c);

    // Sức khoẻ
    const py = parqYes();
    h += `<h2 class="sect-h">Sức khoẻ</h2><div class="list">
      <button class="row" data-act="wizard:1"><span class="t"><b>Sàng lọc PAR-Q+</b><small>${py.length ? py.length + " câu trả lời CÓ — cần bác sĩ xác nhận" : Object.keys(S.health.parq).length ? "Không có dấu hiệu cần lưu ý" : "Chưa trả lời"}</small></span>${py.length ? '<span class="tag bad">Lưu ý</span>' : ""}${ICON.chev}</button>
      <button class="row" data-act="wizard:1"><span class="t"><b>Bệnh lý & chấn thương</b><small>${c.conds.length ? c.conds.map((x) => x.name).join(", ") : "Không"}</small></span>${ICON.chev}</button>
    </div>`;
    c.conds.forEach((x) => { h += `<div class="card"><h3>${x.name}</h3>${x.train ? `<p class="small mt8"><b>Tập:</b> ${x.train}</p>` : ""}${x.food ? `<p class="small mt8"><b>Ăn:</b> ${x.food}</p>` : ""}</div>`; });
    h += `<h2 class="sect-h">Hồ sơ</h2><div class="list">
      <button class="row" data-act="wizard:0"><span class="t"><b>Cơ thể</b><small>${c.male ? "Nam" : "Nữ"} · ${c.a} tuổi · ${c.h} cm · ${n1(c.w)} kg</small></span>${ICON.chev}</button>
      <button class="row" data-act="wizard:3"><span class="t"><b>Bộ môn & lịch tập</b><small>${S.train.days} buổi/tuần · ${S.train.minutes}' · ${S.train.sports.map((x) => ({ strength: "Kháng lực", cardio: "Cardio", pickleball: "Pickleball" }[x])).join(", ")}</small></span>${ICON.chev}</button>
      ${!isStandalone() ? `<button class="row" data-act="a2hs"><span class="t"><b>Thêm app ra Màn hình chính</b><small>Giữ dữ liệu lâu dài trên máy</small></span>${ICON.chev}</button>` : ""}
      <button class="row" data-act="backup"><span class="t"><b>Sao lưu dữ liệu</b><small>${cloudOn() ? "☁️ Tự động đang bật" + (S.cloud.last ? " · " + new Date(S.cloud.last).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "") : S.backup && S.backup.at ? "Lần gần nhất " + new Date(S.backup.at).toLocaleDateString("vi-VN") + " · chưa bật tự động" : "Chưa sao lưu — bật tự động để giữ ảnh & InBody"}</small></span>${ICON.chev}</button>
      <button class="row" data-act="import"><span class="t"><b>Khôi phục từ file</b></span>${ICON.chev}</button>
      <button class="row" data-act="reset"><span class="t"><b style="color:var(--red)">Xoá toàn bộ dữ liệu</b></span></button>
    </div>`;
    return h;
  }

  /* =============== TIẾN ĐỘ: ảnh Before–After + phiếu InBody ===============
     Ảnh lưu TRÊN MÁY (IndexedDB — không giới hạn 5MB như localStorage), không gửi lên máy chủ.
     Phiếu InBody: ảnh gửi Edge body-inbody-scan (Gemini đọc số) rồi bỏ; chỉ giữ SỐ trong S.inbody. */
  const PDB = {
    db: null,
    open() { return this.db || (this.db = new Promise((res, rej) => { const r = indexedDB.open("pd_hinhthe_photos", 1); r.onupgradeneeded = () => r.result.createObjectStore("p"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
    async op(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction("p", mode); const q = fn(t.objectStore("p")); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); },
    put(k, v) { return this.op("readwrite", (st) => st.put(v, k)); },
    get(k) { return this.op("readonly", (st) => st.get(k)); },
    del(k) { return this.op("readwrite", (st) => st.delete(k)); },
    clear() { return this.op("readwrite", (st) => st.clear()); }
  };

  /* =============== SAO LƯU — dữ liệu CHỈ nằm trên máy khách nên phải sao lưu chắc =============== 
     File sao lưu v2 = { app, v:2, at, data:S, photos:{id: dataURL} } — có ĐỦ hồ sơ, cân, eo, InBody, nhật ký ăn, tư thế VÀ ảnh Before–After.
     iPhone: chia sẻ file → "Lưu vào Tệp" → iCloud Drive (đổi máy/xoá app vẫn còn). Nhắc sao lưu khi có dữ liệu mới. */
  async function packAll() {
    const photos = {};
    for (const p of S.photos || []) { try { const v = await PDB.get(p.id); if (v) photos[p.id] = v; } catch (_) {} }
    return { app: "pd_hinhthe", v: 2, at: new Date().toISOString(), data: Object.assign({}, S, { cloud: undefined }), photos };
  }
  // trả về số ảnh đã khôi phục; chấp nhận file cũ (chỉ có S) và file mới
  async function restoreAll(j, fromSafari) {
    const data = j && j.app === "pd_hinhthe" ? j.data : j;
    if (!data || !data.profile) throw new Error("bad");
    let n = 0;
    for (const [k, v] of Object.entries((j && j.photos) || {})) if (/^data:image\//.test(v)) { await PDB.put(k, v); n++; }
    try { const prev = await packAll(); await PDB.put("__truoc_khi_khoi_phuc", JSON.stringify(prev)); } catch (_) {} // giữ 1 bản dữ liệu cũ phòng bấm nhầm
    if (fromSafari) (data.seen ||= {}).a2hs = 1;
    const keepCloud = S.cloud; // file sao lưu không chứa khoá sao lưu tự động → giữ đăng nhập hiện tại
    if (!data.cloud && keepCloud) data.cloud = keepCloud;
    localStorage.setItem(KEY, JSON.stringify(data)); S = load();
    return n;
  }
  const bkCount = () => ({ ph: (S.photos || []).length, ib: (S.inbody || []).length, w: (S.weights || []).length, f: Object.keys(S.food || {}).length });
  function needBackup() {
    const c = bkCount(); if (!c.ph && !c.ib && c.w < 3 && c.f < 3) return null;
    if (!cloudOn() && S.cloud && S.cloud.exists) return "Số của bạn đã có bản sao lưu — đăng nhập để lấy về";
    if (!cloudOn() && !validPhone(S.profile.phone)) return "Thêm số điện thoại để app tự sao lưu";
    if (cloudOn()) { const C = S.cloud; if (C.relog) return "Sao lưu tự động cần xác minh lại"; if (C.last && !C.err) return null; if (C.last && Date.now() - C.last < 3 * 864e5) return null; return "Sao lưu tự động chưa gửi được"; }
    const b = S.backup || {}, age = b.at ? (Date.now() - b.at) / 864e5 : Infinity;
    if (!b.at) return "Chưa sao lưu lần nào";
    if (c.ph > (b.ph || 0) || c.ib > (b.ib || 0)) return "Có ảnh/số đo mới chưa sao lưu";
    if (age >= 7) return `${Math.floor(age)} ngày chưa sao lưu`;
    return null;
  }
  function backupNag() {
    const why = needBackup(); if (!why) return "";
    return `<button class="row card press" style="width:100%;text-align:left;border:1.5px solid var(--orange)" data-act="backup"><span class="t"><b>💾 Sao lưu dữ liệu — ${why}</b><small>${cloudOn() ? "Kiểm tra mạng rồi bấm Sao lưu ngay." : "Ảnh Before–After, InBody, cân nặng chỉ nằm trên máy này. Đổi máy, xoá app là mất — nhập số điện thoại 1 lần, app tự sao lưu từ nay."}</small></span>${ICON.chev}</button>`;
  }
  let bkFile = null;
  async function backupSheet() {
    const b = S.backup || {}, c = bkCount();
    const body = Sheet.open("Sao lưu dữ liệu", `${cloudBlock()}<div class="sect">Sao lưu ra file (thêm 1 bản dự phòng)</div><p class="mt0">${b.at ? `Lần gần nhất: <b>${new Date(b.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })}</b>` : cloudOn() ? `<span class="muted">Không bắt buộc — sao lưu tự động đang bật.</span>` : `<b style="color:var(--orange)">Chưa sao lưu lần nào.</b>`}</p>
      <div class="list mt8"><div class="row"><span class="t"><b>File gồm</b><small>Hồ sơ, mục tiêu, bệnh lý · ${c.w} lần cân · ${c.ib} lần InBody · ${c.ph} ảnh Before–After · nhật ký ăn ${c.f} ngày · kết quả tư thế, lịch tập</small></span></div></div>
      <button class="btn mt12" id="bkGo" data-act="bkSave" disabled><span class="spinner" style="width:16px;height:16px"></span> Đang gói dữ liệu…</button>
      <ol class="techl mt12 small"><li>Bấm nút trên → iPhone hiện bảng chia sẻ.</li><li>Chọn <b>"Lưu vào Tệp"</b> → chọn <b>iCloud Drive</b> → Lưu.</li><li>Đổi máy / lỡ xoá app: mở app → Chỉ số → <b>Khôi phục từ file</b> → chọn file này.</li></ol>
      <p class="hint">Có thể gửi file vào Zalo "Cloud của tôi" hoặc email cho chính mình làm bản thứ hai. Nên sao lưu lại mỗi lần chụp ảnh / đo InBody.</p>
      <div class="list mt12"><button class="row" data-act="cRestoreOpen"><span class="t"><b>Lấy dữ liệu đã sao lưu tự động</b><small>Đăng nhập bằng số điện thoại + mật khẩu</small></span>${ICON.chev}</button><button class="row" data-act="import"><span class="t"><b>Khôi phục từ file</b><small>Thay dữ liệu trên máy bằng file sao lưu</small></span>${ICON.chev}</button></div>`);
    bkFile = null;
    try {
      const pk = await packAll(), json = JSON.stringify(pk);
      bkFile = new File([json], `PickDee-PT-sao-luu-${dk()}.json`, { type: "application/json" });
      bkFile._n = { ph: Object.keys(pk.photos).length };
      const g = $("#bkGo"); if (g && Sheet.body() === body) { g.disabled = false; g.innerHTML = `💾 Lưu file sao lưu (${(json.length / 1048576).toFixed(json.length > 1048576 ? 1 : 2)} MB)`; }
      if (bkFile._n.ph < c.ph) toast(`Cảnh báo: chỉ đọc được ${bkFile._n.ph}/${c.ph} ảnh trên máy`);
    } catch (_) { const g = $("#bkGo"); if (g) g.textContent = "Không gói được dữ liệu — thử lại"; }
  }
  function markBackup() { const c = bkCount(); S.backup = { at: Date.now(), ph: c.ph, ib: c.ib }; save(); }
  async function bkSave() {
    if (!bkFile) return;
    // gọi share NGAY trong lượt bấm (file đã gói sẵn) — Safari chặn share nếu chờ việc khác trước
    if (navigator.canShare && navigator.canShare({ files: [bkFile] })) {
      try { await navigator.share({ files: [bkFile], title: "Sao lưu PickDee PT" }); markBackup(); Sheet.close(); render(); toast("Đã sao lưu — nhớ chọn Lưu vào Tệp/iCloud"); return; }
      catch (e) { if (e && e.name === "AbortError") return toast("Chưa lưu — bấm lại và chọn Lưu vào Tệp"); }
    }
    const u = URL.createObjectURL(bkFile), a = document.createElement("a"); a.href = u; a.download = bkFile.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000);
    markBackup(); Sheet.close(); render(); toast("Đã tải file sao lưu");
  }
  async function onImportFile(f) {
    if (!f) return;
    let j; try { j = JSON.parse(await f.text()); } catch (_) { return toast("File không đọc được"); }
    const data = j && j.app === "pd_hinhthe" ? j.data : j;
    if (!data || !data.profile) return toast("Không phải file sao lưu PickDee PT");
    const nph = Object.keys(j.photos || {}).length, nib = (data.inbody || []).length, nw = (data.weights || []).length;
    window._imp = j;
    Sheet.open("Khôi phục dữ liệu?", `<p class="mt0">File sao lưu${j.at ? ` ngày <b>${new Date(j.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })}</b>` : ""}: ${nw} lần cân · ${nib} lần InBody · ${nph} ảnh · nhật ký ăn ${Object.keys(data.food || {}).length} ngày.</p>${j.app !== "pd_hinhthe" ? `<p class="hint">File bản cũ — không có ảnh Before–After.</p>` : ""}<p class="small mt8">Dữ liệu đang có trên máy sẽ được thay bằng file này (app tự giữ lại 1 bản cũ phòng nhầm).</p><div class="btns mt12"><button class="btn sec" data-act="sheetClose">Huỷ</button><button class="btn" data-act="impYes">Khôi phục</button></div>`);
  }
  async function impYes() {
    try { const n = await restoreAll(window._imp, false); window._imp = null; markBackup(); Sheet.close(); tab = "body"; render(); toast("Đã khôi phục" + (n ? ` · ${n} ảnh` : "")); }
    catch (_) { toast("Khôi phục lỗi — file hỏng?"); }
  }

  /* =============== SAO LƯU TỰ ĐỘNG LÊN MÁY CHỦ (khách tự bật) ===============
     07/12: TỰ ĐỘNG, không PIN — SĐT trong hồ sơ → Edge body-backup "auto" trả token + khoá dk.
     Dữ liệu + ảnh mã hoá TRÊN MÁY bằng dk (AES-GCM) rồi mới gửi. Đổi máy: SĐT + mật khẩu; quên → "otp" gửi mã 6 số qua EMAIL (07/12 bỏ Zalo)
     tới đúng SĐT → "verify" → token + dk → tải về. */
  const CLOUD_URL = SB_URL + "/functions/v1/body-backup";
  const u8b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
  const b64u8 = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
  const sha256 = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, "0")).join("");
  let CK = {};
  async function cloudKey(dk) { if (CK.dk === dk) return CK.key; const key = await crypto.subtle.importKey("raw", b64u8(dk), { name: "AES-GCM" }, false, ["encrypt", "decrypt"]); CK = { dk, key }; return key; }
  async function encB64(key, str) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(str))); const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12); return u8b64(all); }
  async function decB64(key, b) { const all = b64u8(b); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, key, all.slice(12))); }
  async function cloudCall(body) {
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 45000);
    try {
      const r = await fetch(CLOUD_URL, { method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { const e = new Error(d.error || "Máy chủ lỗi " + r.status); e.code = d.code; throw e; }
      return d;
    } catch (e) { if (e.code) throw e; throw new Error(e.name === "AbortError" ? "Mạng chậm" : e instanceof TypeError ? "Mất mạng" : e.message); }
    finally { clearTimeout(t); }
  }
  const cloudOn = () => !!(S.cloud && S.cloud.on && S.cloud.token && S.cloud.dk);
  const cloudSnap = () => JSON.stringify(Object.assign({}, S, { cloud: undefined }));
  const maskPhone = (p) => (p || "").replace(/^(\d{3})\d+(\d{3})$/, "$1****$2");
  let cloudBusy = false, cloudT = 0, cloudAgain = false;
  function cloudSoon(ms = 8000) { if (!cloudOn()) return; clearTimeout(cloudT); cloudT = setTimeout(() => cloudSync(), ms); }
  // tiết kiệm Supabase FREE (1 GB chung cả web): bản gửi lên máy chủ tối đa 1280px JPEG 0.8 (~150–250 KB), ảnh trên máy giữ nguyên
  function cloudShrink(v) {
    if (typeof v !== "string" || v.length < 360000) return Promise.resolve(v);
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => { const k = Math.min(1, 1280 / Math.max(img.width, img.height)); const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); const o = cv.toDataURL("image/jpeg", 0.8); res(o.length < v.length ? o : v); };
      img.onerror = () => res(v); img.src = v;
    });
  }
  async function cloudSync(force, onProg) {
    if (!cloudOn()) return false;
    if (cloudBusy) { cloudAgain = true; return false; }
    if (navigator.onLine === false) return false;
    cloudBusy = true; const C = S.cloud;
    try {
      const key = await cloudKey(C.dk), token = C.token;
      const sent = C.sent || (C.sent = {});
      const todo = S.photos.filter((p) => !sent[p.id]); let i = 0;
      for (const p of todo) {
        const v = await PDB.get(p.id); i++;
        if (v) { await cloudCall({ a: "put", token, n: p.id, d: await encB64(key, await cloudShrink(v)) }); sent[p.id] = 1; }
        onProg && onProg(i, todo.length);
      }
      for (const k of Object.keys(sent)) if (!S.photos.some((p) => p.id === k)) { await cloudCall({ a: "del", token, n: k }).catch(() => {}); delete sent[k]; }
      const snap = cloudSnap(), hsh = await sha256(snap);
      if (force || hsh !== C.h) { await cloudCall({ a: "put", token, n: "state", d: await encB64(key, snap) }); C.h = hsh; }
      C.last = Date.now(); C.err = ""; C.relog = false;
      return true;
    } catch (e) { C.err = e.message; if (e.code === "auth") C.relog = true; return false; }
    finally {
      cloudBusy = false;
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {}
      if (cloudAgain) { cloudAgain = false; cloudSoon(3000); }
    }
  }
  // ---- 07/12 (anh Nam): TỰ ĐỘNG 100%, không PIN. SĐT nhập 1 lần trong hồ sơ → cloudAuto() tự tạo sao lưu.
  // Đổi máy / số đã có bản sao lưu: nhập SĐT → mã 6 số gửi tới email (07/12 bỏ Zalo) → nhập mã là lấy về (cloudVerify).
  const validPhone = (p) => { let d = String(p || "").replace(/\D/g, ""); if (/^84\d{9}$/.test(d)) d = "0" + d.slice(2); return /^0\d{9}$/.test(d) ? d : ""; };
  let autoBusy = false;
  async function cloudAuto() {
    const phone = validPhone(S.profile && S.profile.phone);
    if (!phone || cloudOn() || autoBusy || navigator.onLine === false) return;
    if (S.cloud && S.cloud.exists === phone) return; // đã biết số này có bản cũ → chờ khách xác minh mã
    autoBusy = true;
    try {
      const d = await cloudCall({ a: "auto", phone });
      S.cloud = { on: true, phone: d.phone, token: d.token, dk: d.dk, pw: 0, sent: {}, h: "", last: 0, err: "" };
      save(); cloudSoon(1500);
    } catch (e) {
      if (e.code === "exists") { S.cloud = Object.assign({}, S.cloud, { exists: phone }); save(); render(); if (!hasData()) acctLoginSheet(phone); }
    } finally { autoBusy = false; }
  }
  const hasData = () => { const c = bkCount(); return c.ph + c.ib + c.f > 0 || c.w > 1; };
  // màn nhập SĐT → gửi mã qua email → nhập mã. auto=true: vừa nhập SĐT ở hồ sơ thì thấy số này đã có bản sao lưu
  function cloudOtpSheet(phone, auto) {
    phone = validPhone(phone || (S.cloud && (S.cloud.exists || S.cloud.phone)) || (S.profile && S.profile.phone));
    Sheet.open("Nhận mã qua email", `<p class="mt0">Nhập số điện thoại của tài khoản. PickDee gửi <b>mã 6 số tới email</b> bạn đã đăng ký — thường tới sau vài giây.</p>${calc() && !auto ? `<p class="small mt8" style="color:var(--orange)">Dữ liệu đang có trên máy này sẽ được hỏi trước khi thay (app tự giữ 1 bản cũ).</p>` : ""}
      <div class="list mt12"><div class="field"><label for="oPh">Số điện thoại</label><input id="oPh" type="tel" inputmode="tel" autocomplete="tel" placeholder="09xx xxx xxx" value="${esc(phone)}"></div>
        <div class="field" id="oCodeRow" style="display:none"><label for="oCode">Mã email</label><input id="oCode" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" placeholder="6 số" style="letter-spacing:.3em"></div></div>
      <p class="small mt8" id="oMsg"></p>
      <button class="btn mt12" id="oGo" data-act="cOtp">Gửi mã qua email</button>
      <button class="btn small ghost mt8" style="width:100%;display:none" id="oAgain" data-act="cOtp:again">Gửi lại mã</button>
      <button class="btn small ghost mt8" style="width:100%" data-act="rcLoginOpen:${esc(phone)}">Có mã khôi phục? Dùng mã đó</button>`);
    if (!phone) setTimeout(() => { const i = $("#oPh"); i && i.focus(); }, RM ? 50 : 380);
  }
  let otpPhone = "", needPw = false;
  // 07/12 23h (anh Nam: chờ mã Zalo 1–3 phút quá lâu) → đăng nhập SĐT + MẬT KHẨU; mã Zalo chỉ khi quên/chưa đặt
  function acctLoginSheet(phone) {
    phone = validPhone(phone || (S.cloud && (S.cloud.exists || S.cloud.phone)) || (S.profile && S.profile.phone));
    Sheet.open("Đăng nhập PickDee PT", `<p class="mt0">Đăng nhập bằng số điện thoại và mật khẩu. Chưa có tài khoản thì nhập số + mật khẩu mới là tạo luôn.</p>${calc() ? `<p class="small mt8" style="color:var(--orange)">Dữ liệu đang có trên máy này sẽ được hỏi trước khi thay (app tự giữ 1 bản cũ).</p>` : ""}
      <div class="list mt12"><div class="field"><label for="lPh">Số điện thoại</label><input id="lPh" type="tel" inputmode="tel" autocomplete="username" placeholder="09xx xxx xxx" value="${esc(phone)}"></div>
        <div class="field"><label for="lPw">Mật khẩu</label><input id="lPw" type="password" autocomplete="current-password" placeholder="ít nhất 6 ký tự"></div>
        <div class="field" id="lEmRow" style="display:none"><label for="lEm">Email</label><input id="lEm" type="email" inputmode="email" autocomplete="email" placeholder="để lấy lại khi quên mật khẩu"></div></div>
      <p class="small mt8" id="oMsg"></p>
      <button class="btn mt12" id="oGo" data-act="pwLogin">Đăng nhập</button>
      <button class="btn small ghost mt8" style="width:100%" data-act="pwForgotMenu">Quên mật khẩu?</button>`);
    setTimeout(() => { const i = $(phone ? "#lPw" : "#lPh"); i && i.focus(); }, RM ? 50 : 380);
  }
  let regPhone = "";
  async function pwLogin() {
    const msg = $("#oMsg"), go = $("#oGo"), say = (t, bad) => { msg.textContent = t; msg.style.color = bad ? "var(--red)" : ""; };
    const phone = validPhone($("#lPh").value), pw = $("#lPw").value || "";
    if (!phone) return say("Số điện thoại chưa đúng (10 số, bắt đầu bằng 0).", true);
    if (pw.length < 6) return say("Mật khẩu từ 6 ký tự trở lên.", true);
    if (regPhone !== phone) go.textContent = "Đăng nhập";
    go.disabled = true; say(regPhone === phone ? "Đang tạo tài khoản…" : "Đang đăng nhập…");
    try {
      const reg = regPhone === phone, em = (($("#lEm") && $("#lEm").value) || "").trim().toLowerCase();
      if (reg && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(em)) { go.disabled = false; return say("Nhập email đúng — quên mật khẩu PickDee gửi mã về email này.", true); }
      const d = await cloudCall(reg ? { a: "pwreg", phone, pw, email: em } : { a: "pwlogin", phone, pw });
      needPw = false;
      await cloudAfterAuth(d, say);
      if (cloudOn()) { S.cloud.email = d.email || S.cloud.email || ""; if (d.rc) S.cloud.rc = 1; save(); }
      if (d.rc) rcSheet(d.rc);
    } catch (e) {
      go.disabled = false;
      if (e.code === "nouser") { regPhone = phone; go.textContent = "Tạo tài khoản mới"; $("#lEmRow").style.display = ""; setTimeout(() => $("#lEm").focus(), 50); return say("Số " + maskPhone(phone) + " chưa có tài khoản. Nhập thêm email rồi bấm “Tạo tài khoản mới”.", false); }
      if (e.code === "nopw") { say("Số này chưa đặt mật khẩu — đang gửi mã tới email của tài khoản (chỉ 1 lần)…"); setTimeout(() => pwForgot(phone), 900); return; }
      say(e.message, true);
    }
  }
  function pwForgot(phone) {
    phone = validPhone(phone || ($("#lPh") && $("#lPh").value));
    cloudOtpSheet(phone, 0);
    if (phone) setTimeout(() => cloudOtp(), 50);
  }
  function pwForgotMenu() {
    const ph = validPhone($("#lPh") && $("#lPh").value) || validPhone(S.cloud && S.cloud.phone) || "";
    Sheet.open("Quên mật khẩu", `<div class="list"><button class="row" data-act="pwForgot:${ph}"><span class="t"><b>Nhận mã qua email</b><small>PickDee gửi mã 6 số tới email của tài khoản — tới sau vài giây</small></span>${ICON.chev}</button><button class="row" data-act="rcLoginOpen:${ph}"><span class="t"><b>Dùng mã khôi phục</b><small>Dãy 12 ký tự app đưa lúc bạn đặt mật khẩu (dạng XXXX-XXXX-XXXX)</small></span>${ICON.chev}</button></div><button class="btn small ghost mt12" style="width:100%" data-act="acctLogin">Quay lại đăng nhập</button>`);
  }
  function rcLoginSheet(phone) {
    Sheet.open("Đăng nhập bằng mã khôi phục", `<p class="mt0">Nhập số điện thoại và <b>mã khôi phục</b> 12 ký tự bạn đã lưu. Mã dùng 1 lần — vào xong app cho đặt mật khẩu mới và mã khôi phục mới.</p>
      <div class="list mt12"><div class="field"><label for="rPh">Số điện thoại</label><input id="rPh" type="tel" inputmode="tel" autocomplete="username" placeholder="09xx xxx xxx" value="${esc(validPhone(phone))}"></div>
        <div class="field"><label for="rRc">Mã khôi phục</label><input id="rRc" type="text" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX" style="letter-spacing:.08em"></div></div>
      <p class="small mt8" id="oMsg"></p><button class="btn mt12" id="oGo" data-act="rcLogin">Đăng nhập</button>`);
    setTimeout(() => { const i = $(validPhone(phone) ? "#rRc" : "#rPh"); i && i.focus(); }, RM ? 50 : 380);
  }
  async function rcLogin() {
    const msg = $("#oMsg"), go = $("#oGo"), say = (t, bad) => { msg.textContent = t; msg.style.color = bad ? "var(--red)" : ""; };
    const phone = validPhone($("#rPh").value), rc = ($("#rRc").value || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
    if (!phone) return say("Số điện thoại chưa đúng (10 số, bắt đầu bằng 0).", true);
    if (rc.length !== 12) return say("Mã khôi phục gồm 12 ký tự.", true);
    go.disabled = true; say("Đang kiểm tra…");
    try { const d = await cloudCall({ a: "rclogin", phone, rc }); needPw = true; await cloudAfterAuth(d, say); }
    catch (e) { go.disabled = false; say(e.message, true); }
  }
  function rcSheet(rc, then) {
    window._rc = rc;
    Sheet.open("Mã khôi phục của bạn", `<p class="mt0">Khi <b>quên mật khẩu</b>, dùng mã này để vào lại — không cần chờ tin nhắn. <b>Chụp màn hình</b> hoặc chép vào Ghi chú ngay.</p>
      <div class="card mt12" style="text-align:center"><p style="font:800 1.6rem/1.3 ui-monospace,Menlo,monospace;letter-spacing:.08em;margin:6px 0;user-select:all;-webkit-user-select:all">${esc(rc)}</p><p class="hint">Số tài khoản: ${esc(maskPhone(S.cloud.phone))} · dùng 1 lần</p></div>
      <button class="btn sec mt12" data-act="rcCopy">Chép mã</button>
      <button class="btn mt8" data-act="rcDone:${then || ""}">Tôi đã lưu mã</button>`);
  }
  function emailSheet() {
    Sheet.open("Email khôi phục", `<p class="mt0">Quên mật khẩu → PickDee gửi mã tới email này <b>ngay lập tức</b>. Không dùng để quảng cáo.</p>
      <div class="list mt12"><div class="field"><label for="eEm">Email</label><input id="eEm" type="email" inputmode="email" autocomplete="email" placeholder="ban@gmail.com" value="${esc(S.cloud.email || "")}"></div></div>
      <p class="small mt8" id="eMsg"></p><button class="btn mt12" id="eGo" data-act="emailSave">Lưu email</button>`);
    setTimeout(() => { const i = $("#eEm"); i && i.focus(); }, RM ? 50 : 380);
  }
  async function emailSave() {
    const m = $("#eMsg"), go = $("#eGo"), em = ($("#eEm").value || "").trim().toLowerCase();
    if (em && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(em)) { m.textContent = "Email chưa đúng."; m.style.color = "var(--red)"; return; }
    go.disabled = true; m.textContent = "Đang lưu…"; m.style.color = "";
    try { await cloudCall({ a: "setemail", token: S.cloud.token, email: em }); S.cloud.email = em; save(); Sheet.close(); render(); toast(em ? "Đã lưu email khôi phục" : "Đã xoá email"); }
    catch (e) { go.disabled = false; m.textContent = e.message; m.style.color = "var(--red)"; }
  }
  async function newRc() {
    try { const d = await cloudCall({ a: "newrc", token: S.cloud.token }); S.cloud.rc = 1; save(); rcSheet(d.rc); } catch (e) { toast(e.message); }
  }
  // đọc trạng thái mật khẩu/email/mã khôi phục từ máy chủ (khách cũ, đổi máy)
  async function acctState() {
    if (!cloudOn() || navigator.onLine === false) return;
    try { const d = await cloudCall({ a: "pwstate", token: S.cloud.token }); const C = S.cloud, ch = C.pw !== d.pw || (C.email || "") !== d.email || C.rc !== d.rc; C.pw = d.pw; C.email = d.email; C.rc = d.rc; if (ch) { save(); if ($("#acctBox")) acctSheet(); } return ch; } catch (_) {}
  }
  function askPwSoon() { if (cloudOn() && needPw) {   // vào bằng mã email/mã khôi phục = quên mk → luôn cho đặt mk mới
    needPw = false; setTimeout(() => pwSetSheet(), 700); } }
  function pwSetSheet(then) {
    Sheet.open(S.cloud.pw ? "Đổi mật khẩu" : "Đặt mật khẩu", `<p class="mt0">${then === "out" ? "Trước khi đăng xuất, đặt <b>mật khẩu</b> để lần sau đăng nhập lại ngay." : "Lần sau đăng nhập chỉ cần <b>số điện thoại + mật khẩu</b> — vào ngay. Quên mật khẩu thì PickDee gửi mã tới <b>email</b> của bạn."}</p>
      <div class="list mt12"><input type="text" autocomplete="username" value="${esc(S.cloud.phone)}" style="display:none"><div class="field"><label for="sPw">Mật khẩu mới</label><input id="sPw" type="password" autocomplete="new-password" placeholder="ít nhất 6 ký tự"></div><div class="field"><label for="sPw2">Nhập lại</label><input id="sPw2" type="password" autocomplete="new-password" placeholder="nhập lại mật khẩu"></div>${S.cloud.email ? "" : `<div class="field"><label for="sEm">Email</label><input id="sEm" type="email" inputmode="email" autocomplete="email" placeholder="để lấy lại khi quên mật khẩu"></div>`}</div>
      <p class="small mt8" id="sMsg"></p>
      <button class="btn mt12" id="sGo" data-act="pwSave:${then || ""}">Lưu mật khẩu</button>
      ${then === "out" ? "" : `<button class="btn small ghost mt8" style="width:100%" data-act="sheetClose">Để sau</button>`}`);
    setTimeout(() => { const i = $("#sPw"); i && i.focus(); }, RM ? 50 : 380);
  }
  async function pwSave(then) {
    const m = $("#sMsg"), go = $("#sGo"), say = (t, bad) => { m.textContent = t; m.style.color = bad ? "var(--red)" : ""; };
    const a = $("#sPw").value || "", b = $("#sPw2").value || "";
    if (a.length < 6) return say("Mật khẩu từ 6 ký tự trở lên.", true);
    if (a !== b) return say("Hai lần nhập chưa giống nhau.", true);
    go.disabled = true; say("Đang lưu…");
    const em = (($("#sEm") && $("#sEm").value) || "").trim().toLowerCase();
    if ($("#sEm") && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(em)) return say("Nhập email đúng — quên mật khẩu PickDee gửi mã về email này.", true);
    try {
      const d = await cloudCall({ a: "setpw", token: S.cloud.token, pw: a }); S.cloud.pw = 1;
      if (em) { try { await cloudCall({ a: "setemail", token: S.cloud.token, email: em }); S.cloud.email = em; } catch (_) {} }
      save(); toast("Đã lưu mật khẩu");
      if (d.rc) { S.cloud.rc = 1; save(); return rcSheet(d.rc, then); }
      if (then === "out") acctOutSheet(); else { Sheet.close(); render(); }
    }
    catch (e) { go.disabled = false; say(e.message, true); }
  }
  async function cloudOtp(again) {
    const msg = $("#oMsg"), go = $("#oGo"), say = (t, bad) => { msg.textContent = t; msg.style.color = bad ? "var(--red)" : ""; };
    const phone = validPhone($("#oPh").value);
    if (!phone) return say("Số điện thoại chưa đúng (10 số, bắt đầu bằng 0).", true);
    if (otpPhone === phone && !again && $("#oCodeRow").style.display !== "none") return cloudVerify();
    go.disabled = true; say("Đang gửi mã…");
    try {
      const od = await cloudCall({ a: "otp", phone });
      otpPhone = phone;
      $("#oCodeRow").style.display = ""; $("#oAgain").style.display = ""; go.textContent = "Xác nhận"; go.disabled = false;
      if (od.again) say("Mã vừa được gửi chưa tới 1 phút — kiểm tra email (cả mục Spam/Quảng cáo). Chưa thấy thì 1 phút sau bấm Gửi lại mã.");
      else if (od.via === "email") say("Đã gửi mã 6 số tới email " + od.email + " — thường tới sau vài giây. Không thấy thì xem mục Spam/Quảng cáo.");
      else say("Tài khoản " + maskPhone(phone) + " chưa có email. PickDee đã nhận yêu cầu và sẽ liên hệ số này để gửi mã. Có mã khôi phục thì bấm “Có mã khôi phục? Dùng mã đó” để vào ngay.");
      setTimeout(() => { const i = $("#oCode"); i && i.focus(); }, 100);
    } catch (e) { go.disabled = false; say(e.message, true); }
  }
  async function cloudVerify() {
    const msg = $("#oMsg"), go = $("#oGo"), say = (t, bad) => { msg.textContent = t; msg.style.color = bad ? "var(--red)" : ""; };
    const code = ($("#oCode").value || "").replace(/\D/g, "");
    if (!/^\d{6}$/.test(code)) return say("Mã gồm 6 số.", true);
    go.disabled = true; say("Đang kiểm tra mã…");
    try {
      const d = await cloudCall({ a: "verify", phone: otpPhone, code });
      needPw = true;
      await cloudAfterAuth(d, say);
    } catch (e) { say(e.message, true); go.disabled = false; }
  }
  // sau khi có token (mật khẩu hoặc mã email / mã khôi phục): tìm bản sao lưu → lấy về / hỏi / sao lưu lần đầu
  async function cloudAfterAuth(d, say) {
    {
      const key = await cloudKey(d.dk);
      say("Đang tìm bản sao lưu…");
      const g = await cloudCall({ a: "get", token: d.token, n: "state" });
      if (g.found && hasData()) { window._cAuth = { d, g }; return cloudChoose(); }
      if (g.found) return cloudPull(d, key, g, say);
      S.cloud = { on: true, phone: d.phone, token: d.token, dk: d.dk, pw: d.pw ? 1 : 0, email: d.email || "", sent: {}, h: "", last: 0, err: "" };
      if (!validPhone(S.profile.phone)) S.profile.phone = d.phone;
      await cloudFirst();
    }
  }
  // khách chưa có SĐT (dùng app trước 07/12) → nhập 1 lần là tự sao lưu từ nay
  function cloudPhoneSheet() {
    Sheet.open("Bật sao lưu tự động", `<p class="mt0">Nhập số điện thoại <b>một lần</b>. Từ nay app tự gửi bản sao lưu <b>đã mã hoá</b> mỗi khi có dữ liệu mới — không phải bấm gì. Đổi máy: đăng nhập bằng số này + mật khẩu.</p><div class="list mt12"><div class="field"><label for="pPh">Số điện thoại</label><input id="pPh" type="tel" inputmode="tel" autocomplete="tel" placeholder="09xx xxx xxx" value="${esc(S.profile.phone || "")}"></div></div><p class="small mt8" id="pMsg"></p><button class="btn mt12" data-act="cPhoneSave">Bật sao lưu</button>`);
    setTimeout(() => { const i = $("#pPh"); i && i.focus(); }, RM ? 50 : 380);
  }
  async function cloudPhoneSave() {
    const phone = validPhone($("#pPh").value), m = $("#pMsg");
    if (!phone) { m.textContent = "Số điện thoại chưa đúng (10 số, bắt đầu bằng 0)."; m.style.color = "var(--red)"; return; }
    S.profile.phone = phone; save();
    m.textContent = "Đang bật…"; m.style.color = "";
    await cloudAuto();
    if (cloudOn()) { const ok = await cloudSync(true); Sheet.close(); render(); toast(ok ? "Đã bật sao lưu tự động" : "Đã bật — app sẽ tự gửi khi có mạng"); }
    else if (S.cloud && S.cloud.exists === phone) acctLoginSheet(phone);
    else { m.textContent = (S.cloud && S.cloud.err) || "Chưa bật được — kiểm tra mạng rồi thử lại."; m.style.color = "var(--red)"; }
  }
  function cloudChoose() {
    Sheet.open("Đã có bản sao lưu cũ", `<p class="mt0">Số này đã có bản sao lưu trên máy chủ. Bạn muốn:</p><div class="list mt12"><button class="row" data-act="cPick:pull"><span class="t"><b>Lấy dữ liệu đã sao lưu về máy này</b><small>Thay dữ liệu đang có trên máy (app giữ 1 bản cũ)</small></span>${ICON.chev}</button><button class="row" data-act="cPick:push"><span class="t"><b>Dùng dữ liệu trên máy này</b><small>Ghi đè bản trên máy chủ bằng dữ liệu hiện tại</small></span>${ICON.chev}</button></div>`);
  }
  async function cloudPick(w) {
    const { d, g } = window._cAuth || {}; if (!d) return; window._cAuth = null;
    if (w === "pull") { Sheet.open("Đang lấy dữ liệu", `<div class="card"><div style="display:flex;gap:10px;align-items:center"><span class="spinner"></span><b id="aMsg">Đang tải…</b></div></div>`); return cloudPull(d, await cloudKey(d.dk), g, (t) => { const e = $("#aMsg"); if (e) e.textContent = t; }); }
    S.cloud = { on: true, phone: d.phone, token: d.token, dk: d.dk, pw: d.pw ? 1 : 0, email: d.email || "", sent: {}, h: "", last: 0, err: "" };
    if (!validPhone(S.profile.phone)) S.profile.phone = d.phone;
    await cloudFirst();
  }
  async function cloudPull(d, key, g, say) {
    let data; try { data = JSON.parse(await decB64(key, g.d)); } catch (_) { throw new Error("Bản sao lưu bị hỏng."); }
    const photos = {}, L = data.photos || []; let i = 0, miss = 0;
    for (const p of L) { i++; say(`Đang tải ảnh ${i}/${L.length}…`); try { const x = await cloudCall({ a: "get", token: d.token, n: p.id }); if (x.found) photos[p.id] = await decB64(key, x.d); else miss++; } catch (_) { miss++; } }
    const n = await restoreAll({ app: "pd_hinhthe", v: 2, data, photos }, isStandalone());
    if (!validPhone(S.profile.phone)) S.profile.phone = d.phone;
    S.cloud = { on: true, phone: d.phone, token: d.token, dk: d.dk, pw: d.pw ? 1 : 0, email: d.email || "", sent: Object.fromEntries(Object.keys(photos).map((k) => [k, 1])), h: await sha256(cloudSnap()), last: Date.now(), err: "" };
    markBackup(); save();
    Sheet.close(); tab = "body"; render();
    toast(`Đã lấy lại dữ liệu${n ? " · " + n + " ảnh" : ""}${miss ? ` · thiếu ${miss} ảnh` : ""}`);
    askPwSoon();
  }
  async function cloudFirst() {
    save();
    const body = Sheet.open("Đang sao lưu lần đầu", `<div class="card"><div style="display:flex;gap:10px;align-items:center"><span class="spinner"></span><b id="cProg">Đang mã hoá dữ liệu…</b></div><p class="hint mt8">Giữ app mở đến khi xong.</p></div>`);
    const ok = await cloudSync(true, (i, n) => { const e = $("#cProg"); if (e) e.textContent = `Đang gửi ảnh ${i}/${n}…`; });
    if (Sheet.body() !== body) { render(); return; }
    if (ok) { markBackup(); Sheet.close(); render(); toast("Đã bật sao lưu tự động"); askPwSoon(); }
    else body.innerHTML = `<div class="warn">${ICON.warn}<div>Chưa gửi xong: ${esc(S.cloud.err || "lỗi mạng")}. Sao lưu tự động VẪN BẬT — app sẽ tự gửi lại khi có mạng.</div></div><div class="btns"><button class="btn" data-act="cNow">Thử lại</button></div>`;
  }
  async function cloudNow() {
    const body = Sheet.open("Đang sao lưu", `<div class="card"><div style="display:flex;gap:10px;align-items:center"><span class="spinner"></span><b id="cProg">Đang gửi…</b></div></div>`);
    const ok = await cloudSync(true, (i, n) => { const e = $("#cProg"); if (e) e.textContent = `Đang gửi ảnh ${i}/${n}…`; });
    if (Sheet.body() !== body) return;
    if (ok) { Sheet.close(); render(); toast("Đã sao lưu lên máy chủ"); }
    else if (S.cloud.relog) acctLoginSheet(S.cloud.phone);
    else body.innerHTML = `<div class="warn">${ICON.warn}<div>${esc(S.cloud.err || "Lỗi mạng")} — app sẽ tự thử lại.</div></div><div class="btns"><button class="btn" data-act="cNow">Thử lại</button></div>`;
  }
  function cloudBlock() {
    const C = S.cloud || {};
    if (!cloudOn()) {
      if (C.exists) return `<div class="card mt0"><h3>☁️ Sao lưu tự động · <span style="color:var(--orange)">cần xác minh</span></h3><p class="small mt8">Số <b>${esc(maskPhone(C.exists))}</b> đã có bản sao lưu từ trước. Đăng nhập để lấy về hoặc tiếp tục sao lưu.</p><button class="btn mt12" data-act="cRestoreOpen">Đăng nhập</button></div>`;
      return `<div class="card mt0"><h3>☁️ Sao lưu tự động</h3><p class="small mt8">Nhập số điện thoại <b>một lần</b> — app tự gửi bản sao lưu <b>đã mã hoá</b> mỗi khi có dữ liệu mới, không phải bấm gì. Đổi máy: đăng nhập bằng số này + mật khẩu.</p><button class="btn mt12" data-act="cPhone">Bật sao lưu tự động</button><button class="btn small ghost mt8" style="width:100%" data-act="cRestoreOpen">Đã sao lưu ở máy khác? Lấy dữ liệu về</button></div>`;
    }
    if (C.relog) return `<div class="card mt0"><h3>☁️ Sao lưu tự động · <span style="color:var(--orange)">cần xác minh lại</span></h3><p class="small mt8">${esc(C.err)}</p><button class="btn mt12" data-act="cRelog">Đăng nhập lại</button></div>`;
    return `<div class="card mt0"><h3>☁️ Sao lưu tự động · <span style="color:${C.err ? "var(--orange)" : "var(--green)"}">${C.err ? "đang chờ gửi lại" : "đang bật"}</span></h3><p class="small mt8">Số điện thoại: <b>${esc(maskPhone(C.phone))}</b> · ${C.last ? "lần gần nhất <b>" + new Date(C.last).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) + "</b>" : "chưa gửi được lần nào"} · ${Object.keys(C.sent || {}).length}/${S.photos.length} ảnh${C.err ? ` · lỗi: ${esc(C.err)}` : ""}</p><p class="hint mt8">App tự sao lưu — không cần làm gì.</p><button class="btn small sec mt8" data-act="cNow">Sao lưu ngay</button></div>`;
  }
  const ANG = [["front", "Chính diện"], ["side", "Nghiêng"], ["back", "Sau lưng"]];
  const angName = (a) => (ANG.find((x) => x[0] === a) || [, a])[1];
  const photoDays = () => [...new Set(S.photos.map((x) => x.d))].sort();
  const wOn = (d) => { const w = S.weights.filter((x) => x.d <= d).sort((a, b) => b.d.localeCompare(a.d))[0]; return w ? w.kg : null; };
  const waOn = (d) => { const w = (S.waists || []).filter((x) => x.d <= d).sort((a, b) => b.d.localeCompare(a.d))[0]; return w ? w.cm : null; };
  function hydratePhotos() {
    document.querySelectorAll("img[data-pid]:not([src])").forEach(async (im) => { try { const v = await PDB.get(im.dataset.pid); if (v) im.src = v; else im.closest(".ba-ph")?.classList.add("gone"); } catch (_) {} });
  }
  const phImg = (p) => p ? `<img data-pid="${p.id}" alt="${angName(p.ang)} ${fmtDate(p.d)}" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px;background:var(--fill);display:block">` : `<div style="width:100%;aspect-ratio:3/4;border-radius:12px;background:var(--fill);display:flex;align-items:center;justify-content:center" class="muted small">Chưa có</div>`;
  const dayLabel = (d) => { const kg = wOn(d), wa = waOn(d), ib = S.inbody.filter((x) => x.d <= d).at(-1); return `<b>${fmtDate(d)}</b><br><small class="muted">${kg ? n1(kg) + " kg" : ""}${wa ? " · eo " + n1(wa) : ""}${ib && ib.d === d && ib.pbf != null ? " · mỡ " + n1(ib.pbf) + "%" : ""}</small>`; };
  function baPair(d1, d2, ang) {
    const a = S.photos.find((x) => x.d === d1 && x.ang === ang), b = S.photos.find((x) => x.d === d2 && x.ang === ang);
    return `<div class="grid2" style="gap:8px"><div><div class="small" style="margin-bottom:4px">Trước · ${dayLabel(d1)}</div>${phImg(a)}</div><div><div class="small" style="margin-bottom:4px">Sau · ${dayLabel(d2)}</div>${phImg(b)}</div></div>`;
  }
  let baAng = "front";
  function progressCards(c) {
    let h = `<h2 class="sect-h">Tiến độ cơ thể</h2>` + backupNag();
    const days = photoDays();
    h += `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><div><h3>Ảnh Before – After</h3><p class="hint">${days.length ? days.length + " lần chụp · ảnh chỉ lưu trên máy bạn" : "Ảnh chỉ lưu trên máy bạn, không gửi đi đâu"}</p></div><button class="btn small" data-act="progShoot">${ICON.cam} Chụp</button></div>`;
    if (!days.length) h += `<p class="small mt8">Chụp ngay hôm nay làm ảnh <b>Before</b>, rồi 2–4 tuần chụp lại 1 lần. Cân có thể đứng yên vài tuần, nhưng ảnh sẽ cho bạn thấy cơ thể đang đổi.</p>`;
    else {
      const d1 = days[0], d2 = days.at(-1);
      h += `<div class="seg mt12" style="display:flex;gap:6px">${ANG.map(([k, t]) => `<button class="btn small ${baAng === k ? "" : "sec"}" style="flex:1" data-act="baAng:${k}">${t}</button>`).join("")}</div><div class="mt12">${baPair(d1, d2, baAng)}</div>`;
      if (days.length === 1) h += `<p class="hint mt8">Đã có ảnh Before. Chụp lại sau 2–4 tuần, cùng giờ, cùng chỗ đứng để so.</p>`;
      else { const k1 = wOn(d1), k2 = wOn(d2), w1 = waOn(d1), w2 = waOn(d2); h += `<p class="small mt8">Sau <b>${Math.round((new Date(d2) - new Date(d1)) / 864e5)} ngày</b>${k1 && k2 && Math.abs(k2 - k1) >= 0.1 ? ` · cân ${k2 - k1 <= 0 ? "−" : "+"}${n1(Math.abs(k2 - k1))} kg` : ""}${w1 && w2 && Math.abs(w2 - w1) >= 0.1 ? ` · eo ${w2 - w1 <= 0 ? "−" : "+"}${n1(Math.abs(w2 - w1))} cm` : ""}</p>`; }
      h += `<div class="btns mt12">${days.length > 1 ? `<button class="btn small sec" data-act="baShare">Lưu ảnh so sánh</button>` : ""}<button class="btn small sec" data-act="baAll">Tất cả ảnh</button></div>`;
      const last = new Date(d2), due = (Date.now() - last) / 864e5 >= 14;
      if (due) h += `<p class="hint mt8">Đã ${Math.round((Date.now() - last) / 864e5)} ngày chưa chụp — chụp lại để xem thay đổi.</p>`;
    }
    h += `</div>`;
    h += inbodyCard(c);
    return h;
  }
  const IBF = [["weight", "Cân nặng", "kg"], ["smm", "Cơ xương", "kg"], ["bfm", "Khối mỡ", "kg"], ["pbf", "Tỉ lệ mỡ", "%"], ["vfl", "Mỡ nội tạng", "mức"], ["bmr", "BMR", "kcal"], ["score", "Điểm InBody", ""], ["whr", "Eo/hông", ""]];
  const IB_GOOD = { weight: 0, smm: 1, bfm: -1, pbf: -1, vfl: -1, bmr: 1, score: 1, whr: -1 }; // hướng tốt
  function inbodyCard(c) {
    const L = S.inbody.slice().sort((a, b) => a.d.localeCompare(b.d)), z = L.at(-1), y = L.at(-2), f0 = L[0];
    let h = `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><div><h3>InBody / máy đo cơ thể</h3><p class="hint">${L.length ? L.length + " lần đo · gần nhất " + fmtDate(z.d) : "Chụp phiếu kết quả — app tự đọc số"}</p></div><button class="btn small" data-act="ibShoot">${ICON.cam} Chụp phiếu</button></div>`;
    if (!z) return h + `<p class="small mt8">Đo InBody ở phòng gym/phòng khám thì chụp phiếu kết quả: app đọc cân nặng, cơ, mỡ, mỡ nội tạng và <b>mục tiêu trên phiếu</b> (giảm bao nhiêu mỡ, tăng bao nhiêu cơ) để đặt mục tiêu cho bạn. Đo lại mỗi 4–6 tuần, cùng giờ, trước khi ăn.</p><div class="btns mt8"><button class="btn small ghost" data-act="ibManual">Nhập tay</button></div></div>`;
    const dl = (k, a, b) => { if (a == null || b == null) return ""; const d = Math.round((b - a) * 10) / 10; if (!d) return `<small class="muted"> =</small>`; const g = IB_GOOD[k] ? Math.sign(d) === IB_GOOD[k] : null; return `<small style="color:${g == null ? "var(--label2)" : g ? "var(--green)" : "var(--red)"}"> ${d > 0 ? "+" : "−"}${n1(Math.abs(d))}</small>`; };
    h += `<table class="tbl mt8"><tr><th></th><th style="text-align:right">${fmtDate(z.d)}</th>${y ? `<th style="text-align:right">so lần trước</th>` : ""}${L.length > 2 ? `<th style="text-align:right">so lần đầu</th>` : ""}</tr>${IBF.filter(([k]) => z[k] != null).map(([k, t, u]) => `<tr><td>${t}</td><td style="text-align:right"><b>${k === "whr" ? z[k] : n1(z[k])}</b> <small class="muted">${u}</small></td>${y ? `<td style="text-align:right">${dl(k, y[k], z[k])}</td>` : ""}${L.length > 2 ? `<td style="text-align:right">${dl(k, f0[k], z[k])}</td>` : ""}</tr>`).join("")}</table>`;
    if (z.vfl != null && z.vfl >= 10) h += `<p class="small mt8" style="color:var(--orange)">Mỡ nội tạng mức ${z.vfl} (≥ 10 là cao): ưu tiên giảm mỡ, ít đồ ngọt/rượu bia, cardio vùng 2.</p>`;
    if (z.fat_control != null || z.muscle_control != null || z.target_weight != null) {
      h += `<div class="list mt12"><div class="row"><span class="t"><b>🎯 Mục tiêu theo phiếu ${fmtDate(z.d)}</b><small>${[z.target_weight != null ? `Cân mục tiêu <b style="display:inline">${n1(z.target_weight)} kg</b>` : "", z.fat_control ? `${z.fat_control < 0 ? "giảm" : "tăng"} ${n1(Math.abs(z.fat_control))} kg mỡ` : "", z.muscle_control ? `${z.muscle_control > 0 ? "tăng" : "giảm"} ${n1(Math.abs(z.muscle_control))} kg cơ` : ""].filter(Boolean).join(" · ")}</small>${z.target_weight != null ? `<small class="muted">${num(S.goal.targetW) === z.target_weight ? "Đang dùng làm mục tiêu cân nặng của app." : `Mục tiêu app đang là ${S.goal.targetW ? n1(num(S.goal.targetW)) + " kg" : "chưa đặt"}.`}</small>` : ""}</span>${z.target_weight != null && num(S.goal.targetW) !== z.target_weight ? `<button class="btn small" style="flex:none" data-act="ibGoal">Dùng</button>` : ""}</div></div>`;
      if (y && (y.fat_control != null || y.muscle_control != null) && z.bfm != null && y.bfm != null) { const fd = z.bfm - y.bfm, md = (z.smm ?? 0) - (y.smm ?? 0); h += `<p class="small mt8">Lần trước phiếu đặt ${y.fat_control ? `${y.fat_control < 0 ? "giảm" : "tăng"} ${n1(Math.abs(y.fat_control))} kg mỡ` : ""}${y.muscle_control ? ` · tăng ${n1(y.muscle_control)} kg cơ` : ""} — bạn đã ${fd <= 0 ? "giảm" : "tăng"} <b>${n1(Math.abs(fd))} kg mỡ</b>${z.smm != null && y.smm != null ? `, cơ ${md >= 0 ? "+" : "−"}${n1(Math.abs(md))} kg` : ""}.</p>`; }
    }
    h += `<div class="btns mt12"><button class="btn small sec" data-act="ibList">Lịch sử</button><button class="btn small ghost" data-act="ibManual">Nhập tay</button></div></div>`;
    return h;
  }
  /* ---- chụp ảnh tiến độ ---- */
  let progAng = "front", progDay = null;
  function progShootSheet() {
    progDay = dk();
    const have = S.photos.filter((x) => x.d === progDay);
    Sheet.open("Chụp ảnh tiến độ", `<p class="hint mt0">Mẹo để so được: chụp <b>buổi sáng trước khi ăn</b>, cùng chỗ đứng, cùng ánh sáng, cùng đồ (áo bó/đồ bơi), điện thoại ngang thắt lưng cách ~2 m — nhờ người chụp hoặc dựng máy hẹn giờ.</p>
      <div class="list mt12">${ANG.map(([k, t]) => { const p = have.find((x) => x.ang === k); return `<button class="row press" data-act="progAng:${k}" style="width:100%;text-align:left"><span class="t"><b>${t}</b><small>${p ? "✓ Đã chụp hôm nay — bấm để chụp lại" : "Chưa chụp"}</small></span>${ICON.cam}</button>`; }).join("")}</div>
      <p class="hint mt12">Ảnh chỉ lưu trong app trên máy này. Xoá app/dữ liệu trình duyệt là mất ảnh — muốn giữ lâu thì bấm "Lưu ảnh so sánh" để lưu về Ảnh.</p>`);
  }
  async function onProgFile(file) {
    if (!file) return;
    let r; try { r = await resizeImage(file, 1100, 0.8); } catch (e) { toast(e.message); return; }
    const old = S.photos.find((x) => x.d === progDay && x.ang === progAng);
    const id = "ph_" + uid();
    try { await PDB.put(id, r.data); } catch (_) { toast("Máy hết chỗ lưu ảnh"); return; }
    if (old) { PDB.del(old.id).catch(() => {}); S.photos = S.photos.filter((x) => x !== old); }
    S.photos.push({ id, d: progDay, ang: progAng }); save();
    baAng = progAng; render(); progShootSheet(); toast("Đã lưu ảnh " + angName(progAng).toLowerCase() + " · nhớ Sao lưu");
  }
  function baAllSheet() {
    const days = photoDays().reverse();
    Sheet.open("Tất cả ảnh tiến độ", days.map((d) => `<div class="sect">${dayLabel(d)}</div><div class="grid3" style="gap:6px">${ANG.map(([k]) => { const p = S.photos.find((x) => x.d === d && x.ang === k); return p ? `<div>${phImg(p)}<button class="btn small ghost" style="width:100%" data-act="phDel:${p.id}">Xoá</button></div>` : `<div>${phImg(null)}</div>`; }).join("")}</div>`).join(""));
    hydratePhotos();
  }
  async function baShare() {
    const days = photoDays(), d1 = days[0], d2 = days.at(-1);
    const a = S.photos.find((x) => x.d === d1 && x.ang === baAng), b = S.photos.find((x) => x.d === d2 && x.ang === baAng);
    if (!a || !b) return toast("Góc " + angName(baAng).toLowerCase() + " chưa có đủ 2 ảnh");
    const ld = (id) => PDB.get(id).then((src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }));
    const [ia, ib] = await Promise.all([ld(a.id), ld(b.id)]);
    const W = 600, H = 800, P = 24, TOP = 110, cv = document.createElement("canvas"); cv.width = W * 2 + P * 3; cv.height = H + TOP + 90;
    const g = cv.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, cv.width, cv.height);
    const fit = (im, x) => { const s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; g.save(); g.beginPath(); g.rect(x, TOP, W, H); g.clip(); g.drawImage(im, x + (W - w) / 2, TOP + (H - h) / 2, w, h); g.restore(); };
    fit(ia, P); fit(ib, W + P * 2);
    g.fillStyle = "#ffc629"; g.font = "700 44px -apple-system,system-ui,sans-serif"; g.textAlign = "center"; g.fillText("BEFORE  →  AFTER", cv.width / 2, 66);
    const lab = (d, x) => { const kg = wOn(d), wa = waOn(d); g.fillStyle = "#fff"; g.font = "600 30px -apple-system,system-ui,sans-serif"; g.fillText(fmtDate(d) + (kg ? " · " + n1(kg) + " kg" : "") + (wa ? " · eo " + n1(wa) : ""), x + W / 2, TOP + H + 50); };
    lab(d1, P); lab(d2, W + P * 2);
    g.fillStyle = "#8e8e93"; g.font = "500 22px -apple-system,system-ui,sans-serif"; g.fillText("PickDee · pickdee.vn/hinh-the", cv.width / 2, cv.height - 14);
    const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.9)); const fname = `before-after-${d2}.jpg`;
    const fileO = new File([blob], fname, { type: "image/jpeg" });
    if (navigator.canShare && navigator.canShare({ files: [fileO] })) { try { await navigator.share({ files: [fileO] }); return; } catch (_) { return; } }
    const u = URL.createObjectURL(blob), el = document.createElement("a"); el.href = u; el.download = fname; el.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  }
  /* ---- InBody ---- */
  let ibDraft = null;
  async function onIbFile(file) {
    if (!file) return;
    let r; try { r = await resizeImage(file, 1600, 0.85); } catch (e) { toast(e.message); return; }
    const body = Sheet.open("Đang đọc phiếu", `<div class="pose-shot"><img src="${r.data}" alt="Phiếu InBody"></div><div class="card"><div style="display:flex;gap:10px;align-items:center"><span class="spinner"></span><b>Đang đọc số trên phiếu…</b></div><p class="hint mt8">Khoảng 5–15 giây.</p></div>`);
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 40000);
    try {
      const res = await fetch(SB_URL + "/functions/v1/body-inbody-scan", { method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }, body: JSON.stringify({ image: r.data }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) throw new Error(d.error || "Không đọc được, thử lại.");
      if (Sheet.body() !== body) return;
      if (!d.is_report) { body.innerHTML = `<div class="pose-shot"><img src="${r.data}" alt=""></div><div class="warn y">${ICON.info}<div>Không thấy số trên phiếu. Chụp thẳng, đủ sáng, rõ cả tờ (không bị loá) — hoặc nhập tay.</div></div><div class="btns"><button class="btn sec" data-act="ibManual">Nhập tay</button><button class="btn" data-act="ibShoot">Chụp lại</button></div>`; return; }
      ibDraft = d; ibEdit(d.note);
    } catch (e) {
      if (Sheet.body() !== body) return;
      body.innerHTML = `<div class="warn">${ICON.warn}<div>${esc(e.name === "AbortError" ? "Mạng chậm quá, thử lại." : e instanceof TypeError ? "Mất mạng hoặc mạng yếu, thử lại." : e.message)}</div></div><div class="btns"><button class="btn sec" data-act="ibManual">Nhập tay</button><button class="btn" data-act="ibShoot">Chụp lại</button></div>`;
    } finally { clearTimeout(timer); }
  }
  const IB_EDIT = [...IBF, ["target_weight", "Cân nặng mục tiêu", "kg"], ["fat_control", "Kiểm soát mỡ (− là giảm)", "kg"], ["muscle_control", "Kiểm soát cơ (+ là tăng)", "kg"]];
  function ibEdit(note) {
    const d = ibDraft || {}, date = d.date && d.date <= dk() ? d.date : dk();
    Sheet.open("Kết quả đo cơ thể", `${note ? `<div class="warn y">${ICON.info}<div>${esc(note)}</div></div>` : ""}<p class="hint mt0">${d.device ? esc(d.device) + " · " : ""}Soát lại số với phiếu, sai thì sửa. Ô trống = phiếu không có.</p>
      <div class="list mt12"><div class="field"><label for="ib_d">Ngày đo</label><input id="ib_d" type="date" value="${date}" max="${dk()}"></div>${IB_EDIT.map(([k, t, u]) => `<div class="field"><label for="ib_${k}">${t}</label><input id="ib_${k}" inputmode="decimal" value="${d[k] ?? ""}"><span class="u">${u}</span></div>`).join("")}</div>
      <label class="row mt12" style="gap:10px"><input type="checkbox" id="ib_goal" checked style="width:22px;height:22px"><span class="t"><b>Dùng cân mục tiêu trên phiếu làm mục tiêu app</b><small>App tính lại calo, lộ trình theo mục tiêu mới</small></span></label>
      <div class="btns mt12"><button class="btn" data-act="ibSave">Lưu kết quả</button></div>`);
  }
  function ibSave() {
    const g = (k) => { const v = ($("#ib_" + k) || {}).value; const x = parseFloat(String(v || "").replace(",", ".")); return isFinite(x) ? x : null; };
    const d = ($("#ib_d") || {}).value || dk(), e = { d, device: (ibDraft && ibDraft.device) || "" };
    IB_EDIT.forEach(([k]) => (e[k] = g(k)));
    if (e.weight == null || e.weight < 25 || e.weight > 300) return toast("Cần có cân nặng");
    S.inbody = S.inbody.filter((x) => x.d !== d); S.inbody.push(e); S.inbody.sort((a, b) => a.d.localeCompare(b.d));
    S.weights = S.weights.filter((w) => w.d !== d); S.weights.push({ d, kg: e.weight, src: "inbody" }); S.weights.sort((a, b) => a.d.localeCompare(b.d));
    const latest = S.inbody.at(-1) === e;
    if (latest) { S.profile.weight = String(e.weight); if (e.pbf != null) S.profile.bf = String(e.pbf); }
    if (latest && e.target_weight != null && ($("#ib_goal") || {}).checked) { S.goal.targetW = String(e.target_weight); if (!S.goal.startW) S.goal.startW = String(e.weight); }
    ibDraft = null; save(); Sheet.close(); tab = "body"; render(); toast("Đã lưu kết quả đo · nhớ Sao lưu");
  }
  function ibListSheet() {
    const L = S.inbody.slice().reverse();
    Sheet.open("Lịch sử đo cơ thể", `<table class="tbl"><tr><th>Ngày</th><th style="text-align:right">Cân</th><th style="text-align:right">Cơ</th><th style="text-align:right">Mỡ %</th><th style="text-align:right">Nội tạng</th><th></th></tr>${L.map((x) => `<tr><td>${fmtDate(x.d)}</td><td style="text-align:right">${x.weight != null ? n1(x.weight) : "–"}</td><td style="text-align:right">${x.smm != null ? n1(x.smm) : "–"}</td><td style="text-align:right">${x.pbf != null ? n1(x.pbf) : "–"}</td><td style="text-align:right">${x.vfl ?? "–"}</td><td style="text-align:right"><button class="btn small ghost" data-act="ibDel:${x.d}">Xoá</button></td></tr>`).join("")}</table>`);
  }
  function goalSentence(c) {
    const S0 = S.goal; const G = GOALS[c.type];
    const parts = [];
    const tw = c.tw;
    if ((c.type === "recomp" || c.type === "maintain") || tw == null) {
      parts.push(`<b>${G.t}</b> ở mức ${n1(c.w)} kg`);
      if (c.type === "recomp" && c.bf != null) parts.push(`, hạ mỡ từ ${n1(c.bf)}% xuống ~${n1(c.milestones.at(-1)?.bf ?? c.bf - 3)}%`);
      parts.push(` trong <b>${c.weeksTotal} tuần</b> (đến ${c.deadline ? fmtDate(c.deadline) : fmtDate(addDays(new Date(), c.weeksTotal * 7))})`);
    } else {
      const d = tw - c.w;
      parts.push(`<b>${d < 0 ? "Giảm" : "Tăng"} từ ${n1(c.w)} kg xuống ${n1(tw)} kg</b>`.replace("xuống", d < 0 ? "xuống" : "lên"));
      parts.push(` (${d < 0 ? "−" : "+"}${n1(Math.abs(d))} kg)`);
      if (c.deadline) parts.push(` trong <b>${c.weeksTotal} tuần</b>, đến <b>${fmtDate(c.deadline)}</b>`);
      if (c.bf != null) { const e = c.milestones.at(-1); if (e && e.bf != null) parts.push(`; % mỡ ${n1(c.bf)}% → ~${n1(e.bf)}%`); }
    }
    const tWaist = num(S0.targetWaist);
    if (c.wa) parts.push(`; vòng eo ${n1(c.wa)} → ${tWaist ? n1(tWaist) : n1(c.milestones.at(-1)?.waist ?? c.wa)} cm`);
    const pl = buildPlan();
    parts.push(`. Cách làm: ăn <b>${n0(c.kcal)} kcal/ngày</b> (đạm ${c.protein} g · tinh bột ${c.carbs} g · béo ${c.fat} g)`);
    const act = [];
    if (pl.R) act.push(`${pl.R} buổi kháng lực`); if (pl.P) act.push(`${pl.P} buổi Pickleball`); if (pl.C) act.push(`${pl.C} buổi cardio`);
    parts.push(`, tập <b>${act.join(" + ")}</b>/tuần, đi ${n0(c.steps)} bước/ngày, ngủ 7–9 giờ.`);
    return parts.join("");
  }
  // vòng eo: chỉ số tiến bộ quan trọng nhất khi siết cơ (cân đứng yên mà eo nhỏ lại = đang mất mỡ, tăng cơ)
  function waistLine() {
    const ws = S.waists || []; if (!ws.length) return `<p class="hint mt8">Mỗi tuần đo vòng eo 1 lần (ngang rốn, sáng sớm) khi ghi cân — cân đứng yên mà eo nhỏ lại là bạn đang mất mỡ.</p>`;
    const a = ws[0], b = ws.at(-1), dd = b.cm - a.cm;
    return `<p class="small mt8">📏 Vòng eo <b>${n1(b.cm)} cm</b> (${fmtDM(b.d)})${ws.length > 1 ? ` · ${dd < 0 ? "giảm" : dd > 0 ? "tăng" : "giữ"} ${n1(Math.abs(dd))} cm từ ${fmtDM(a.d)}` : ""}</p>`;
  }
  function weightChart(c) {
    const ws = S.weights.slice().sort((a, b) => a.d.localeCompare(b.d)).slice(-60);
    if (ws.length < 2) return `<p class="hint mt12">Ghi cân ít nhất 2 lần để thấy biểu đồ.</p>`;
    const W = 340, H = 170, pad = 26;
    const t0 = new Date(ws[0].d).getTime(), t1 = Math.max(new Date(ws.at(-1).d).getTime(), t0 + 864e5);
    let ys = ws.map((w) => w.kg); if (c.tw) ys = ys.concat(c.tw);
    const lo = Math.floor(Math.min(...ys) - 0.5), hi = Math.ceil(Math.max(...ys) + 0.5);
    const X = (d) => pad + ((new Date(d).getTime() - t0) / (t1 - t0)) * (W - pad - 8);
    const Y = (v) => 8 + (1 - (v - lo) / (hi - lo || 1)) * (H - 30);
    let ema = ws[0].kg; const trend = ws.map((w) => (ema = ema + 0.25 * (w.kg - ema)));
    const path = trend.map((v, i) => `${i ? "L" : "M"}${X(ws[i].d).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    const grid = [lo, (lo + hi) / 2, hi].map((v) => `<line x1="${pad}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--sep)" stroke-width=".5"/><text x="0" y="${Y(v) + 3}">${n1(v)}</text>`).join("");
    const goal = c.tw && c.tw >= lo && c.tw <= hi ? `<line x1="${pad}" x2="${W - 8}" y1="${Y(c.tw)}" y2="${Y(c.tw)}" stroke="var(--green)" stroke-dasharray="4 4" stroke-width="1.2"/><text x="${W - 60}" y="${Y(c.tw) - 4}" style="fill:var(--green)">mục tiêu</text>` : "";
    return `<svg class="chart mt12" viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ cân nặng">${grid}${goal}${ws.map((w) => `<circle cx="${X(w.d)}" cy="${Y(w.kg)}" r="2.6" fill="var(--label3)"/>`).join("")}<path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><text x="${pad}" y="${H - 4}">${fmtDM(ws[0].d)}</text><text x="${W - 40}" y="${H - 4}">${fmtDM(ws.at(-1).d)}</text></svg>`;
  }

  /* ----- Tư thế ----- */
  const PMODES = [
    { k: "stand_attn", t: "Đứng nghiêm", d: "Đứng nghiêng 90°, thấy trọn từ đầu tới bàn chân", mode: "stand", ai: "stand" },
    { k: "stand_relax", t: "Đứng thả lỏng", d: "Đứng tự nhiên như khi chờ xếp hàng", mode: "stand", ai: "stand" },
    { k: "sit_attn", t: "Ngồi nghiêm", d: "Ngồi thẳng lưng trên ghế, chụp nghiêng thấy trọn từ đầu tới bàn chân", mode: "sit", ai: "sit" },
    { k: "sit_relax", t: "Ngồi thả lỏng", d: "Ngồi tự nhiên trên ghế như lúc nghỉ", mode: "sit", ai: "sit" },
  ];
  const SEVT = { ok: "Tốt", mild: "Lệch nhẹ", bad: "Lệch rõ", na: "Chưa đo" };
  // Kết quả hiển thị: ưu tiên đánh giá PT-AI (nhìn cả ảnh), máy đo là số liệu phụ
  const pView = (r) => r.pt ? { pass: r.pt.overall === "ok", score: r.pt.score } : { pass: r.pass, score: r.score };
  // bài sửa từ báo cáo PT (trong máy) + PT-AI (nếu có), không trùng
  function aiFixes() {
    const seen = new Set(), out = [];
    Object.values(S.posture || {}).forEach((r) => [...((r.pt && r.pt.fixes) || []), ...(r.ai && r.ai.usable ? r.ai.fixes : [])].forEach((f) => { const k = f.name.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(f); } }));
    return out;
  }
  /* ===== PT trong máy: số đo → báo cáo đầy đủ (không giới hạn lượt, ảnh không rời máy) ===== */
  const STRETCHY = new Set(["chin_tuck", "neck_stretch", "doorway_stretch", "thoracic_ext", "ppt", "hip_flexor", "knee_chest", "cat_cow", "hamstring", "calf", "wall_stand", "micro_bend", "sit_reset", "seated_ext", "stand_break"]);
  const SEVW = { ok: 0, mild: 1, bad: 2 };
  function buildPT(r, mode, desk) {
    const PT = D.PT, iss = r.issues.slice().sort((a, b) => SEVW[b.sev] - SEVW[a.sev]);
    const met = (k) => r.metrics.find((m) => m.key === k);
    const f = (m) => (m ? `${m.value > 0 && m.unit === "%" ? "+" : ""}${n1(m.value)}${m.unit}` : "");
    const has = (k) => iss.some((i) => i.key === k);
    const g = (k) => { const m = met(k); return m ? `${Math.abs(Math.round(m.value))}${m.unit}` : "?"; };
    // bằng chứng viết bằng lời thường: thấy gì + 1 con số so với người chuẩn
    const ev = {
      forward_head: () => `Tai nằm lệch ra trước vai — cổ chồm ${g("head")}, người ${mode === "sit" ? "ngồi" : "đứng"} chuẩn dưới ${mode === "sit" ? 16 : 14}°`,
      round_shoulder: () => met("upper") && met("upper").state !== "ok" ? `Lưng trên cong gồ ra sau nhiều hơn bình thường (đo được ${g("upper")}, người chuẩn dưới 19%)` : "Vai nằm lệch ra trước so với đường thẳng đứng từ tai xuống mắt cá",
      lordosis: () => `Lưng dưới cong võng vào, mông nhô ra sau nhiều (đo được ${g("lumbar")}, người chuẩn khoảng 10–14%)`,
      hip_back: () => "Hông lùi ra sau so với đường thẳng đứng từ tai xuống mắt cá",
      hip_forward: () => met("sway") && met("sway").state !== "ok" ? "Hông đẩy ra trước, còn lưng trên lại ngả ra sau mông" : "Hông đẩy ra trước so với đường thẳng đứng từ tai xuống mắt cá",
      flat_back: () => `Lưng dưới gần như thẳng, độ cong chỉ ${g("lumbar")} (người chuẩn khoảng 10–14%)`,
      knee_hyper: () => "Gối ưỡn ra sau đường thẳng từ hông xuống mắt cá — gối đang bị khoá",
      knee_flex: () => "Gối nằm lệch ra trước — gối đang hơi khuỵu",
      lean_forward: () => "Tai, vai, hông cùng lệch ra trước so với mắt cá — cả người đổ tới",
      lean_back: () => "Tai, vai, hông cùng lệch ra sau so với mắt cá — cả người ngả ra sau",
      sit_slouch: () => `Thân người đổ về trước ${g("trunk")} (ngồi chuẩn dưới 8°), vai nằm trước hông`,
      sit_lean_back: () => "Thân ngả ra sau nhưng đầu lại chồm về phía trước"
    };
    const nm = (arr) => (arr || []).map((x) => x[1]).join(", ");
    const findings = iss.map((i) => { const K = PT.ISSUE[i.key] || {}, M = PT.MB[i.key] || {}; return { area: K.area || "", finding: D.CORRECTIVE[i.key].name, evidence: ev[i.key] ? ev[i.key]() : "", severity: i.sev, tight: nm(M.short) || K.tight || "", weak: nm(M.long) || K.weak || "" }; });
    // bản đồ mất cân bằng cơ: gộp mọi lỗi, lỗi nặng trước; 1 cơ chỉ nằm 1 phía (theo lỗi nặng hơn)
    const muscles = { short: [], long: [] }, seenM = new Set();
    const stories = [];
    iss.forEach((i) => { const M = PT.MB[i.key]; if (!M) return; if (M.story) stories.push(M.story); ["short", "long"].forEach((side) => (M[side] || []).forEach(([region, muscle, sci, effect]) => {
      if (seenM.has(muscle)) { const o = muscles[side].find((x) => x.muscle === muscle); if (o && !o.from.includes(D.CORRECTIVE[i.key].name)) o.from.push(D.CORRECTIVE[i.key].name); return; }
      seenM.add(muscle); muscles[side].push({ region, muscle, sci, effect, sev: i.sev, from: [D.CORRECTIVE[i.key].name] }); })); });
    muscles.story = stories;
    const st = (...ks) => { const s = ks.map((k) => met(k)).filter(Boolean).map((m) => m.state); return s.length ? s.reduce((a, b) => (SEVW[b] > SEVW[a] ? b : a), "ok") : "na"; };
    const note = (s, ok, bad) => (s === "na" ? "Chưa đo được từ ảnh này" : s === "ok" ? ok : bad);
    let areas;
    if (mode === "stand") {
      const lean = iss.find((i) => i.key.startsWith("lean_"));
      areas = [
        { area: "Đầu – cổ", status: st("ear", "head"), note: note(st("ear", "head"), "Tai nằm trên vai, cổ thẳng", ev.forward_head()) },
        { area: "Vai", status: st("shoulder"), note: note(st("shoulder"), "Vai thẳng, không cuộn ra trước", "Vai nằm lệch ra trước") },
        { area: "Lưng trên", status: st("upper"), note: note(st("upper"), "Lưng trên cong vừa phải, bình thường", ev.round_shoulder()) },
        { area: "Thắt lưng", status: has("flat_back") ? "mild" : st("lumbar"), note: has("flat_back") ? ev.flat_back() : note(st("lumbar"), "Lưng dưới cong vừa phải, bình thường", ev.lordosis()) },
        { area: "Chậu – hông", status: st("hip", "sway"), note: note(st("hip", "sway"), "Hông thẳng hàng với vai và mắt cá", has("hip_forward") ? ev.hip_forward() : "Hông lệch khỏi đường thẳng") },
        { area: "Gối", status: has("knee_hyper") ? iss.find((i) => i.key === "knee_hyper").sev : st("knee"), note: has("knee_hyper") ? ev.knee_hyper() : note(st("knee"), "Gối thẳng tự nhiên, không khoá", ev.knee_flex()) },
        { area: "Trọng tâm", status: lean ? lean.sev : "ok", note: lean ? ev[lean.key]() : "Dồn đều trên giữa bàn chân" }
      ];
    } else {
      areas = [
        { area: "Đầu – cổ", status: st("ear", "head"), note: note(st("ear", "head"), "Đầu nằm trên vai, không chúi ra trước", ev.forward_head()) },
        { area: "Vai", status: st("shoulder"), note: note(st("shoulder"), "Vai nằm trên hông", "Vai nằm trước hông") },
        { area: "Thân – lưng", status: st("trunk"), note: note(st("trunk"), "Thân người gần thẳng đứng", has("sit_lean_back") ? ev.sit_lean_back() : ev.sit_slouch()) },
        { area: "Gối", status: st("knee_sit"), note: met("knee_sit") ? `${f(met("knee_sit"))} — ${met("knee_sit").hint}` : "Không thấy rõ gối/mắt cá trong ảnh" },
      ];
    }
    // bài sửa: theo lỗi nặng trước, không trùng
    const ids = [];
    iss.forEach((i) => ((PT.ISSUE[i.key] || {}).fix || []).forEach((x) => !ids.includes(x) && ids.push(x)));
    if (mode === "sit" && iss.length) ["sit_reset", "stand_break"].forEach((x) => !ids.includes(x) && ids.unshift(x));
    const maint = !ids.length;
    if (maint) (mode === "sit" ? ["stand_break", "seated_ext", "chin_tuck"] : ["wall_angel", "glute_bridge", "dead_bug"]).forEach((x) => ids.push(x));
    const fixes = ids.slice(0, 6).map((id) => ({ id, ...PT.FIX[id] }));
    const habits = [];
    if (mode === "sit") { habits.push("Cứ 30–45 phút đứng dậy 1–2 phút: vươn người, thu cằm, xoay vai."); }
    else {
      if (has("lordosis") || has("hip_back")) habits.push("Khi đứng: siết nhẹ mông + hóp bụng khoảng 20%, hạn chế giày cao gót lâu.");
      if (has("hip_forward") || has("knee_hyper")) habits.push("Đứng chờ: dồn đều 2 chân, gối mềm, không dựa hông ra trước.");
      habits.push("Đứng lâu thì đổi tư thế mỗi 20–30 phút, dồn trọng tâm giữa bàn chân.");
    }
    if (has("forward_head") || has("round_shoulder") || has("sit_slouch")) habits.push("Đưa điện thoại lên ngang mắt thay vì cúi đầu.");
    const worst = iss.length ? iss[0].sev : areas.some((a) => a.status === "mild") ? "mild" : "ok";
    const deskNo = 0;
    const score = Math.max(0, Math.min(100, r.score - deskNo * 5));
    let type;
    if (mode === "stand") type = has("lordosis") && (has("round_shoulder") || has("forward_head")) ? "Vừa gù lưng trên vừa ưỡn lưng dưới" : has("lordosis") ? "Ưỡn lưng dưới, chổng mông" : has("hip_forward") ? "Đứng xõng hông (hông đẩy trước, ngực ngả sau)" : has("flat_back") ? "Lưng dưới thẳng đuột (mất độ cong)" : has("round_shoulder") && has("forward_head") ? "Đầu chồm trước – gù lưng trên" : has("forward_head") ? "Đầu chồm ra trước" : has("round_shoulder") ? "Gù lưng trên, vai cuộn" : iss.length ? "Hơi lệch khỏi tư thế thẳng" : "Tư thế đứng chuẩn";
    else type = has("sit_slouch") ? "Ngồi gù, đổ người về trước" : has("sit_lean_back") ? "Ngồi ngả sau, đầu chồm trước" : has("forward_head") ? "Ngồi đầu chồm trước" : "Ngồi đúng tư thế";
    const names = iss.slice(0, 2).map((i) => D.CORRECTIVE[i.key].name.toLowerCase());
    const summary = iss.length
      ? `Bạn đang bị: ${names.join(" và ")}. Lý do: một số cơ bị co rút kéo người bạn lệch đi (${[...new Set(muscles.short.map((x) => x.region.toLowerCase()))].slice(0, 3).join(", ")}), còn các cơ phía đối diện bị yếu nên không kéo lại được (${[...new Set(muscles.long.map((x) => x.region.toLowerCase()))].slice(0, 3).join(", ")}). Xem giải thích chi tiết bên dưới.`
      : mode === "sit" ? "Tư thế ngồi của bạn gần chuẩn: tai – vai – hông gần thẳng đứng. Giữ thói quen đứng dậy vận động định kỳ." : "Tư thế đứng của bạn gần chuẩn: tai – vai – hông – mắt cá gần nằm trên một đường thẳng. Các nhóm cơ trước và sau đang giữ người cân bằng.";
    const good = areas.filter((a) => a.status === "ok").slice(0, 3).map((a) => `${a.area}: ${a.note.charAt(0).toLowerCase() + a.note.slice(1)}`);
    const risks = iss.slice(0, 2).map((i) => (PT.ISSUE[i.key] || {}).risk).filter(Boolean);
    const st1 = fixes.filter((x) => STRETCHY.has(x.id)), st2 = fixes.filter((x) => !STRETCHY.has(x.id));
    const plan = maint ? [{ phase: "Hằng tuần", focus: `${fixes.map((x) => x.name).join(", ")} — 2–3 buổi/tuần.` }, { phase: "Sau 2–3 tháng", focus: "Chụp lại cùng góc để chắc tư thế vẫn giữ tốt." }]
      : [{ phase: "Tuần 1–2", focus: `Mỗi ngày 10 phút: ${(st1.length ? st1 : fixes).slice(0, 3).map((x) => x.name.toLowerCase()).join(", ")}. Tập cảm nhận tư thế đúng.` },
        { phase: "Tuần 3–4", focus: `${st2.length ? `Thêm tăng sức 3 buổi/tuần: ${st2.slice(0, 3).map((x) => x.name.toLowerCase()).join(", ")}. ` : ""}Giữ bài giãn mỗi ngày, nhắc tư thế mỗi giờ.` },
        { phase: "Sau 4 tuần", focus: "Chụp lại cùng góc, cùng giờ, cùng trang phục để so với lần này." }];
    const bad = iss.filter((i) => i.sev === "bad").length;
    let doc = "";
    if (bad >= 2 || (met("upper") && met("upper").state === "bad")) doc = "Lệch khá rõ. Nếu bạn có đau kéo dài, tê lan xuống tay/chân, hoặc lưng gù cứng không duỗi thẳng được khi nằm — nên gặp bác sĩ hoặc chuyên viên vật lý trị liệu.";
    if (S.health.injuries && iss.length) doc = (doc ? doc + " " : "") + "Bạn có ghi chấn thương/đau: tập nhẹ, dừng ngay nếu đau tăng.";
    const conf = r.notSide || r.low.length || (mode === "stand" && !r.contour) ? 0.5 : 0.85;
    return { usable: true, src: "pt", posture_type: type, overall: worst, score, summary, findings, muscles, areas, good_points: good, risk: risks.length ? "Nếu để lâu: " + risks.join("; ") + "." : "", fixes, habits: habits.slice(0, 4), plan, see_doctor: doc, machine_check: "", confidence: conf };
  }

  // Giải thích mất cân bằng cơ bằng lời thường — trọng tâm báo cáo, sau này gắn mục tiêu/bài tập vào đây
  const RORD = ["Gáy", "Cổ", "Cổ – gáy", "Vai", "Ngực", "Nách – sườn", "Lưng trên", "Bụng", "Lưng dưới", "Trước hông", "Mông", "Đùi trước", "Đùi sau", "Gối", "Bắp chân"];
  const roi = (r) => { const i = RORD.indexOf(r); return i < 0 ? 99 : i; };
  function muscleHtml(a) {
    const m = a.muscles;
    const S1 = (m && m.short) || [], L1 = (m && m.long) || [];
    if (!S1.length && !L1.length) return (a.findings || []).length ? "" : `<div class="card"><h3>Cơ thể bạn đang cân bằng</h3><p class="small mt8">Không thấy nhóm cơ nào bị co rút hay yếu rõ. Các cơ phía trước và phía sau đang giữ người bạn thẳng đều — cứ giữ thói quen vận động hiện tại.</p></div>`;
    const sort = (arr) => arr.slice().sort((x, y) => roi(x.region) - roi(y.region));
    const item = (x) => `<div style="margin-top:10px"><p class="small" style="margin:0"><b>${esc(x.muscle)}</b></p><p class="small" style="margin:2px 0 0">${esc(x.effect.charAt(0).toUpperCase() + x.effect.slice(1))}.</p>${x.sci ? `<p class="hint" style="margin:2px 0 0">Tên chuyên môn: ${esc(x.sci)}</p>` : ""}</div>`;
    const side = (arr, color, icon, title, sub) => arr.length ? `<div style="border-left:3px solid var(${color});padding-left:12px;margin-top:16px"><h4 style="margin:0;color:var(${color})">${icon} ${title}</h4><p class="hint" style="margin-top:2px">${sub}</p>${sort(arr).map(item).join("")}</div>` : "";
    const regs = (arr) => [...new Set(sort(arr).map((x) => x.region.toLowerCase()))].join(", ");
    const story = (m.story || []).length ? `<div class="mt12">${m.story.map((t) => `<p class="small" style="margin:6px 0 0">• ${esc(t)}</p>`).join("")}</div>` : "";
    return `<div class="card"><h3>Chuyện gì đang xảy ra với cơ thể bạn?</h3>
      <p class="small mt8" style="background:var(--fill,rgba(120,120,128,.08));border-radius:12px;padding:10px 12px">Hãy hình dung cơ thể như một cây cột được giữ bằng các sợi dây ở <b>phía trước</b> và <b>phía sau</b>. Dây bên nào bị <b>co rút, ngắn lại</b> sẽ kéo cột nghiêng về phía đó. Dây bên kia bị <b>kéo dài ra, chùng và yếu dần</b> nên không kéo lại được. Muốn đứng thẳng lại thì phải làm cả hai việc: <b>nới dây bị co</b> và <b>làm khoẻ dây bị yếu</b>.</p>${story}`
      + side(S1, "--red", "🔴", "Cơ bị co rút (căng, ngắn lại)", "Đây là phần đang KÉO người bạn lệch đi → cần kéo giãn, thả lỏng")
      + side(L1, "--blue", "🔵", "Cơ bị yếu, lười (bị kéo dài ra)", "Đây là phần KHÔNG ĐỦ SỨC giữ người bạn thẳng → cần tập cho khoẻ lại")
      + `</div><div class="card"><h3>Mục tiêu của bạn</h3><p class="hint">Làm theo thứ tự — nới cơ co rút trước, rồi mới tập khoẻ cơ yếu</p>`
      + (S1.length ? `<p class="small mt8"><b>1. Kéo giãn, thả lỏng:</b> ${esc(regs(S1))}.</p>` : "")
      + (L1.length ? `<p class="small mt8"><b>${S1.length ? 2 : 1}. Tập khoẻ lại:</b> ${esc(regs(L1))}.</p>` : "")
      + `<p class="small mt8"><b>${(S1.length ? 1 : 0) + (L1.length ? 1 : 0) + 1}. Kiểm tra lại:</b> chụp lại cùng góc sau 4 tuần để xem đã cân bằng hơn chưa.</p></div>`;
  }

  function aiHtml(a, full) {
    if (!a.usable) return `<div class="warn y">${ICON.info}<div><b>PT chưa chấm được ảnh này.</b> ${esc(a.retake_tip || "Chụp lại rõ hơn.")}</div></div>`;
    const f = a.findings || [];
    let h = `<div class="card"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><p class="hint">${a.src === "pt" ? "Đánh giá của PT" : "PT-AI nhận xét thêm"}</p><h3>${esc(a.posture_type || "")}</h3></div><span class="tag ${a.overall}">${SEVT[a.overall]} · ${a.score}</span></div><p class="small mt8">${esc(a.summary)}</p>${a.confidence < 0.55 ? `<p class="hint mt8">${a.src === "pt" ? "Ảnh chưa đủ chuẩn (chưa nghiêng 90°, khó thấy điểm, hoặc chưa đo được đường cong lưng) — nên chụp lại nền trơn, đồ gọn." : "Ảnh khó nhìn — kết quả mang tính tham khảo."}</p>` : ""}</div>`;
    if (!full) return h;
    if (f.length) h += `<p class="hint" style="margin:14px 4px 0">Nhìn thấy gì trong ảnh của bạn</p><div class="list">${f.map((x) => `<div class="ex"><div style="display:flex;justify-content:space-between;gap:8px"><h4>${esc(x.area)}: ${esc(x.finding)}</h4><span class="tag ${x.severity}">${SEVT[x.severity]}</span></div>${x.evidence ? `<p class="rx">${a.src === "pt" ? "📏" : "👁"} ${esc(x.evidence)}</p>` : ""}${a.src !== "pt" && x.tight ? `<p class="rx">🔴 Co rút: ${esc(x.tight)}</p>` : ""}${a.src !== "pt" && x.weak ? `<p class="rx">🔵 Yếu: ${esc(x.weak)}</p>` : ""}</div>`).join("")}</div>`;
    h += muscleHtml(a);
    if ((a.areas || []).length) h += `<div class="card"><h3>Soát từng vùng</h3><div class="list mt8">${a.areas.map((x) => `<div class="row"><span class="t"><b>${esc(x.area)}</b><small>${esc(x.note)}</small></span><span class="tag ${x.status === "na" ? "" : x.status}">${SEVT[x.status]}</span></div>`).join("")}</div></div>`;
    if (a.good_points.length) h += `<div class="warn g">${ICON.ok}<div><b>Làm tốt:</b> ${a.good_points.map(esc).join(" · ")}</div></div>`;
    if (a.risk) h += `<div class="card"><h3>Nếu để lâu</h3><p class="small mt8">${esc(a.risk)}</p></div>`;
    if (a.habits.length) h += `<div class="card"><h3>Thói quen hằng ngày</h3>${a.habits.map((x) => `<p class="small mt8">• ${esc(x)}</p>`).join("")}</div>`;
    if (a.see_doctor) h += `<div class="warn">${ICON.warn}<div>${esc(a.see_doctor)}</div></div>`;
    if (a.machine_check) h += `<p class="hint">Đối chiếu số đo máy: ${esc(a.machine_check)}</p>`;
    return h;
  }
  /* PT-AI = Gemini MIỄN PHÍ → tiết kiệm lượt: hỏi đồng ý 1 lần, ảnh 768px, ảnh trùng dùng lại kết quả, ≤ AI_DAY lượt/ngày/máy,
     hết hạn mức Google thì nghỉ tới 15h (nửa đêm giờ Mỹ). */
  const AI_DAY = 8;
  const nextReset = () => { const d = new Date(); const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8); return t > Date.now() ? t : t + 864e5; };
  async function sha(str) { try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)); return [...new Uint8Array(b)].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join(""); } catch (_) { return null; } }
  function askConsent(box) {
    return new Promise((res) => {
      box.innerHTML = `<div class="card"><h3>Gửi ảnh cho PT-AI?</h3><p class="small mt8">PT-AI nhìn cả ảnh để nhận xét thêm (quần áo, bàn ghế, chi tiết máy khó đo). Ảnh được gửi tới <b>Google Gemini (bản miễn phí)</b> để chấm — PickDee không lưu ảnh, nhưng Google có thể dùng nội dung gửi lên để cải tiến AI của họ.</p><p class="hint mt8">Mẹo: mặc đồ tập gọn, ảnh không cần thấy rõ mặt.</p><div class="btns mt12"><button class="btn" data-ai="y">Đồng ý</button><button class="btn sec" data-ai="n">Thôi, giữ ảnh trên máy</button></div></div>`;
      box.querySelectorAll("[data-ai]").forEach((b) => b.addEventListener("click", () => { S.aiConsent = b.dataset.ai === "y"; save(); res(S.aiConsent); }, { once: true }));
    });
  }
  async function askPT(m, dataUrl, r, box) {
    if (S.aiConsent === undefined && !(await askConsent(box))) return { skip: "Đã giữ ảnh trên máy. Báo cáo PT ở trên đã đầy đủ." };
    if (S.aiConsent === false) return { skip: "PT-AI đang tắt — bật lại ở cuối trang Tư thế nếu muốn." };
    const h = await sha(m.ai + dataUrl);
    S.aiCache ||= {};
    if (h && S.aiCache[h]) return { ai: S.aiCache[h], cached: true };
    if ((S.aiQuotaUntil || 0) > Date.now()) return { skip: "PT-AI đang bận, thử lại sau. Báo cáo PT ở trên đã đầy đủ." };
    const use = S.aiUse && S.aiUse.d === dk() ? S.aiUse : (S.aiUse = { d: dk(), n: 0 });
    if (use.n >= AI_DAY) return { skip: `Hôm nay bạn đã nhờ PT-AI ${AI_DAY} lần. Báo cáo PT ở trên đã đầy đủ — tập bài sửa rồi chụp lại sau nhé.` };
    box.innerHTML = `<div class="card"><div style="display:flex;gap:10px;align-items:center"><span class="spinner"></span><b>PT-AI đang xem ảnh…</b></div><p class="hint mt8">10–25 giây</p><div class="sk mt12" style="height:14px"></div><div class="sk mt8" style="height:14px;width:70%"></div></div>`;
    const c = calc(), p = S.profile;
    const ctx = `${p.sex === "f" ? "Nữ" : p.sex === "m" ? "Nam" : "Chưa rõ giới"}, ${p.age || "?"} tuổi, cao ${p.height || "?"} cm, nặng ${p.weight || "?"} kg. Chơi pickleball. Bệnh lý: ${c ? c.conds.map((x) => x.name).join(", ") || "không" : "không rõ"}. Chấn thương/đau: ${S.health.injuries || "không"}.`;
    const metrics = r && r.ok && r.metrics.length ? r.metrics.map((x) => `${x.label}: ${x.value}${x.unit} (${SEVT[x.state]}; ${x.hint})`).join("\n") + (r.issues.length ? "\nMáy kết luận: " + r.issues.map((i) => D.CORRECTIVE[i.key].name).join(", ") : "\nMáy kết luận: thẳng hàng") : (r && !r.ok ? "Máy không đo được: " + r.error : "");
    let res, d;
    try {
      res = await fetch(SB_URL + "/functions/v1/body-posture-scan", { method: "POST", headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }, body: JSON.stringify({ image: dataUrl, mode: m.ai, metrics, context: ctx, note: m.t }) });
      d = await res.json().catch(() => ({}));
    } catch (e) { return { skip: "Mất mạng khi gửi ảnh cho PT-AI — thử lại sau." }; }
    if (d && d.quota) { S.aiQuotaUntil = nextReset(); save(); }
    if (!res.ok || !d.ok) return { skip: "PT-AI đang bận, thử lại sau. Báo cáo PT ở trên đã đầy đủ." };
    use.n++;
    if (h) { S.aiCache[h] = d; const ks = Object.keys(S.aiCache); if (ks.length > 12) delete S.aiCache[ks[0]]; }
    save();
    return { ai: d };
  }

  function vPosture() {
    let h = head("Tư thế", "Chụp nghiêng 90° — PT trong app đo từng vùng, chỉ ra lệch ở đâu, cơ nào căng/yếu và bài sửa riêng. Ảnh xử lý ngay trên máy bạn, không giới hạn lượt.");
    PMODES.forEach((m) => {
      const r = S.posture[m.k];
      h += `<div class="card"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px"><div><h3>${m.t}</h3><p class="hint">${m.d}</p></div>${r && pView(r).score != null ? `<span class="tag ${pView(r).pass ? "ok" : pView(r).score >= 70 ? "mild" : "bad"}">${pView(r).pass ? "Đạt" : "Chưa đạt"} · ${pView(r).score}</span>` : ""}</div>
        ${r ? `<div class="pose-shot mt12"><img src="${r.img}" alt="Kết quả ${m.t}" loading="lazy"></div>${r.pt ? `<p class="small mt8"><b>${esc(r.pt.posture_type)}.</b> ${esc(r.pt.summary)}</p>${r.pt.findings.length ? `<p class="small mt8">${r.pt.findings.map((f) => `• <b>${esc(f.area)}:</b> ${esc(f.finding)}`).join("<br>")}</p>` : ""}` : ""}${r.metrics.length ? `<div class="chips">${r.metrics.map((x) => `<span class="tag ${x.state}">${x.label} ${x.value > 0 && x.unit === "%" ? "+" : ""}${n1(x.value)}${x.unit}</span>`).join("")}</div>` : ""}${!r.pt && r.metrics.length ? (r.issues.length ? `<p class="small mt8">${r.issues.map((i) => `• <b>${D.CORRECTIVE[i.key].name}</b>`).join("<br>")}</p>` : `<p class="small mt8">✓ Các điểm nằm trên một đường thẳng — tư thế cơ bản tốt.</p>`) : ""}<p class="hint mt8">Ngày ${fmtDate(r.date)}</p>` : ""}
        <div class="btns mt12"><button class="btn small" data-act="poseCam:${m.k}">${ICON.cam} Chụp hẹn giờ</button><button class="btn small sec" data-act="poseFile:${m.k}">Chọn ảnh</button></div></div>`;
    });
    [["stand", "đứng", ["ear", "shoulder", "hip", "knee"], "tai→mắt cá"], ["sit", "ngồi", ["ear", "shoulder", "trunk"], "tai→hông"]].forEach(([md, vb, keys, base]) => {
    const a = S.posture[md + "_attn"], b = S.posture[md + "_relax"];
    if (a && b) {
      const rows = keys.map((k) => { const x = a.metrics.find((m) => m.key === k), y = b.metrics.find((m) => m.key === k); return x && y ? [x.label, x.value, y.value, x.unit] : null; }).filter(Boolean);
      const dHead = (b.metrics.find((m) => m.key === "ear")?.value || 0) - (a.metrics.find((m) => m.key === "ear")?.value || 0);
      h += `<div class="card"><h3>${md === "sit" ? "Ngồi" : "Đứng"} nghiêm vs thả lỏng</h3><p class="hint">Độ lệch so với đường dọi (% chiều cao ${base}; + là ra trước)</p><table class="tbl mt8"><tr><th>Điểm</th><th>Nghiêm</th><th>Thả lỏng</th></tr>${rows.map((r) => `<tr><td>${r[0]}</td><td>${n1(r[1])}${r[3]}</td><td>${n1(r[2])}${r[3]}</td></tr>`).join("")}</table>
        <p class="small mt8">${a.pass && !b.pass ? "Bạn <b>biết ${vb} đúng</b> nhưng khi thả lỏng thì lệch → đây là <b>thói quen</b>, sửa được nhanh bằng nhắc nhở + bài tập bên dưới." : !a.pass ? "Cả khi cố ${vb} nghiêm vẫn lệch → có thể do <b>cơ bị co ngắn / yếu</b>; cần bài giãn + tăng sức mạnh đều đặn 4–6 tuần rồi chụp lại." : "Cả hai tư thế đều tốt. Duy trì!"}${Math.abs(dHead) > 2 ? ` Khi thả lỏng đầu ${dHead > 0 ? "đưa ra trước" : "lùi sau"} thêm ${n1(Math.abs(dHead))}%.` : ""}</p></div>`;
    }
    });
    const iss = postureIssues(), af = aiFixes();
    if (iss.length || af.length) {
      h += `<h2 class="sect-h">Chương trình sửa tư thế</h2><p class="sub">Đã tự thêm vào phần khởi động mỗi buổi tập. Làm 10–15' mỗi ngày, chụp lại sau 4 tuần.</p><div class="list">${af.length ? af.slice(0, 8).map((f) => `<div class="ex">${window.PD_TECH ? PD_TECH.fixPhoto(f) : ""}<h4>${esc(f.name)} <span class="muted">— ${esc(f.dose)}</span></h4>${f.how ? `<p class="rx">${esc(f.how)}</p>` : ""}<p class="rx muted">${esc(f.why)}</p></div>`).join("") : iss.map((k) => `<div class="ex"><h4>${D.CORRECTIVE[k].name}</h4>${D.CORRECTIVE[k].ex.map((e) => `<p class="rx">• ${e}</p>`).join("")}</div>`).join("")}</div>`;
    }
    if (S.aiConsent !== undefined) h += `<div class="card"><h3>PT-AI nhận xét thêm: ${S.aiConsent ? "đang cho phép" : "đang tắt"}</h3><p class="hint">${S.aiConsent ? "Khi bạn bấm \"Nhờ PT-AI xem thêm\", ảnh được gửi Google Gemini (bản miễn phí) để nhận xét; PickDee không lưu ảnh." : "Ảnh không rời máy. Bật lại nếu muốn nhờ PT-AI nhận xét thêm."}</p><button class="btn small sec mt8" data-act="aiToggle">${S.aiConsent ? "Tắt" : "Bật"}</button></div>`;
    h += `<div class="card"><h3>Cách chụp cho chuẩn</h3><div class="guide"><b>1</b><span>Đặt điện thoại thẳng đứng, cao ngang hông, cách 2,5–3 m (dựa vào ghế/kệ).</span><b>2</b><span>Đứng <b>nghiêng 90°</b> so với máy, thấy trọn người từ đầu đến bàn chân.</span><b>3</b><span>Mặc đồ gọn, vén tóc để thấy tai, nền trơn, đủ sáng.</span><b>4</b><span>Đứng nghiêm: gót chụm, mắt nhìn thẳng. Thả lỏng: đứng tự nhiên. Ngồi nghiêm: lưng thẳng, mắt nhìn thẳng. Ngồi thả lỏng: ngồi tự nhiên. Khi ngồi, chụp nghiêng thấy cả ghế và bàn chân.</span><b>5</b><span>Dùng "Chụp hẹn giờ" 10 giây — máy kêu bíp rồi tự chụp.</span></div></div>`;
    return h;
  }

  /* =============== Năng lượng thời gian thực + tiến độ mục tiêu + gợi ý =============== */
  // Mô hình (thống nhất với calc): tiêu hao 1 ngày = phần nền (TDEE đã hiệu chỉnh − phần tập chia đều) + calo buổi tập ngày đó.
  //  · Phần nền chia theo giờ: BMR đều 24h, phần sinh hoạt (NEAT) rải trong giờ thức 6h–22h.
  //  · Có đồng hồ: trộn 60% số đồng hồ + 40% ước tính (đồng hồ hay lệch 10–20%), giống cách tính TDEE.
  //  · Mục tiêu ngày: mục tiêu gốc ± bù phần lệch 3 ngày trước (chia 3, tối đa 300 kcal), không thấp hơn sàn an toàn.
  // lịch tuần dùng lại trong ~1,5 giây (quét nhiều tháng không bị chậm)
  const _pc = { t: 0, m: {} };
  function planOf(date) { const now = Date.now(); if (now - _pc.t > 1500) { _pc.t = now; _pc.m = {}; } const k = dk(mondayOf(date)); return _pc.m[k] || (_pc.m[k] = buildPlan(date)); }
  // Ăn theo ngày tập (carb cycling): ngày tập nhiều calo ăn thêm (tinh bột), ngày nghỉ bớt — TỔNG TUẦN GIỮ NGUYÊN.
  //  · Lệch = 60% chênh calo buổi tập so với TB tuần, giới hạn −250…+300; trừ TB để cả tuần cộng lại = 0.
  //  · Ngày nghỉ giữ tinh bột ≥ max(80 g, 60% mức gốc). Đạm + béo không đổi.
  function cycOff(d, c) {
    if (+S.train.cyc === 0) return 0;
    const date = new Date(d + "T00:00:00"), wk = "cyc" + dk(mondayOf(date));
    if (planOf(date) && !_pc.m[wk]) {
      const pl = planOf(date), r = c.wr ? c.wr.r : 1;
      const ex = [0, 1, 2, 3, 4, 5, 6].map((i) => { const s = pl.sess[i]; return s.kind === "rest" ? 0 : exKcal(s.kind, s.min || kindMin(s.kind), c.w, { interval: s.interval }) * r; });
      const mean = ex.reduce((a, b) => a + b, 0) / 7;
      const minO = Math.min(0, Math.max(-Math.max(0, c.carbs - Math.max(80, c.carbs * 0.6)) * 4, floorK(c) - c.kcal));
      let raw = ex.map((e) => clamp((e - mean) * 0.6, -250, 300));
      const m1 = raw.reduce((a, b) => a + b, 0) / 7; raw = raw.map((o) => o - m1);
      // ngày nghỉ chạm sàn tinh bột → phần thiếu trừ bớt đều ở ngày tập để tổng tuần vẫn 0
      let lack = 0; raw = raw.map((o) => (o < minO ? ((lack += minO - o), minO) : o));
      const pos = raw.filter((o) => o > 0).reduce((a, b) => a + b, 0);
      if (lack && pos) raw = raw.map((o) => (o > 0 ? o - (lack * o) / pos : o));
      _pc.m[wk] = mean < 30 ? Array(7).fill(0) : raw.map((o) => Math.round(o / 10) * 10);
    }
    return _pc.m[wk][date.getDay()];
  }
  // tinh bột theo ngày: đạm + béo cố định, phần calo lệch so với gốc dồn vào tinh bột
  const carbsDay = (d, c) => Math.max(50, Math.round(c.carbs + (dayTarget(d, c) - c.kcal) / 4));
  const floorK = (c) => Math.max(c.male ? 1500 : 1200, Math.round(c.bmr * 0.95));
  const isLoss = (c) => c.type === "fat_loss" || c.type === "weight_loss";
  const wakeFrac = (m) => clamp((m - 360) / 960, 0, 1);
  function spentDay(d, c, now = new Date()) {
    const date = new Date(d + "T00:00:00"), isT = d === dk(now);
    const s = planOf(date).sess[date.getDay()];
    const L = S.log[d], done = !!(L && L.done) && s.kind !== "rest";
    const exDone = doneKcal(d, s), exPlan = s.kind !== "rest" && !done ? sessionKcal(s) || 0 : 0;
    const base = Math.max(c.bmr * 1.1, c.tdee - c.exDay), neat = base - c.bmr;
    const m = isT ? now.getHours() * 60 + now.getMinutes() : 1440, fD = m / 1440, fW = isT ? wakeFrac(m) : 1;
    let soFar = c.bmr * fD + neat * fW + exDone, src = "est";
    const dv = S.dev[d];
    const fresh = dv && dv.a != null && (!isT || (S.sync.last && dk(new Date(S.sync.last)) === d));
    if (fresh && dv.r > 150) {
      // đồng hồ gửi ĐỦ calo nghỉ + vận động → dùng 100% số đồng hồ (khớp tổng calo trên mặt đồng hồ), chỉ cộng ước tính từ lúc đồng bộ tới giờ
      let r = dv.r;
      if (isT) {
        const ls = new Date(S.sync.last), m0 = ls.getHours() * 60 + ls.getMinutes();
        if (r > c.bmr * 1.5 * (m0 / 1440) + 200) r = r * (m0 / 1440); // hãng ghi sẵn calo nghỉ cả ngày → chia theo giờ
        soFar = r + dv.a + c.bmr * Math.max(0, m - m0) / 1440 + neat * Math.max(0, fW - wakeFrac(m0));
      } else soFar = r + dv.a;
      src = "watch";
    } else if (fresh) {
      let w = (dv.r > 300 ? dv.r : c.bmr * (isT ? 0 : 1)) + dv.a;
      if (isT) { const ls = new Date(S.sync.last), m0 = ls.getHours() * 60 + ls.getMinutes(); if (!(dv.r > 300)) w += c.bmr * (m0 / 1440); w += c.bmr * Math.max(0, m - m0) / 1440 + neat * Math.max(0, fW - wakeFrac(m0)); }
      soFar = soFar * 0.4 + w * 0.6; src = "watch";
    }
    const full = isT ? soFar + c.bmr * (1 - fD) + neat * (1 - fW) + exPlan : soFar;
    return { soFar: Math.round(soFar), full: Math.round(full), rest: Math.round(c.bmr * (1 - fD) + neat * (1 - fW)), exDone, exPlan, src, s, done };
  }
  function dayTarget(d, c, depth = 0) {
    const tH = (S.tHist || {})[d];
    if (d < dk() && tH) return tH.t;
    let carry = 0;
    const noComp = c.conds.some((x) => x.noDeficit) || c.a < 18; // rối loạn ăn/mang thai/tuổi teen: KHÔNG ăn bù trừ ngày sau
    if (depth < 2 && !noComp) for (let k = 1; k <= 3; k++) {
      const p = dk(addDays(new Date(d + "T00:00:00"), -k)); const e = dayTotals(p).kcal; if (e < 300) continue;
      const t = dayTarget(p, c, depth + 1), diff = e - t;
      if (isLoss(c) ? diff > 0 : c.type === "muscle" ? diff < 0 : true) carry += diff / 3;
    }
    carry = clamp(Math.round(carry / 10) * 10, -(c.type === "muscle" ? 300 : 200), 300);
    const off = cycOff(d, c);
    let t = c.kcal + off - carry;
    t = Math.max(t, floorK(c)); if (c.type === "muscle") t = Math.min(t, c.kcal + off + 300);
    return Math.round(t / 10) * 10;
  }
  function stampTarget(c) { const d = dk(); const t = dayTarget(d, c); S.tHist ||= {}; if (!S.tHist[d] || S.tHist[d].t !== t) { S.tHist[d] = { t, base: c.kcal }; save(); } return t; }
  function trendW(upTo) {
    const ws = S.weights.filter((w) => !upTo || w.d <= upTo).slice().sort((a, b) => a.d.localeCompare(b.d)); if (!ws.length) return null;
    const last = ws.at(-1), near = ws.filter((w) => (new Date(last.d) - new Date(w.d)) / 864e5 <= 7).slice(-4);
    return { kg: near.reduce((a, w) => a + w.kg, 0) / near.length, d: last.d, n: near.length };
  }
  function goalProg(c) {
    const g = S.goal; const start = g.startDate || S.created || dk(); const today = dk();
    const sw = num(g.startW) || (S.weights.slice().sort((a, b) => a.d.localeCompare(b.d))[0] || {}).kg || c.w;
    const tw = num(g.targetW); const cur = trendW(); const curKg = cur ? cur.kg : c.w;
    const days = Math.max(0, Math.round((new Date(today) - new Date(start)) / 864e5));
    let net = 0, logged = 0, eat = 0, burn = 0;
    for (let i = 0; i <= days && i < 400; i++) {
      const d = dk(addDays(new Date(start + "T00:00:00"), i)); const e = dayTotals(d).kcal; if (e < 300 && d !== today) continue;
      if (d === today && e === 0) continue;
      const sp = spentDay(d, c); const b = d === today ? sp.soFar : sp.full; net += e - b; eat += e; burn += b; logged++;
    }
    const actual = curKg - sw, calKg = net / 7700;
    let planned = null, dl = g.deadline ? new Date(g.deadline + "T00:00:00") : null;
    if (tw != null && dl && dl > new Date(start)) planned = (tw - sw) * clamp(days / ((dl - new Date(start + "T00:00:00")) / 864e5), 0, 1);
    else planned = c.type === "recomp" || c.type === "maintain" ? 0 : c.rate * days / 7;
    const weeks = days / 7, pace = weeks >= 1.5 && cur ? actual / weeks : null;
    const remain = tw != null ? tw - curKg : null;
    const eta = pace && remain != null && Math.sign(pace) === Math.sign(remain) && Math.abs(remain) > 0.2 ? addDays(new Date(), Math.ceil((remain / pace) * 7)) : null;
    return { start, sw, tw, curKg, hasW: !!cur, actual, calKg, net, eat, burn, logged, days: days + 1, cover: logged / (days + 1), planned, pace, remain, eta, dl };
  }
  // gợi ý cụ thể: đi bộ / bước / buổi tập / đổi món
  const walkMin = (k, w) => Math.max(5, Math.round(k / ((3.3 * w) / 60) / 5) * 5);
  const stepsFor = (k, w) => Math.round(k / (0.00057 * w) / 500) * 500;
  const CUTS = [["Bớt 1 thìa dầu khi xào / chấm", 90], ["Bỏ 1 ly trà sữa / nước ngọt", 300], ["Bớt nửa bát cơm mỗi bữa chính", 200], ["Đổi đồ chiên/rán sang luộc, hấp", 150], ["Bỏ nước béo, nước sốt, mỡ hành", 100], ["Bia: 1 lon thay vì 3", 290]];
  const ADDS = [["1 ly sữa tươi không đường + 1 quả chuối", 230], ["Thêm 1 bát cơm bữa trưa", 200], ["1 hộp sữa chua + 30 g hạt", 260], ["2 quả trứng luộc", 150]];
  // chọn món vừa đủ: 1 món nhỏ nhất đủ bù; không có thì ghép từ món lớn xuống
  function pickFoods(list, k) { const one = list.filter((x) => x[1] >= k).sort((a, b) => a[1] - b[1])[0]; if (one) return [one]; const out = []; let s = 0; for (const it of list.slice().sort((a, b) => b[1] - a[1])) { if (s >= k) break; out.push(it); s += it[1]; } return out; }
  function energyAdvice(c, t, sp, tt, gp, tom) {
    const out = [], hr = new Date().getHours(), w = c.w;
    const left = t - tt.kcal; const projDef = sp.full - t; // thâm hụt dự kiến nếu ăn đúng mục tiêu
    const noComp = c.conds.some((x) => x.noDeficit);
    if (isLoss(c) && !noComp) {
      if (left < -50) {
        const over = -left, wk = Math.min(over, Math.round((60 * 3.3 * w) / 60)), cut = c.kcal - tom;
        out.push({ av: "🚶", t: `<b>Đã ăn vượt ${n0(over)} kcal.</b> Đi bộ nhanh ${walkMin(wk, w)} phút (≈ ${n0(stepsFor(wk, w))} bước) đốt ~${n0(wk)} kcal${wk < over ? `, phần còn lại ~${n0(over - wk)} kcal` : " là bù đủ"}${cut > 0 ? ` — ngày mai app tự giảm mục tiêu ${n0(cut)} kcal để bù dần (tối đa 3 ngày).` : wk < over ? " — mục tiêu ăn đã ở mức sàn an toàn nên không giảm thêm được, bù bằng vận động trong 2–3 ngày tới." : "."}` });
      }
      if (sp.exPlan) out.push({ av: "🏋️", t: `<b>Buổi ${kindName(sp.s.kind)} hôm nay chưa tập</b> — tập xong đốt thêm ~${n0(sp.exPlan)} kcal. Bỏ buổi thì thâm hụt hôm nay chỉ còn ~${n0(Math.max(0, projDef - sp.exPlan))} kcal.` });
      if (hr >= 20 && tt.kcal > 300 && tt.kcal < floorK(c) * 0.8) out.push({ av: "⚠️", t: `<b>Hôm nay mới ăn ${n0(tt.kcal)} kcal</b> — quá thấp, dễ mất cơ và ăn bù ngày mai. Ăn thêm bữa nhẹ có đạm (sữa chua, trứng) cho đủ ~${n0(floorK(c))} kcal.` });
    } else if (c.type === "muscle") {
      if (hr >= 17 && left > 300 && tt.kcal > 0) out.push({ av: "🍌", t: `<b>Còn thiếu ${n0(left)} kcal để tăng cơ.</b> Thêm: ${pickFoods(ADDS, left).map((x) => `${x[0]} (~${x[1]})`).join(", ")}.` });
      if (sp.exPlan && sp.s.kind === "strength") out.push({ av: "🏋️", t: `<b>Buổi tạ hôm nay chưa tập</b> — không tập thì calo dư thành mỡ, không thành cơ.` });
    } else if (Math.abs(left) > 300 && hr >= 18) out.push({ av: "⚖️", t: left < 0 ? `<b>Vượt ${n0(-left)} kcal.</b> Đi bộ ~${walkMin(-left, w)} phút để giữ cân.` : `<b>Còn ${n0(left)} kcal.</b> Ăn đủ để giữ cân và giữ cơ.` });
    { const open = slotsOn().filter((x) => !mealDone(dk(), x.id)).length; if (tt.kcal > 0 && hr >= 15 && tt.p < c.protein * 0.7) out.push({ av: "🥚", t: `<b>Còn thiếu ${n0(c.protein - tt.p)} g đạm</b>${open ? ` — ${open} bữa còn lại, mỗi bữa ~${n0((c.protein - tt.p) / open)} g. Xem thực đơn gợi ý ở trên.` : ". Thêm 1 ly sữa không đường + 1 hộp sữa chua Hy Lạp (~16 g) hoặc 1 muỗng whey (~24 g)."}` }); }
    // so với lộ trình
    if (gp && gp.hasW && gp.days >= 10 && gp.planned != null && Math.abs(gp.planned) >= 0.2) {
      const behind = isLoss(c) ? gp.actual - gp.planned : c.type === "muscle" ? gp.planned - gp.actual : 0;
      if (behind > 0.3 && !(noComp && isLoss(c))) {
        const wl = gp.dl && gp.dl > new Date() ? Math.max(1, (gp.dl - new Date()) / 6048e5) : 4;
        const need = clamp(Math.round((behind * 7700) / (wl * 7) / 10) * 10, 100, 400);
        if (isLoss(c)) {
          const act = Math.round(need / 2 / 10) * 10, food = need - act;
          out.push({ av: "🎯", t: `<b>Đang chậm ${n1(behind)} kg so với kế hoạch.</b> Để kịp${gp.dl ? " hạn " + fmtDate(gp.dl) : " lộ trình 4 tuần tới"}, cần thâm hụt thêm ~${n0(need)} kcal/ngày:<br>• <b>Vận động +${n0(act)} kcal</b>: đi bộ nhanh ${walkMin(act, w)} phút/ngày (≈ +${n0(stepsFor(act, w))} bước) hoặc thêm 1 buổi Pickleball/tuần.<br>• <b>Ăn bớt ${n0(food)} kcal</b>: ${pickFoods(CUTS, food).map((x) => `${x[0]} (−${x[1]})`).join("; ")}.` });
        } else out.push({ av: "🎯", t: `<b>Đang chậm ${n1(behind)} kg so với kế hoạch tăng cơ.</b> Ăn thêm ~${n0(need)} kcal/ngày: ${pickFoods(ADDS, need).map((x) => x[0]).join("; ")} — và tập đủ buổi tạ.` });
      } else if (isLoss(c) && gp.pace != null && gp.pace < -0.01 * c.w) out.push({ av: "🛑", t: `<b>Giảm quá nhanh (${n1(Math.abs(gp.pace))} kg/tuần).</b> Trên 1% cân/tuần dễ mất cơ — ăn thêm ~200 kcal/ngày, ưu tiên đạm.` });
      else if (behind <= 0) out.push({ av: "✅", t: `<b>Đúng hoặc nhanh hơn kế hoạch ${n1(Math.abs(behind))} kg.</b> Giữ nhịp ăn và tập hiện tại.` });
    }
    if (gp && gp.days >= 5 && gp.cover < 0.6) out.push({ av: "📝", t: `<b>Mới ghi ăn ${gp.logged}/${gp.days} ngày.</b> Ghi đủ các bữa thì số thâm hụt và gợi ý mới chuẩn.` });
    return out;
  }
  // "Ngày tập 2.150 · nghỉ 1.850" cho thẻ Mỗi ngày (theo tuần này)
  function cycRange(c) {
    const m = mondayOf(new Date()), o = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ o: cycOff(dk(addDays(m, i)), c), k: planOf(m).sess[addDays(m, i).getDay()].kind }));
    const tr = o.filter((x) => x.k !== "rest").map((x) => x.o), rs = o.filter((x) => x.k === "rest").map((x) => x.o);
    if (!o.some((x) => x.o)) return "";
    const f = (a) => { const lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? n0(c.kcal + lo) : n0(c.kcal + lo) + "–" + n0(c.kcal + hi); };
    return `<p class="hint mt12">🍚 <b>Ăn theo ngày tập:</b> ngày tập ${f(tr)} kcal${rs.length ? " · ngày nghỉ " + f(rs) + " kcal" : ""} (thêm/bớt ở tinh bột) — ${n0(c.kcal)} là trung bình tuần.</p>`;
  }
  function tgtWhy(d, c, t) {
    const off = cycOff(d, c), carry = c.kcal + off - t, k = planOf(new Date(d + "T00:00:00")).sess[new Date(d + "T00:00:00").getDay()].kind;
    const p = [`Gốc ${n0(c.kcal)}`];
    if (off) p.push(`${off > 0 ? "+" : "−"} ${n0(Math.abs(off))} ${k === "rest" ? "ngày nghỉ" : "ngày " + kindName(k)}`);
    if (Math.abs(carry) >= 10) p.push(`${carry > 0 ? "−" : "+"} ${n0(Math.abs(carry))} bù 3 ngày trước`);
    return p.length > 1 ? p.join(" ") : "Theo kế hoạch";
  }
  function energyCards(c) {
    const now = new Date(), today = dk(now), tt = dayTotals(today), sp = spentDay(today, c, now), t = stampTarget(c);
    const net = tt.kcal - sp.soFar, gp = goalProg(c);
    const tom = dayTarget(dk(addDays(now, 1)), c);
    const projDef = sp.full - t, planDef = c.tdee - c.kcal;
    const lossG = isLoss(c), gainG = c.type === "muscle";
    const good = lossG ? net < 0 : gainG ? net > 0 : Math.abs(net) < 300;
    const mx = Math.max(tt.kcal, sp.soFar, 1);
    // chưa ghi bữa nào mà đã quá giờ ăn → "thâm hụt" chỉ là do chưa ghi, KHÔNG hiện số xanh như đang tốt
    const noFood = !(S.food[today] || []).length && missedSlots(today).length > 0;
    let h = `<div class="sect">Năng lượng hôm nay <span class="muted" style="text-transform:none;letter-spacing:0">· đến ${now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span></div><div class="card">
      <div class="en3"><div><small>Nạp vào</small><b>${n0(tt.kcal)}</b></div><div><small>Tiêu hao${sp.src === "watch" ? " ⌚" : ""}</small><b>${n0(sp.soFar)}</b></div>${noFood ? `<div><small>Thâm hụt</small><b style="color:var(--label3)">?</b></div>` : `<div><small>${net <= 0 ? "Thâm hụt" : "Dư"}</small><b style="color:${good ? "var(--green)" : "var(--orange)"}">${net <= 0 ? "−" : "+"}${n0(Math.abs(net))}</b></div>`}</div>
      ${noFood ? `<p class="hint mt8">Chưa ghi bữa nào đã quá giờ — chưa tính được thâm hụt thật. Ghi bữa xong số mới đúng.</p>` : ""}
      <div class="enbar"><span><i style="width:${(tt.kcal / mx) * 100}%;background:var(--accent)"></i></span><span><i style="width:${(sp.soFar / mx) * 100}%;background:var(--blue)"></i></span></div>
      <div class="callegend" style="margin-top:6px"><span><i class="sw" style="background:var(--accent)"></i>Nạp</span><span><i class="sw" style="background:var(--blue)"></i>Tiêu hao (nền ${n0(sp.soFar - sp.exDone)}${sp.exDone ? " + tập " + n0(sp.exDone) : ""})</span></div>
      <div class="rows mt12">
        <div class="row"><span class="t"><b>Cả ngày dự kiến tiêu hao</b><small>${sp.exPlan ? `Gồm buổi ${kindName(sp.s.kind)} chưa tập ~${n0(sp.exPlan)} kcal` : sp.done ? "Đã gồm buổi tập hôm nay" : "Ngày hồi phục"}</small></span><span class="v">${n0(sp.full)}</span></div>
        <div class="row"><span class="t"><b>Mục tiêu nạp hôm nay</b><small>${tgtWhy(today, c, t)} · còn ${tt.kcal <= t ? n0(t - tt.kcal) + " kcal" : "vượt " + n0(tt.kcal - t)}</small></span><span class="v">${n0(t)}</span></div>
        <div class="row"><span class="t"><b>${projDef >= 0 ? "Thâm hụt" : "Dư"} cuối ngày nếu ăn đúng mục tiêu</b><small>Kế hoạch: ${planDef >= 0 ? "thâm hụt" : "dư"} trung bình ${n0(Math.abs(planDef))} kcal/ngày</small></span><span class="v">${projDef >= 0 ? "−" : "+"}${n0(Math.abs(projDef))}</span></div>
        <div class="row"><span class="t"><b>Mục tiêu ngày mai</b><small>${tom !== c.kcal ? "Đã tự bù phần lệch hôm nay/các ngày trước" : "Giữ như kế hoạch"}</small></span><span class="v">${n0(tom)}</span></div>
      </div></div>`;
    // tiến độ mục tiêu
    const g = GOALS[c.type].t;
    let pct = null; if (gp.tw != null && Math.abs(gp.tw - gp.sw) >= 0.3) pct = clamp((gp.curKg - gp.sw) / (gp.tw - gp.sw), 0, 1);
    const dir = (x) => (x < 0 ? "giảm " : "tăng ") + n1(Math.abs(x)) + " kg";
    h += `<div class="sect">Tiến độ mục tiêu · ${esc(g)}</div><div class="card">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b style="font-size:1.375rem">${gp.hasW ? n1(gp.curKg) + " kg" : "Chưa có cân"}</b><span class="small muted">${n1(gp.sw)} → ${gp.tw != null ? n1(gp.tw) + " kg" : "chưa đặt cân mục tiêu"}</span></div>
      ${pct != null ? `<div class="bar mt8"><i data-w="${pct}" style="background:var(--green)"></i></div><p class="small muted mt8">Đã ${gp.tw < gp.sw ? "giảm" : "tăng"} ${n1(pct * Math.abs(gp.tw - gp.sw))}/${n1(Math.abs(gp.tw - gp.sw))} kg (${Math.round(pct * 100)}%) · còn ${n1(Math.abs(gp.remain))} kg${gp.eta ? (gp.eta - new Date() > 2 * 365 * 864e5 ? " · nhịp hiện tại quá chậm để tới đích" : ` · nhịp hiện tại tới đích ~${fmtDate(gp.eta)}`) : ""}${gp.dl ? ` · hạn ${fmtDate(gp.dl)}` : ""}</p>` : ""}
      <div class="rows mt12">
        <div class="row"><span class="t"><b>Theo cân nặng</b><small>Từ ${fmtDM(gp.start)} (${gp.days} ngày) · trung bình các lần cân 7 ngày gần nhất</small></span><span class="v">${gp.hasW ? dir(gp.actual) : "–"}</span></div>
        <div class="row"><span class="t"><b>Theo calo (nạp − tiêu hao)</b><small>${n0(Math.abs(gp.net))} kcal ${gp.net <= 0 ? "thâm hụt" : "dư"} · ${gp.logged}/${gp.days} ngày có ghi ăn</small></span><span class="v">${gp.logged ? "≈ " + dir(gp.calKg) : "–"}</span></div>
        <div class="row"><span class="t"><b>Kế hoạch đến hôm nay</b><small>${c.rate ? `${dir(c.rate).replace(" kg", " kg/tuần")}` : "Giữ cân"}</small></span><span class="v">${gp.planned ? dir(gp.planned) : "0 kg"}</span></div>
      </div><p class="hint mt8">Cân dao động 0,5–1,5 kg/ngày vì nước — app lấy trung bình nhiều lần cân. Chênh giữa "theo cân" và "theo calo" lớn thường do ghi ăn thiếu.</p></div>`;
    const adv = energyAdvice(c, t, sp, tt, gp, tom);
    if (adv.length) h += `<div class="sect">Gợi ý để về đích</div><div class="list">${adv.map((m) => `<div class="coach"><span class="av" style="background:var(--fill)">${m.av}</span><div><p>${m.t}</p></div></div>`).join("")}</div>`;
    return h;
  }

  /* =============== Lịch hoạt động (kiểu Garmin): lịch tháng + biểu đồ tuần/tháng =============== */
  const calV = { mode: "week", ref: null };
  const KCOL = { strength: "var(--purple)", cardio: "var(--red)", pb: "var(--pbc)", rest: "var(--label3)" };
  const TIP = {};
  function calRange() {
    const ref = calV.ref ? new Date(calV.ref + "T00:00:00") : new Date();
    if (calV.mode === "week") { const m = mondayOf(ref); return Array.from({ length: 7 }, (_, i) => addDays(m, i)); }
    const y = ref.getFullYear(), mo = ref.getMonth(), n = new Date(y, mo + 1, 0).getDate();
    return Array.from({ length: n }, (_, i) => new Date(y, mo, i + 1));
  }
  function dayStats(dates, c) {
    const plans = {}; const today = dk();
    return dates.map((date) => {
      const d = dk(date); const mk = dk(mondayOf(date));
      const pl = plans[mk] || (plans[mk] = planOf(date)); const s = pl.sess[date.getDay()];
      const L = S.log[d]; const done = !!(L && L.done) && s.kind !== "rest";
      const ex = doneKcal(d, s); const dv = S.dev[d] || null; const tt = dayTotals(d);
      const logged = tt.kcal >= 300;
      const sp = d <= today ? spentDay(d, c) : null; const spent = sp ? (d === today ? sp.soFar : sp.full) : 0; const t = dayTarget(d, c);
      const wt = S.weights.find((w) => w.d === d);
      return { d, date, kind: s.kind, title: s.title, done, ex, min: done ? (dv && dv.e) || s.min || +S.train.minutes || 0 : 0,
        steps: dv && dv.s != null ? dv.s : null, eat: tt.kcal, t, p: tt.p, logged, spent, net: logged && d <= today ? tt.kcal - spent : null,
        w: wt ? wt.kg : null, future: d > today, isToday: d === today, missed: !done && s.kind !== "rest" && d < today };
    });
  }
  // biểu đồ cột 1 chuỗi (SVG): đầu cột bo 4px, gốc vuông; đường mục tiêu nét đứt; chạm cột → hiện số dưới biểu đồ
  function barSvg(id, xs, o) {
    const W = 340, H = o.h || 120, top = 14, bot = 18, n = xs.length;
    const vals = xs.map((x) => (x.v == null ? 0 : x.v));
    const lo = o.neg ? Math.min(0, ...vals) : 0, hi = Math.max(o.line || 0, ...vals, o.neg ? 0 : 1) * 1.08 || 1;
    const span = hi - lo || 1, y = (v) => top + (hi - v) / span * (H - top - bot), y0 = y(0);
    const slot = W / n, bw = Math.max(3, Math.min(26, slot * 0.62));
    TIP[id] = xs.map((x) => x.tip);
    let g = "";
    if (o.neg) g += `<line x1="0" x2="${W}" y1="${y0}" y2="${y0}" stroke="var(--label3)" stroke-width="1"/>`;
    else g += `<line x1="0" x2="${W}" y1="${y0}" y2="${y0}" stroke="var(--sep)" stroke-width="1"/>`;
    xs.forEach((x, i) => {
      const cx = slot * i + slot / 2, X = cx - bw / 2;
      if (x.v != null && x.v !== 0) {
        const yv = y(x.v), r = Math.min(4, bw / 2, Math.abs(yv - y0));
        const up = x.v > 0, a = up ? yv : y0, b = up ? y0 : yv;
        const path = up ? `M${X},${b}V${a + r}Q${X},${a} ${X + r},${a}H${X + bw - r}Q${X + bw},${a} ${X + bw},${a + r}V${b}Z`
          : `M${X},${a}V${b - r}Q${X},${b} ${X + r},${b}H${X + bw - r}Q${X + bw},${b} ${X + bw},${b - r}V${a}Z`;
        g += `<path d="${path}" fill="${x.c || "var(--accent)"}"${x.hollow ? ' fill-opacity=".35"' : ""}/>`;
      } else if (x.stub) g += `<rect x="${X}" y="${y0 - 2}" width="${bw}" height="2" rx="1" fill="var(--label3)"/>`;
      if (x.lab) g += `<text x="${cx}" y="${H - 4}" text-anchor="middle" font-size="10" fill="${x.hl ? "var(--label)" : "var(--label2)"}" font-weight="${x.hl ? 700 : 500}">${x.lab}</text>`;
      if (o.vals && x.v) g += `<text x="${cx}" y="${(x.v > 0 ? y(x.v) : y0) - 4}" text-anchor="middle" font-size="9.5" fill="var(--label2)">${o.fmt ? o.fmt(x.v) : n0(x.v)}</text>`;
      g += `<rect x="${slot * i}" y="0" width="${slot}" height="${H}" fill="transparent" data-act="calTip:${id}:${i}"/>`;
    });
    if (o.line) g += `<line x1="0" x2="${W}" y1="${y(o.line)}" y2="${y(o.line)}" stroke="var(--label)" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="4 4"/><text x="${W - 2}" y="${y(o.line) - 4}" text-anchor="end" font-size="9.5" fill="var(--label2)">${o.lineLab || ""}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(o.aria || "")}" style="display:block;overflow:visible">${g}</svg><p class="small muted calTip" id="tip-${id}">Chạm vào cột để xem số từng ngày.</p>`;
  }
  function lineSvg(pts) {
    const W = 340, H = 110, top = 14, bot = 18;
    const ks = pts.map((p) => p.kg), lo = Math.min(...ks) - 0.4, hi = Math.max(...ks) + 0.4;
    const t0 = pts[0].t, t1 = pts.at(-1).t || t0 + 1, x = (t) => 10 + (t - t0) / (t1 - t0 || 1) * (W - 20), y = (v) => top + (hi - v) / (hi - lo) * (H - top - bot);
    const d = pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.kg).toFixed(1)}`).join("");
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Cân nặng" style="display:block;overflow:visible"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>${pts.map((p) => `<circle cx="${x(p.t)}" cy="${y(p.kg)}" r="4" fill="var(--accent)" stroke="var(--bg2)" stroke-width="2"/>`).join("")}
      <text x="${x(pts[0].t)}" y="${y(pts[0].kg) - 8}" font-size="10" fill="var(--label2)">${n1(pts[0].kg)}</text><text x="${x(pts.at(-1).t)}" y="${y(pts.at(-1).kg) - 8}" text-anchor="end" font-size="10" fill="var(--label)" font-weight="700">${n1(pts.at(-1).kg)} kg</text>
      <text x="10" y="${H - 4}" font-size="10" fill="var(--label2)">${fmtDM(pts[0].d)}</text><text x="${W - 10}" y="${H - 4}" text-anchor="end" font-size="10" fill="var(--label2)">${fmtDM(pts.at(-1).d)}</text></svg>`;
  }
  const dm = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
  const dotCls = (x) => "cdot" + (x.done ? " done" : x.kind === "rest" ? " rest" : x.future || x.isToday ? " plan" : "");
  const kShort = (v) => (Math.abs(v) >= 1000 ? (v / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "k" : n0(v));
  function calHtml() {
    const c = calc(); if (!c) return `<div class="card"><h3>Chưa có hồ sơ</h3><button class="btn mt12" data-act="wizard">Điền hồ sơ</button></div>`;
    const dates = calRange(), xs = dayStats(dates, c), wk = calV.mode === "week";
    const past = xs.filter((x) => !x.future);
    const planned = xs.filter((x) => x.kind !== "rest").length, done = xs.filter((x) => x.done).length;
    const exK = xs.reduce((a, x) => a + x.ex, 0), mins = xs.reduce((a, x) => a + x.min, 0);
    const lg = past.filter((x) => x.logged), eatAvg = lg.length ? lg.reduce((a, x) => a + x.eat, 0) / lg.length : null, pAvg = lg.length ? lg.reduce((a, x) => a + x.p, 0) / lg.length : null;
    const st = past.filter((x) => x.steps != null), stAvg = st.length ? st.reduce((a, x) => a + x.steps, 0) / st.length : null;
    const nets = xs.filter((x) => x.net != null), netSum = nets.reduce((a, x) => a + x.net, 0);
    const ws = xs.filter((x) => x.w != null);
    const title = wk ? `${dm(xs[0].date)} – ${dm(xs[6].date)}` : `Tháng ${dates[0].getMonth() + 1}/${dates[0].getFullYear()}`;
    const isCur = xs.some((x) => x.isToday);
    let h = `<div class="seg" style="margin-top:0"><button class="${wk ? "on" : ""}" data-act="calMode:week">Tuần</button><button class="${wk ? "" : "on"}" data-act="calMode:month">Tháng</button><span class="thumb" style="width:calc((100% - 4px) / 2);transform:translateX(${wk ? 0 : 100}%)"></span></div>
      <div class="calnav"><button class="chip" data-act="calNav:-1" aria-label="Trước">‹</button><b>${title}</b><button class="chip" data-act="calNav:1" aria-label="Sau" ${isCur ? "disabled" : ""}>›</button></div>`;
    // ô tổng hợp
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const tiles = [
      ["Buổi tập", `${done}<em>/${planned}</em>`, planned ? `${pct(done, planned)}% kế hoạch` : "Không có buổi"],
      ["Thời gian tập", `${n0(mins)}<em>phút</em>`, `~${n0(exK)} kcal đốt thêm`],
      ["Ăn trung bình", eatAvg != null ? `${n0(eatAvg)}<em>kcal</em>` : "–", eatAvg != null ? `Mục tiêu ${n0(c.kcal)} · ghi ${lg.length}/${past.length} ngày` : "Chưa ghi bữa nào"],
      ["Đạm trung bình", pAvg != null ? `${n0(pAvg)}<em>g</em>` : "–", `Mục tiêu ${c.protein} g/ngày`],
    ];
    if (stAvg != null) tiles.push(["Bước chân TB", n0(stAvg), `${st.length} ngày có số đồng hồ`]);
    if (ws.length >= 2) { const dW = ws.at(-1).w - ws[0].w; tiles.push(["Cân nặng", Math.abs(dW) < 0.05 ? "0<em>kg</em>" : `${dW > 0 ? "+" : "−"}${n1(Math.abs(dW))}<em>kg</em>`, `${n1(ws[0].w)} → ${n1(ws.at(-1).w)} kg`]); }
    h += `<div class="grid2 mt12">${tiles.map((t) => `<div class="stat"><small>${t[0]}</small><b>${t[1]}</b><p>${t[2]}</p></div>`).join("")}</div>`;
    // cân bằng năng lượng → kết luận dễ hiểu
    if (nets.length) {
      const kg = netSum / 7700, goalLoss = c.rate < 0, goalGain = c.rate > 0;
      const ok = goalLoss ? netSum < 0 : goalGain ? netSum > 0 : Math.abs(kg) < 0.3;
      h += `<div class="warn ${ok ? "g" : "y"}">${ok ? ICON.ok : ICON.info}<div><b>${netSum < 0 ? "Thâm hụt" : "Dư"} ${n0(Math.abs(netSum))} kcal</b> trong ${nets.length} ngày có ghi ăn ≈ <b>${kg < 0 ? "giảm" : "tăng"} ${n1(Math.abs(kg))} kg</b>${goalLoss ? " mỡ" : ""}. ${ok ? "Đúng hướng mục tiêu." : goalLoss ? "Chưa thâm hụt — ăn sát mục tiêu hơn hoặc tập đủ buổi." : goalGain ? "Chưa đủ dư để tăng cơ — ăn thêm cho đủ mục tiêu." : "Đang lệch khỏi giữ cân."}</div></div>`;
    }
    // lịch
    if (wk) {
      h += `<div class="sect">Từng ngày</div><div class="list">${xs.map((x) => `<button class="row" data-act="calDay:${x.d}"><span class="daybox ${x.isToday ? "today" : ""}"><small>${WD[x.date.getDay()]}</small><b>${x.date.getDate()}</b></span><span class="t"><span class="kind k-${x.kind}">${kindName(x.kind)}${x.done ? " ✓" : x.missed ? " · chưa tập" : ""}</span><small>${x.logged ? `Ăn ${n0(x.eat)}/${n0(x.t)} kcal · đạm ${n0(x.p)} g` : x.future ? "Sắp tới" : "Chưa ghi bữa ăn"}${x.ex ? ` · tập ${n0(x.ex)} kcal` : ""}${x.steps != null ? ` · ${n0(x.steps)} bước` : ""}</small></span>${ICON.chev}</button>`).join("")}</div>`;
    } else {
      const lead = (dates[0].getDay() + 6) % 7;
      h += `<div class="sect">Lịch hoạt động</div><div class="card calgrid-card"><div class="calgrid">${["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((w) => `<span class="calwd">${w}</span>`).join("")}${"<span></span>".repeat(lead)}${xs.map((x) => {
        const eatC = !x.logged ? "" : x.eat > x.t * 1.05 ? "var(--orange)" : "var(--green)";
        return `<button class="calc${x.isToday ? " today" : ""}${x.future ? " fut" : ""}" data-act="calDay:${x.d}" aria-label="${fmtDM(x.d)} ${kindName(x.kind)}${x.done ? " đã tập" : ""}"><b>${x.date.getDate()}</b><i class="${dotCls(x)}" style="--k:${KCOL[x.kind]}">${x.done ? "✓" : ""}</i><small style="color:${eatC || "var(--label3)"}">${x.logged ? kShort(x.eat) : "·"}</small></button>`;
      }).join("")}</div>
      <div class="callegend">${["strength", "cardio", "pb"].map((k) => `<span><i class="cdot done" style="--k:${KCOL[k]}">✓</i>${kindName(k)}</span>`).join("")}<span><i class="cdot" style="--k:var(--label2)"></i>Bỏ lỡ</span><span><i class="cdot plan" style="--k:var(--label2)"></i>Sắp tới</span></div>
      <p class="hint mt8">Số dưới mỗi ngày = calo đã ăn: <b style="color:var(--green)">xanh</b> trong mục tiêu, <b style="color:var(--orange)">cam</b> vượt mục tiêu.</p></div>`;
    }
    // biểu đồ
    const lab = (x, i) => (wk ? WD[x.date.getDay()] : (i === 0 || (i + 1) % 5 === 0) ? String(x.date.getDate()) : "");
    h += `<div class="sect">Ăn vào so với mục tiêu</div><div class="card">${barSvg("eat", xs.map((x, i) => ({ v: x.logged ? x.eat : null, stub: !x.future, c: x.eat > x.t * 1.05 ? "var(--orange)" : "var(--green)", lab: lab(x, i), hl: x.isToday, tip: `${WD[x.date.getDay()]} ${fmtDM(x.d)}: ${x.logged ? `ăn ${n0(x.eat)} kcal (mục tiêu ${n0(x.t)}) · đạm ${n0(x.p)} g` : "chưa ghi bữa ăn"}` })), { line: c.kcal, lineLab: "Mục tiêu " + n0(c.kcal), vals: wk, fmt: kShort, aria: "Calo ăn mỗi ngày" })}
      <div class="callegend"><span><i class="sw" style="background:var(--green)"></i>Trong mục tiêu</span><span><i class="sw" style="background:var(--orange)"></i>Vượt mục tiêu</span><span><i class="sw dash"></i>Mục tiêu</span></div></div>`;
    h += `<div class="sect">Vận động — calo đốt thêm khi tập</div><div class="card">${barSvg("ex", xs.map((x, i) => ({ v: x.ex || null, stub: false, c: KCOL[x.kind], lab: lab(x, i), hl: x.isToday, tip: `${WD[x.date.getDay()]} ${fmtDM(x.d)}: ${x.done ? `${kindName(x.kind)} · ${n0(x.min)} phút · ${n0(x.ex)} kcal` : x.kind === "rest" ? "ngày hồi phục" : x.future ? "sắp tới: " + kindName(x.kind) : "chưa tập"}` })), { vals: wk, aria: "Calo tập mỗi ngày" })}
      <div class="callegend">${["strength", "cardio", "pb"].map((k) => `<span><i class="sw" style="background:${KCOL[k]}"></i>${kindName(k)}</span>`).join("")}</div></div>`;
    if (st.length) h += `<div class="sect">Bước chân</div><div class="card">${barSvg("st", xs.map((x, i) => ({ v: x.steps, c: "var(--blue)", lab: lab(x, i), hl: x.isToday, tip: `${fmtDM(x.d)}: ${x.steps != null ? n0(x.steps) + " bước" : "không có số"}` })), { line: num(S.train.steps) || 8000, lineLab: "Mục tiêu " + n0(num(S.train.steps) || 8000), vals: wk, fmt: kShort, aria: "Bước chân" })}</div>`;
    if (nets.length) h += `<div class="sect">Cân bằng năng lượng (ăn − tiêu hao)</div><div class="card">${barSvg("net", xs.map((x, i) => ({ v: x.net, c: x.net < 0 ? "var(--green)" : "var(--orange)", lab: lab(x, i), hl: x.isToday, tip: `${fmtDM(x.d)}: ${x.net == null ? "chưa đủ số (cần ghi bữa ăn)" : `ăn ${n0(x.eat)} − tiêu hao ${n0(x.spent)} = ${x.net > 0 ? "+" : ""}${n0(x.net)} kcal`}` })), { neg: true, vals: wk, fmt: kShort, aria: "Cân bằng năng lượng", h: 130 })}
      <div class="callegend"><span><i class="sw" style="background:var(--green)"></i>Thâm hụt (giảm mỡ)</span><span><i class="sw" style="background:var(--orange)"></i>Dư (tăng cân)</span></div><p class="hint mt8">Tiêu hao mỗi ngày = ${syncOn() ? "số đồng hồ (nghỉ + vận động), ngày không có số thì" : ""} BMR × sinh hoạt + calo buổi tập.</p></div>`;
    const wpts = (calV.mode === "month" ? ws : []).map((x) => ({ d: x.d, kg: x.w, t: x.date.getTime() }));
    if (wpts.length >= 2) h += `<div class="sect">Cân nặng</div><div class="card">${lineSvg(wpts)}</div>`;
    return h;
  }
  function calSheet() {
    const b = Sheet.el && Sheet.el.dataset.cal ? Sheet.body() : null;
    if (b) { const st = b.scrollTop; b.innerHTML = calHtml(); b.scrollTop = st; return; }
    Sheet.open("Lịch hoạt động", calHtml()); Sheet.el.dataset.cal = "1";
  }
  function calDaySheet(d) {
    const c = calc(); const [x] = dayStats([new Date(d + "T00:00:00")], c);
    const foods = S.food[d] || [];
    let h = `<button class="chip" data-act="calBack" style="margin-bottom:10px">‹ Lịch</button>`;
    h += `<div class="grid2"><div class="stat"><small>Đã ăn</small><b>${n0(x.eat)}<em>kcal</em></b><p>Mục tiêu ${n0(x.t)} · đạm ${n0(x.p)}/${c.protein} g</p></div><div class="stat"><small>${kindName(x.kind)}</small><b>${x.done ? n0(x.ex) + "<em>kcal</em>" : x.kind === "rest" ? "Nghỉ" : x.future ? "Sắp tới" : "Chưa tập"}</b><p>${x.done ? n0(x.min) + " phút" : esc(x.title || "")}</p></div>${x.steps != null ? `<div class="stat"><small>Bước chân</small><b>${n0(x.steps)}</b><p>Đồng hồ</p></div>` : ""}${x.net != null ? `<div class="stat"><small>Cân bằng</small><b>${x.net > 0 ? "+" : "−"}${n0(Math.abs(x.net))}<em>kcal</em></b><p>Tiêu hao ${x.isToday ? "đến giờ " : ""}~${n0(x.spent)}</p></div>` : ""}${x.w != null ? `<div class="stat"><small>Cân nặng</small><b>${n1(x.w)}<em>kg</em></b><p>&nbsp;</p></div>` : ""}</div>`;
    h += `<div class="sect">Bữa ăn</div>${foods.length ? `<div class="list">${foods.map((f) => `<div class="row"><span class="t"><b>${esc(f.name)}</b><small>${(MEALS.find((m) => m[0] === f.meal) || [, ""])[1]}${f.note ? " · " + esc(f.note) : ""}</small></span><span class="v">${n0(f.kcal)}</span></div>`).join("")}</div>` : `<p class="hint">Chưa ghi bữa nào ngày này.</p>`}`;
    Sheet.open(new Date(d + "T00:00:00").toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric" }), h);
  }
  function calCard() {
    const c = calc(); if (!c) return "";
    const xs = dayStats(Array.from({ length: 7 }, (_, i) => addDays(mondayOf(new Date()), i)), c);
    const done = xs.filter((x) => x.done).length, planned = xs.filter((x) => x.kind !== "rest").length;
    const lg = xs.filter((x) => x.logged && !x.future);
    const mx = Math.max(c.kcal, ...xs.map((x) => x.eat)) || 1;
    return `<button class="card press calmini" data-act="calOpen" style="width:100%;text-align:left"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3>Tuần này</h3><span class="small muted">Lịch & báo cáo ›</span></div>
      <p class="small mt8">${done}/${planned} buổi tập${lg.length ? ` · ăn TB ${n0(lg.reduce((a, x) => a + x.eat, 0) / lg.length)}/${n0(c.kcal)} kcal` : " · chưa ghi bữa ăn"}</p>
      <div class="minibars">${xs.map((x) => `<span><i style="height:${x.logged ? Math.max(6, (x.eat / mx) * 62) : 4}%;background:${!x.logged ? "var(--fill2)" : x.eat > x.t * 1.05 ? "var(--orange)" : "var(--green)"}"></i><b class="${dotCls(x)}" style="--k:${KCOL[x.kind]}">${x.done ? "✓" : ""}</b><small${x.isToday ? ' style="color:var(--label);font-weight:700"' : ""}>${WD[x.date.getDay()]}</small></span>`).join("")}</div></button>`;
  }

  /* ----- Tập luyện ----- */
  // nhãn calo: đồng hồ đo (⌚) > ước tính (~)
  function kcalLabel(dateKey, s) { const L = S.log[dateKey]; const c = calc(); const w = c && L ? watchNet(L, c.bmr) : null; return w != null ? `⌚ ${n0(w)} kcal` : `~${n0(sessionKcal(s))} kcal`; }
  function vTrain() {
    const c = calc();
    let h = head("Tập luyện", "Ưu tiên kháng lực · cardio · Pickleball — tự điều chỉnh theo bệnh lý và tư thế");
    if (!c) return h + `<div class="card"><h3>Chưa có hồ sơ</h3><button class="btn mt12" data-act="wizard">Điền hồ sơ</button></div>`;
    if (parqYes().length || c.conds.some((x) => x.redFlag)) h += warnBox({ lv: "r", t: `Hồ sơ có dấu hiệu cần bác sĩ cho phép. Lịch đã giới hạn cường độ RPE ≤ ${rpeCap()} và bỏ bài nguy cơ.` });
    const pl = buildPlan();
    const order = [1, 2, 3, 4, 5, 6, 0];
    const now = new Date(); const monday = mondayOf(now);
    const wkK = order.reduce((a, d) => a + (pl.sess[d].kind === "rest" ? 0 : sessionKcal(pl.sess[d]) || 0), 0);
    h += `<div class="card"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><h3>Tuần này: ${pl.days} buổi tập · ${7 - pl.days} ngày nghỉ</h3><p class="small mt8">Đốt thêm ước tính ~${n0(wkK)} kcal/tuần${c.wr ? ` · đã hiệu chỉnh theo ${c.wr.n} buổi đồng hồ đo` : ""}</p></div></div>
      <p class="hint mt8">Bấm vào từng ngày để đổi buổi tập hoặc nghỉ. Muốn đổi cố định mọi tuần thì bấm nút dưới.</p><button class="btn sec small mt8" data-act="weekEdit">Chỉnh lịch cố định hằng tuần</button></div>`;
    const dli = deloadInfo();
    if (pl.deload) h += `<div class="warn g">${ICON.info}<div><b>Tuần ${dli.wk}: tuần giảm tải.</b> Buổi tạ bớt 1 hiệp, tạ nhẹ ~10–15%, không chạy ngắt quãng. Pickleball vẫn đánh bình thường.</div></div>`;
    h += calCard();
    h += `<button class="row card" style="width:100%" data-act="syncOpen"><span class="t"><b>⌚ Đồng hồ thông minh</b><small>${!S.sync.device ? "Chọn đồng hồ bạn dùng (hoặc không dùng)" : !hasWatch() ? "Không dùng — app ước tính từ lịch tập" : syncOn() ? (S.sync.last ? "Đồng bộ lần cuối " + new Date(S.sync.last).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "Chưa nhận dữ liệu — bấm để cài") : "Android: nhập số đồng hồ sau mỗi buổi"}</small></span>${ICON.chev}</button>`;
    h += `<div class="list">${order.map((d, i) => { const s = pl.sess[d]; const date = addDays(monday, i); const isT = d === now.getDay(); const done = S.log[dk(date)] && S.log[dk(date)].done;
      return `<button class="row" data-act="session:${d}"><span class="daybox ${isT ? "today" : ""}"><small>${WD[d]}</small><b>${date.getDate()}</b></span><span class="t"><span class="kind k-${s.kind}">${kindName(s.kind)}</span><b>${esc(s.title)}${done ? " ✓" : ""}</b><small>${s.changed ? "✎ Đã đổi riêng ngày này · " : ""}${s.kind === "rest" ? "Đi bộ + giãn cơ" : `~${s.min}' · ${kcalLabel(dk(date), s)}`}</small></span>${ICON.chev}</button>`; }).join("")}</div>`;
    h += `<div class="card"><h3>Vùng nhịp tim của bạn</h3><p class="hint">${num(S.profile.rhr) ? "Karvonen (có nhịp tim nghỉ)" : "Theo % nhịp tối đa — nhập nhịp tim nghỉ để chính xác hơn"}</p><table class="tbl mt8">${[["Vùng 1", "Hồi phục", "z1"], ["Vùng 2", "Đốt mỡ, nền tảng sức bền", "z2"], ["Vùng 3", "Pickleball đánh đôi", "z3"], ["Vùng 4", "Ngưỡng — ngắt quãng", "z4"], ["Vùng 5", "Tối đa", "z5"]].map((z, i) => { const zc = c.conds.reduce((m, x) => Math.min(m, x.zoneCap || 5), 5), off = i + 1 > zc; return `<tr${off ? ' style="opacity:.45"' : ""}><td><b>${z[0]}</b></td><td class="muted">${off ? "KHÔNG tập — bác sĩ tim mạch chưa cho" : z[1]}</td><td style="text-align:right">${c.zones[z[2]][0]}–${c.zones[z[2]][1]}</td></tr>`; }).join("")}</table></div>`;
    h += `<div class="card"><h3>Nguyên tắc của Coach</h3><p class="small mt8"><b>RPE</b> = mức gắng sức 1–10. RPE 8 = còn khoảng 2 lần nữa mới kiệt.</p><p class="small mt8"><b>Tăng tiến kép:</b> hiệp cuối đạt số lần cao nhất → buổi sau tăng ~4–5% (tạ đơn nhẹ +1 kg, tạ đòn +2,5 kg). Hụt nhiều lần → giảm 10%. App tự nhắc dựa trên số bạn ghi.</p>${dli ? `<p class="small mt8"><b>Giảm tải:</b> cứ ${dli.per} tuần có 1 tuần nhẹ để cơ thể hồi phục${dli.on ? " — tuần này" : ` — còn ${dli.next} tuần nữa`}.</p>` : ""}<p class="small mt8"><b>Pickleball:</b> khởi động 10' bắt buộc — chấn thương phổ biến nhất là gân Achilles, bắp chân, vai và khuỷu tay.</p><p class="small mt8"><b>Hít thở:</b> thở ra khi dùng lực, không nín thở${c.conds.some((x) => x.id === "hypertension") ? " (rất quan trọng với huyết áp cao)" : ""}.</p></div>`;
    h += `<button class="btn sec" data-act="wizard:3">Đổi số buổi / bộ môn / dụng cụ</button>`;
    return h;
  }
  function sessionSheet(d) {
    const pl = buildPlan(); const s = pl.sess[d];
    const date = dateOfDay(d); const key = dk(date);
    const L = (S.log[key] ||= { sets: {} });
    const KOPT = [["strength", "Kháng lực"], ["cardio", "Cardio"], ["pb", "Pickleball"], ["rest", "Nghỉ"]];
    let h = `<p class="sub mt0">${WD[d]} ${fmtDate(date)} · <span class="kind k-${s.kind}">${kindName(s.kind)}</span>${s.kind !== "rest" ? ` · ${kcalLabel(key, s)}` : ""}</p>`;
    h += `<div class="card"><h3>Ngày này bạn muốn</h3><p class="hint">Bận, mệt hay muốn tập thêm — đổi riêng ngày ${fmtDM(key)}, lịch các tuần khác giữ nguyên</p><div class="chips mt8">${KOPT.map((o) => `<button class="chip ${s.kind === o[0] ? "on" : ""}" data-act="setDay:${d}:${o[0]}">${o[1]}</button>`).join("")}</div>${s.changed ? `<button class="btn sec small mt8" data-act="clearOv:${d}">Về lịch gốc (${kindName(s.baseKind)})</button>` : ""}<button class="btn sec small mt8" data-act="fixDay:${d}:${s.kind}">Giữ “${kindName(s.kind)}” cho mọi ${WD[d]}</button></div>`;
    if (s.kind === "strength") {
      if (s.deload) h += `<div class="warn g">${ICON.info}<div><b>Tuần giảm tải.</b> Bớt 1 hiệp mỗi bài, tạ nhẹ hơn ~10–15%. Không phải lười — cơ, gân và khớp hồi phục tuần này thì tuần sau mới tăng tạ tiếp được.</div></div>`;
      if (s.prePb) h += `<div class="warn y">${ICON.info}<div><b>Mai đánh Pickleball:</b> bài chân giữ RPE ≤ 7, đã bỏ nhón gót lệch tâm để bắp chân, gân Achilles không mỏi khi vào sân.</div></div>`;
      if (s.cut) h += `<p class="hint">Đã rút gọn ${s.cut} bài phụ cho vừa ${S.train.minutes} phút. Muốn đủ bài thì chọn buổi dài hơn ở “Đổi số buổi / bộ môn”.</p>`;
      h += `<div class="sect mt0">Khởi động 8–10'</div><div class="list"><div class="ex">${warmup().map((w) => `<p class="rx">• ${esc(w)}</p>`).join("")}</div></div><div class="sect">Bài chính</div><div class="list">`;
      s.items.forEach((it, i) => {
        const lg = L.sets[it.name] || {};
        const sg = s.deload ? (() => { const L0 = lastLog(it.name, key); return L0 && +L0.kg ? `Tuần giảm tải: dùng ~<b>${Math.round(+L0.kg * 0.875 * 2) / 2} kg</b> (lần trước ${L0.kg} kg), dừng khi còn 3–4 lần — tuần sau quay lại mức cũ và tăng tiếp` : ""; })() : suggestion(it, key);
        h += `<div class="ex">${window.PD_TECH ? PD_TECH.thumb(it.name) : ""}<h4>${esc(it.name)}</h4><p class="rx">${it.sets} hiệp × ${it.reps[0]}–${it.reps[1]}${it.unit ? " " + it.unit : " lần"}${it.per ? " " + it.per : ""} · ${it.note} · nghỉ ${it.rest}</p><p class="cue">${esc(it.cue)}</p>${window.PD_TECH && PD_TECH.has(it.name) ? `<button class="btn sec small mt8 techbtn" data-act="tech:${d}:${i}">▶ Cách tập đúng</button>` : ""}${sg ? `<p class="sugg">${sg}</p>` : ""}
          <div class="logrow"><input inputmode="decimal" placeholder="kg" aria-label="Mức tạ" value="${esc(lg.kg || "")}" data-log="${esc(key)}|${esc(it.name)}|kg"><span class="muted">×</span><input inputmode="numeric" placeholder="lần" aria-label="Số lần hiệp cuối" value="${esc(lg.reps || "")}" data-log="${esc(key)}|${esc(it.name)}|reps"><span class="small muted">hiệp cuối</span></div></div>`;
      });
      h += `</div>`;
      if (s.cardioFinisher) h += `<div class="sect">Kết thúc</div><div class="list"><div class="ex"><h4>Cardio vùng 2 · 15–20'</h4><p class="rx">Nhịp tim ${calc().zones.z2.join("–")} bpm — đốt thêm ~${n0(calc().w * 6.5 * 0.3)} kcal</p></div></div>`;
      h += `<div class="sect">Thả lỏng 5'</div><div class="list"><div class="ex"><p class="rx">Giãn ngực, đùi sau, gập hông, bắp chân — mỗi động tác 30–40 giây.</p></div></div>`;
    } else {
      h += `<div class="list">${s.items.map((it) => `<div class="ex"><h4>${esc(it.name)}</h4><p class="rx">${esc(it.rx)}</p></div>`).join("")}</div>`;
      if (s.note) h += `<p class="hint">${esc(s.note)}</p>`;
    }
    const cn = condObjs().filter((x) => x.train);
    if (cn.length && s.kind !== "rest") h += `<div class="warn y mt12">${ICON.info}<div>${cn.map((x) => `<b>${x.name}:</b> ${x.train}`).join("<br>")}</div></div>`;
    if (s.kind !== "rest" && !hasWatch()) h += `<p class="hint mt12">Có đồng hồ Apple Watch / Garmin? <a href="#" data-act="syncOpen">Bật đồng bộ</a> để app dùng số đo thật.</p>`;
    if (s.kind !== "rest" && syncOn() && S.dev[key]) h += `<div class="warn g mt12">${ICON.ok}<div>Đồng hồ ghi cả ngày ${fmtDM(key)}: <b>${n0(S.dev[key].a || 0)} kcal vận động</b>${S.dev[key].e ? `, ${S.dev[key].e} phút tập` : ""}${S.dev[key].s ? `, ${n0(S.dev[key].s)} bước` : ""}.${S.dev[key].x ? ` Bài tập: <b>${wkLine(S.dev[key].x)}</b>.` : ""} Đã dùng để tính calo của bạn.</div></div>`;
    if (s.kind !== "rest" && hasWatch()) {
      const W = L.watch || {}; const c = calc();
      h += `<div class="card mt12"><h3>⌚ Số đo từ đồng hồ</h3><p class="hint">Apple Watch, Garmin, Huawei, Xiaomi… — nhập sau buổi tập để app dùng số thật thay cho ước tính (~${n0(sessionKcal(s))} kcal). Nhập xong là app <b>tự lưu</b>.</p>
        <div class="list mt8"><div class="field"><label>Đồng hồ ghi</label><select id="wType" data-wkey="${key}|${d}"><option value="active" ${W.type !== "total" ? "selected" : ""}>Calo vận động</option><option value="total" ${W.type === "total" ? "selected" : ""}>Tổng calo</option></select></div>
        <p class="hint" style="padding:6px 16px">Apple Watch: lấy số <b>“Calo hoạt động”</b> (Active) → chọn Calo vận động. Garmin: số <b>“Calo”</b> của hoạt động đã gồm cả phần nghỉ → chọn Tổng calo, app tự trừ.</p>
        <div class="field"><label>Calo</label><input id="wK" data-wkey="${key}|${d}" inputmode="numeric" placeholder="vd 420" value="${esc(W.kcal || "")}"><span class="muted">kcal</span></div>
        <div class="field"><label>Thời gian</label><input id="wM" data-wkey="${key}|${d}" inputmode="numeric" placeholder="${s.min || 60}" value="${esc(W.min || "")}"><span class="muted">phút</span></div>
        <div class="field"><label>Nhịp tim TB</label><input id="wH" data-wkey="${key}|${d}" inputmode="numeric" placeholder="không bắt buộc" value="${esc(W.hr || "")}"><span class="muted">bpm</span></div></div>
        <p class="small mt8" id="wStat">${watchStat(L, c)}</p>
        ${L.watch ? `<div class="btns mt8"><button class="btn sec small" data-act="delWatch:${key}:${d}">Xoá số đồng hồ</button></div>` : ""}</div>`;
    }
    h += `<button class="btn mt12" data-act="doneSession:${key}">${L.done ? "✓ Đã hoàn thành — bỏ đánh dấu" : "Hoàn thành buổi tập"}</button>`;
    Sheet.open(s.title, h);
  }

  // Kỹ thuật từng bài: hình động + cách làm bằng lời thường (dữ liệu ở hinh-the-tech.js)
  function techSheet(d, i) {
    const it = buildPlan().sess[d].items[i]; if (!it || !window.PD_TECH) return;
    const t = PD_TECH.T[it.name]; if (!t) return;
    const li = (a) => a.map((x) => `<li>${esc(x)}</li>`).join("");
    let h = `<div class="techwrap">${PD_TECH.photo(it.name)}<p class="hint" style="text-align:center;margin:8px 0 0">Ảnh tự chuyển: tư thế bắt đầu ↔ kết thúc. Đi xuống chậm, lên dứt khoát.</p></div>`;
    h += `<div class="card"><p class="mt0"><b>${esc(t.goal)}</b></p><p class="small mt8">Hôm nay: <b>${it.sets} hiệp × ${it.reps[0]}–${it.reps[1]}${it.unit ? " " + it.unit : " lần"}${it.per ? " " + it.per : ""}</b> · nghỉ ${it.rest}</p></div>`;
    h += `<div class="card"><h3>Chuẩn bị</h3><ul class="techl">${li(t.setup)}</ul><h3 class="mt12">Thực hiện</h3><ol class="techl">${li(t.steps)}</ol></div>`;
    h += `<div class="card"><p class="small mt0">🌬️ <b>Thở:</b> ${esc(t.breath)}</p><p class="small mt8">💪 <b>Phải thấy làm việc:</b> ${esc(t.feel)}</p></div>`;
    h += `<div class="card"><h3>Lỗi hay mắc</h3><div class="list mt8">${t.err.map((e) => `<div class="ex"><p class="small mt0">❌ ${esc(e[0])}</p><p class="small mt0" style="color:var(--green,#1a9d55)">✓ ${esc(e[1])}</p></div>`).join("")}</div></div>`;
    h += `<div class="card"><p class="small mt0">⬇️ <b>Dễ hơn:</b> ${esc(t.easy)}</p><p class="small mt8">⬆️ <b>Khó hơn:</b> ${esc(t.hard)}</p></div>`;
    h += `<div class="warn y">${ICON.info}<div><b>Dừng ngay nếu:</b> ${esc(t.stop)}</div></div>`;
    h += `<div class="btns mt12"><a class="btn sec" style="text-decoration:none" href="https://www.youtube.com/results?search_query=${encodeURIComponent(it.name.replace(/\s*\(.*\)/, "") + " hướng dẫn kỹ thuật")}" target="_blank" rel="noopener">Xem video mẫu</a><button class="btn" data-act="session:${d}">‹ Về buổi tập</button></div>`;
    const body = Sheet.open(it.name, h);
    PD_TECH.start(body);
  }

  function syncSheet() {
    const sy = S.sync; if (!sy.phone) sy.phone = isIOS() ? "ios" : "android";
    const chips = (act, opts, cur) => `<div class="chips mt8">${opts.map((o) => `<button class="chip ${cur === o[0] ? "on" : ""}" data-act="${act}:${o[0]}">${o[1]}</button>`).join("")}</div>`;
    let h = `<p class="sub mt0">App lấy calo, bước chân, cân nặng từ đồng hồ để tính mục tiêu ăn sát với bạn hơn.</p>`;
    h += `<div class="card"><h3>Bạn đang dùng</h3>${chips("syncDev", DEVS, sy.device)}`;
    if (hasWatch()) h += `<h3 class="mt12">Điện thoại của bạn</h3>${chips("syncPhone", [["ios", "iPhone"], ["android", "Android"]], sy.phone)}`;
    h += `</div>`;
    if (sy.device === "none") h += `<div class="warn g">${ICON.ok}<div>Không sao. App ước tính calo từ lịch tập, rồi tự chỉnh lại sau 2–3 tuần bạn ghi cân nặng + bữa ăn.</div></div>`;
    else if (hasWatch() && sy.phone === "android") h += `<div class="card"><h3>Android</h3><p class="small mt8">Trang web hiện chưa đọc được dữ liệu sức khoẻ trên Android. Sau mỗi buổi tập, bấm vào buổi đó và nhập số calo đồng hồ ghi — mất khoảng 30 giây. Có từ 3 buổi nhập, app tự chỉnh các số ước tính cho đúng với bạn.</p>${sy.device === "garmin" ? `<p class="hint mt8">Kết nối thẳng tài khoản Garmin: PickDee đang đăng ký với Garmin, có sẽ báo bạn.</p>` : ""}</div>`;
    else if (syncOn()) {
      const tk = syncToken();
      const step1 = { apple: "Apple Watch tự ghi vào app Sức khoẻ — không cần làm gì thêm.", garmin: "Mở app <b>Garmin Connect</b> → <b>Thêm</b> (≡) → <b>Cài đặt</b> → <b>Ứng dụng kết nối</b> → <b>Apple Sức khoẻ</b> → bật <b>tất cả</b> các mục (calo, bước, cân nặng…).", other: "Mở app của đồng hồ (Huawei Sức khoẻ, Mi Fitness, Zepp, Amazfit…) → bật <b>đồng bộ sang Apple Sức khoẻ</b>. (Đồng hồ Samsung chưa hỗ trợ Apple Sức khoẻ — hãy nhập tay sau buổi tập.)" }[sy.device];
      const app = sy.device === "garmin" ? "Garmin Connect" : "app đồng hồ";
      const B = (t) => `<span style="display:inline-flex;width:26px;height:26px;border-radius:13px;background:var(--accent);color:#000;font-weight:700;align-items:center;justify-content:center;margin-right:8px;flex:none">${t}</span>`;
      const step = (n, title, body) => `<div style="display:flex;align-items:flex-start;margin-top:16px">${B(n)}<div style="flex:1"><b>${title}</b><div class="small mt8">${body}</div></div></div>`;
      h += `<div class="card"><h3>Cài 1 lần — khoảng 2 phút</h3><p class="hint">Làm lần lượt từ trên xuống. Xong là số tự về, không phải bấm gì nữa.</p>
        ${step(1, `Cho ${app} gửi số sang Sức khoẻ`, step1)}
        ${step(2, "Cài Phím tắt PickDee", scLink() ? `Bấm nút vàng → <b>Thêm phím tắt</b>. Khi iPhone hiện ô <b>“Dán mã đồng bộ”</b>: giữ ngón tay vào ô → bấm <b>Dán</b> → <b>Thêm phím tắt</b>. (App đã tự chép sẵn mã cho bạn.)
          <button class="btn mt8" style="width:100%" data-act="scInstall">Cài Phím tắt PickDee</button>` : `<span class="hint">Phím tắt cho loại đồng hồ này đang được chuẩn bị.</span>`)}
        ${step(3, "Lấy số lần đầu", `Bấm nút dưới. iPhone hỏi quyền → bấm <b>Cho phép</b> hết. Xong quay lại app này.
          <a class="btn sec mt8" style="text-decoration:none;display:block;text-align:center" href="${scRun()}">⌚ Lấy số từ đồng hồ</a>`)}
        ${step(4, "Cho tự chạy (bắt buộc để số tự về)", `Mở app <b>Phím tắt</b> → tab <b>Tự động hoá</b> (dưới cùng) → nút <b>+</b> → kéo xuống chọn <b>Ứng dụng</b> → chọn <b>${app}</b> → tích <b>Bị đóng</b> → chọn <b>Chạy ngay</b> → <b>Tiếp</b> → chọn <b>${esc(scName())}</b>.<br>Từ đó mỗi lần bạn mở rồi đóng ${app}, số tự gửi về PickDee.`)}
        <details class="mt12"><summary class="hint">iPhone không hỏi mã / cần mã để dán tay?</summary>
          <div class="field mt8" style="display:flex;gap:8px;align-items:center"><code style="flex:1;user-select:all;-webkit-user-select:all;word-break:break-all">${esc(tk)}</code><button class="btn small sec" data-act="syncCopy">Chép mã</button></div>
          <p class="hint">Mã riêng cho máy này — mỗi người một mã, không dùng chung Phím tắt với người khác.</p></details>
        <p class="hint mt12">Quá 1 ngày đồng hồ không gửi số, trang Hôm nay sẽ hiện nút vàng để lấy tay. Buổi tập đồng hồ ghi được tự đánh dấu đã tập.</p></div>`;
      const days = Object.keys(S.dev).sort().reverse().slice(0, 7);
      h += `<div class="card"><h3>Dữ liệu đã nhận</h3><p class="hint">${sy.last ? "Lần cuối: " + new Date(sy.last).toLocaleString("vi-VN") : "Chưa nhận lần nào"}</p>${days.length ? `<table class="tbl mt8"><tr><th>Ngày</th><th>Vận động</th><th>Bước</th><th>Cân</th></tr>${days.map((d) => { const v = S.dev[d]; return `<tr><td>${fmtDM(d)}</td><td>${v.a != null ? n0(v.a) : "–"}</td><td>${v.s != null ? n0(v.s) : "–"}</td><td>${v.w != null ? n1(v.w) : "–"}</td></tr>`; }).join("")}</table>` : ""}
        <div class="btns mt12"><a class="btn sec" style="text-decoration:none" href="${scUpd()}">Đồng bộ ngay</a><button class="btn sec" data-act="syncPull">Tải lại số</button></div>
        ${sy.device === "garmin" ? `<label class="mt12" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" data-scfast="1" ${scFastOn() ? "checked" : ""} style="margin-top:3px"><span class="small"><b>Nút Cập nhật mở Garmin Connect</b><br><span class="hint">Bấm Cập nhật → mở Connect, chờ ~25 giây cho đồng hồ đẩy số rồi thoát Connect. Cần tự động hoá iPhone: <b>Khi Garmin Connect bị đóng</b> → chạy Phím tắt ${esc(scName())} (tắt "Thông báo khi chạy").</span></span></label>` : ""}
        <p class="hint mt8">Chỉ gửi vài con số mỗi ngày (calo, bước, cân, phút tập) kèm mã ngẫu nhiên — không tên, không số điện thoại. Tự xoá sau 120 ngày.</p></div>`;
    }
    Sheet.open("Đồng hồ thông minh", h);
  }

  function weekSheet() {
    const w = baseWeek(), custom = Array.isArray(S.train.week);
    const KOPT = [["strength", "Tạ"], ["cardio", "Cardio"], ["pb", "Pickle"], ["rest", "Nghỉ"]];
    const n = w.filter((k) => k !== "rest").length;
    let h = `<p class="sub mt0">Chọn buổi cho từng thứ — áp dụng mọi tuần. ${custom ? "Đang dùng lịch bạn tự chỉnh." : "Đang dùng lịch app tự xếp."}</p><div class="list">`;
    [1, 2, 3, 4, 5, 6, 0].forEach((d) => { h += `<div class="ex"><h4>${({ 0: "Chủ nhật", 1: "Thứ hai", 2: "Thứ ba", 3: "Thứ tư", 4: "Thứ năm", 5: "Thứ sáu", 6: "Thứ bảy" })[d]}</h4>${segLocal("weekSet:" + d, KOPT, w[d])}</div>`; });
    h += `</div><p class="small mt8"><b>${n} buổi tập · ${7 - n} ngày nghỉ</b> mỗi tuần.</p>`;
    if (n >= 7) h += `<div class="warn y">${ICON.info}<div>Không có ngày nghỉ nào. Cơ cần nghỉ để lớn và hồi phục — nên giữ ít nhất 1 ngày nghỉ, hoặc để 1 ngày đi bộ nhẹ.</div></div>`;
    if (w.filter((k) => k === "strength").length > 4) h += `<div class="warn y">${ICON.info}<div>Hơn 4 buổi tạ/tuần: app sẽ xoay vòng thân trên/thân dưới, nhớ ngủ đủ 7–9 giờ.</div></div>`;
    for (let d = 0; d < 7; d++) if (w[d] === "strength" && w[(d + 1) % 7] === "strength" && w.filter((k) => k === "strength").length < 4) { h += `<div class="warn y">${ICON.info}<div>Có 2 ngày tạ liền nhau — với lịch toàn thân, nên xen 1 ngày nghỉ/cardio để cơ kịp hồi.</div></div>`; break; }
    h += `<div class="btns mt12">${custom ? `<button class="btn sec" data-act="weekAuto">Để app tự xếp lại</button>` : ""}<button class="btn" data-act="sheetClose">Xong</button></div>`;
    Sheet.open("Lịch tập hằng tuần", h);
  }

  /* ----- Dinh dưỡng ----- */
  function vFood() {
    const c = calc();
    const isToday = foodDay === dk();
    let h = head("Dinh dưỡng", "Chụp món ăn hoặc đồ uống — Coach nhận món, ước gram/ml và tính calo");
    if (!c) return h + scanJobsCard() + `<div class="card"><h3>Chưa có hồ sơ</h3><button class="btn mt12" data-act="wizard">Điền hồ sơ</button></div>`;
    const tt = dayTotals(foodDay);
    h += `<div style="display:flex;align-items:center;justify-content:space-between;margin:0 0 10px"><button class="btn ghost" data-act="day:-1" aria-label="Ngày trước">‹ Trước</button><b>${isToday ? "Hôm nay" : fmtDate(foodDay)}</b><button class="btn ghost" data-act="day:1" ${isToday ? "disabled" : ""} aria-label="Ngày sau">Sau ›</button></div>`;
    h += `<div class="card"><div class="ring-wrap">${ring(tt.kcal, dayTarget(foodDay, c), "var(--accent)", n0(Math.abs(dayTarget(foodDay, c) - tt.kcal)), dayTarget(foodDay, c) - tt.kcal >= 0 ? "kcal còn lại" : "kcal vượt")}<div class="legend"><div><span>Mục tiêu</span><b>${n0(dayTarget(foodDay, c))}</b></div><div><span>Đã ăn</span><b>${n0(tt.kcal)}</b></div><div><span>Chất xơ</span><b>${n0(tt.fiber)}/${c.fiber} g</b></div></div></div>
      <div class="macro mt12">${[["Đạm", tt.p, c.protein, "var(--red)"], ["Tinh bột", tt.c, carbsDay(foodDay, c), "var(--accent)"], ["Béo", tt.f, c.fat, "var(--blue)"]].map((m) => `<div><small><span>${m[0]}</span><b>${n0(m[1])}/${m[2]}g</b></small>${bar(m[1] / m[2], m[1] > m[2] * 1.1 ? "var(--orange)" : m[3])}</div>`).join("")}</div></div>`;
    h += scanJobsCard();
    h += `<div class="btns" style="margin:0 0 14px"><button class="btn" data-act="scanFood">${ICON.cam} Chụp món ăn</button><button class="btn sec" data-act="addFood" style="flex:.6">${ICON.plus} Thêm</button></div>`;
    const arr = S.food[foodDay] || [];
    MEALS.forEach(([k, name]) => {
      const items = arr.filter((m) => m.meal === k);
      const tg = Math.round(c.kcal * { sang: 0.25, trua: 0.35, chieu: 0.1, toi: 0.3 }[k]);
      const sum = items.reduce((a, m) => a + m.kcal, 0);
      h += `<div class="sect" style="display:flex;justify-content:space-between"><span>${name}</span><span>${n0(sum)} / ~${n0(tg)} kcal</span></div><div class="list">${items.length ? items.map((m) => `<button class="meal press" data-act="editFood:${m.id}" style="width:100%;text-align:left">${m.thumb ? `<img src="${m.thumb}" alt="">` : `<span class="ph">🍽️</span>`}<span class="t"><b>${esc(m.name)}</b><small>Đ ${n0(m.p)} · TB ${n0(m.c)} · B ${n0(m.f)} g${m.src === "ai" ? " · AI" : ""}</small></span><span class="k">${n0(m.kcal)}</span></button>`).join("") : `<div class="meal"><span class="t"><small>Gợi ý: ${mealIdea(k, tg, c)}</small></span></div>`}</div>`;
    });
    if (isToday) {
      const wt = S.water[foodDay] || 0;
      h += `<div class="card mt12"><div style="display:flex;justify-content:space-between;align-items:center"><div><h3>Nước</h3><p class="hint">${n0(wt)} / ${n0(c.water)} ml</p></div><div class="btns" style="flex:none"><button class="btn small sec" data-act="water:-250">−</button><button class="btn small" data-act="water:250">+250 ml</button></div></div></div>`;
    }
    h += `<div class="card"><h3>Nguyên tắc đĩa ăn</h3><p class="small mt8">½ đĩa <b>rau</b> · ¼ đĩa <b>đạm</b> (bằng lòng bàn tay) · ¼ đĩa <b>tinh bột</b> (bằng nắm tay) · 1 ngón cái <b>chất béo</b>.</p><p class="small mt8">Đạm chia đều 4 bữa, mỗi bữa ${Math.round(c.protein / 4)} g. Tinh bột dồn quanh giờ tập.</p>${c.conds.filter((x) => x.food).map((x) => `<p class="small mt8"><b>${x.name}:</b> ${x.food}</p>`).join("")}${S.health.allergy ? `<p class="small mt8"><b>Dị ứng/không ăn:</b> ${esc(S.health.allergy)}</p>` : ""}</div>`;
    h += suppCard(c);
    h += remindSettings();
    return h;
  }
  function mealIdea(k, tg, c) {
    const ideas = {
      sang: ["Phở gà + 1 trứng", "Yến mạch 40 g + sữa chua + chuối", "Bánh mì trứng ốp + sữa không đường", "Xôi gà (½ gói) + trà"],
      trua: ["Cơm gạo lứt 1 bát + 150 g ức gà + rau luộc + canh", "Bún chả (ít bún, nhiều rau)", "Cơm 1 bát + cá kho + rau + canh"],
      chieu: ["Sữa chua không đường + 1 nắm hạt", "1 muỗng whey + chuối", "Khoai lang 1 củ + 2 lòng trắng trứng"],
      toi: ["Cá hồi 120 g + khoai lang + salad", "Đậu phụ + thịt nạc + rau xào ít dầu + ½ bát cơm", "Gỏi cuốn 3 cuốn + canh rau"]
    }[k];
    return ideas[new Date(foodDay).getDate() % ideas.length] + ` (~${n0(tg)} kcal)`;
  }

  /* =============== Onboarding / sửa hồ sơ =============== */
  let wizStep = 0;
  const WIZ = ["Hồ sơ cơ thể", "Sức khoẻ & bệnh lý", "Mục tiêu", "Bộ môn & lịch tập"];
  function wizard(step = 0) {
    wizStep = step;
    Sheet.open(WIZ[step], wizHTML(), { onClose: () => render() });
  }
  function wizHTML() {
    const st = `<div class="steps">${WIZ.map((_, i) => `<i class="${i <= wizStep ? "on" : ""}"></i>`).join("")}</div>`;
    let h = st;
    const p = S.profile;
    if (wizStep === 0) {
      if (isStandalone() && isIPhone() && !calc()) h += `<p class="hint mt0" style="text-align:center">Đã dùng app trong Safari? <button class="btn small sec" data-act="xferPaste">Dán dữ liệu từ Safari</button></p>`;
      if (!calc()) h += `<p class="hint mt0" style="text-align:center">Đổi máy / cài lại app? <button class="btn small sec" data-act="cRestoreOpen">Lấy lại dữ liệu đã sao lưu</button></p>`;
      h += `<div class="list">${fld("Tên gọi", "profile.name", "", { type: "text", ph: "Ví dụ: Lan" })}${fld("Số điện thoại", "profile.phone", "", { type: "tel", ph: "09xx xxx xxx" })}</div><p class="hint mt8">Để app <b>tự sao lưu</b> dữ liệu, ảnh của bạn (đã mã hoá). Đổi máy chỉ cần đăng nhập bằng số này + mật khẩu.</p>`;
      h += seg("profile.sex", [["m", "Nam"], ["f", "Nữ"]], true);
      h += `<div class="list">${fld("Tuổi", "profile.age", "tuổi", { ph: "30" })}${fld("Chiều cao", "profile.height", "cm", { ph: "170" })}${fld("Cân nặng", "profile.weight", "kg", { ph: "70" })}</div>`;
      h += `<div class="sect">Số đo (để tính % mỡ — thước dây)</div><div class="list">${fld("Vòng eo (ngang rốn)", "profile.waist", "cm", { ph: "85" })}${fld("Vòng cổ (dưới yết hầu)", "profile.neck", "cm", { ph: "38" })}${p.sex === "f" ? fld("Vòng mông (to nhất)", "profile.hip", "cm", { ph: "95" }) : ""}${fld("% mỡ (nếu đo InBody)", "profile.bf", "%", { ph: "tuỳ chọn" })}</div>`;
      h += `<div class="sect">Nhịp sống</div>`;
      h += seg("profile.job", [["sit", "Ngồi nhiều"], ["stand", "Đi lại nhiều"], ["labor", "Lao động"]], true);
      h += `<div class="list">${fld("Nhịp tim lúc nghỉ (sáng ngủ dậy)", "profile.rhr", "bpm", { ph: "tuỳ chọn" })}${fld("Giờ ngủ mỗi đêm", "profile.sleep", "giờ", { ph: "7" })}</div>`;
      h += `<div class="list"><div class="field"><label>Hệ số vận động</label><select data-bind="profile.afMode" data-re="1"><option value="auto" ${p.afMode === "auto" ? "selected" : ""}>Tự động</option><option value="manual" ${p.afMode === "manual" ? "selected" : ""}>Tự chọn</option></select></div>${p.afMode === "manual" ? `<div class="field"><label>Mức</label><select data-bind="profile.af" data-re="1">${AF.map((a) => `<option value="${a.v}" ${+p.af === a.v ? "selected" : ""}>${a.t} ×${a.v}</option>`).join("")}</select></div>` : ""}</div>`;
      h += `<div id="wizPrev">${wizPreview()}</div>`;
    } else if (wizStep === 1) {
      h += `<p class="hint mt0">Sàng lọc PAR-Q+ — chuẩn quốc tế trước khi tập luyện.</p><div class="list mt12">${D.PARQ.map((q) => `<div class="check" style="align-items:center"><span class="t">${q.text}</span><span class="yn"><button class="y ${S.health.parq[q.id] === "y" ? "on" : ""}" data-act="parq:${q.id}:y">Có</button><button class="n ${S.health.parq[q.id] === "n" ? "on" : ""}" data-act="parq:${q.id}:n">Không</button></span></div>`).join("")}</div>`;
      const groups = [...new Set(D.CONDITIONS.map((c) => c.group))];
      groups.forEach((g) => {
        h += `<div class="sect">${g}</div><div class="list">${D.CONDITIONS.filter((c) => c.group === g).map((c) => `<button class="check ${S.health.conds.includes(c.id) ? "on" : ""}" data-act="cond:${c.id}"><span class="box"></span><span class="t">${c.name}${c.redFlag ? "<small>Cần bác sĩ cho phép</small>" : ""}</span></button>`).join("")}</div>`;
      });
      h += `<div class="sect">Ghi thêm</div><textarea class="ta" data-bind="health.injuries" placeholder="Chấn thương cũ, phẫu thuật, đau ở đâu khi vận động…">${esc(S.health.injuries)}</textarea><textarea class="ta mt8" data-bind="health.meds" placeholder="Thuốc đang dùng (ví dụ: thuốc huyết áp, insulin…)">${esc(S.health.meds)}</textarea><div class="list mt8"><div class="field"><label>Chế độ ăn</label><select data-bind="health.diet">${[["all", "Ăn tất cả"], ["veg", "Ăn chay (có trứng, sữa)"], ["vegan", "Thuần chay"]].map(([v, t]) => `<option value="${v}" ${(S.health.diet || "all") === v ? "selected" : ""}>${t}</option>`).join("")}</select></div></div><textarea class="ta mt8" data-bind="health.allergy" placeholder="Dị ứng / không ăn được (hải sản, sữa, trứng, đậu nành…)">${esc(S.health.allergy)}</textarea>`;
    } else if (wizStep === 2) {
      h += `<div class="list">${Object.entries(GOALS).map(([k, g]) => `<button class="check ${S.goal.type === k ? "on" : ""}" data-act="goal:${k}"><span class="box"></span><span class="t">${g.t}<small>${g.d}</small></span></button>`).join("")}</div>`;
      h += `<div class="sect">Càng cụ thể càng tốt</div><div class="list">${S.goal.type === "recomp" || S.goal.type === "maintain" ? "" : fld("Cân nặng mục tiêu", "goal.targetW", "kg", { ph: "65" })}${fld("Vòng eo mục tiêu", "goal.targetWaist", "cm", { ph: "tuỳ chọn" })}${fld("Hạn hoàn thành", "goal.deadline", "", { type: "date", min: dk(addDays(new Date(), 14)) })}</div>`;
      h += `<textarea class="ta" data-bind="goal.why" placeholder="Vì sao bạn muốn thay đổi? (ví dụ: mặc vừa áo size M trước Tết, chạy theo con không mệt, đánh Pickleball bền hơn…)">${esc(S.goal.why)}</textarea>`;
      h += `<div id="wizPrev" class="mt12">${wizPreview()}</div>`;
    } else {
      h += `<div class="sect mt0">Bộ môn (chọn nhiều)</div><div class="chips">${[["strength", "🏋️ Kháng lực"], ["cardio", "🏃 Cardio"], ["pickleball", "🏓 Pickleball"]].map((s) => `<button class="chip ${S.train.sports.includes(s[0]) ? "on" : ""}" data-act="sport:${s[0]}">${s[1]}</button>`).join("")}</div>`;
      h += `<div class="sect">Số buổi mỗi tuần</div>` + seg("train.days", [[2, "2"], [3, "3"], [4, "4"], [5, "5"], [6, "6"], [7, "7"]], true) + (+S.train.days >= 6 ? `<p class="hint mt8">${+S.train.days === 7 ? "Tập 7 buổi: app tự xếp ít nhất 2 buổi nhẹ (cardio vùng 2 / Pickleball vui) xen giữa buổi tạ để cơ kịp hồi phục. Ngủ đủ 7–8 tiếng." : "Tập 6 buổi: buổi tạ không dồn liền nhau, CN nghỉ hồi phục."} ${+S.train.cyc === 0 ? "Calo ăn đã tính sẵn cả tuần — ngày tập không cần ăn bù." : "Ngày tập app tự cho ăn thêm tinh bột, ngày nghỉ bớt lại — tổng tuần không đổi."}</p>` : "");
      h += `<div class="sect">Ăn theo ngày tập</div>` + seg("train.cyc", [[1, "Tập ăn nhiều, nghỉ ăn ít"], [0, "Ngày nào cũng như nhau"]], true) + `<p class="hint mt8">${+S.train.cyc === 0 ? "Mỗi ngày ăn cùng một mức calo — dễ nhớ, dễ làm." : "Ngày tập nặng thêm tinh bột để có sức tập và hồi phục; ngày nghỉ bớt lại. Đạm và chất béo giữ nguyên, tổng calo cả tuần không đổi."}</p>`;
      h += `<div class="sect">Thời gian mỗi buổi</div>` + seg("train.minutes", [[30, "30'"], [45, "45'"], [60, "60'"], [90, "90'"]], true);
      h += `<div class="sect">Nơi tập</div>` + seg("train.place", [["gym", "Phòng gym"], ["home", "Ở nhà"], ["both", "Cả hai"]], true);
      h += `<div class="sect">Kinh nghiệm tập tạ</div>` + seg("train.level", [[0, "Mới (< 6 th)"], [1, "6 th – 2 năm"], [2, "> 2 năm"]], true);
      if (S.train.sports.includes("pickleball")) h += `<div class="sect">Trình Pickleball</div>` + seg("train.pbLevel", [[0, "Mới chơi"], [1, "Trung bình"], [2, "Nâng cao"]], true);
      if (!S.sync.phone) S.sync.phone = isIOS() ? "ios" : "android";
      h += `<div class="sect">Đồng hồ / vòng đeo thông minh</div>` + seg("sync.device", DEVS, true);
      if (hasWatch()) h += `<div class="sect">Điện thoại</div>` + seg("sync.phone", [["ios", "iPhone"], ["android", "Android"]], true) + `<p class="hint">${S.sync.phone === "ios" ? "Xong hồ sơ, vào Tập luyện → Đồng hồ thông minh để bật đồng bộ tự động." : "Android: nhập số đồng hồ sau mỗi buổi tập."}</p>`;
      const pl = buildPlan();
      h += `<div class="card mt12"><h3>Lịch đề xuất</h3><p class="small mt8">${pl.R ? `<b>${pl.R}</b> kháng lực` : ""}${pl.P ? ` · <b>${pl.P}</b> Pickleball` : ""}${pl.C ? ` · <b>${pl.C}</b> cardio` : ""} mỗi tuần</p><p class="hint mt8">${[1, 2, 3, 4, 5, 6, 0].map((d) => `${WD[d]}: ${kindName(pl.sess[d].kind)}`).join(" · ")}</p></div>`;
    }
    h += `<div class="btns mt12">${wizStep ? `<button class="btn sec" data-act="wizBack">Quay lại</button>` : ""}<button class="btn" data-act="wizNext">${wizStep === WIZ.length - 1 ? "Hoàn tất" : "Tiếp tục"}</button></div>`;
    return h;
  }
  function wizPreview() {
    const c = calc();
    if (!c) return `<p class="hint">Nhập tuổi, chiều cao, cân nặng để xem BMR & TDEE.</p>`;
    return `<div class="card mb0" style="background:var(--bg2)"><div class="grid3"><div><small class="muted small">BMR</small><div style="font-size:1.35rem;font-weight:700">${n0(c.bmr)}</div></div><div><small class="muted small">TDEE</small><div style="font-size:1.35rem;font-weight:700">${n0(c.tdee)}</div></div><div><small class="muted small">Mục tiêu</small><div style="font-size:1.35rem;font-weight:700">${n0(c.kcal)}</div></div></div>${wizStep === 2 ? `<p class="small mt8">${goalSentence(c)}</p>${c.flags.filter((f) => f.lv === "r").map(warnBox).join("")}` : `<p class="hint mt8">BMI ${n1(c.bmi)}${c.bf != null ? ` · mỡ ${n1(c.bf)}%` : ""} · đạm ${c.protein} g/ngày</p>`}</div>`;
  }
  function wizValidate() {
    if (wizStep === 0) {
      const p = S.profile;
      if (!validPhone(p.phone)) return "Nhập số điện thoại (10 số) để app tự sao lưu dữ liệu";
      if (!(num(p.age) >= 14 && num(p.age) <= 90)) return "Tuổi 14–90";
      if (!(num(p.height) >= 120 && num(p.height) <= 230)) return "Chiều cao 120–230 cm";
      if (!(num(p.weight) >= 30 && num(p.weight) <= 250)) return "Cân nặng 30–250 kg";
    }
    if (wizStep === 3 && !S.train.sports.length) return "Chọn ít nhất 1 bộ môn";
    return null;
  }

  /* =============== Món ăn: chụp ảnh & thêm =============== */
  // giống app thật: không cho chụm 2 ngón phóng to / chạm đúp phóng to (iOS bỏ qua user-scalable=no; chạm đúp đã chặn bằng touch-action ở CSS)
  ["gesturestart", "gesturechange", "gestureend"].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
  let pendingFood = null;
  function resizeImage(file, max, q = 0.82) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement("canvas"); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        res({ data: cv.toDataURL("image/jpeg", q), canvas: cv, img });
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Không đọc được ảnh")); };
      img.src = url;
    });
  }
  // bản nhẹ của ảnh món, dùng khi gửi kèm ảnh nhãn (số đã lấy từ nhãn, ảnh món chỉ để nhận tên)
  function smallOf(cv, max = 560) {
    const s = Math.min(1, max / Math.max(cv.width, cv.height));
    const t = document.createElement("canvas"); t.width = Math.round(cv.width * s); t.height = Math.round(cv.height * s);
    t.getContext("2d").drawImage(cv, 0, 0, t.width, t.height);
    return t.toDataURL("image/jpeg", 0.7);
  }
  function thumbOf(cv, size = 96) {
    const t = document.createElement("canvas"); t.width = t.height = size;
    const s = Math.max(size / cv.width, size / cv.height);
    const w = cv.width * s, h = cv.height * s;
    t.getContext("2d").drawImage(cv, (size - w) / 2, (size - h) / 2, w, h);
    return t.toDataURL("image/jpeg", 0.7);
  }
  async function onFoodFile(file) {
    if (!file) return;
    if (simpleOn()) foodDay = dk();
    let r;
    try { r = await resizeImage(file, 1280, 0.82); } catch (e) { toast(e.message); return; } // 09/12: 1280px cho bát nhỏ/mép ảnh rõ hơn (chống sót món)
    const thumb = thumbOf(r.canvas);
    const body = Sheet.open(simpleOn() ? "Đang xem món ăn" : "Đang phân tích món ăn / đồ uống", `<div class="pose-shot"><img src="${r.data}" alt="Món ăn"></div><div class="card"><div style="display:flex;gap:10px;align-items:center"><span class="spinner"></span><b>${simpleOn() ? "Chờ vài giây nhé…" : "Coach đang nhận món & ước khẩu phần…"}</b><b id="fSec" style="margin-left:auto;font-variant-numeric:tabular-nums;color:var(--mut)">0s</b></div><div class="sk mt12" style="height:14px"></div><div class="sk mt8" style="height:14px;width:70%"></div><div id="fSlow" style="display:none" class="mt12"><p class="hint">Mạng hoặc máy chủ AI đang chậm hơn thường lệ (bình thường ~5 giây). Chờ thêm chút, hoặc thêm món bằng tay.</p><button class="btn sec mt8" data-act="addFood">Thêm bằng tay</button></div></div>`);
    // đồng hồ đếm: khách biết máy vẫn đang chạy, không phải treo
    let secs = 0;
    const tick = setInterval(() => {
      secs++;
      const e = $("#fSec"); if (!e) return clearInterval(tick);
      e.textContent = secs + "s";
      if (secs === 8) { const sl = $("#fSlow"); if (sl) sl.style.display = ""; }
    }, 1000);
    const stopTick = () => clearInterval(tick);
    const c = calc(); const tt = dayTotals(foodDay);
    const ctx = (c ? `Mục tiêu: ${GOALS[c.type].t}. Calo hôm nay ${dayTarget(foodDay, c)}, đã ăn ${Math.round(tt.kcal)}, còn ${Math.round(dayTarget(foodDay, c) - tt.kcal)}. Đạm còn ${Math.round(c.protein - tt.p)} g. Bệnh lý: ${c.conds.map((x) => x.name).join(", ") || "không"}. Dị ứng: ${S.health.allergy || "không"}.` : "Chưa có hồ sơ.") + (S.homePeople ? ` Mâm nhà thường ${S.homePeople} người.` : "") + (S.homeRice ? ` Thường ăn ${S.homeRice} bát cơm.` : "");
    try {
      const hk = photoKey(r.data);
      const d = scanCache.get(hk) || await foodScanJob(r, thumb, ctx, body, () => { const sl = $("#fSlow"); if (sl) sl.innerHTML = `<p class="hint"><b>AI đang đông, Coach vẫn đang đọc.</b> Bạn cứ <b>đóng lại và đi ăn</b> — đọc xong app báo${rmd().push ? " (có thông báo điện thoại)" : ""}, mở app là thấy kết quả để lưu.</p><div class="btns mt8"><button class="btn sec" data-act="closeSheet">Đóng, báo tôi sau</button><button class="btn sec" data-act="addFood">Thêm bằng tay</button></div>${pushOK() && !rmd().push ? `<p class="hint mt8">🔔 <a href="#" data-act="pushOn" style="color:var(--accent);font-weight:600">Bật thông báo</a> để được báo cả khi đã đóng app.</p>` : ""}`; });
      if (d === null) return; // người dùng đã đóng — phiếu tiếp tục đọc ở nền
      if (d.is_food) { scanCache.set(hk, JSON.parse(JSON.stringify(d))); if (scanCache.size > 8) scanCache.delete(scanCache.keys().next().value); }
      stopTick();
      if (!Sheet.el || Sheet.body() !== body) return;
      if (!d.is_food) { body.innerHTML = `<div class="pose-shot"><img src="${r.data}" alt=""></div><div class="warn y">${ICON.info}<div>Ảnh này có vẻ không phải món ăn hay đồ uống. Thử chụp gần hơn, đủ sáng — nếu là chai/lon, chụp rõ nhãn và dung tích.</div></div><button class="btn sec" data-act="addFood">Thêm bằng tay</button>`; return; }
      pendingFood = { thumb, img: r.data, imgSmall: smallOf(r.canvas), ctx, note: "", d, mult: d.items.map(() => 1), keep: d.items.map(() => true), meal: mealGuess() };
      renderFoodResult();
    } catch (e) {
      stopTick();
      if (!Sheet.el) return;
      body.innerHTML = `<div class="pose-shot"><img src="${r.data}" alt=""></div><div class="warn">${ICON.warn}<div>${esc(e.message)}</div></div><div class="btns"><button class="btn sec" data-act="scanFood">Chụp lại</button><button class="btn" data-act="addFood">Thêm bằng tay</button></div>`;
    }
  }
  // CÙNG 1 ẢNH CHỤP LẠI → ra ĐÚNG kết quả cũ (AI mỗi lần đọc một khác, 585 ↔ 1262 kcal)
  const scanCache = new Map();
  const photoKey = (u) => { let h = 2166136261; for (let i = 0; i < u.length; i += 7) { h ^= u.charCodeAt(i); h = Math.imul(h, 16777619); } return u.length + ":" + (h >>> 0); };
  // bảng món Việt chuẩn gửi kèm để AI neo số theo bảng (không tự đoán lung tung)
  let foodRef = "";
  const foodRefText = () => foodRef || (foodRef = D.FOODS.map((f) => `${f[0]}|${f[1]}|${f[2]}g|${f[3]}kcal|${f[4]}/${f[5]}/${f[6]}`).join("\n"));
  // ===== ĐỌC Ở NỀN (08/12): ảnh thành "phiếu" trên máy chủ — máy chủ tự đọc, AI quá tải thì tự gọi lại (tới ~15'), xong báo chuông.
  // App chỉ hỏi kết quả; đóng app cũng không mất — mở lại là hiện kết quả để lưu.
  const jobPost = (b) => fetch(SB_URL + "/functions/v1/body-food-scan", { method: "POST", headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }, body: JSON.stringify(b) }).then((r) => r.json());
  const scanJobs = () => (S.scanJobs ||= []);
  async function foodScanJob(r, thumb, ctx, body, onSlow) {
    let id;
    try {
      const st = await jobPost({ job: "start", image: r.data, context: ctx, note: "", ref: foodRefText(), t: rmd().push ? pushTok() : "" });
      if (!st.ok || !st.job) throw new Error(st.error || "start");
      id = st.job;
    } catch (e) { return foodScanCall(r.data, ctx, ""); } // máy chủ cũ/lỗi tạo phiếu → cách cũ
    scanJobs().push({ id, day: foodDay, meal: mealGuess(), thumb, img: smallOf(r.canvas), ctx, t: Date.now() });
    S.scanJobs = scanJobs().slice(-6); save();
    const t0 = Date.now(); let slow = false;
    for (;;) {
      await new Promise((res) => setTimeout(res, 2500));
      const open = Sheet.el && Sheet.body() === body;
      if (!open) { render(); setTimeout(scanJobsCheck, 2500); return null; } // đã đóng → thẻ "đang đọc" + app tự hỏi tiếp
      if (!slow && Date.now() - t0 > 12000) { slow = true; onSlow(); }
      let g; try { g = await jobPost({ job: "get", id }); } catch (e) { continue; } // mạng chập chờn → hỏi lại
      if (g.status === "pending") continue;
      S.scanJobs = scanJobs().filter((x) => x.id !== id); save();
      if (g.status === "done" && g.result) return g.result;
      const er = new Error(g.status === "fail" && g.error && !/quá tải/.test(g.error) ? g.error : "Chưa đọc được ảnh này — thử chụp lại hoặc thêm bằng tay."); throw er;
    }
  }
  let scanChecking = false, scanTimer = 0;
  async function scanJobsCheck() {
    if (scanChecking || !scanJobs().length) return;
    scanChecking = true; let changed = false;
    try {
      for (const j of scanJobs()) {
        if (j.res || j.fail) continue;
        if (Date.now() - j.t > 2 * 86400e3) { j.fail = "hết hạn"; changed = true; continue; }
        let g; try { g = await jobPost({ job: "get", id: j.id }); } catch (e) { continue; }
        if (g.status === "done" && g.result) { j.res = g.result; changed = true; }
        else if (g.status === "fail" || g.status === "gone") { j.fail = g.error || "lỗi"; changed = true; }
      }
    } finally { scanChecking = false; }
    const wantId = new URLSearchParams(location.search).get("scan");
    if (simpleOn() && !(wantId && !Sheet.el && scanJobs().some((x) => x.id === wantId && x.res)) && simpleAutoSave()) { changed = false; render(); toast("Đã xem xong ảnh và ghi món ăn"); }
    if (changed) { save(); render(); if (scanJobs().some((x) => x.res && !x.told)) { scanJobs().forEach((x) => { if (x.res) x.told = 1; }); save(); toast("Coach đã đọc xong ảnh món — bấm Xem kết quả để lưu"); } }
    // bấm thông báo (?scan=…) → mở thẳng kết quả của phiếu đó
    const want = new URLSearchParams(location.search).get("scan");
    if (want && !Sheet.el) { const j = scanJobs().find((x) => x.id === want && (x.res || x.fail)); if (j) { history.replaceState(null, "", location.pathname); openScanJob(j.id); } }
    clearTimeout(scanTimer);
    if (scanJobs().some((x) => !x.res && !x.fail) && document.visibilityState === "visible") scanTimer = setTimeout(scanJobsCheck, 6000);
  }
  function openScanJob(id) {
    const j = scanJobs().find((x) => x.id === id); if (!j) return;
    if (j.fail || !j.res) { S.scanJobs = scanJobs().filter((x) => x.id !== id); save(); render(); if (j.fail) { foodDay = j.day || dk(); composer({ meal: j.meal || mealGuess() }); } return; }
    S.scanJobs = scanJobs().filter((x) => x.id !== id); save();
    const d = j.res;
    foodDay = j.day || dk();
    const body = Sheet.open(d.meal_name || "Kết quả", "");
    if (!d.is_food) { body.innerHTML = `<div class="pose-shot"><img src="${j.img}" alt=""></div><div class="warn y">${ICON.info}<div>Ảnh chụp lúc ${new Date(j.t).toTimeString().slice(0, 5)} có vẻ không phải món ăn. Thử chụp lại hoặc thêm bằng tay.</div></div><div class="btns"><button class="btn sec" data-act="scanFood">Chụp lại</button><button class="btn" data-act="addFood">Thêm bằng tay</button></div>`; render(); return; }
    pendingFood = { thumb: j.thumb, img: j.img, imgSmall: j.img, ctx: j.ctx, note: "", d, mult: d.items.map(() => 1), keep: d.items.map(() => true), meal: j.meal || mealGuess() };
    renderFoodResult(); render();
  }
  function scanJobsCard() {
    const js = scanJobs(); if (!js.length) return "";
    return js.map((j) => {
      const hm = new Date(j.t).toTimeString().slice(0, 5);
      const img = `<img src="${j.thumb}" alt="" style="width:44px;height:44px;border-radius:12px;object-fit:cover;flex:none">`;
      if (j.res) return `<div class="coach">${img}<div><p><b>Đã đọc xong ảnh món lúc ${hm}.</b> ${j.res.is_food ? "Bấm để xem, sửa và lưu." : "Ảnh không giống món ăn."}</p><button class="btn small mt8" data-act="openScan:${j.id}">Xem kết quả</button></div></div>`;
      if (j.fail) return `<div class="coach">${img}<div><p><b>Chưa đọc được ảnh món lúc ${hm}</b> (AI quá tải lâu). Thêm bằng tay giúp Coach nhé.</p><button class="btn small mt8" data-act="openScan:${j.id}">Thêm bằng tay</button></div></div>`;
      return `<div class="coach">${img}<div><p><b>Coach đang đọc ảnh món lúc ${hm}…</b> AI đang đông, xong sẽ báo bạn — không cần chụp lại.</p></div></div>`;
    }).join("");
  }
  async function foodScanCall(image, ctx, note, label) {
    // AI bận (503) mà còn sớm → tự thử lại 1 lần, khách không phải bấm "Chụp lại"
    const t0 = Date.now();
    try { return await foodScanOnce(image, ctx, note, label); } catch (e) {
      if (!(e && e.busy) || Date.now() - t0 > 25000) throw e;
      await new Promise((r) => setTimeout(r, 1500));
      return foodScanOnce(image, ctx, note, label);
    }
  }
  async function foodScanOnce(image, ctx, note, label) {
    // tự ngắt sau 65 giây (08/12: Gemini free quá tải → máy chủ tự gọi lại + Groq đỡ, tổng ≤ ~50s) và báo bằng tiếng Việt
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 65000);
    let res;
    try {
      res = await fetch(SB_URL + "/functions/v1/body-food-scan", { method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }, body: JSON.stringify({ image, context: ctx, note, ref: label ? "" : foodRefText(), ...(label ? { label } : {}) }) });
    } catch (e) {
      throw new Error(e && e.name === "AbortError" ? "Chờ quá lâu — mạng chỗ bạn đang chậm. Thử lại hoặc thêm bằng tay." : "Không gọi được máy chủ — kiểm tra mạng (Wi-Fi/4G) rồi thử lại.");
    } finally { clearTimeout(timer); }
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.ok) { const er = new Error(d.error || "Không phân tích được ảnh này. Thử chụp lại gần hơn, đủ sáng."); er.busy = res.status === 503; throw er; }
    return d;
  }
  // đồ uống pha chế tại quán: không có nhãn nào cả, calo phụ thuộc CỠ LY + % ĐƯỜNG + TOPPING
  const DRINK_RE = /trà sữa|sinh tố|nước ép|ép\s|smoothie|cà phê|bạc xỉu|trà đào|trà tắc|trà chanh|trà vải|soda|matcha|cacao|milo|sữa tươi trân châu|nước mía|yogurt uống/i;
  const DRINK_CHIPS = [
    ["Cỡ ly", ["Size M (~500ml)", "Size L (~700ml)", "Ly 1 lít"]],
    ["Đường", ["100% đường", "70% đường", "50% đường", "30% đường", "Không đường"]],
    ["Topping", ["Trân châu đen", "Trân châu trắng", "Thạch", "Pudding", "Kem cheese", "Không topping"]],
    ["Đá & sữa", ["Nhiều đá", "Ít đá", "Không đá", "Thêm sữa đặc"]],
  ];
  function drinkPanel(d) {
    const txt = (d.meal_name || "") + " " + d.items.map((i) => i.name).join(" ");
    if (!DRINK_RE.test(txt) || d.items.every((i) => i.source === "nhan")) return "";
    return `<div class="sect mt0">Đồ uống pha chế — chọn cho đúng ly của bạn</div>
      <div class="card"><p class="hint" style="margin:0 0 8px">Quán pha không có nhãn, nên calo đổi rất nhiều theo cỡ ly, mức đường và topping. Bấm đúng thứ bạn gọi rồi bấm <b>Tính lại</b>.</p>
      ${DRINK_CHIPS.map(([t, xs]) => `<div class="small muted" style="margin:8px 0 4px">${t}</div><div class="chips">${xs.map((x) => `<button class="chip" data-act="fnoteAdd" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div>`).join("")}
      <button class="btn sec mt12" data-act="frecalc">Tính lại theo lựa chọn</button></div>`;
  }
  // gợi ý ghi chú nhanh theo món (bấm là chèn vào ô ghi chú)
  function noteChips(name) {
    const n = (name || "").toLowerCase(); const out = [];
    if (/phở|bún|miến|mì|hủ tiếu|cháo/.test(n)) out.push("Thêm 2 cái quẩy", "Thêm trứng chần", "Thêm nước béo", "Ít bánh", "Không ăn hết nước");
    if (/cơm/.test(n)) out.push("Thêm 1 bát cơm", "Thêm trứng ốp", "Ăn nửa phần cơm", "Đồ chiên nhiều dầu");
    if (/bánh mì|xôi/.test(n)) out.push("Thêm pate", "Thêm trứng", "Thêm chả", "Ăn một nửa");
    if (/trà sữa|cà phê|nước|sinh tố/.test(n)) out.push("Full đường", "Ít đường", "Thêm trân châu", "Size lớn");
    // gợi ý chung, bỏ cái trùng ý (vd đã có "Thêm 2 cái quẩy" thì bỏ "Thêm quẩy")
    const key = (x) => x.toLowerCase().replace(/thêm|kèm|uống|nhiều|\d+|cái|bát|chần|ốp/g, "").trim().split(" ")[0];
    ["Thêm quẩy", "Thêm trứng", "Ăn một nửa", "Uống kèm trà đá", "Uống kèm nước ngọt", "Nhiều dầu mỡ"].forEach((x) => out.length < 8 && !out.some((y) => key(y) === key(x)) && out.push(x));
    return out.slice(0, 8);
  }
  async function onLabelFile(file) {
    const pf = pendingFood; if (!file || !pf) return;
    let r;
    try { r = await resizeImage(file, 1200, 0.88); } catch (e) { toast(e.message); return; }
    toast("Đang đọc nhãn…");
    try {
      // ảnh món chỉ cần nhỏ (để AI biết là món gì), số lấy hết từ ảnh nhãn → gửi nhẹ, nhanh hơn
      const small = pf.imgSmall || pf.img;
      const d = await foodScanCall(small, pf.ctx || "", pf.note || "", r.data);
      if (pendingFood !== pf || !Sheet.el) return;
      if (!d.is_food) throw new Error("Chưa đọc được nhãn — chụp lại gần hơn, đủ sáng, giữ nhãn phẳng");
      pf.label = r.data;
      Object.assign(pf, { d, mult: d.items.map(() => 1), keep: d.items.map(() => true) });
      renderFoodResult();
      toast(d.items.some((it) => it.source === "nhan") ? "Đã lấy số theo nhãn" : "Vẫn chưa đọc rõ nhãn — thử chụp lại gần hơn");
    } catch (e) { toast(e.message); }
  }
  async function foodRecalc(btn) {
    const pf = pendingFood; if (!pf) return;
    const note = ($("#fNote") || {}).value ? $("#fNote").value.trim() : "";
    if (!note) { toast("Ghi thêm món hoặc cách ăn trước, ví dụ: thêm 2 cái quẩy"); return; }
    pf.note = note; btn.disabled = true; btn.textContent = "Đang tính lại…";
    try {
      const d = await foodScanCall(pf.img, pf.ctx || "", note, pf.label);
      if (pendingFood !== pf || !Sheet.el) return;
      if (!d.is_food) throw new Error("AI chưa đọc được ảnh, thử chụp lại");
      Object.assign(pf, { d, mult: d.items.map(() => 1), keep: d.items.map(() => true), justRecalc: true });
      renderFoodResult(); toast("Đã tính lại theo ghi chú"); return true;
    } catch (e) { btn.disabled = false; btn.textContent = "Tính lại theo ghi chú"; toast(e.message); return false; }
  }
  // sai số của TỪNG món (nhãn gần như chắc, ước lượng thì theo độ chắc chắn) → cộng lại ra khoảng thật
  function kcalBand(d, keep, mult) {
    let lo = 0, hi = 0;
    d.items.forEach((it, i) => {
      if (!keep[i]) return;
      const k = it.kcal * mult[i];
      const m = it.source === "nhan" ? 0.02 : it.confidence >= 0.8 ? 0.12 : it.confidence >= 0.6 ? 0.2 : 0.32;
      lo += k * (1 - m); hi += k * (1 + m);
    });
    return [Math.round(lo), Math.round(hi)];
  }
  // SỬA MÓN TẠI CHỖ (AI nhận nhầm "xào" mà thật ra "luộc", sai tên, sai gam) — tính lại ngay trên máy, không cần gọi AI
  // dầu thêm vào khi nấu ≈ % khối lượng món (ước lượng thận trọng)
  const COOK = [["luộc", 0], ["hấp", 0], ["xào", 0.05], ["chiên", 0.1], ["rán", 0.1], ["kho", 0.03], ["nướng", 0.01], ["sống/trộn", 0]];
  const COOK_RE = /\b(luộc|hấp|xào|chiên|rán|kho|nướng|sống|trộn|áp chảo|quay)\b/i;
  const cookOf = (name) => { const m = (name || "").toLowerCase().match(COOK_RE); if (!m) return null; const w = m[1] === "áp chảo" || m[1] === "quay" ? "chiên" : m[1] === "sống" || m[1] === "trộn" ? "sống/trộn" : m[1]; return w; };
  const cookRate = (c) => { const x = COOK.find((y) => y[0] === c); return x ? x[1] : null; };
  const isOilItem = (it) => /dầu|mỡ chiên|mỡ xào|mỡ nước/i.test(it.name) && it.protein < 0.5 && it.carbs < 0.5;
  function foodEditPanel(it, i) {
    const cur = cookOf(it.name);
    const oil = pendingFood.d.items.findIndex((x, j) => j !== i && pendingFood.keep[j] && isOilItem(x));
    return `<div class="card" style="margin:10px 0 0;background:var(--fill);padding:12px">
      <div class="field" style="margin:0"><label>Tên món</label><input id="feName" type="text" value="${esc(it.name)}" style="font-size:16px"></div>
      <div class="small muted" style="margin:10px 0 4px">Cách nấu thật</div>
      <div class="chips">${COOK.map(([c]) => `<button class="chip ${cur === c ? "on" : ""}" data-act="fcook" data-v="${c}">${c[0].toUpperCase() + c.slice(1)}</button>`).join("")}</div>
      <div class="field" style="margin:10px 0 0"><label>Khối lượng bạn ăn</label><input id="feG" inputmode="decimal" value="${n0(it.grams)}" style="font-size:16px"><span class="u">g</span></div>
      <div class="field" style="margin:6px 0 0"><label>Calo (nếu biết chắc)</label><input id="feK" inputmode="decimal" placeholder="để trống = tự tính" style="font-size:16px"><span class="u">kcal</span></div>
      ${oil >= 0 ? `<p class="hint" style="margin:10px 0 0">Đang có dòng <b>${esc(pendingFood.d.items[oil].name)}</b>. Nếu món này luộc/hấp (không dầu) thì bấm <b>Bỏ</b> ở dòng đó cho khỏi tính dầu 2 lần.</p>` : ""}
      <div class="btns mt8"><button class="btn sec" data-act="fedit:-1">Huỷ</button><button class="btn" data-act="fsave:${i}">Lưu sửa</button></div></div>`;
  }
  // đổi cách nấu → bớt/thêm phần dầu (béo) theo khối lượng
  function cookSwap(it, name) {
    const x = { ...it };
    const from = cookOf(it.name), to = cookOf(name);
    if (from !== to && to && cookRate(to) != null) {
      const rf = from ? cookRate(from) || 0 : 0, rt = cookRate(to);
      const oldOil = Math.min(x.fat * 0.85, x.grams * rf), newOil = x.grams * rt;
      const dF = newOil - oldOil;
      x.fat = Math.max(0, x.fat + dF); x.kcal = Math.max(0, x.kcal + dF * 9);
    }
    return x;
  }
  // câu "Rau muống luộc hay xào?" → bấm "Rau muống luộc" là đổi tại máy, không gọi AI
  function foodCookLocal(v) {
    const m = String(v).match(/^(.+?)\s+(luộc|hấp|xào|chiên|rán)$/i); if (!m) return false;
    const base = m[1].toLowerCase().trim(), pf = pendingFood;
    const i = pf.d.items.findIndex((it) => it.name.toLowerCase().startsWith(base)); if (i < 0) return false;
    const it = pf.d.items[i], x = cookSwap(it, v);
    x.kcal = Math.round(x.protein * 4 + x.carbs * 4 + x.fat * 9) || x.kcal;
    x.name = v; x.edited = true; x.cook = m[2].toLowerCase();
    pf.d.items[i] = x;
    // luộc/hấp: dòng "Dầu mỡ…" chỉ dành cho món này thì bỏ luôn
    if (/luộc|hấp/i.test(m[2])) dropOilFor(i, base);
    return true;
  }
  // món đổi sang luộc/hấp → bỏ dòng "Dầu mỡ…" riêng của món đó (tránh tính dầu 2 lần)
  function dropOilFor(i, base) {
    const pf = pendingFood, w = String(base || "").toLowerCase().replace(COOK_RE, "").trim().split(/\s+/).slice(0, 2).join(" ");
    if (!w) return 0; const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); let n = 0;
    pf.d.items.forEach((y, j) => { if (j !== i && pf.keep[j] && isOilItem(y) && re.test(y.name + " " + (y.basis || ""))) { pf.keep[j] = false; n++; } });
    return n;
  }
  // câu "Bạn ăn mấy bát cơm?" → đặt cơm đúng N bát (150 g/bát, 195 kcal) tại máy — AI tự đoán cơm lúc 0 lúc 2 bát
  function foodRiceLocal(v) {
    const t = String(v).toLowerCase(); let nb = null;
    if (/không ăn cơm/.test(t)) nb = 0; else { const m = t.match(/(\d+(?:[.,]5)?)\s*bát cơm/) || (/nửa bát cơm|nửa phần cơm/.test(t) ? [0, "0.5"] : null); if (m) nb = parseFloat(String(m[1]).replace(",", ".")); }
    if (nb == null) return false;
    const pf = pendingFood, i = pf.d.items.findIndex((it) => /^cơm( trắng)?\b/i.test(it.name) && !/rang|chiên/i.test(it.name));
    const rice = { name: "Cơm trắng", portion: nb ? `${String(nb).replace(".", ",")} bát (bạn chọn)` : "không ăn", grams: 150 * nb, kcal: 195 * nb, protein: 4 * nb, carbs: 42 * nb, fat: 0.4 * nb, fiber: 0.6 * nb, confidence: 0.9, source: "bang", ref: "", basis: "", edited: true };
    if (i >= 0) { pf.d.items[i] = rice; pf.keep[i] = nb > 0; pf.mult[i] = 1; }
    else if (nb > 0) { pf.d.items.push(rice); pf.keep.push(true); pf.mult.push(1); }
    if (nb > 0) { S.homeRice = nb; save(); }
    return true;
  }
  function foodApplyEdit(i) {
    const pf = pendingFood, it = pf.d.items[i]; if (!it) return;
    const name = ($("#feName").value || "").trim() || it.name;
    const g = num($("#feG").value), kk = num($("#feK").value);
    const x = cookSwap(it, name);
    // 2) đổi số gam → nhân đều
    if (g > 0 && Math.abs(g - x.grams) >= 1 && x.grams > 0) {
      const r = g / x.grams;
      ["kcal", "protein", "carbs", "fat", "fiber"].forEach((k) => (x[k] = (x[k] || 0) * r));
      x.grams = g; x.portion = `~${n0(g)} g (bạn sửa)`;
    }
    // 3) calo bạn biết chắc → giữ tỉ lệ đạm/tinh bột/béo, chỉnh theo calo
    if (kk > 0 && x.kcal > 0) { const r = kk / x.kcal; ["protein", "carbs", "fat", "fiber"].forEach((k) => (x[k] = (x[k] || 0) * r)); x.kcal = kk; }
    // giữ kcal khớp 4-4-9 khi không ghi đè calo
    if (!(kk > 0)) x.kcal = Math.round(x.protein * 4 + x.carbs * 4 + x.fat * 9) || x.kcal;
    x.name = name; x.edited = true; x.basis = ""; x.ref = false; x.confidence = Math.max(x.confidence || 0, 0.7);
    pf.d.items[i] = x; pf.edit = -1;
    const to = cookOf(name), dropped = (to === "luộc" || to === "hấp") && cookOf(it.name) !== to ? dropOilFor(i, name) : 0;
    renderFoodResult(); toast("Đã sửa " + name + (dropped ? " · đã bỏ dòng dầu mỡ của món này" : ""));
  }
  // câu hỏi "mâm mấy người" → chia lại tại máy (không cần AI, không bị "AI đang bận")
  function foodPeopleLocal(v) {
    const m = String(v).match(/(\d+)\s*người/); if (!m) return false;
    const to = +m[1], pf = pendingFood; let hit = false;
    pf.d.items.forEach((it, i) => {
      const f = ((it.portion || "") + " " + (it.basis || "")).match(/(\d+)\s*người/); if (!f) return;
      const from = +f[1]; if (!from || from === to) { hit = true; return; }
      const r = from / to;
      const x = { ...it };
      ["kcal", "protein", "carbs", "fat", "fiber", "grams"].forEach((k) => (x[k] = (x[k] || 0) * r));
      const rep = (s) => (s || "").replace(/(\d+)\s*người/, to + " người").replace(/~\s*\d+\s*g\b/, "~" + n0(x.grams) + " g");
      x.portion = rep(x.portion); x.basis = rep(x.basis);
      pf.d.items[i] = x; hit = true;
    });
    return hit;
  }
  function renderFoodResult() {
    if (simpleOn() && !pendingFood.full) return simpleResult();
    const pf = pendingFood; const d = pf.d; const body = Sheet.body(); if (!body) return;
    const nt = $("#fNote"), draft = nt ? nt.value : null, st = body.scrollTop; // giữ chữ đang gõ + vị trí cuộn khi vẽ lại
    const tot = d.items.reduce((a, it, i) => pf.keep[i] ? { k: a.k + it.kcal * pf.mult[i], p: a.p + it.protein * pf.mult[i], c: a.c + it.carbs * pf.mult[i], f: a.f + it.fat * pf.mult[i] } : a, { k: 0, p: 0, c: 0, f: 0 });
    Sheet.el.querySelector("h2").textContent = d.meal_name || "Kết quả";
    body.innerHTML = `<div class="pose-shot" style="max-height:240px"><img src="${pf.img}" alt="" style="object-fit:cover;max-height:240px"></div>
      <div class="card" style="text-align:center"><div class="big-num">${n0(tot.k)}</div><small class="muted">kcal · Đạm ${n0(tot.p)} g · Tinh bột ${n0(tot.c)} g · Béo ${n0(tot.f)} g</small><p class="small muted mt8" style="margin-bottom:0">${(() => { const b = kcalBand(d, pf.keep, pf.mult); return d.items.every((it) => it.source === "nhan") ? "✓ Số lấy ĐÚNG theo bảng dinh dưỡng in trên nhãn — không phải ước lượng." : `Khoảng thật nhiều khả năng rơi vào <b>${n0(b[0])}–${n0(b[1])} kcal</b>. Món đóng gói nên chụp nhãn để lấy số chính xác.`; })()}</p></div>
      ${d.items.some((it) => it.source !== "nhan") ? `<button class="btn sec" style="margin:0 0 14px" data-act="scanLabel">${ICON.cam} Chụp bảng dinh dưỡng trên nhãn (lấy số chính xác)</button>` : ""}
      ${(d.questions || []).length ? `<div class="sect mt0">Coach hỏi thêm cho chuẩn</div><div class="card">${d.questions.map((q) => `<p style="margin:0 0 6px"><b>${esc(q.q)}</b></p><div class="chips" style="margin-bottom:10px">${q.options.map((o) => `<button class="chip ${pf.peopleAns === o || (pf.ans || []).includes(o) ? "on" : ""}" data-act="fans" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`).join("")}<p class="hint" style="margin:0">Bấm 1 ý là tự tính lại.</p></div>` : ""}
      ${drinkPanel(d)}
      <div class="sect mt0">Từng thành phần — chỉnh khẩu phần nếu cần</div><div class="list">${d.items.map((it, i) => `<div class="ex" style="opacity:${pf.keep[i] ? 1 : 0.4}"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><button data-act="fedit:${i}" style="all:unset;cursor:pointer;flex:1;min-width:0"><h4>${esc(it.name)} <span style="color:var(--blue,#0a84ff);font-weight:500;font-size:.875rem;white-space:nowrap">✎ Sửa</span></h4></button><b style="font-variant-numeric:tabular-nums">${n0(it.kcal * pf.mult[i])} kcal</b></div><p class="rx">${esc(it.portion)} · ~${n0(it.grams * pf.mult[i])} g · Đ ${n1(it.protein * pf.mult[i])} · TB ${n1(it.carbs * pf.mult[i])} · B ${n1(it.fat * pf.mult[i])}${it.edited ? ' · <span class="tag ok">bạn đã sửa</span>' : it.source === "nhan" ? ' · <span class="tag ok">theo nhãn sản phẩm</span>' : it.ref ? ' · <span class="tag">theo bảng món Việt</span>' : ""}${it.source !== "nhan" && it.confidence < 0.6 ? ' · <span class="tag mild">chưa chắc — nên chụp nhãn</span>' : ""}</p>
        ${it.source !== "nhan" && it.basis ? `<p class="cue">Ước theo: ${esc(it.basis)}</p>` : ""}<div class="logrow">${[0.5, 0.75, 1, 1.5, 2].map((m) => `<button class="chip ${pf.mult[i] === m ? "on" : ""}" data-act="fmult:${i}:${m}">×${m}</button>`).join("")}<button class="chip" data-act="fkeep:${i}" aria-label="Bỏ món">${pf.keep[i] ? "Bỏ" : "Thêm lại"}</button></div>${pf.edit === i ? foodEditPanel(it, i) : ""}</div>`).join("")}</div>
      ${d.hidden_calories ? `<div class="warn y">${ICON.info}<div><b>Calo ẩn:</b> ${esc(d.hidden_calories)}</div></div>` : ""}
      ${d.warnings.map((w) => `<div class="warn">${ICON.warn}<div>${esc(w)}</div></div>`).join("")}
      ${d.coach_note ? `<div class="list"><div class="coach"><span class="av" style="background:var(--fill)">🧑‍🏫</span><div><p>${esc(d.coach_note)}</p>${d.swap_tip ? `<p class="small muted mt8">Đổi món: ${esc(d.swap_tip)}</p>` : ""}</div></div></div>` : ""}
      <div class="sect">Ghi chú thêm — món gọi thêm, ăn ít/bỏ, cách chế biến</div>
      <div class="card"><textarea id="fNote" rows="2" maxlength="300" placeholder="Ví dụ: thêm 2 cái quẩy, ít bánh, không ăn hết nước" style="width:100%;border:0;background:transparent;font:inherit;font-size:16px;color:inherit;resize:vertical;outline:none">${esc(pf.note || "")}</textarea>
        <div class="chips mt8">${noteChips(d.meal_name).map((x) => `<button class="chip" data-act="fnoteAdd" data-v="${esc(x)}">+ ${esc(x)}</button>`).join("")}</div>
        <button class="btn sec mt8" data-act="frecalc">Tính lại theo ghi chú</button>${pf.note ? `<p class="hint mt8">✓ Đã tính theo ghi chú: "${esc(pf.note)}"</p>` : ""}</div>
      <div class="sect">Bữa</div>${segLocal("fmeal", MEALS, pf.meal)}
      <button class="btn" data-act="saveFood">Lưu vào nhật ký</button>`;
    if (draft != null && $("#fNote") && !pf.justRecalc) $("#fNote").value = draft;
    pf.justRecalc = false;
    if (draft != null) body.scrollTop = st;
  }
  function segLocal(act, opts, cur) {
    const i = Math.max(0, opts.findIndex((o) => o[0] === cur));
    return `<div class="seg">${opts.map((o) => `<button class="${o[0] === cur ? "on" : ""}" data-act="${act}:${o[0]}">${o[1].replace("Bữa ", "")}</button>`).join("")}<span class="thumb" style="width:calc((100% - 4px) / ${opts.length});transform:translateX(${i * 100}%)"></span></div>`;
  }
  /* =============== NHẬP MÓN (30/12) — MỘT màn cho mọi đường: gõ tìm, món hay ăn, AI đọc câu chữ, sửa kết quả ảnh, sửa món đã lưu.
     Mỗi dòng = 1 thành phần {name, portion, grams, kcal, protein, carbs, fat, fiber, q}; số của dòng = giá trị × q. Cùng dùng bảng D.FOODS như AI đọc ảnh. */
  const NK = ["kcal", "protein", "carbs", "fat", "fiber"];
  const plain = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  // Bắc/Nam gọi khác nhau → quy về 1 tên, áp cho cả câu tìm lẫn tên món
  const SYN = [[/^trai (?=\w)/, ""], [/\bheo\b/g, "lon"], [/\bchien\b/g, "ran"], [/\b(dau|tau) hu\b/g, "dau phu"], [/\bhot vit\b/g, "trung vit"], [/\bcha gio\b/g, "nem ran"], [/\b(thom|khom)\b/g, "dua"], [/\bkhoai mi\b/g, "san"], [/\bbap(?= luoc| nuong|$)/g, "ngo"], [/\bdau phong\b/g, "lac"], [/\bcha bong\b/g, "ruoc"], [/\bmang cau\b/g, "na"], [/\bcha lua\b/g, "gio lua"], [/\bhop vit lon\b/g, "trung vit lon"], [/\bmi goi\b/g, "mi tom"]];
  const canon = (x) => SYN.reduce((a, [re, to]) => a.replace(re, to), plain(x).replace(/[^a-z0-9]+/g, " ").trim());
  const foodRow = (f) => ({ name: f[0], portion: f[1], grams: f[2], kcal: f[3], protein: f[4], carbs: f[5], fat: f[6], fiber: f[7] || 0 });
  const foodBy = (n) => D.FOODS.find((f) => f[0] === n);
  let foodIdx = null;
  // mọi từ gõ vào phải khớp đầu một từ trong tên; tên bắt đầu đúng cụm gõ đứng trước
  function foodFind(q, rows) {
    const c = canon(q); if (!c) return [];
    const ts = c.split(" ");
    return rows.map((x) => { const w = x.k.split(" "); if (!ts.every((t) => w.some((y) => y.startsWith(t)))) return null; return [x, x.k === c ? -1 : x.k.startsWith(c) ? 0 : (" " + x.k).includes(" " + c) ? 1 : 2]; }).filter(Boolean).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  }
  const packParts = (its) => its.map((x) => [x.name, x.portion || "", Math.round(x.grams || 0), ...NK.map((k) => Math.round((x[k] || 0) * 10) / 10), x.q ?? 1]);
  const openParts = (e) => e.parts ? e.parts.map((a) => ({ name: a[0], portion: a[1], grams: a[2], kcal: a[3], protein: a[4], carbs: a[5], fat: a[6], fiber: a[7], q: a[8] }))
    : [{ name: e.name.replace(/ \([^()]*\)$/, ""), portion: (e.name.match(/ \(([^()]*)\)$/) || [, "như lần trước"])[1], grams: 0, kcal: e.kcal, protein: e.p, carbs: e.c, fat: e.f, fiber: e.fiber || 0, q: 1 }];
  const partsOf = (pf) => pf.d.items.map((it, i) => ({ ...it, q: pf.mult[i] })).filter((_, i) => pf.keep[i]);
  // Món hay ăn: đếm 60 ngày gần nhất, ưu tiên đúng bữa đang ghi; giữ số của lần ăn gần nhất
  function favFoods(meal) {
    const from = dk(addDays(new Date(), -60)), m = new Map();
    Object.keys(S.food).filter((d) => d >= from).sort().forEach((d) => S.food[d].forEach((e) => {
      if (!e.name || /\(ước lượng/.test(e.name) || !(e.kcal >= 0)) return;
      const k = canon(e.name), o = m.get(k) || { n: 0, k }; o.n += e.meal === meal ? 2 : 1; o.e = e; o.d = d; m.set(k, o);
    }));
    return [...m.values()].sort((a, b) => b.n - a.n || b.d.localeCompare(a.d));
  }
  const qTxt = (q) => { const w = Math.floor(q), f = Math.round((q - w) * 100) / 100, h = { 0.25: "¼", 0.5: "½", 0.75: "¾" }[f]; return f === 0 ? String(w) : h ? (w || "") + h : n1(q); };
  // "2 bát cơm, nửa đĩa rau muống xào" → tính ngay trên máy, không cần mạng/AI. Chỉ nhận khi MỌI món đều khớp rõ và cùng đơn vị; không chắc thì trả null để AI lo
  const NUMW = { nua: 0.5, mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6 }, UNITS = "bat|chen|to|dia nho|dia|mieng|qua|trai|ly|coc|lon|chai|cai|chiec|suat|phan|o|khuc|hop|thia|goi|cuon|cay|lat|nam|mui|xien|que", UEQ = { chen: "bat", trai: "qua", coc: "ly", chiec: "cai", "dia nho": "dia" };
  function localParse(q) {
    const cs = q.split(/[,;+\n]| và | với | va | voi /i).map((x) => x.trim()).filter(Boolean), out = [];
    foodIdx ||= D.FOODS.map((f) => ({ k: canon(f[0]), f }));
    for (const c0 of cs) {
      let c = plain(c0).replace(/(\d),(\d)/g, "$1.$2").replace(/\s+/g, " ").trim(), qn = null, unit = "";
      let m = c.match(/^(\d+(?:\.\d+)?|nua|mot|hai|ba|bon|nam|sau) (?=\S)/); if (m && !/^(ba chi|ba roi)/.test(c)) { qn = NUMW[m[1]] ?? +m[1]; c = c.slice(m[0].length); }
      m = c.match(new RegExp(`^(${UNITS}) (?=\\S)`)); if (m && (qn != null || /^(bat|chen|to|dia|ly|coc|suat) /.test(c))) { unit = UEQ[m[1]] || m[1]; c = c.slice(m[0].length); }
      let k = canon(c); if (k === "com") k = "com trang"; if (!k) return null;
      const w = k.split(" "), hit = foodFind(k, foodIdx).find(({ f }) => f[0].split("/").concat(f[0]).some((a) => { const n = canon(a.replace(/\(.*?\)/g, "")).split(" "); return w.every((t) => n.includes(t)) && w.length / n.length >= 0.6; }));
      if (!hit) return null;
      const pm = plain(hit.f[1]).match(new RegExp(`^(\\d+|nua) (${UNITS})(?![a-z])`)), pu = pm ? UEQ[pm[2]] || pm[2] : "", pn = pm ? NUMW[pm[1]] ?? +pm[1] : 1;
      if (unit && unit !== "phan" && unit !== "suat" && unit !== pu) return null;
      const n = qn == null ? 1 : unit && unit === pu ? qn / pn : unit ? qn : pn === 1 && pu ? qn : null; if (n == null || !(n > 0 && n <= 20)) return null;
      out.push({ ...foodRow(hit.f), q: Math.round(n * 100) / 100 });
    }
    return out.length ? out : null;
  }
  let CB = null;
  function composer(o = {}) {
    CB = { id: null, day: foodDay, meal: o.meal || mealGuess(), items: [], open: -1, warn: [], ...o };
    pendingFood = null;
    const body = Sheet.open(CB.id ? "Sửa món đã ăn" : "Nhập món ăn", `<div id="cbTop"></div><div class="search cb-q">${ICON.search}<input id="fq" type="search" placeholder="${CB.items.length ? "Thêm món khác…" : "Gõ tên món, không cần dấu"}" autocomplete="off" autocorrect="off" enterkeyhint="search"></div><div id="cbList"></div><div id="cbFoot"></div>`, { onClose: () => { CB = null; } });
    Sheet.el.classList.add("tall"); Sheet.h = Sheet.el.getBoundingClientRect().height;
    body.querySelector("#fq").addEventListener("input", cbList);
    cbTop(); cbList();
  }
  const cbSum = (k) => CB.items.reduce((a, x) => a + (x[k] || 0) * x.q, 0);
  function cbTop() {
    if (!CB || !$("#cbTop")) return;
    const its = CB.items, sm = simpleOn(), hide = hasCond(calc(), "eating"), K = cbSum("kcal");
    const amt = (k) => hide ? "" : sm ? `${n0(k)} calo` : `${n0(k)} kcal`;
    $("#cbTop").innerHTML = its.length ? `<div class="list cb">${its.map((x, i) => `<div class="cb-it"><button class="cb-n" data-act="cbOpen:${i}" aria-expanded="${CB.open === i}"><b>${esc(x.name)}</b><small>${esc(x.portion)}${x.portion && !hide ? " · " : ""}${hide ? "" : `${n0(x.kcal * x.q)} kcal`} · <span class="cb-e">Sửa</span></small></button>
        <span class="cb-s"><button data-act="cbQ:${i}:-1" aria-label="Bớt ${esc(x.name)}">−</button><b>${qTxt(x.q)}</b><button data-act="cbQ:${i}:1" aria-label="Thêm ${esc(x.name)}">+</button></span>${CB.open === i ? cbPanel(x, i) : ""}</div>`).join("")}</div>
      ${CB.warn.map((w) => `<div class="warn">${ICON.warn}<div>${esc(w)}</div></div>`).join("")}
      ${K > 1500 && !hide ? `<div class="warn y">${ICON.info}<div>Bữa này nhiều hơn thường lệ. Xem lại số lượng nhé.</div></div>` : ""}` : "";
    $("#cbFoot").innerHTML = its.length ? `<div class="cb-save"><div class="chips s-chips" style="margin-bottom:8px">${MEALS.map(([k, t]) => `<button class="chip ${CB.meal === k ? "on" : ""}" data-act="cbMeal:${k}">${t.replace("Bữa ", "")}</button>`).join("")}</div><button class="btn" data-act="cbSave">Lưu${hide ? "" : ` · ${amt(K)}`}</button></div>` : "";
  }
  function cbPanel(x, i) {
    const cur = cookOf(x.name), rec = D.RECIPES[x.name];
    return `<div class="cb-p">${rec ? `<button class="btn sec small" data-act="cbSplit:${i}">Sửa từng thành phần</button><p class="hint">Ví dụ bớt bánh, thêm thịt, bỏ nước.</p>` : ""}
      ${cur ? `<div class="chips s-chips">${COOK.filter(([c]) => c !== "chiên").map(([c]) => `<button class="chip ${cur === c || (cur === "chiên" && c === "rán") ? "on" : ""}" data-act="cbCook:${i}:${c}">${capF(c)}</button>`).join("")}</div>` : ""}
      ${x.grams > 0 ? `<div class="field"><label for="cbG">Cân được thì nhập</label><input id="cbG" inputmode="decimal" value="${n0(x.grams * x.q).replace(/\./g, "")}"><span class="u">g</span></div><button class="btn sec small" data-act="cbGram:${i}">Đổi số gam</button>` : ""}
      <button class="btn sec small" style="color:var(--red)" data-act="cbDel:${i}">Bỏ món này</button></div>`;
  }
  function cbList() {
    if (!CB || !$("#cbList")) return;
    const q = $("#fq").value.trim(), sm = simpleOn(), hide = hasCond(calc(), "eating");
    const row = (act, n, sub, k, th) => `<button class="meal press" style="width:100%;text-align:left" data-act="${act}">${th ? `<img src="${th}" alt="">` : ""}<span class="t"><b>${esc(n)}</b><small>${esc(sub)}</small></span>${sm || hide ? "" : `<span class="k">${n0(k)}</span>`}<span style="color:var(--tint)">${ICON.plus}</span></button>`;
    const fav = favFoods(CB.meal), lab = (S.labels || []).map((x, i) => ({ k: canon(x.n), x, i }));
    CB.fav = fav;
    const favRow = (o) => row("cbFav:" + fav.indexOf(o), o.e.name, "Bạn đã ăn món này", o.e.kcal, o.e.thumb), labRow = (o) => row("cbLab:" + o.i, o.x.n, `${o.x.por || ""} · theo nhãn`, o.x.k);
    const fRow = (f) => row("cbAdd:" + D.FOODS.indexOf(f), f[0], f[1], f[3]);
    let h;
    if (!q) {
      const qk = (D.QUICK[CB.meal] || D.QUICK.com).map(foodBy), top = fav.slice(0, 6);
      h = (top.length ? `<div class="sect">Món hay ăn</div><div class="list">${top.map(favRow).join("")}</div>` : "") + `<div class="sect">Món thường gặp</div><div class="list">${qk.map(fRow).join("")}</div>`
        + (CB.items.length ? "" : `<button class="btn sec" data-act="cbRough">Không nhớ món, ghi ăn ít hay nhiều</button>`)
        + (sm ? "" : `<div class="sect">Tự nhập số</div><div class="list"><div class="field"><label>Tên món</label><input id="mn" type="text" placeholder="Món ăn"></div>${[["mk", "Calo", "kcal"], ["mp", "Đạm", "g"], ["mc", "Tinh bột", "g"], ["mf", "Béo", "g"]].map(([id, t, u]) => `<div class="field"><label>${t}</label><input id="${id}" inputmode="decimal" placeholder="0"><span class="u">${u}</span></div>`).join("")}</div><button class="btn sec" data-act="cbManual">Thêm vào bữa</button>`);
    } else {
      foodIdx ||= D.FOODS.map((f) => ({ k: canon(f[0]), f }));
      const a = foodFind(q, fav).slice(0, 4), l = foodFind(q, lab).slice(0, 6), b = foodFind(q, foodIdx).slice(0, 20), n = a.length + l.length + b.length;
      const ai = `<button class="btn ${n ? "sec" : ""}" data-act="cbAi" style="height:auto;min-height:52px;padding:10px 16px">Tính “${esc(q.slice(0, 60))}”</button><p class="hint" style="margin-bottom:14px">Gõ cả câu cũng được, ví dụ: 1 bát cơm, 2 miếng đậu rán, bát canh rau.</p>`;
      h = (n ? `<div class="list mt12">${a.map(favRow).join("")}${l.map(labRow).join("")}${b.map((x) => fRow(x.f)).join("")}</div>` : `<p class="s-sub" style="margin:12px 0">Chưa có sẵn món này.</p>`) + ai;
    }
    $("#cbList").innerHTML = h;
  }
  function cbPush(xs) {
    xs.forEach((x) => { const o = CB.items.find((y) => y.name === x.name && y.portion === x.portion && Math.abs(y.kcal - x.kcal) < 1); if (o) o.q += x.q ?? 1; else CB.items.push({ ...x, q: x.q ?? 1 }); });
    CB.open = -1; const f = $("#fq"); if (f) { f.value = ""; f.placeholder = "Thêm món khác…"; f.blur(); }
    cbTop(); cbList(); const b = Sheet.body(); if (b) b.scrollTop = 0;
  }
  const cbName = (its) => its.map((x) => x.name + (x.q !== 1 ? ` ×${qTxt(x.q)}` : "")).join(", ").slice(0, 160);
  function cbSaveEntry() {
    if (!CB || !CB.items.length) return;
    const same = CB.name && CB.names0 === CB.items.map((x) => x.name).join("|"); // chỉ đổi lượng → giữ tên AI đặt
    const e = { meal: CB.meal, name: same ? CB.name : cbName(CB.items), kcal: Math.round(cbSum("kcal")), p: Math.round(cbSum("protein")), c: Math.round(cbSum("carbs")), f: Math.round(cbSum("fat")), fiber: Math.round(cbSum("fiber")), items: CB.items.map((x) => x.name), parts: packParts(CB.items) };
    const old = CB.id && (S.food[CB.day] || []).find((x) => x.id === CB.id);
    if (old) { const mv = old.meal !== e.meal; Object.assign(old, e); if (mv && S.mealMark && S.mealMark[CB.day]) delete S.mealMark[CB.day][e.meal]; save(); if (mv) pushMark(); }
    else { foodDay = CB.day; addEntry({ ...e, src: "tay" }); }
    wantMeal = null; Sheet.close(); render(); toast(old ? "Đã sửa" : "Đã lưu " + MEALS.find((x) => x[0] === e.meal)[1].toLowerCase());
  }
  // Câu chữ → AI tách món, số đã được máy chủ chốt theo bảng + 4-4-9
  async function cbAsk(btn) {
    const q = $("#fq").value.trim(), me = CB; if (q.length < 2) return;
    const loc = localParse(q); if (loc) { cbPush(loc); return toast("Xem lại số lượng rồi bấm Lưu"); }
    btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> Đang tính…`;
    const c = calc(), ctx = `Bệnh lý: ${c ? c.conds.map((x) => x.name).join(", ") || "không" : "không rõ"}. Dị ứng: ${S.health.allergy || "không"}.`, ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 40000);
    try {
      const res = await fetch(SB_URL + "/functions/v1/body-food-scan", { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }, body: JSON.stringify({ text: q, context: ctx, ref: foodRefText() }) });
      const d = await res.json().catch(() => ({}));
      if (CB !== me) return;
      if (!d.ok) throw new Error(d.error || "AI đang bận, thử lại sau ít phút.");
      if (!d.is_food || !d.items.length) throw new Error("Chưa hiểu món này. Thử ghi rõ hơn, ví dụ: 1 bát bún cá.");
      CB.warn = [...new Set([...CB.warn, ...(d.warnings || [])])].slice(0, 3);
      cbPush(d.items.map((x) => ({ ...x, q: 1 }))); toast("Xem lại số lượng rồi bấm Lưu");
    } catch (e) {
      if (CB !== me) return;
      btn.disabled = false; btn.textContent = "Thử lại"; if (!$("#cbList [data-act=cbRough]")) btn.insertAdjacentHTML("afterend", `<button class="btn sec mt8" data-act="cbRough">Ghi ăn ít hay nhiều</button>`); toast(e.name === "AbortError" ? "Mạng chậm quá, thử lại nhé" : e instanceof TypeError ? "Không có mạng, thử lại sau" : e.message);
    } finally { clearTimeout(tm); }
  }
  const COMP_ACT = {
    cbAdd: (i) => cbPush([foodRow(D.FOODS[+i])]),
    cbFav: (i) => { const o = CB.fav[+i]; if (o) cbPush(openParts(o.e)); },
    cbLab: (i) => { const x = S.labels[+i]; if (x) cbPush([{ name: x.n, portion: x.por || "", grams: x.g || 0, kcal: x.k, protein: x.p, carbs: x.c, fat: x.f, fiber: x.fib || 0 }]); },
    cbQ: (i, d) => { const x = CB.items[+i]; if (!x) return; x.q = Math.round((x.q + 0.5 * +d) * 4) / 4; if (x.q <= 0) { CB.items.splice(+i, 1); CB.open = -1; } else x.q = Math.min(x.q, 20); cbTop(); },
    cbOpen: (i) => { CB.open = CB.open === +i ? -1 : +i; cbTop(); },
    cbDel: (i) => { CB.items.splice(+i, 1); CB.open = -1; cbTop(); cbList(); },
    cbSplit: (i) => { const x = CB.items[+i], rec = D.RECIPES[x.name]; if (!rec) return; CB.items.splice(+i, 1, ...rec.map(([n, q]) => { const f = foodRow(foodBy(n)), k = q * x.q; NK.forEach((z) => (f[z] *= k)); f.grams = Math.round(f.grams * k); return { ...f, portion: `~${f.grams} g`, q: 1 }; })); CB.open = -1; cbTop(); },
    cbCook: (i, c) => { const x = CB.items[+i]; const w = c === "sống/trộn" ? "trộn" : c, y = cookSwap(x, x.name.replace(COOK_RE, w)); y.name = x.name.replace(COOK_RE, w); y.kcal = Math.round(y.protein * 4 + y.carbs * 4 + y.fat * 9) || x.kcal; CB.items[+i] = y; cbTop(); },
    cbGram: (i) => { const x = CB.items[+i], g = num($("#cbG").value); if (!(g >= 1 && g <= 3000)) return toast("Nhập số gam từ 1 đến 3000"); const r = g / x.grams; NK.forEach((k) => (x[k] *= r)); Object.assign(x, { grams: g, portion: `${n0(g)} g`, q: 1 }); CB.open = -1; cbTop(); },
    cbMeal: (k) => { CB.meal = k; cbTop(); cbList(); },
    cbSave: () => cbSaveEntry(), cbAi: (_, __, el) => cbAsk(el),
    cbRough: () => { const m = CB.meal; Sheet.close(); setTimeout(() => simpleAte(m), RM ? 210 : 320); },
    cbManual: () => { const v = (id) => num($("#" + id).value) || 0, n = $("#mn").value.trim(), k = v("mk"); if (!n || !k) return toast("Nhập tên món và calo"); cbPush([{ name: n, portion: "tự nhập", grams: 0, kcal: k, protein: v("mp"), carbs: v("mc"), fat: v("mf"), fiber: 0 }]); },
    sType: () => { foodDay = dk(); composer({ meal: simpleSlot().id }); },
    cbEdit: (id) => { const e = (S.food[foodDay] || []).find((x) => x.id === id); if (!e) return; const its = openParts(e); composer({ id, day: foodDay, meal: e.meal, name: e.name, names0: its.map((x) => x.name).join("|"), items: its }); }
  };
  function addEntry(e) {
    (S.food[foodDay] ||= []).push(Object.assign({ id: uid(), t: Date.now() }, e));
    if (foodDay === dk() && e.meal && S.mealMark && S.mealMark[foodDay]) delete S.mealMark[foodDay][e.meal];
    wantMeal = null; save(); pushMark();
  }

  /* =============== Tư thế: camera hẹn giờ + phân tích =============== */
  let poseMod = null;
  const loadPose = () => (poseMod ||= import("/hinh-the-pose.js?v=20261204-6"));
  const Cam = {
    stream: null, facing: "environment",
    async start(video) {
      this.stop();
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: this.facing, width: { ideal: 1280 }, height: { ideal: 1920 } }, audio: false });
      video.srcObject = this.stream; video.classList.toggle("back", this.facing === "environment");
      await video.play();
    },
    stop() { if (this.stream) this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
  };
  let beepCtx = null;
  function beep(f = 880, ms = 90) {
    try {
      beepCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      const o = beepCtx.createOscillator(), g = beepCtx.createGain();
      o.frequency.value = f; g.gain.value = 0.08; o.connect(g).connect(beepCtx.destination); o.start(); o.stop(beepCtx.currentTime + ms / 1000);
    } catch (_) {}
  }
  async function poseCamera(k) {
    const m = PMODES.find((x) => x.k === k);
    loadPose().then((p) => p.preload()).catch(() => {});
    const body = Sheet.open(m.t, `<div class="pose-shot" id="camBox"><video playsinline muted></video><svg class="camguide" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="50" y1="3" x2="50" y2="97" stroke="rgba(255,201,52,.85)" stroke-width=".5" stroke-dasharray="2 2"/></svg><div class="count" id="cnt"></div></div>
      <p class="hint">Đứng/ngồi <b>nghiêng 90°</b>, toàn thân trong khung, đường vàng đi qua mắt cá chân${m.mode === "sit" ? " (ngồi: qua hông)" : ""}.</p>
      <div class="btns mt12"><button class="btn sec" data-act="camFlip">Đổi camera</button><button class="btn" data-act="camShoot:${k}">Chụp sau 10 giây</button></div>`);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { body.innerHTML = `<div class="warn y">${ICON.info}<div>Trình duyệt không mở được camera. Hãy chụp bằng app Camera rồi "Chọn ảnh".</div></div><button class="btn" data-act="poseFile:${k}">Chọn ảnh</button>`; return; }
    try { await Cam.start(body.querySelector("video")); }
    catch (e) { body.innerHTML = `<div class="warn y">${ICON.info}<div>Chưa được cấp quyền camera. Cho phép camera trong cài đặt trình duyệt, hoặc chụp sẵn rồi "Chọn ảnh".</div></div><button class="btn" data-act="poseFile:${k}">Chọn ảnh</button>`; }
  }
  async function camShoot(k, btn) {
    const v = $("#camBox video"); if (!v || !Cam.stream) return;
    btn.disabled = true;
    const cnt = $("#cnt");
    for (let i = 10; i > 0; i--) { if (!Sheet.el) return; cnt.textContent = i; beep(i <= 3 ? 1200 : 880); await new Promise((r) => setTimeout(r, 1000)); }
    cnt.textContent = ""; beep(1600, 200);
    const cv = document.createElement("canvas"); cv.width = v.videoWidth; cv.height = v.videoHeight;
    const cx = cv.getContext("2d");
    if (Cam.facing === "user") { cx.translate(cv.width, 0); cx.scale(-1, 1); }
    cx.drawImage(v, 0, 0);
    Cam.stop();
    const img = new Image(); img.src = cv.toDataURL("image/jpeg", 0.9);
    await img.decode();
    analyzePose(k, img);
  }
  async function poseFromFile(k, file) {
    if (!file) return;
    try { const r = await resizeImage(file, 1600, 0.9); const img = new Image(); img.src = r.data; await img.decode(); if (!Sheet.el) Sheet.open(PMODES.find((x) => x.k === k).t, ""); analyzePose(k, img); }
    catch (e) { toast(e.message); }
  }
  async function analyzePose(k, img) {
    const m = PMODES.find((x) => x.k === k);
    let body = Sheet.body(); if (!body) body = Sheet.open(m.t, "");
    body.innerHTML = `<div class="pose-shot"><img src="${img.src}" alt=""></div><div class="card"><div style="display:flex;gap:10px;align-items:center"><span class="spinner"></span><b>PT đang đo từng vùng…</b></div><p class="hint mt8">Lần đầu tải mô hình AI (~9 MB${m.mode === "stand" ? ", ảnh đứng thêm ~16 MB để đo đường cong lưng" : ""}), các lần sau nhanh hơn.</p></div>`;
    let r;
    try { const P = await loadPose(); r = await P.analyze(img, m.mode); if (r.ok) { const cv = document.createElement("canvas"); P.draw(cv, img, r); r.canvas = cv; } }
    catch (e) { r = { ok: false, error: "Không tải được bộ đo tư thế (" + (e.message || e) + "). Kiểm tra mạng và thử lại." }; }
    if (!Sheet.el) return;
    body = Sheet.body();
    if (!r.ok) { body.innerHTML = `<div class="pose-shot"><img src="${img.src}" alt=""></div><div class="warn">${ICON.warn}<div>${esc(r.error)}</div></div><div class="btns"><button class="btn sec" data-act="poseFile:${k}">Chọn ảnh khác</button><button class="btn" data-act="poseCam:${k}">Chụp lại</button></div>`; return; }
    S.desk ||= {};
    const sm = document.createElement("canvas"); { const sc = Math.min(1, 520 / r.canvas.width); sm.width = r.canvas.width * sc; sm.height = r.canvas.height * sc; sm.getContext("2d").drawImage(r.canvas, 0, 0, sm.width, sm.height); }
    const rec = S.posture[k] = { date: dk(), score: r.score, pass: r.pass, metrics: r.metrics, issues: r.issues, img: sm.toDataURL("image/jpeg", 0.72), pt: buildPT(r, m.mode, S.desk), ai: null };
    save();
    const deskQ = "";
    const machine = `<details class="card"><summary><b>Số đo chi tiết · ${r.score}/100 thẳng hàng</b></summary>
      <div class="list mt8">${r.metrics.map((x) => `<div class="row"><span class="t"><b>${x.label}</b><small>${x.hint}</small></span><span class="v">${x.value > 0 && x.unit === "%" ? "+" : ""}${n1(x.value)}${x.unit}</span><span class="tag ${x.state}">${SEVT[x.state]}</span></div>`).join("")}</div>
      <p class="hint">% = độ lệch ngang so với đường dọi, tính theo chiều cao ${m.mode === "sit" ? "tai→hông" : "tai→mắt cá"}. Dấu + là lệch ra trước.${r.contour ? " Đường xanh là viền lưng: 3 chấm = lưng trên, eo lưng, mông." : m.mode === "stand" ? " Chưa đo được đường cong lưng (nền rối/đồ rộng) — chụp nền trơn, đồ gọn để PT chấm cả ưỡn/gù." : ""}</p></details>`;
    body.innerHTML = `<div class="pose-shot" id="poseOut"></div>
      ${r.notSide ? `<div class="warn y">${ICON.info}<div>Ảnh có vẻ chưa nghiêng đủ 90° (thấy cả 2 vai). Kết quả kém chính xác — nên chụp lại.</div></div>` : ""}
      ${r.low.length ? `<div class="warn y">${ICON.info}<div>Khó thấy: ${r.low.join(", ")}. Mặc đồ gọn, vén tóc, đủ sáng.</div></div>` : ""}
      ${deskQ}<div id="ptOut">${aiHtml(rec.pt, true)}</div>${machine}
      <div id="aiOut">${S.aiConsent === false ? "" : `<button class="btn sec" id="askAI">Nhờ PT-AI xem thêm ảnh này</button>`}</div>
      <div class="btns"><button class="btn sec" data-act="poseFile:${k}">Chọn ảnh khác</button><button class="btn" data-act="sheetClose">Xong</button></div>`;
    $("#poseOut").appendChild(r.canvas);
    body.querySelectorAll("[data-desk]").forEach((b) => b.addEventListener("click", () => {
      const [id, v] = b.dataset.desk.split(":"); S.desk[id] = v;
      rec.pt = buildPT(r, m.mode, S.desk); save();
      b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("sec", x !== b));
      $("#ptOut").innerHTML = aiHtml(rec.pt, true);
    }));
    const ab = $("#askAI");
    if (ab) ab.addEventListener("click", async () => {
      const box = $("#aiOut");
      const send = document.createElement("canvas"); { const s2 = Math.min(1, 768 / Math.max(img.naturalWidth, img.naturalHeight)); send.width = Math.round(img.naturalWidth * s2); send.height = Math.round(img.naturalHeight * s2); send.getContext("2d").drawImage(img, 0, 0, send.width, send.height); }
      const pr = await askPT(m, send.toDataURL("image/jpeg", 0.8), r, box);
      if (!box.isConnected) return;
      if (!pr.ai) { box.innerHTML = `<p class="hint">${esc(pr.skip)}</p>`; return; }
      rec.ai = pr.ai; save();
      box.innerHTML = (pr.cached ? `<p class="hint">Ảnh này đã nhờ PT-AI trước đó — dùng lại, không tốn lượt.</p>` : "") + aiHtml(pr.ai, true);
    });
    toast(rec.pt.overall === "ok" ? "Đạt tư thế chuẩn" : "Đã lưu kết quả tư thế");
  }

  /* =============== Sự kiện =============== */
  const fileTarget = { pose: null };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act],[data-tab]");
    if (!el) return;
    if (el.dataset.tab) { if (tab !== el.dataset.tab) { tab = el.dataset.tab; history.replaceState(null, "", "#" + tab); render(); scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" }); } else scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" }); return; }
    const [act, a1, a2, a3] = el.dataset.act.split(":");
    if (Sheet.el && Sheet.el.dataset.bell && el.closest(".sheet") && !["sheetClose", "mealSnap", "pushOn", "pushOff", "bellReadAll"].includes(act)) Sheet.close();
    const A = {
      wizard: () => wizard(a1 ? +a1 : 0),
      a2hs: () => a2hs(),
      a2hsLater: () => { S.seen.a2hs = 1; save(); render(); toast("Có thể thêm sau ở mục Chỉ số → Hồ sơ"); },
      xferCopy: () => xferCopy(el),
      xferPaste: () => xferPaste(),
      sheetClose: () => Sheet.close(),
      bell: () => bellSheet(),
      acct: () => acctSheet(),
      acctLogin: () => acctLoginSheet(""),
      pwLogin: () => pwLogin(),
      pwForgot: () => pwForgot(a1),
      pwSet: () => pwSetSheet(),
      pwSave: () => pwSave(a1),
      pwForgotMenu: () => pwForgotMenu(),
      rcLoginOpen: () => rcLoginSheet(a1),
      rcLogin: () => rcLogin(),
      rcCopy: async () => { try { await navigator.clipboard.writeText(window._rc || ""); toast("Đã chép mã — dán vào Ghi chú"); } catch (_) { toast("Chưa chép được — chụp màn hình nhé"); } },
      rcDone: () => { window._rc = ""; if (a1 === "out") acctOutSheet(); else { Sheet.close(); render(); } },
      emailSet: () => emailSheet(),
      emailSave: () => emailSave(),
      newRc: () => newRc(),
      acctOut: () => acctOutSheet(),
      acctOutYes: () => acctOut(),
      bellReadAll: () => { S.seen.bell2 = [...new Set([...bellSeen(), ...bellItems().map((x) => x.k)])].slice(-300); save(); bellSheet(); toast("Đã đánh dấu tất cả đã đọc"); },
      sleepLog: () => sleepSheet(),
      sleepSave: () => { const h = sleepCalc(); if (!h) { toast("Giờ ngủ chưa hợp lệ (1–16 giờ)"); return; } (S.sleep ||= {})[dk()] = { bed: $("#slBed").value, wake: $("#slWake").value, aw: num($("#slAw").value) || 0, h: Math.round(h * 100) / 100 }; save(); Sheet.close(); render(); toast("Đã ghi " + fmtH(h)); },
      sleepDel: () => { delete (S.sleep || {})[dk()]; save(); Sheet.close(); render(); toast("Đã xoá số tự ghi"); },
      wizField: () => { wizard(+a1); setTimeout(() => { const f = document.getElementById("f-" + a2); if (f) { f.scrollIntoView({ block: "center", behavior: RM ? "auto" : "smooth" }); f.focus({ preventScroll: true }); f.closest(".field")?.animate([{ background: "rgba(255,201,52,.35)" }, { background: "transparent" }], { duration: 1600 }); } }, 450); },
      wizNext: () => {
        const err = wizValidate(); if (err) { toast(err); return; }
        if (wizStep === 0) { S.profile.phone = validPhone(S.profile.phone); save(); cloudAuto(); }
        if (wizStep === 0 && num(S.profile.weight)) logWeight(num(S.profile.weight), true); if (wizStep === 0 && num(S.profile.waist) && !(S.waists || []).length) { S.waists = [{ d: dk(), cm: num(S.profile.waist) }]; save(); }
        if (wizStep === 2 && !S.goal.startDate) { S.goal.startDate = dk(); S.goal.startW = S.profile.weight; save(); }
        if (wizStep < WIZ.length - 1) { wizStep++; Sheet.el.querySelector("h2").textContent = WIZ[wizStep]; Sheet.body().innerHTML = wizHTML(); Sheet.body().scrollTop = 0; }
        else { if (!S.goal.startDate) { S.goal.startDate = dk(); S.goal.startW = S.profile.weight; } save(); Sheet.close(); toast("Đã lập kế hoạch cho bạn"); }
      },
      wizBack: () => { wizStep--; Sheet.el.querySelector("h2").textContent = WIZ[wizStep]; Sheet.body().innerHTML = wizHTML(); },
      seg: () => {
        let v = el.dataset.val; const cur = getP(el.dataset.bind);
        if (typeof cur === "number") v = +v;
        setP(el.dataset.bind, v);
        if (el.dataset.bind === "train.days" && Array.isArray(S.train.week)) { S.train.week = null; save(); toast("Đã xếp lại lịch theo số buổi mới"); }
        const segEl = el.parentElement; const btns = [...segEl.querySelectorAll("button")]; const i = btns.indexOf(el);
        btns.forEach((b) => { b.classList.toggle("on", b === el); b.setAttribute("aria-checked", b === el); });
        segEl.querySelector(".thumb").style.transform = `translateX(${i * 100}%)`;
        if (el.dataset.re && Sheet.el) setTimeout(() => { const b = Sheet.body(); const st = b.scrollTop; b.innerHTML = wizHTML(); b.scrollTop = st; }, 200);
      },
      parq: () => { S.health.parq[a1] = a2; save(); el.parentElement.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === el)); },
      cond: () => { const s = new Set(S.health.conds); s.has(a1) ? s.delete(a1) : s.add(a1); S.health.conds = [...s]; save(); el.classList.toggle("on"); },
      goal: () => { S.goal.type = a1; save(); const b = Sheet.body(); const st = b.scrollTop; b.innerHTML = wizHTML(); b.scrollTop = st; },
      sport: () => { const s = new Set(S.train.sports); s.has(a1) ? s.delete(a1) : s.add(a1); S.train.sports = ["strength", "cardio", "pickleball"].filter((x) => s.has(x)); S.train.week = null; save(); const b = Sheet.body(); const st = b.scrollTop; b.innerHTML = wizHTML(); b.scrollTop = st; },
      tab: () => { tab = a1; history.replaceState(null, "", "#" + tab); render(); scrollTo(0, 0); },
      session: () => sessionSheet(+a1),
      tech: () => techSheet(+a1, +a2),
      setDay: () => { const k = dk(dateOfDay(+a1)); S.dayOv ||= {}; if (baseWeek()[+a1] === a2) delete S.dayOv[k]; else S.dayOv[k] = a2; save(); render(); sessionSheet(+a1); toast(a2 === "rest" ? "Đã đổi ngày này thành nghỉ" : "Đã đổi sang " + kindName(a2)); },
      clearOv: () => { delete S.dayOv[dk(dateOfDay(+a1))]; save(); render(); sessionSheet(+a1); toast("Đã về lịch gốc"); },
      fixDay: () => { const w = baseWeek(); w[+a1] = a2; S.train.week = w; delete S.dayOv[dk(dateOfDay(+a1))]; S.train.days = w.filter((k) => k !== "rest").length; save(); render(); sessionSheet(+a1); toast(`Mọi ${WD[+a1]}: ${kindName(a2)}`); },
      weekEdit: () => weekSheet(),
      syncOpen: () => { e.preventDefault(); syncSheet(); },
      syncDev: () => { S.sync.device = a1; if (a1 !== "none" && !S.sync.phone) S.sync.phone = isIOS() ? "ios" : "android"; save(); render(); syncSheet(); },
      syncPhone: () => { S.sync.phone = a1; save(); render(); syncSheet(); },
      scInstall: () => { // chép mã + mở link CÙNG một lần chạm (iOS chặn mở link sau await) → iPhone hỏi "Dán mã" là có sẵn để dán
        const link = scLink(); S.sync.scName = "PickDee Garmin"; save();
        try { navigator.clipboard.writeText(syncToken()).catch(() => {}); } catch (_) {}
        const w = window.open(link, "_blank"); if (!w) location.href = link;
      },
      syncCopy: async () => { try { await navigator.clipboard.writeText(syncToken()); toast("Đã chép mã đồng bộ"); } catch (_) { toast("Giữ lâu vào mã để chép"); } },
      syncPull: async () => { toast("Đang tải…"); const ok = await pullSync(true); render(); syncSheet(); toast(ok ? "Đã cập nhật số từ đồng hồ" : "Chưa lấy được — kiểm tra mạng / Phím tắt"); },
      weekSet: () => { const w = baseWeek(); w[+a1] = a2; S.train.week = w; S.train.days = w.filter((k) => k !== "rest").length; save(); render(); const b = Sheet.body(); const st = b.scrollTop; weekSheet(); Sheet.body().scrollTop = st; },
      weekAuto: () => { S.train.week = null; S.train.days = clamp(S.train.days, 2, 7); save(); render(); weekSheet(); toast("App đã tự xếp lại lịch"); },
      delWatch: () => { if (S.log[a1]) delete S.log[a1].watch; save(); render(); sessionSheet(+a2); toast("Đã xoá số đồng hồ"); },
      doneSession: () => { const L = (S.log[a1] ||= { sets: {} }); L.done = !L.done; if (!L.done) L.undone = true; save(); Sheet.close(); render(); toast(L.done ? "Tuyệt vời! Đã ghi buổi tập" : "Đã bỏ đánh dấu"); },
      weigh: () => weighSheet(),
      saveWeight: () => { const v = num($("#wIn").value); const wa = num($("#waIn").value); if (!v || v < 30 || v > 250) { toast("Cân nặng không hợp lệ"); return; } logWeight(v); if (wa) { if (wa < 40 || wa > 200) { toast("Vòng eo không hợp lệ"); return; } S.waists = (S.waists || []).filter((x) => x.d !== dk()); S.waists.push({ d: dk(), cm: wa }); S.waists.sort((a, b) => a.d.localeCompare(b.d)); S.profile.waist = String(wa); save(); } Sheet.close(); render(); toast("Đã ghi " + n1(v) + " kg"); },
      water: () => { const k = foodDay === dk() || tab === "today" ? dk() : foodDay; S.water[k] = Math.max(0, (S.water[k] || 0) + +a1); save(); render(); if (+a1 > 0) toast("+" + a1 + " ml nước"); },
      adj: () => { S.kcalAdj = (S.kcalAdj || 0) + +a1; S.seen.adj = dk(); S.adjLog.push({ d: dk(), v: +a1 }); save(); render(); toast("Đã chỉnh " + (+a1 > 0 ? "+" : "") + a1 + " kcal/ngày"); },
      scanFood: () => { Sheet.el && Sheet.close(); const f = $("#fileFood"); f.value = ""; f.click(); },
      scanLabel: () => { const f = $("#fileLabel"); if (!f) return; f.value = ""; f.click(); },
      addFood: () => composer({ meal: simpleOn() ? simpleSlot().id : mealGuess() }),
      openScan: () => openScanJob(a1),
      closeSheet: () => { Sheet.close(); render(); },
      fmult: () => { pendingFood.mult[+a1] = +a2; renderFoodResult(); },
      fedit: () => { pendingFood.edit = +a1; renderFoodResult(); if (+a1 >= 0) setTimeout(() => { const n = $("#feName"); if (n) n.scrollIntoView({ block: "center", behavior: "smooth" }); }, 30); },
      fcook: () => { const n = $("#feName"); if (!n) return; const c = el.dataset.v, w = c === "sống/trộn" ? "trộn" : c; n.value = COOK_RE.test(n.value) ? n.value.replace(COOK_RE, w) : n.value.trim() + " " + w; el.parentElement.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === el)); },
      fsave: () => foodApplyEdit(+a1),
      fkeep: () => { pendingFood.keep[+a1] = !pendingFood.keep[+a1]; renderFoodResult(); },
      fmeal: () => { pendingFood.meal = a1; renderFoodResult(); },
      fnoteAdd: () => { const t = $("#fNote"); if (!t) return; const v = el.dataset.v; t.value = t.value.trim() ? t.value.trim().replace(/[,;.]$/, "") + ", " + v.toLowerCase() : v; t.focus(); },
      frecalc: () => foodRecalc(el),
      calOpen: () => { calV.mode = "week"; calV.ref = null; calSheet(); },
      calMode: () => { calV.mode = a1; calSheet(); },
      calNav: () => { const r = calV.ref ? new Date(calV.ref + "T00:00:00") : new Date(); const n = calV.mode === "week" ? addDays(r, 7 * +a1) : new Date(r.getFullYear(), r.getMonth() + +a1, 1); if (dk(n) > dk() && calV.mode === "week" && dk(mondayOf(n)) > dk()) return; calV.ref = dk(n); calSheet(); },
      calDay: () => calDaySheet(a1),
      calBack: () => calSheet(),
      calTip: () => { const t = document.getElementById("tip-" + a1); if (t && TIP[a1]) { t.textContent = TIP[a1][+a2]; t.classList.remove("muted"); } },
      fans: () => { const t = $("#fNote"), b = $('[data-act="frecalc"]'); if (!t || !b || b.disabled) return; const v = el.dataset.v; const grp = [...el.parentElement.querySelectorAll("button")];
        if (foodRiceLocal(v)) { (pendingFood.ans = pendingFood.ans || []).push(v); renderFoodResult(); toast("Đã tính: " + v.toLowerCase()); return; }
        if (foodCookLocal(v)) { (pendingFood.ans = pendingFood.ans || []).push(v); renderFoodResult(); toast("Đã đổi: " + v); return; }
        if (foodPeopleLocal(v)) { pendingFood.peopleAns = v; const pn = +(v.match(/(\d+)/) || [])[1]; if (pn >= 2) { S.homePeople = pn; save(); } renderFoodResult(); toast("Đã chia lại theo " + v.toLowerCase()); return; }
        t.value = t.value.trim() ? t.value.trim().replace(/[,;.]$/, "") + ", " + v.toLowerCase() : v;
        grp.forEach((x) => (x.disabled = true)); el.classList.add("on");
        foodRecalc(b).then((ok) => { if (!ok) grp.forEach((x) => { x.disabled = false; x.classList.remove("on"); }); }); },
      saveFood: () => {
        const pf = pendingFood; const its = pf.d.items.filter((_, i) => pf.keep[i]);
        if (!its.length) { toast("Chưa chọn món nào"); return; }
        const nv = (($("#fNote") || {}).value || "").trim();
        if (nv && nv !== pf.note && !pf.warnedNote) { pf.warnedNote = true; toast("Ghi chú chưa được tính — bấm \"Tính lại theo ghi chú\", hoặc bấm Lưu lần nữa để bỏ qua"); return; }
        const m = (k) => pf.d.items.reduce((a, it, i) => a + (pf.keep[i] ? it[k] * pf.mult[i] : 0), 0);
        its.forEach((x) => {
          if (x.source !== "nhan" || !x.name) return;
          S.labels = (S.labels || []).filter((y) => y.n !== x.name);
          S.labels.unshift({ n: x.name, por: x.portion, g: x.grams, k: Math.round(x.kcal), p: x.protein, c: x.carbs, f: x.fat, fib: x.fiber, t: Date.now() });
          S.labels = S.labels.slice(0, 60);
        });
        if (pf.savedId) { foodDay = pf.day; S.food[foodDay] = (S.food[foodDay] || []).filter((x) => x.id !== pf.savedId); }
        addEntry({ meal: pf.meal, name: pf.d.meal_name || its.map((x) => x.name).join(", "), kcal: Math.round(m("kcal")), p: Math.round(m("protein")), c: Math.round(m("carbs")), f: Math.round(m("fat")), fiber: Math.round(m("fiber")), src: "ai", thumb: pf.thumb, items: its.map((x) => x.name), parts: packParts(partsOf(pf)), ...(pf.note ? { note: pf.note } : {}) });
        Sheet.close(); render(); toast("Đã lưu " + n0(m("kcal")) + " kcal");
      },
      editFood: () => {
        const arr = S.food[foodDay] || []; const it = arr.find((x) => x.id === a1); if (!it) return;
        Sheet.open(it.name, `${it.thumb ? `<div style="display:flex;justify-content:center"><img src="${it.thumb}" style="width:96px;height:96px;border-radius:16px" alt=""></div>` : ""}<div class="card mt12" style="text-align:center"><div class="big-num">${n0(it.kcal)}</div><small class="muted">${simpleOn() ? "calo" : `kcal · Đ ${n0(it.p)} · TB ${n0(it.c)} · B ${n0(it.f)} g`}</small></div>${it.items ? `<p class="hint">Gồm: ${esc(it.items.join(", "))}</p>` : ""}<button class="btn mt12" data-act="cbEdit:${it.id}">Sửa món, sửa lượng</button><div class="btns mt12"><button class="btn sec" data-act="dupFood:${it.id}">Ăn lại hôm nay</button><button class="btn" style="background:var(--red);color:#fff" data-act="delFood:${it.id}">Xoá</button></div>`);
      },
      delFood: () => { S.food[foodDay] = (S.food[foodDay] || []).filter((x) => x.id !== a1); save(); Sheet.close(); render(); toast("Đã xoá"); },
      dupFood: () => { const it = (S.food[foodDay] || []).find((x) => x.id === a1); if (!it) return; const cp = Object.assign({}, it, { id: uid(), t: Date.now(), meal: mealGuess() }); (S.food[dk()] ||= []).push(cp); save(); Sheet.close(); foodDay = dk(); render(); toast("Đã thêm vào hôm nay"); },
      day: () => { const d = addDays(new Date(foodDay + "T00:00:00"), +a1); if (dk(d) > dk()) return; foodDay = dk(d); render(); },
      poseCam: () => poseCamera(a1),
      aiToggle: () => { S.aiConsent = !S.aiConsent; save(); render(); },
      poseFile: () => { fileTarget.pose = a1; const f = $("#filePose"); f.value = ""; f.click(); },
      camFlip: async () => { Cam.facing = Cam.facing === "user" ? "environment" : "user"; try { await Cam.start($("#camBox video")); } catch (_) { toast("Không đổi được camera"); } },
      camShoot: () => camShoot(a1, el),
      backup: () => backupSheet(),
      cPhone: () => cloudPhoneSheet(),
      cPhoneSave: () => cloudPhoneSave(),
      cRestoreOpen: () => acctLoginSheet(""),
      cRelog: () => acctLoginSheet(S.cloud.phone),
      cOtp: () => cloudOtp(a1 === "again"),
      cPick: () => cloudPick(a1).catch((e) => toast(e.message)),
      cNow: () => cloudNow(),
      bkSave: () => bkSave(),
      impYes: () => impYes(),
      export: () => { const b = new Blob([JSON.stringify(S)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `hinh-the-${dk()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast("Đã tải file sao lưu"); },
      import: () => { const f = $("#fileImport"); f.value = ""; f.click(); },
      reset: () => {
        Sheet.open("Xoá toàn bộ dữ liệu?", `<p>Hồ sơ, nhật ký ăn, cân nặng, kết quả tư thế trên máy này sẽ bị xoá vĩnh viễn. Nên <b>sao lưu</b> trước.</p><div class="btns mt12"><button class="btn sec" data-act="export">Sao lưu trước</button><button class="btn" style="background:var(--red);color:#fff" data-act="resetYes">Xoá hết</button></div>`);
      },
      progShoot: () => progShootSheet(),
      progAng: () => { progAng = a1; const f = $("#fileProg"); f.value = ""; f.click(); },
      baAng: () => { baAng = a1; render(); },
      baAll: () => baAllSheet(),
      baShare: () => baShare().catch(() => toast("Không tạo được ảnh so sánh")),
      phDel: () => { PDB.del(a1).catch(() => {}); S.photos = S.photos.filter((x) => x.id !== a1); save(); render(); photoDays().length ? baAllSheet() : Sheet.close(); toast("Đã xoá ảnh"); },
      ibShoot: () => { Sheet.el && Sheet.close(); const f = $("#fileIb"); f.value = ""; f.click(); },
      ibManual: () => { ibDraft = Object.assign({}, S.inbody.at(-1) || { weight: latestW() }, { date: dk(), device: "" }); ibEdit(""); },
      ibSave: () => ibSave(),
      ibGoal: () => { const z = S.inbody.at(-1); if (!z || z.target_weight == null) return; S.goal.targetW = String(z.target_weight); save(); render(); toast("Đã đặt mục tiêu " + n1(z.target_weight) + " kg"); },
      ibList: () => ibListSheet(),
      ibDel: () => { S.inbody = S.inbody.filter((x) => x.d !== a1); save(); render(); S.inbody.length ? ibListSheet() : Sheet.close(); toast("Đã xoá"); },
      suppHide: () => { S.seen.suppHide = dk(addDays(new Date(), 7)); save(); render(); },
      mealSnap: () => { wantMeal = a1; clearTimeout(window._wmT); window._wmT = setTimeout(() => { wantMeal = null; }, 5 * 60e3); Sheet.el && Sheet.close(); const f = $("#fileFood"); f.value = ""; f.click(); },
      mealAte: () => { if (simpleOn()) return simpleAte(a1); const s = SLOTS.find((x) => x.id === a1); const c = calc(); const k = Math.round(stampTarget(c) * s.sh / 10) * 10;
        Sheet.open(`Đã ăn ${s.lbl} — ăn cỡ nào?`, `<p class="small">Không có ảnh thì app ghi <b>ước lượng</b> theo cỡ bữa. Lần sau chụp trước khi ăn để số chuẩn hơn.</p><div class="list mt12">${[["Ít", 0.7], ["Vừa", 1], ["Nhiều", 1.35]].map(([n, m]) => `<button class="row" data-act="mealEst:${a1}:${m}"><span class="t"><b>${n}</b><small>~${n0(k * m)} kcal · ${n0(c.protein * s.sh * m * 0.8)} g đạm</small></span>${ICON.chev}</button>`).join("")}</div><div class="btns mt12" style="flex-direction:column"><button class="btn" data-act="mealSnap:${a1}">${ICON.cam} Vẫn còn đồ ăn — chụp</button><button class="btn sec" data-act="addFoodFor:${a1}">Tìm đúng món đã ăn</button></div>`); },
      mealEst: () => { const s = SLOTS.find((x) => x.id === a1), c = calc(), m = +a2, k = Math.round(stampTarget(c) * s.sh * m / 10) * 10; foodDay = dk(); addEntry({ meal: a1, name: `${s.lbl[0].toUpperCase() + s.lbl.slice(1)} (ước lượng, không ảnh)`, kcal: k, p: Math.round(c.protein * s.sh * m * 0.8), c: Math.round(k * 0.5 / 4), f: Math.round(k * 0.3 / 9), src: "est" }); Sheet.close(); render(); toast("Đã ghi ước lượng " + s.lbl); },
      addFoodFor: () => { wantMeal = a1; foodDay = dk(); Sheet.close(); setTimeout(() => composer({ meal: a1 }), RM ? 210 : 320); },
      mealSkip: () => { const s = SLOTS.find((x) => x.id === a1), c = calc(); mealMark(dk())[a1] = "skip"; save(); pushMark(); render();
        toast(`Đã ghi bỏ ${s.lbl}`);
        if (hasCond(c, "diabetes") || hasCond(c, "reflux")) Sheet.open(`Bỏ ${s.lbl} — lưu ý`, `<p>${hasCond(c, "diabetes") ? "Nếu thấy <b>run tay, vã mồ hôi, chóng mặt, hoa mắt</b> → ăn ngay 15 g đường (½ ly nước cam hoặc 3 viên kẹo), 15 phút sau đo lại đường huyết." : "Đừng để đói quá 4 giờ — ăn nhẹ 1 hộp sữa chua hoặc 1 quả chuối."}</p><p class="small mt8">Bữa sau app chia lại calo nhưng không cho ăn bù quá 40% cả ngày.</p><div class="btns mt12"><button class="btn" data-act="sheetClose">Đã hiểu</button></div>`); },
      mealKind: () => { setKind(a1, a2, a3); render(); if (Sheet.el && Sheet.el.querySelector(".s-meal")) simpleMenu(true); },
      mealSwap: () => { altNext(dk(), a1); render(); },
      pushOn: () => pushOn(),
      pushOff: () => pushOff(),
      remPhu: () => { rmd().phu = !rmd().phu; save(); render(); if (rmd().push) pushPost({ act: "times", times: pushTimes(), flags: pushFlags() }); },
      resetYes: () => { localStorage.removeItem(KEY); PDB.clear().catch(() => {}); S = structuredClone(DEF); Sheet.close(); tab = "today"; render(); toast("Đã xoá dữ liệu"); }
    };
    if (COMP_ACT[act]) { e.preventDefault(); if (CB || act === "sType" || act === "cbEdit") COMP_ACT[act](a1, a2, el); }
    else if (SIMPLE_ACT[act]) { if (act !== "sGo" && act !== "sRun") e.preventDefault(); /* 2 nút này là link mở app khác */ SIMPLE_ACT[act](a1, a2); }
    else if (A[act]) { e.preventDefault(); A[act](); }
  });

  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.bind) {
      setP(el.dataset.bind, el.value);
      const pv = $("#wizPrev"); if (pv) pv.innerHTML = wizPreview();
      if (el.tagName === "SELECT" && el.dataset.re && Sheet.el) { const b = Sheet.body(); const st = b.scrollTop; b.innerHTML = wizHTML(); b.scrollTop = st; }
    }
    if (el.dataset.wkey) { clearTimeout(window._wT); window._wT = setTimeout(() => autoWatch(el.dataset.wkey, false), 600); }
    if (el.dataset.log) {
      const [d, name, f] = el.dataset.log.split("|");
      const L = (S.log[d] ||= { sets: {} }); L.sets ||= {}; (L.sets[name] ||= {})[f] = el.value; save();
    }
  });
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.rtime && /^\d{2}:\d{2}$/.test(el.value)) { (rmd().times ||= {})[el.dataset.rtime] = el.value; save(); if (rmd().push) pushPost({ act: "times", times: pushTimes(), flags: pushFlags() }); toast("Đã đổi giờ nhắc"); }
    if (el.dataset.wkey) { clearTimeout(window._wT); autoWatch(el.dataset.wkey, true); }
    if (el.dataset.scfast) { S.sync.cn = !!el.checked; save(); toast(S.sync.cn ? "Nút Cập nhật sẽ tự mở Garmin Connect" : "Đã tắt — nút Cập nhật chỉ gửi số đang có"); }
    if (el.tagName === "SELECT" && el.dataset.bind) { setP(el.dataset.bind, el.value); if (el.dataset.re && Sheet.el) { const b = Sheet.body(); b.innerHTML = wizHTML(); } }
  });
  $("#fileFood").addEventListener("change", (e) => onFoodFile(e.target.files[0]));
  $("#fileProg").addEventListener("change", (e) => onProgFile(e.target.files[0]));
  $("#fileIb").addEventListener("change", (e) => onIbFile(e.target.files[0]));
  $("#fileLabel") && $("#fileLabel").addEventListener("change", (e) => onLabelFile(e.target.files[0]));
  $("#filePose").addEventListener("change", (e) => poseFromFile(fileTarget.pose, e.target.files[0]));
  $("#fileImport").addEventListener("change", (e) => onImportFile(e.target.files[0]));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && Sheet.el) Sheet.close(); });

  function logWeight(kg, silent) {
    const d = dk();
    S.weights = S.weights.filter((w) => w.d !== d); S.weights.push({ d, kg });
    S.profile.weight = String(kg); save();
  }
  function sleepCard() {
    const d = dk(), L = sleepOf(d), W = sleepWeek();
    // 08/12: chưa có số ngủ + Garmin → nút chạy thẳng Phím tắt PickDee Sync (bản có khối giấc ngủ) lấy giấc ngủ từ Sức khoẻ
    const gm = !L && syncOn() && S.sync.device === "garmin";
    const bars = []; for (let i = 6; i >= 0; i--) { const dd = dk(addDays(new Date(), -i)); const x = sleepOf(dd); bars.push({ dd, h: x ? x.h : 0 }); }
    const chart = `<div style="display:flex;gap:6px;align-items:flex-end;height:54px;margin-top:12px">${bars.map((b) => `<div style="flex:1;text-align:center"><div style="height:${b.h ? Math.max(4, Math.min(1, b.h / 9) * 40) : 3}px;border-radius:4px;background:${!b.h ? "var(--fill)" : b.h >= 7 ? "var(--green)" : b.h >= 6 ? "var(--orange)" : "var(--red)"}"></div><small class="muted" style="font-size:.6875rem">${["CN", "T2", "T3", "T4", "T5", "T6", "T7"][new Date(b.dd + "T12:00:00").getDay()]}</small></div>`).join("")}</div>`;
    let tip = "";
    if (L && L.h < 6) { const s = buildPlan().sess[new Date().getDay()]; tip = `<p class="small mt8" style="color:var(--orange)">Ngủ dưới 6 giờ: cơ chưa phục hồi đủ${s && s.kind === "strength" ? " — hôm nay <b>bớt 1 hiệp mỗi bài, gắng sức ≤ 7/10</b>, ưu tiên kỹ thuật" : ""}. Tối nay đi ngủ sớm hơn 30–45 phút.</p>`; }
    const head = L ? `<h3>😴 Đêm qua ngủ ${fmtH(L.h)}</h3><p class="hint">${L.src === "garmin" ? "Từ đồng hồ Garmin" : L.bed ? `Tự ghi · ${L.bed} → ${L.wake}` : "Tự ghi"}${W ? ` · TB ${W.n} đêm: ${fmtH(W.avg)}` : ""}</p>` : `<h3>😴 Đêm qua bạn ngủ mấy giờ?</h3><p class="hint">Cơ bắp phục hồi và phát triển chủ yếu lúc ngủ. Mục tiêu 7–9 giờ mỗi đêm.</p>`;
    return `<div class="card">${head}${chart}${tip}<div class="btns mt12">${gm ? `<a class="btn small" style="text-decoration:none;text-align:center" href="${scRun()}">⌚ Lấy từ Garmin</a>` : ""}<button class="btn small ${L || gm ? "sec" : ""}" data-act="sleepLog">${L ? "Sửa" : gm ? "Tự ghi" : "Ghi giấc ngủ"}</button></div></div>`;
  }
  function sleepSheet() {
    const d = dk(), m = (S.sleep || {})[d], G = (S.dev[d] || {}).sl;
    const last = Object.values(S.sleep || {}).filter((x) => x.bed).at(-1);
    const bed = (m && m.bed) || (last && last.bed) || "23:00", wake = (m && m.wake) || (last && last.wake) || "06:30";
    Sheet.open("Giấc ngủ đêm qua", `${G ? `<p class="small mt0">⌚ Garmin ghi: <b>${fmtH(G / 60)}</b>. Chỉ cần nhập nếu số đồng hồ sai (quên đeo, hết pin).</p>` : `<p class="hint mt0">Đeo đồng hồ Garmin khi ngủ thì app tự lấy số — không cần nhập.</p>`}
      <div class="list mt12"><div class="field"><label for="slBed">Đi ngủ lúc</label><input id="slBed" type="time" value="${bed}"></div><div class="field"><label for="slWake">Thức dậy lúc</label><input id="slWake" type="time" value="${wake}"></div><div class="field"><label for="slAw">Thức giấc giữa đêm</label><input id="slAw" inputmode="numeric" value="${(m && m.aw) || ""}" placeholder="0"><span class="u">phút</span></div></div>
      <p class="small" id="slSum" style="text-align:center;margin:4px 0 12px"></p>
      <button class="btn" data-act="sleepSave">Lưu</button>${m ? `<button class="btn sec mt8" data-act="sleepDel">Xoá số tự ghi${G ? " (dùng số Garmin)" : ""}</button>` : ""}`);
    const upd = () => { const h = sleepCalc(); $("#slSum").innerHTML = h ? `Ngủ <b>${fmtH(h)}</b> ${h >= 7 ? "✅" : "— thiếu, mục tiêu 7–9 giờ"}` : "Giờ chưa hợp lệ"; };
    ["#slBed", "#slWake", "#slAw"].forEach((q) => $(q).addEventListener("input", upd)); upd();
  }
  function sleepCalc() {
    const t = (v) => { const m = /^(\d{1,2}):(\d{2})/.exec(v || ""); return m ? +m[1] * 60 + +m[2] : null; };
    const b = t($("#slBed").value), w = t($("#slWake").value); if (b == null || w == null) return null;
    let min = w - b; if (min <= 0) min += 1440; min -= num($("#slAw").value) || 0;
    return min >= 60 && min <= 960 ? min / 60 : null;
  }
  function weighSheet() {
    const lw = latestW() ?? num(S.profile.weight) ?? "";
    Sheet.open("Ghi cân nặng", `<p class="hint mt0">Cân buổi sáng, sau vệ sinh, trước khi ăn uống — cùng 1 cân.</p><div class="list mt12"><div class="field"><label for="wIn">Cân nặng hôm nay</label><input id="wIn" inputmode="decimal" value="${esc(lw)}" step="0.1"><span class="u">kg</span></div><div class="field"><label for="waIn">Vòng eo (tuỳ chọn)</label><input id="waIn" inputmode="decimal" placeholder="${esc(S.profile.waist || "")}"><span class="u">cm</span></div></div><button class="btn" data-act="saveWeight">Lưu</button>`);
    setTimeout(() => { const i = $("#wIn"); i && i.focus(); i && i.select(); }, RM ? 50 : 380);
  }

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  window.addEventListener("hashchange", () => { const t = location.hash.replace("#", ""); if (TITLES[t] && t !== tab) { tab = t; render(); } });
  { const q = new URLSearchParams(location.search).get("simple"); if (q === "1" || q === "0") { S.simple = +q; save(); history.replaceState(null, "", location.pathname); } }
  render();
  pullSync();
  cloudSoon(4000);
  setTimeout(() => cloudAuto(), 2500);
  setTimeout(() => { if (cloudOn() && Date.now() - (S.cloud.stAt || 0) > 6 * 3600e3) { S.cloud.stAt = Date.now(); acctState().then((ch) => { if (ch) updateBell(); }); } }, 4000);
  addEventListener("online", () => { cloudAuto(); cloudSoon(2000); });
  // 08/12: app trên MH chính giữ trang CŨ trong bộ nhớ nhiều giờ (13:02 nút ↻ bản 07/12 gọi Phím tắt "PickDee Cap nhat" đã xoá)
  // → mỗi lần quay lại app (≥10' 1 lần) hỏi bản mới nhất; khác bản đang chạy và không đang mở hộp nhập liệu → tải lại trang
  const MY_V = (document.currentScript && (document.currentScript.src.match(/[?&]v=([^&]+)/) || [])[1]) || "";
  // 30/12 (anh Nam): KHÔNG kiểm định kỳ khi app đang mở. Chỉ kiểm lúc mở/quay lại app; bấm thông báo 21:00 là trang tải mới. Đang nhập/đọc ảnh thì để lần quay lại sau
  let verAt = Date.now(), hidAt = Date.now(), tapAt = 0, newV = "";
  document.addEventListener("pointerdown", () => { tapAt = Date.now(); }, { passive: true, capture: true });
  const verBusy = () => !!document.querySelector("section.sheet") || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") || Date.now() - tapAt < 20e3 || scanJobs().some((j) => !j.res && !j.fail);
  function verApply() {
    if (!newV || document.hidden || verBusy()) return;
    try { if (sessionStorage.getItem("ht_upd") === newV) return; sessionStorage.setItem("ht_upd", newV); } catch (_) { return; } // mỗi bản chỉ tải lại 1 lần → không lặp vô hạn
    saveNow(); location.reload();
  }
  function verCheck() {
    if (!MY_V || document.hidden) return;
    if (newV) return verApply();
    if (Date.now() - verAt < 10 * 60e3) return;
    verAt = Date.now();
    fetch("/hinh-the?_=" + Date.now(), { cache: "no-store" }).then((r) => r.ok ? r.text() : "").then((h) => {
      const v = (h.match(/hinh-the\.js\?v=([^"'&]+)/) || [])[1];
      if (v && v !== MY_V) { newV = v; verApply(); }
    }).catch(() => {});
  }
  // quay lại từ Phím tắt: tải ngay + tải lại sau 4s và 12s (Phím tắt có thể gửi xong SAU khi app đã hiện lại)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") { hidAt = Date.now(); if (cloudOn()) { clearTimeout(cloudT); cloudSync(); } return; }
    if (simpleSet() && !Sheet.el) { if (peek && Date.now() - hidAt > 3 * 60e3) peek = false; render(); } // qua giờ/qua ngày: vẽ lại đúng việc lúc này
    pullSync(Date.now() - (S.sync.pulled || 0) > 30e3);
    verCheck();
    scanJobsCheck();
    pushHeal();
    guideDraw();
    if (S.sync.goAt) setTimeout(() => { if (document.hidden) return; guideDraw(); if (simpleSet() && !Sheet.el) render(); }, Math.max(500, S.sync.goAt + SYNC_WAIT + 1e3 - Date.now())); // hết chờ → hiện nút Lấy số
    // Phím tắt "Khi Connect/Zalo bị đóng" chạy ngầm 15–40s mới gửi xong (08/12: POST đến sau 12s → app không thấy số mới) → hỏi lại tới ~75s
    if (syncOn()) [4e3, 12e3, 25e3, 45e3, 75e3].forEach((ms) => setTimeout(() => { if (document.visibilityState === "visible") pullSync(true); }, ms));
  });
  if (new URLSearchParams(location.search).get("sync") === "1") { history.replaceState(null, "", location.pathname); if (syncOn() && S.sync.token && calc()) setTimeout(guideOpen, RM ? 0 : 300); }
  setTimeout(scanJobsCheck, 800);
  setTimeout(() => pushHeal(true), 1500); // mở app là chắc chắn máy chủ có đăng ký thông báo // phiếu đọc ở nền còn dở / đã xong khi app đóng (bấm thông báo ?scan=… cũng vào đây)
  if (!calc() && !sessionStorage.getItem("ht_wiz")) { sessionStorage.setItem("ht_wiz", "1"); setTimeout(() => wizard(0), RM ? 0 : 450); }
})();
