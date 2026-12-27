/* pd-bill-guard.js — chặn ảnh MÃ QR gửi nhầm làm bill (27/12, ca PD-000386: khách lưu ảnh QR rồi gửi
   chính ảnh đó, đơn hiện "đã gửi bill" dù chưa chuyển đồng nào).
   Đọc mã QR trong ảnh: là mã CHUYỂN TIỀN (VietQR/EMV) → không phải bill. Biên lai thật có thể kèm QR
   tra cứu (không phải mã chuyển tiền) nên vẫn qua. Lỗi/không đọc được → cho qua, máy chủ soát lớp 2.
   Dùng: await PDBillGuard.assertNotQr(file)  → ném lỗi có câu báo khách
         await PDBillGuard.isPayQr(file)      → true/false */
(function (global) {
  "use strict";
  if (global.PDBillGuard) return;

  var MESSAGE = "Đây là ảnh MÃ QR, chưa phải bill. Anh/chị mở app ngân hàng, chuyển khoản xong rồi chụp màn hình có chữ “Thành công” và gửi ảnh đó.";
  var loading = null;

  function load() {
    if (global.jsQR) return Promise.resolve(global.jsQR);
    if (!loading) {
      loading = new Promise(function (ok, fail) {
        var s = document.createElement("script");
        s.src = "/jsqr.min.js?v=1.4.0";
        s.onload = function () { global.jsQR ? ok(global.jsQR) : fail(new Error("jsQR")); };
        s.onerror = function () { loading = null; fail(new Error("jsQR")); };
        document.head.appendChild(s);
      });
    }
    return loading;
  }

  /* VietQR: bắt đầu 000201, có mã tổ chức NAPAS A000000727 */
  function isPayPayload(text) {
    var t = String(text || "").trim();
    return /^000201/.test(t) && /A000000727/i.test(t);
  }

  function openImage(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); fail(new Error("image")); };
      img.src = url;
    });
  }

  async function detect(file) {
    var parts = await Promise.all([load(), openImage(file)]);
    var jsQR = parts[0], img = parts[1];
    var w = img.naturalWidth, h = img.naturalHeight, sizes = [1000, 1600, 700];
    for (var i = 0; i < sizes.length; i++) {
      var k = Math.min(sizes[i] / w, sizes[i] * 2 / h);
      var c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      var g = c.getContext("2d", { willReadFrequently: true });
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      var r = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      if (r && r.data) return isPayPayload(r.data);
      await new Promise(function (next) { setTimeout(next, 0); });
    }
    return false;
  }

  /* Không để khách chờ mãi khi mạng yếu */
  async function isPayQr(file) {
    try {
      return await Promise.race([
        detect(file),
        new Promise(function (ok) { setTimeout(function () { ok(false); }, 8000); })
      ]);
    } catch (e) {
      console.warn("BILL GUARD:", e && e.message);
      return false;
    }
  }

  async function assertNotQr(file) {
    if (await isPayQr(file)) throw new Error(MESSAGE);
  }

  global.PDBillGuard = { isPayQr: isPayQr, assertNotQr: assertNotQr, isPayPayload: isPayPayload, MESSAGE: MESSAGE };
})(window);
