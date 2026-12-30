// pd-preorder.js — ĐẶT TRƯỚC (pre-order) dùng chung cho Shop:
//   • shop.html         → banner nổi bật đầu trang
//   • shop-product.html → thẻ "Đặt trước" dưới giá bán
//   • shop-checkout.html→ chọn cọc 70% / thanh toán 100%, QR tính theo mức cọc
// Thêm/bớt sản phẩm đặt trước: sửa mảng PD_PREORDERS bên dưới (1 chỗ duy nhất).

(function (global) {
  "use strict";

  var PD_PREORDERS = [
    {
      product_id: 39,
      slug: "vot-ess-on-mvp-pro",
      title: "VỢT ESS/ON MVP PRO",
      tagline: "MẶT VỢT SIÊU NHÁM THẾ HỆ MỚI",
      price: 2499000,
      list_price: 3199000,
      /* 12/12 anh Nam: MỞ ĐẶT TRƯỚC LƯỢT 2 (lô 1 hãng giao thiếu) — giá 2.499.000đ,
         giao khoảng 30 ngày. end_at null: chỉ đóng đặt trước khi anh Nam báo có hàng.
         20/12 anh Nam: giá 2.499.000đ chỉ đến HẾT 21/12 (price_end_at, có đồng hồ) → sau đó
         after_price 2.750.000đ, quà GIỮ NGUYÊN, vẫn đặt trước vì hàng chưa về. DB tự đổi giá cùng
         mốc bằng cron pd-mvppro-luot2-gia-chuan. Tạm ngừng: paused:true.
         Đổi gì → đổi ?v= ở shop, shop-product, shop-checkout, shop-admin. */
      /* 22/12 anh Nam: ĐỢT 3 — order 2.499.000đ (không hạn), mua sẵn 2.750.000đ; chưa có ngày giao, chờ anh báo.
         28/12 anh Nam: đợt 3 ghi giao khoảng 30 ngày như lượt 2, không ghi ngày cụ thể. */
      eta_text: "Đặt trước đợt 3 — giao trong khoảng 30 ngày, có thể sớm hơn",
      eta_short: "Giao trong khoảng 30 ngày",
      end_at: null,
      paused: false,
      deposit_percents: [70, 100],
      /* 12/12 anh Nam: Hybrid lô 1 dư → bán HÀNG CÓ SẴN SP 46 giá 2.750.000đ (giới hạn số cây ở DB
         shop_product_stock_caps). 2 trang SP hiện ô "2 lựa chọn" để khách tự chọn có sẵn / đặt trước. */
      /* 15/12 anh Nam: DỪNG BÁN hàng có sẵn → null = ẩn ô "2 lựa chọn" (SP 46 archived, cap 0). Mở lại:
         { product_id: 46, shapes: "Hybrid", price: 2750000, eta_short: "Giao ngay" }
         22/12 anh Nam: MỞ LẠI — Hybrid có sẵn (8 cây, DB tự khoá khi hết), Elongate vẫn đặt trước ở SP 39.
         23/12 anh Nam: SP 39 nhận đặt trước CẢ 2 dáng giá 2.499.000đ; mua sẵn Hybrid 2.750.000đ. */
      in_stock: { product_id: 46, shapes: "Hybrid", price: 2750000, eta_short: "Giao ngay",
        /* Hàng có sẵn vẫn tặng áo + khăn, khác quà đặt trước đợt 3 */
        gifts: ["01 áo chính hãng ESS/ON", "01 khăn ESS/ON", "01 quấn cán", "01 dán viền"] },
      pre_shapes: "Elongate hoặc Hybrid",
      gifts: [
        /* 29/12 anh Nam: đợt 3 tặng tất, KHÔNG tặng áo (đơn đã đặt có size áo vẫn được áo — DB tự ghi). */
        "01 đôi tất ESS/ON",
        "01 quấn cán",
        "01 dán viền"
      ],
      short_title: "Vợt ESS/ON MVP Pro",
      thumb_image: "/img/shop/mvp-pro-thumb.webp?v=1",
      banner_image: "/img/shop/mvp-pro-banner.webp?v=3",
      banner_image_wide: "/img/shop/mvp-pro-banner-wide.webp?v=3",
      card_image: "/img/shop/mvp-pro-card.webp?v=1"
    }
  ];

  /* Hết chương trình đặt trước → giá sau chương trình */
  PD_PREORDERS.forEach(function (p) {
    var priceEnd = p.price_end_at || p.end_at;
    if (p.after_price && (p.paused || (priceEnd && Date.now() >= new Date(priceEnd).getTime()))) {
      p.price = p.after_price;
    }
  });

  /* Tên quà gọn cho thẻ ưu đãi: "01 áo chính hãng ESS/ON" → "áo" */
  function giftShort(gifts) {
    return (gifts || []).map(function (g) {
      return String(g).replace(/^\s*0?\d+\s*/, "").replace(/\s*(chính hãng\s*)?ESS\/ON\s*/gi, " ").trim();
    }).join(", ");
  }
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function money(n) {
    return Number(n || 0).toLocaleString("vi-VN") + "đ";
  }

  /* Qua end_at → hết đặt trước: sản phẩm bán như hàng có sẵn (anh Nam 06/12:
     từ 11/12 có hàng, không ghi "đặt trước" nữa) — không cọc, không thẻ đặt trước. */
  function isActive(p) {
    if (p.paused) return false;
    return !p.end_at || Date.now() < new Date(p.end_at).getTime();
  }

  function findPreorder(key) {
    if (key == null) return null;
    var idNum = Number(key);
    var slug = String(key);
    for (var i = 0; i < PD_PREORDERS.length; i++) {
      var p = PD_PREORDERS[i];
      if (!isActive(p)) continue;
      if ((!isNaN(idNum) && p.product_id === idNum) || p.slug === slug) return p;
    }
    return null;
  }

  /* SP hàng có sẵn đi kèm 1 chương trình đặt trước (vd MVP Pro Hybrid có sẵn SP 46) */
  function findInStock(key) {
    var idNum = Number(key);
    if (isNaN(idNum)) return null;
    for (var i = 0; i < PD_PREORDERS.length; i++) {
      var p = PD_PREORDERS[i];
      if (p.in_stock && p.in_stock.product_id === idNum) return p;
    }
    return null;
  }

  /* 27/12 anh Nam: bóng tập + combo túi chỉ hiện 1 thẻ. 28/12: thẻ ngoài là BÓNG TẬP (SP 49), combo túi chọn ở trong. Vẫn 2 mã SP vì ship tính khác nhau:
     combo miễn ship, mua riêng bóng báo cước sau. Trang SP có ô để khách chọn kèm túi / chỉ bóng. */
  var PD_BUNDLES = [
    {
      main_id: 49, other_id: 50, title: "CHỌN CÁCH MUA",
      tiles: [
        { id: 49, tag: "CHỈ BÓNG", price: "12.000đ/quả", subs: ["Mua từ 50 quả", "PickDee báo phí ship"] },
        { id: 50, tag: "KÈM TÚI X-ACE", price: "865.000đ", subs: ["50 quả + 1 túi", "Miễn ship toàn quốc"] }
      ]
    }
  ];
  function findBundle(id) {
    return PD_BUNDLES.filter(function (b) { return b.main_id === Number(id) || b.other_id === Number(id); })[0] || null;
  }
  function bundleBox(b, id) {
    return '<div class="pd-ch"><div class="pd-ch-title">' + escapeHtml(b.title) + '</div><div class="pd-ch-grid">' +
      b.tiles.map(function (t) {
        var on = t.id === Number(id);
        return '<' + (on ? 'div' : 'a href="./shop-product?id=' + t.id + '"') + ' class="pd-ch-tile' + (on ? ' is-on' : '') + '">' +
          '<span class="pd-ch-tag pd-ch-' + (t.id === b.main_id ? 'pre' : 'now') + '">' + escapeHtml(t.tag) + '</span>' +
          '<span class="pd-ch-price">' + escapeHtml(t.price) + '</span>' +
          t.subs.map(function (x) { return '<span class="pd-ch-sub">' + escapeHtml(x) + '</span>'; }).join('') +
          '<span class="pd-ch-cta">' + (on ? '✓ Đang xem' : 'Chọn cách này →') + '</span>' +
        '</' + (on ? 'div' : 'a') + '>';
      }).join('') + '</div></div>';
  }

  /* 26/12 anh Nam: danh sách SP chỉ hiện 1 thẻ cho cặp có sẵn + đặt trước (2 mã SP, kho, giá giữ riêng).
     Thẻ dẫn vào trang đặt trước, ở đó có ô "2 lựa chọn". Tắt 1 trong 2 bên → tự về thẻ thường. */
  function mergeId(id) {
    var b = findBundle(id);
    if (b) return b.main_id;
    var p = findInStock(id);
    return p && isActive(p) ? p.product_id : id;
  }
  function mergeList(products) {
    var list = products || [];
    function has(id) { return list.some(function (x) { return Number(x.id) === Number(id); }); }
    return list.filter(function (x) {
      var main = mergeId(x.id);
      return Number(main) === Number(x.id) || !has(main);
    }).map(function (x) {
      var b = findBundle(x.id);
      if (b && b.main_id === Number(x.id) && has(b.other_id)) return Object.assign({}, x, { pd_bundle: b });
      var p = findPreorder(x.id);
      if (!p || !p.in_stock || !has(p.in_stock.product_id)) return x;
      return Object.assign({}, x, { name: p.title, pd_pair: p });
    });
  }

  /* Ô "2 lựa chọn": CÓ SẴN giao ngay ↔ ĐẶT TRƯỚC — ô đang xem viền vàng, ô kia là link */
  function choiceBox(p, current) {
    var n = p.in_stock;
    if (!n) return "";
    function tile(kind, href, tag, shapes, price, eta) {
      var on = kind === current;
      return '<' + (on ? 'div' : 'a href="' + href + '"') + ' class="pd-ch-tile' + (on ? ' is-on' : '') + '">' +
        '<span class="pd-ch-tag pd-ch-' + kind + '">' + tag + '</span>' +
        '<span class="pd-ch-price">' + money(price) + '</span>' +
        '<span class="pd-ch-sub">' + escapeHtml(shapes) + '</span>' +
        '<span class="pd-ch-sub">' + escapeHtml(eta) + '</span>' +
        '<span class="pd-ch-cta">' + (on ? '✓ Đang xem' : 'Xem lựa chọn này →') + '</span>' +
      '</' + (on ? 'div' : 'a') + '>';
    }
    return '<div class="pd-ch"><div class="pd-ch-title">MVP PRO CÓ 2 LỰA CHỌN</div><div class="pd-ch-grid">' +
      tile("now", "./shop-product?id=" + n.product_id, "CÓ SẴN", "Dáng " + n.shapes, n.price, n.eta_short) +
      (isActive(p) ? tile("pre", "./shop-product?id=" + p.product_id, "ĐẶT TRƯỚC", "Dáng " + (p.pre_shapes || ""), p.price, p.eta_short) : "") +
      '</div></div>';
  }

  /* Dòng giỏ hàng nào là hàng đặt trước (khớp theo product_id) */
  function preorderItems(cart) {
    return (Array.isArray(cart) ? cart : []).filter(function (item) {
      return !!findPreorder(item && item.product_id);
    });
  }

  function cartHasPreorder(cart) {
    return preorderItems(cart).length > 0;
  }

  /* Mức cọc tính trên TỔNG TIỀN KHÁCH TRẢ của đơn (đơn vợt được miễn ship),
     làm tròn lên 1.000đ cho dễ chuyển khoản. */
  function depositAmount(total, percent) {
    var pct = Number(percent || 100);
    var amount = Number(total || 0) * pct / 100;
    if (pct >= 100) return Math.round(Number(total || 0));
    return Math.ceil(amount / 1000) * 1000;
  }

  /* 15/12 anh Nam: khách chọn cọc 70% / trả 100% NGAY ở trang sản phẩm, giữ sang giỏ + thanh toán */
  var DEPOSIT_KEY = "pickdee_preorder_deposit";
  var depositChoice = null;
  function depositPercent() {
    var v = depositChoice;
    if (v === null) { try { v = global.localStorage.getItem(DEPOSIT_KEY); } catch (e) {} }
    return Number(v) === 100 ? 100 : 70;
  }
  function setDepositPercent(v) {
    depositChoice = Number(v) === 100 ? 100 : 70;
    try { global.localStorage.setItem(DEPOSIT_KEY, String(depositChoice)); } catch (e) {}
    document.dispatchEvent(new CustomEvent("pd-deposit-change"));
  }

  /* Thanh đáy: hiện ĐÚNG số tiền chuyển hôm nay theo mức đã chọn + phần còn lại */
  function paintPayBar(labelEl, priceEl, total) {
    if (!priceEl) return;
    var pct = depositPercent();
    var pay = depositAmount(total, pct);
    var rest = Math.max(0, Number(total || 0) - pay);
    if (labelEl) labelEl.textContent = rest > 0 ? "CỌC " + pct + "% HÔM NAY" : "THANH TOÁN 100%";
    priceEl.textContent = money(pay);
    var note = priceEl.parentNode.querySelector(".pd-pay-rest");
    if (!note) {
      note = document.createElement("div");
      note.className = "pd-pay-rest";
      note.style.cssText = "margin-top:2px;color:rgba(255,255,255,.7);font-size:11px;font-weight:600;line-height:1.35";
      priceEl.insertAdjacentElement("afterend", note);
    }
    note.textContent = rest > 0 ? "Còn " + money(rest) + " khi hàng về" : "Trả đủ một lần";
  }

  var styleInjected = false;

  function injectStyle() {
    if (styleInjected) return;
    styleInjected = true;
    var css =
      ".pd-pre-tag{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:900;letter-spacing:.06em;color:#0b0b0b;background:#ffc934;padding:4px 10px;border-radius:999px;animation:pdPrePulse 1.8s ease-in-out infinite}" +
      "@keyframes pdPrePulse{0%,100%{box-shadow:0 0 0 0 rgba(255,201,52,.5)}50%{box-shadow:0 0 0 6px rgba(255,201,52,0)}}" +
      /* Thẻ trên trang sản phẩm */
      ".pd-pre-card{margin:14px 0 4px;border-radius:16px;background:linear-gradient(135deg,#141414,#0b0b0b);border:1px solid rgba(255,201,52,.4);padding:14px 15px;color:#fff}" +
      ".pd-pre-card h3{margin:8px 0 4px;font-size:16px;font-weight:900;color:#ffc934}" +
      ".pd-pre-card ul{margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.7;color:rgba(255,255,255,.9)}" +
      ".pd-pre-card .pd-pre-row{font-size:13px;line-height:1.7;color:rgba(255,255,255,.9)}" +
      ".pd-pre-card .pd-pre-row b{color:#fff}" +
      ".pd-pre-card .pd-pre-eta{display:inline-flex;align-items:center;gap:6px;margin-top:10px;font-size:12.5px;font-weight:800;color:#0b0b0b;background:#ffc934;padding:6px 11px;border-radius:999px}" +
      /* Ô 2 lựa chọn có sẵn / đặt trước */
      ".pd-ch{margin:14px 0 4px}" +
      ".pd-ch-title{font-size:12px;font-weight:900;letter-spacing:.06em;color:#ffc934;margin-bottom:8px}" +
      ".pd-ch-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}" +
      ".pd-ch-tile{display:flex;flex-direction:column;gap:3px;padding:11px 11px 10px;border-radius:14px;border:1.5px solid rgba(255,255,255,.16);background:#121212;color:#fff;text-decoration:none;transition:border-color .2s ease-out,transform .2s ease-out}" +
      ".pd-ch-tile:active{transform:scale(.98)}" +
      ".pd-ch-tile.is-on{border-color:#ffc934;box-shadow:0 0 0 3px rgba(255,201,52,.16)}" +
      ".pd-ch-tag{align-self:flex-start;font-size:10.5px;font-weight:900;letter-spacing:.06em;padding:3px 8px;border-radius:999px}" +
      ".pd-ch-now{background:#fff;color:#0b0b0b}.pd-ch-pre{background:#ffc934;color:#0b0b0b}" +
      ".pd-ch-price{font-size:17px;font-weight:900;margin-top:3px}" +
      ".pd-ch-sub{font-size:12px;line-height:1.4;color:rgba(255,255,255,.75)}" +
      ".pd-ch-cta{margin-top:4px;font-size:11.5px;font-weight:800;color:#ffc934}" +
      ".pd-ch-out{opacity:.55}" +
      /* Chọn mức cọc ở checkout */
      ".pd-pre-deposit{margin:10px 0 12px;border-radius:14px;border:1px solid rgba(255,201,52,.45);background:rgba(255,201,52,.06);padding:12px 13px}" +
      ".pd-pre-deposit-title{font-size:12.5px;font-weight:900;letter-spacing:.03em;color:#ffc934;margin-bottom:8px}" +
      ".pd-pre-deposit-opts{display:flex;flex-direction:column;gap:8px}" +
      ".pd-pre-deposit-opt{display:flex;align-items:flex-start;gap:9px;padding:10px 11px;border-radius:12px;border:1.5px solid #e6e6e6;background:#fff;cursor:pointer;transition:border-color .2s ease-out,box-shadow .2s ease-out}" +
      ".pd-pre-deposit-opt.is-on{border-color:#ffc934;box-shadow:0 0 0 3px rgba(255,201,52,.18)}" +
      ".pd-pre-deposit-opt input{margin-top:2px;accent-color:#ffc934}" +
      ".pd-pre-deposit-opt .pd-pre-opt-main{font-size:13.5px;font-weight:800;color:#0b0b0b}" +
      ".pd-pre-deposit-opt .pd-pre-opt-sub{display:block;margin-top:2px;font-size:12px;font-weight:600;color:#6b6b6b;line-height:1.5}" +
      ".pd-promo-after{align-self:flex-start;font-size:11px;font-weight:800;color:#ffc934;line-height:1.3}" +
      /* Đồng hồ đếm ngược đè lên ảnh MVP Pro */
      ".pd-cd{position:absolute;left:0;right:0;bottom:0;z-index:3;pointer-events:none;padding:22px 6px 7px;text-align:center;color:#fff;background:linear-gradient(to top,rgba(0,0,0,.92) 0%,rgba(0,0,0,.78) 62%,rgba(0,0,0,0) 100%);font-family:inherit}" +
      ".pd-cd-lb{display:block;white-space:nowrap;font-size:9px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:#ffc934;margin-bottom:2px}" +
      ".pd-cd-row{display:flex;justify-content:center;align-items:flex-start;gap:2px}" +
      ".pd-cd-u{display:flex;flex-direction:column;align-items:center;min-width:0}" +
      ".pd-cd-n{font-size:22px;font-weight:900;line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:#fff}" +
      ".pd-cd-t{font-size:8px;font-weight:700;letter-spacing:.06em;color:rgba(255,255,255,.7);margin-top:2px;text-transform:uppercase}" +
      ".pd-cd-s{font-size:18px;font-weight:900;line-height:1.05;color:#ffc934}" +
      /* Trang SP: viên nhỏ ở góc trên phải ảnh (anh Nam 07/12: đồng hồ to giữa ảnh thô) */
      ".pd-cd--lg{left:auto;bottom:auto;top:12px;right:12px;padding:6px 11px 6px 9px;border-radius:999px;background:rgba(10,10,10,.62);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(255,201,52,.35);display:flex;align-items:center;gap:7px;text-align:left;box-shadow:0 4px 14px rgba(0,0,0,.35)}" +
      ".pd-cd--lg .pd-cd-dot{width:6px;height:6px;border-radius:50%;background:#ffc934;flex:none;animation:pdCdDot 1.6s ease-in-out infinite}" +
      "@keyframes pdCdDot{0%,100%{opacity:1}50%{opacity:.35}}" +
      ".pd-cd--lg .pd-cd-lb{margin:0;font-size:9.5px;letter-spacing:.08em;color:rgba(255,201,52,.95)}" +
      ".pd-cd--lg .pd-cd-time{font-size:13px;font-weight:800;letter-spacing:.01em;font-variant-numeric:tabular-nums;color:#fff;white-space:nowrap}" +
      ".pd-cd--lg .pd-cd-time i{font-style:normal;font-weight:600;font-size:11px;color:rgba(255,255,255,.7);margin:0 4px 0 2px}" +
      /* Trang SP: viên nằm ngang hàng "QUAY LẠI SHOP", ngoài ảnh (anh Nam 07/12) */
      ".pd-cd-slot{display:flex;justify-content:flex-end;min-width:0}" +
      ".pd-cd-slot>.pd-cd--lg{position:static;box-shadow:none;background:rgba(255,201,52,.06);-webkit-backdrop-filter:none;backdrop-filter:none}" +
      "@media (max-width:400px){.pd-cd-slot>.pd-cd--lg{gap:5px;padding:5px 9px 5px 8px}.pd-cd-slot>.pd-cd--lg .pd-cd-lb{font-size:8.5px;letter-spacing:.05em}.pd-cd-slot>.pd-cd--lg .pd-cd-time{font-size:12px}.pd-cd-slot>.pd-cd--lg .pd-cd-time i{font-size:10px;margin:0 3px 0 1px}}" +
      "@media (prefers-reduced-motion:reduce){.pd-cd--lg .pd-cd-dot{animation:none}}" +
      "@media (min-width:701px){.pd-promo .pd-cd-n{font-size:28px}.pd-promo .pd-cd-s{font-size:22px}.pd-promo .pd-cd-lb{font-size:10.5px}}" +
      ".pd-pre-deposit-note{margin-top:9px;font-size:12px;font-weight:600;color:rgba(255,255,255,.72);line-height:1.55}";

    var tag = document.createElement("style");
    tag.id = "pdPreorderStyle";
    tag.textContent = css;
    document.head.appendChild(tag);
  }

  /* ---------- Banner đầu trang Shop ---------- */
  function renderBanner(slot, key) {
    if (!slot) return;
    var p = key ? findPreorder(key) : PD_PREORDERS[0];
    if (!p) return;
    injectStyle();
    var live = isActive(p);

    var save = Number(p.list_price || 0) - Number(p.price || 0);

    /* Thẻ gọn: CSS .pd-promo nằm ở shop.html (khối KHUYẾN MÃI ĐẦU TRANG) */
    slot.innerHTML =
      '<a class="pd-promo pd-promo--gold" href="./shop-product?id=' + encodeURIComponent(p.product_id) + '" aria-label="' + escapeHtml(p.title + " " + money(p.price)) + '">' +
        '<span class="pd-promo-glow" aria-hidden="true"></span>' +
        '<span class="pd-promo-body">' +
          '<span class="pd-promo-tag"><i></i>' + (live ? "Mở đặt trước" : "Vợt mới") + "</span>" +
          '<span class="pd-promo-title">' + escapeHtml(p.short_title || p.title) + "</span>" +
          '<span class="pd-promo-price">' +
            '<span class="pd-promo-now">' + money(p.price) + "</span>" +
            (save > 0
              ? '<span class="pd-promo-sub"><span class="pd-promo-old">' + money(p.list_price) + "</span>" +
                '<span class="pd-promo-save">-' + money(save) + "</span></span>"
              : "") +
          "</span>" +
          '<span class="pd-promo-meta">Tặng ' + escapeHtml(giftShort(p.gifts)) + " · " + (live ? escapeHtml(p.eta_short) : "Freeship") + "</span>" +
          (live && p.after_price > p.price
            ? '<span class="pd-promo-after">Từ ' + escapeHtml(p.after_from) + ': ' + money(p.after_price) + "</span>"
            : "") +
          '<span class="pd-promo-cta">' + (live ? "Đặt trước" : "Mua ngay") + ' <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
        "</span>" +
        '<span class="pd-promo-img"><img src="' + escapeHtml(p.card_image || p.banner_image || p.thumb_image) + '" width="600" height="820" alt="' + escapeHtml(p.title) + '" loading="eager" decoding="async"></span>' +
      "</a>";
    mountCountdown(slot.querySelector(".pd-promo-img"), p.product_id, "sm");
    /* Còn hàng có sẵn → thẻ đầu trang dẫn sang SP có sẵn; hết hàng thì giữ thẻ đặt trước */
    var n = live && p.in_stock;
    if (n && global.sb) {
      global.sb.from("shop_product_variants").select("is_sold_out").eq("product_id", n.product_id).eq("is_active", true)
        .then(function (r) {
          if (!r || r.error || !(r.data || []).some(function (v) { return !v.is_sold_out; })) return;
          var card = slot.querySelector(".pd-promo");
          if (!card) return;
          card.href = "./shop-product?id=" + n.product_id;
          card.querySelector(".pd-promo-tag").lastChild.nodeValue = n.shapes + " có sẵn";
          card.querySelector(".pd-promo-now").textContent = money(n.price);
          var sv = card.querySelector(".pd-promo-save");
          if (sv) sv.textContent = "-" + money(p.list_price - n.price);
          card.setAttribute("aria-label", p.title + " " + n.shapes + " " + money(n.price));
          card.querySelector(".pd-promo-meta").textContent = "Tặng " + giftShort(n.gifts || p.gifts) + " · " + n.eta_short + " · Đặt trước " + money(p.price);
          card.querySelector(".pd-promo-cta").firstChild.nodeValue = "Mua ngay ";
        }, function () {});
    }
  }

  /* 12/12: SP có sẵn bán hết số cây giới hạn (DB shop_product_stock_caps tự bật is_sold_out)
     → ô "CÓ SẴN" đổi thành "TẠM HẾT", không còn ghi "Giao ngay" / không dẫn khách sang SP đã hết. */
  function markInStockSoldOut(slot, p, current) {
    var n = p && p.in_stock;
    if (!n || !global.sb || !slot) return;
    global.sb.from("shop_product_variants").select("is_sold_out")
      .eq("product_id", n.product_id).eq("is_active", true)
      .then(function (r) {
        var rows = (r && r.data) || [];
        if (r.error || !rows.length || rows.some(function (v) { return !v.is_sold_out; })) return;
        var tile = slot.querySelector(".pd-ch-tile .pd-ch-now");
        tile = tile && tile.parentNode;
        if (!tile) return;
        var link = isActive(p) && current === "now";
        var dead = document.createElement(link ? "a" : "div");
        if (link) dead.href = "./shop-product?id=" + p.product_id;
        dead.className = "pd-ch-tile pd-ch-out";
        dead.innerHTML = '<span class="pd-ch-tag pd-ch-now">TẠM HẾT</span>' +
          '<span class="pd-ch-price">' + money(n.price) + '</span>' +
          '<span class="pd-ch-sub">Dáng ' + escapeHtml(n.shapes) + '</span>' +
          '<span class="pd-ch-sub">Đã bán hết hàng có sẵn</span>' +
          '<span class="pd-ch-cta">' + (!isActive(p) ? "Liên hệ 0926 629 966" : link ? "Chọn đặt trước →" : "Chọn đặt trước bên cạnh") + '</span>';
        tile.parentNode.replaceChild(dead, tile);
      }, function () {});
  }

  /* ---------- Thẻ trên trang sản phẩm ---------- */
  function renderProductCard(slot, key) {
    if (!slot) return;
    var bundle = findBundle(key);
    if (bundle) { injectStyle(); slot.innerHTML = bundleBox(bundle, key); return; }
    var p = findPreorder(key);
    if (!p) {
      var parent = findInStock(key);
      if (parent) { injectStyle(); slot.innerHTML = choiceBox(parent, "now"); markInStockSoldOut(slot, parent, "now"); return; }
      slot.innerHTML = "";
      return;
    }
    injectStyle();

    var deposit = depositAmount(p.price, 70);
    var rest = Number(p.price) - deposit;

    slot.innerHTML = choiceBox(p, "pre") +
      '<div class="pd-pre-card">' +
        '<span class="pd-pre-tag">⚡ HÀNG ĐẶT TRƯỚC</span>' +
        "<h3>Tặng kèm " + p.gifts.length + " món khi đặt trước</h3>" +
        "<ul>" +
          p.gifts.map(function (g) { return "<li>" + escapeHtml(g) + "</li>"; }).join("") +
        "</ul>" +
        '<div class="pd-pre-deposit" role="radiogroup" aria-label="Chọn mức thanh toán">' +
          '<div class="pd-pre-deposit-title">💳 CHỌN MỨC THANH TOÁN</div>' +
          '<div class="pd-pre-deposit-opts">' +
            depositOption(70, "Cọc 70% — " + money(deposit), "Còn lại " + money(rest) + " thanh toán khi PickDee báo hàng về, trước lúc giao.") +
            depositOption(100, "Thanh toán 100% — " + money(p.price), "Trả đủ một lần, nhận hàng là xong.") +
          "</div>" +
        "</div>" +
        (p.after_price > p.price
          ? '<div class="pd-pre-row">⏰ Giá này chỉ đến <b>hết ngày ' + escapeHtml(p.price_last_day) + '</b>. Từ ' + escapeHtml(p.after_from) + ' giá <b>' + money(p.after_price) + "</b>, quà tặng giữ nguyên — đặt ngay tiết kiệm <b>" + money(p.after_price - p.price) + "</b>.</div>"
          : "") +
        '<div class="pd-pre-row">🛡️ Bảo hành 3 tháng lỗi nhà sản xuất • đồng kiểm khi nhận hàng</div>' +
        '<span class="pd-pre-eta">📦 ' + escapeHtml(p.eta_text) + "</span>" +
      "</div>";
    slot.querySelectorAll('input[name="pdProductDeposit"]').forEach(function (input) {
      input.addEventListener("change", function () {
        setDepositPercent(input.value);
        slot.querySelectorAll(".pd-pre-deposit-opt").forEach(function (l) {
          l.classList.toggle("is-on", !!l.querySelector("input:checked"));
        });
      });
    });
    markInStockSoldOut(slot, p, "pre");
  }

  function depositOption(percent, main, sub) {
    var on = depositPercent() === percent;
    return '<label class="pd-pre-deposit-opt' + (on ? " is-on" : "") + '">' +
      '<input type="radio" name="pdProductDeposit" value="' + percent + '"' + (on ? " checked" : "") + ">" +
      '<span><span class="pd-pre-opt-main">' + main + '</span><span class="pd-pre-opt-sub">' + sub + "</span></span></label>";
  }

  /* ---------- Đồng hồ đếm ngược đè lên ảnh ---------- */
  var cdTimers = [];
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function mountCountdown(host, key, size) {
    if (!host) return;
    var p = key ? findPreorder(key) : PD_PREORDERS[0];
    var endAt = p && (p.price_end_at || p.end_at);
    if (!endAt) return;
    var end = new Date(endAt).getTime();
    if (!(end > Date.now())) return;
    injectStyle();
    var old = host.querySelector(":scope > .pd-cd");
    if (old) old.remove();
    var box = document.createElement("span");
    box.className = "pd-cd" + (size === "lg" ? " pd-cd--lg" : "");
    box.setAttribute("role", "timer");
    var units = [["d", "Ngày"], ["h", "Giờ"], ["m", "Phút"], ["s", "Giây"]];
    box.innerHTML = size === "lg"
      ? '<span class="pd-cd-dot" aria-hidden="true"></span>' +
        '<span class="pd-cd-lb">Giá đặt trước còn</span>' +
        '<span class="pd-cd-time"><span data-u="d">00</span><i>ngày</i>' +
        '<span data-u="h">00</span>:<span data-u="m">00</span>:<span data-u="s">00</span></span>'
      : '<span class="pd-cd-row">' +
        units.map(function (u, i) {
          return (i ? '<span class="pd-cd-s" aria-hidden="true">:</span>' : "") +
            '<span class="pd-cd-u"><span class="pd-cd-n" data-u="' + u[0] + '">00</span><span class="pd-cd-t">' + u[1] + "</span></span>";
        }).join("") +
        "</span>";
    host.appendChild(box);
    var els = {};
    units.forEach(function (u) { els[u[0]] = box.querySelector('[data-u="' + u[0] + '"]'); });
    var timer;
    function tick() {
      if (!box.isConnected) { clearInterval(timer); return; }
      var left = Math.floor((end - Date.now()) / 1000);
      if (left <= 0) {
        clearInterval(timer); box.remove();
        /* Khách mở trang qua mốc → tải lại để thấy giá mới (chờ vài giây cho DB đổi giá xong) */
        setTimeout(function () { global.location.reload(); }, 8000 + Math.random() * 7000);
        return;
      }
      els.d.textContent = pad2(Math.floor(left / 86400));
      els.h.textContent = pad2(Math.floor(left % 86400 / 3600));
      els.m.textContent = pad2(Math.floor(left % 3600 / 60));
      els.s.textContent = pad2(left % 60);
      box.setAttribute("aria-label", "Còn " + els.d.textContent + " ngày " + els.h.textContent + " giờ " + els.m.textContent + " phút là hết giá đặt trước");
    }
    tick();
    timer = setInterval(tick, 1000);
    cdTimers.push(timer);
  }

  /* Đọc ghi chú "[ĐẶT TRƯỚC] ..." của đơn để Admin hiện ĐÚNG số tiền khách
     đã cọc và số còn phải thu. Không phải đơn đặt trước → null. */
  function parseOrderNote(note) {
    var s = String(note == null ? "" : note);
    if (s.indexOf("[ĐẶT TRƯỚC]") < 0) return null;
    function num(x) {
      return Number(String(x).replace(/[^0-9]/g, "")) || 0;
    }
    var full = s.match(/Khách thanh toán\s*100\s*%\s*:\s*([0-9.,]+)\s*đ/);
    if (full) {
      return { percent: 100, paid: num(full[1]), rest: 0 };
    }
    var m = s.match(
      /Khách cọc\s*([0-9]+)\s*%\s*:\s*([0-9.,]+)\s*đ[^0-9]*còn lại\s*([0-9.,]+)\s*đ/
    );
    if (!m) return null;
    return { percent: Number(m[1]) || 0, paid: num(m[2]), rest: num(m[3]) };
  }

  /* Giỏ / thanh toán mở sẵn qua mốc đổi giá → tải lại để QR ra đúng số tiền mới.
     Khách đã đính bill (đã chuyển khoản) thì KHÔNG tải lại, tránh mất bill. */
  if (/\/shop-(cart|checkout)(\.html)?$/.test(global.location.pathname)) {
    PD_PREORDERS.forEach(function (p) {
      var left = p.price_end_at ? new Date(p.price_end_at).getTime() - Date.now() : 0;
      if (!(left > 0) || left > 2000000000) return;
      setTimeout(function () {
        var bill = document.getElementById("paddleBillInput");
        if (bill && bill.files && bill.files.length) return;
        var cart = [];
        try { cart = JSON.parse(global.localStorage.getItem("pickdee_shop_cart") || "[]"); } catch (e) {}
        if (cartHasPreorder(cart)) global.location.reload();
      }, left + 8000);
    });
  }

  global.pdPreorder = {
    list: PD_PREORDERS,
    find: findPreorder,
    findInStock: findInStock,
    mergeId: mergeId,
    mergeList: mergeList,
    items: preorderItems,
    cartHas: cartHasPreorder,
    deposit: depositAmount,
    depositPercent: depositPercent,
    setDepositPercent: setDepositPercent,
    paintPayBar: paintPayBar,
    parseOrderNote: parseOrderNote,
    money: money,
    injectStyle: injectStyle,
    renderBanner: renderBanner,
    renderProductCard: renderProductCard,
    mountCountdown: mountCountdown
  };
})(window);
