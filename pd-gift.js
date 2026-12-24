/* Quà tặng kèm theo số lượng (24/12/2026): đọc shop_gift_promos (chỉ chương trình đang bật).
   Đơn hàng do máy chủ tự ghi quà (shop_orders.gift_note); file này chỉ hiển thị ở giỏ + thanh toán. */
(function () {
  var rules = null;
  function load() {
    if (rules) return rules;
    rules = Promise.resolve(window.sb.from("shop_gift_promos").select("product_ids,min_quantity,gift_text").order("id"))
      .then(function (r) { if (r.error) throw r.error; return r.data || []; })
      .catch(function (e) { console.warn("GIFT PROMO:", e); rules = null; return []; });
    return rules;
  }
  function gifts(list, cart) {
    return list.map(function (p) {
      var ids = (p.product_ids || []).map(Number);
      var n = (cart || []).reduce(function (s, it) { return s + (ids.indexOf(Number(it.product_id)) >= 0 ? Number(it.quantity || 0) : 0); }, 0);
      var sets = Math.floor(n / p.min_quantity);  // mỗi min_quantity món 1 bộ, khớp shop_order_gift_sync()
      return sets < 1 ? "" : (sets > 1 ? sets + " bộ quà, mỗi bộ gồm " : "") + p.gift_text;
    }).filter(Boolean);
  }
  // Vẽ ngay sau phần tử `after`; gọi lại nhiều lần vẫn chỉ có 1 khung.
  var turn = 0;
  async function showAfter(after, cart) {
    var my = ++turn, list = gifts(await load(), cart);
    if (my !== turn || !after || !after.isConnected) return;
    var old = document.getElementById("pdGiftBox");
    if (old) old.remove();
    if (!list.length) return;
    var box = document.createElement("div");
    box.id = "pdGiftBox";
    box.setAttribute("role", "status");
    box.style.cssText = "display:flex;gap:11px;align-items:center;margin:10px 0;padding:12px 14px;border-radius:14px;border:1px solid rgba(255,201,52,.45);background:#17140a;color:#fff;font-size:13px;line-height:1.45";
    box.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffc934" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/></svg><span style="flex:1;min-width:0"><b style="display:block;color:#ffc934">Quà tặng kèm đơn</b><span></span></span><b style="flex:none">0đ</b>';
    box.querySelector("span > span").textContent = list.map(function (t) { return "Tặng " + t; }).join(" · ");
    after.insertAdjacentElement("afterend", box);
  }
  window.pdGift = { showAfter: showAfter };
})();
