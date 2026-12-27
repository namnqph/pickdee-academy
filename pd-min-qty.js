/* Số lượng mua tối thiểu theo từng loại hàng (shop_product_variants.min_order_qty, mặc định 1).
   Giỏ + thanh toán gọi pdApplyMinQty(cart) trước khi tính giá: nâng số lượng lên mức tối thiểu và lưu lại giỏ.
   Máy chủ (shop_create_guest_order) cũng chặn, đây chỉ để khách thấy đúng ngay từ đầu. */
(function () {
  const KEY = "pickdee_shop_cart";
  const norm = (q, min) => Math.max(min, Math.min(9999, Math.round(Number(q) || min)));

  window.pdMinQtyOf = item => Math.max(1, Number(item?.min_order_qty) || 1);
  /* Hàng bán từ nhiều quả: nút +/− nhảy 10 cho nhanh, khách vẫn gõ được số lẻ */
  window.pdQtyStep = min => (Number(min) >= 20 ? 10 : 1);

  window.pdApplyMinQty = async function (cart) {
    try {
      const ids = [...new Set((cart || []).map(i => Number(i.variant_id)).filter(Boolean))];
      if (!ids.length) return cart;
      const { data, error } = await window.sb
        .from("shop_product_variants").select("id,min_order_qty").in("id", ids);
      if (error || !data) return cart;
      const min = new Map(data.map(v => [Number(v.id), Math.max(1, Number(v.min_order_qty) || 1)]));
      const fix = item => {
        const m = min.get(Number(item.variant_id));
        if (!m || (m === 1 && !item.min_order_qty)) return false;
        const q = norm(item.quantity, m);
        const changed = item.min_order_qty !== m || Number(item.quantity) !== q;
        item.min_order_qty = m;
        item.quantity = q;
        return changed;
      };
      cart.forEach(fix);
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(saved) && saved.map(fix).some(Boolean)) {
        localStorage.setItem(KEY, JSON.stringify(saved));
      }
    } catch (_) { /* lỗi mạng: giữ giỏ như cũ, máy chủ vẫn chặn */ }
    return cart;
  };
})();
