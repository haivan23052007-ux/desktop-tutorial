(function () {
  "use strict";
  var M = window.MoHinh;
  var $ = function (id) { return document.getElementById(id); };
  var KHOA_NHAP = "smartsave-nhap-v2";
  var KHOA_MT = "smartsave-muc-tieu-v2";
  var KHOA_TAB = "smartsave-tab";
  var XANH = "#059669", CAM = "#f59e0b";

  // ---------------- Tiện ích ----------------
  function tien(v) { return isFinite(v) ? Math.round(v).toLocaleString("vi-VN") + " đ" : "–"; }
  function trieu(v) {
    var x = v / 1e6;
    return x.toLocaleString("vi-VN", { maximumFractionDigits: Math.abs(x) < 10 ? 1 : 0 }) + " tr";
  }
  function thoiGian(m) {
    if (!isFinite(m)) return "không đạt";
    if (m === 0) return "đã đủ";
    if (m < 12) return m + " tháng";
    var y = Math.floor(m / 12), r = m % 12;
    return y + " năm" + (r ? " " + r + " tháng" : "");
  }
  function thangLich(m, tu) {
    var d = tu ? new Date(tu) : new Date();
    d.setMonth(d.getMonth() + m);
    return "tháng " + (d.getMonth() + 1) + "/" + d.getFullYear();
  }
  function soTien(id) { var s = $(id).value.replace(/[^\d]/g, ""); return s ? Number(s) : 0; }
  function soThuc(id) { var v = parseFloat(String($(id).value).replace(",", ".")); return isFinite(v) && v > 0 ? v : 0; }
  function soNguyen(id, md) { var v = parseInt($(id).value, 10); return isFinite(v) && v > 0 ? v : md; }
  // Định dạng ô tiền (1.000.000) mà giữ đúng vị trí con trỏ theo số chữ số đứng trước nó
  function dinhDang(el) {
    var cu = el.value, viTri = el.selectionStart == null ? cu.length : el.selectionStart;
    // Đang gõ: giữ nguyên các số 0 ở đầu (xóa chữ số đầu của 8.000.000 thì còn 000.000, gõ tiếp 1 thành 1.000.000)
    var dangGo = document.activeElement === el;
    var soTruoc = cu.slice(0, viTri).replace(/[^\d]/g, "").length;
    var so = cu.replace(/[^\d]/g, "").slice(0, 12);
    if (!dangGo) { so = so.replace(/^0+(?=\d)/, ""); soTruoc = so.length; }
    var moi = so.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    if (moi === cu) return;
    el.value = moi;
    if (document.activeElement !== el) return;
    var pos = 0, dem = 0;
    while (pos < moi.length && dem < Math.min(soTruoc, so.length)) { if (/\d/.test(moi[pos])) dem++; pos++; }
    try { el.setSelectionRange(pos, pos); } catch (e) {}
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function icons() { if (window.lucide) window.lucide.createIcons(); }
  function docLuu(k, md) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? md : v; } catch (e) { return md; } }
  function ghiLuu(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* trình duyệt chặn lưu */ } }

  // ---------------- Tab ----------------
  var LOP_BAT = "bg-emerald-600 text-white shadow-md shadow-emerald-600/20";
  var LOP_TAT = "text-slate-600 hover:text-emerald-700 hover:bg-white/70";
  function switchTab(id) {
    document.querySelectorAll(".tab-panel").forEach(function (p) { p.classList.toggle("active", p.id === "tab-" + id); });
    document.querySelectorAll(".nav-btn").forEach(function (b) {
      var on = b.dataset.tab === id;
      LOP_BAT.split(" ").forEach(function (c) { b.classList.toggle(c, on); });
      LOP_TAT.split(" ").forEach(function (c) { b.classList.toggle(c, !on); });
    });
    document.querySelectorAll(".nav-mb").forEach(function (b) {
      var on = b.dataset.tab === id;
      b.classList.toggle("text-emerald-700", on);
      b.classList.toggle("text-slate-400", !on);
    });
    ghiLuu(KHOA_TAB, id);
    var giam = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: giam ? "auto" : "smooth" });
    if (id === "plan" || id === "scenario") tinh();
    if (id === "goals") veMucTieu();
  }
  window.switchTab = switchTab;
  document.querySelectorAll(".nav-btn, .nav-mb").forEach(function (b) {
    b.addEventListener("click", function () { switchTab(b.dataset.tab); });
  });

  // ---------------- Thông báo ----------------
  function toast(msg, hanhDong) {
    var box = $("toast-container");
    var el = document.createElement("div");
    el.className = "toast pointer-events-auto px-4 py-3 rounded-2xl shadow-xl border bg-emerald-800 text-white border-emerald-700 text-sm font-medium flex items-center gap-3 max-w-sm";
    el.innerHTML = "<span>" + esc(msg) + "</span>";
    if (hanhDong) {
      var b = document.createElement("button");
      b.className = "ml-auto px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold text-xs";
      b.textContent = hanhDong.nhan;
      b.onclick = function () { hanhDong.lam(); el.remove(); };
      el.appendChild(b);
    }
    box.appendChild(el);
    setTimeout(function () {
      el.style.transition = "opacity .3s, transform .3s";
      el.style.opacity = "0"; el.style.transform = "translateY(10px)";
      setTimeout(function () { el.remove(); }, 300);
    }, hanhDong ? 5000 : 3000);
  }

  // ---------------- Đọc dữ liệu ----------------
  function docDuLieu() {
    return {
      ten: $("ten").value.trim() || "Mục tiêu",
      G: soTien("G"), n: Math.min(soNguyen("n", 1), 600), PV: soTien("PV"), S: soTien("S"),
      thuNhap: soTien("thuNhap"), laiNam: soThuc("laiNam"), lamPhatNam: soThuc("lamPhatNam"),
      tangDan: { buoc: soTien("tdBuoc"), moiSoThang: soNguyen("tdMoi", 3), toiDa: soTien("tdToiDa") },
      giamThuNhap: { phanTram: Math.min(soThuc("giamPT"), 100), tuThang: soNguyen("giamTu", 1) },
      dotXuat: { soTien: soTien("dxTien"), thang: soNguyen("dxThang", 1) }
    };
  }
  var iconHienTai = "💻";

  // ---------------- Tính ----------------
  function tinh() {
    var d = docDuLieu();
    luuNhap();
    var r = M.laiThang(d.laiNam);
    var coBan = { G: d.G, n: d.n, PV: d.PV, S: d.S, laiNam: d.laiNam, lamPhatNam: d.lamPhatNam, thuNhap: d.thuNhap, tangDan: d.tangDan, soThangToiDa: 600 };
    var kq = M.moPhong(coBan);
    var coTH = d.giamThuNhap.phanTram > 0 || d.dotXuat.soTien > 0;
    var th = coTH ? M.moPhong(Object.assign({}, coBan, { giamThuNhap: d.giamThuNhap, dotXuat: d.dotXuat })) : null;
    var can = M.canDeDanh(d.G, d.PV, d.n, r);

    $("S-nhan").textContent = tien(d.S);
    hienKetQua(d, kq, can);
    hienSoSanh(d, can, r);
    hienBangThang(d, kq);
    veBieuDo("bieuDo", d, [{ kq: kq, mau: XANH }]);
    hienTinhHuong(d, kq, th);
    veBieuDo("bieuDoTH", d, th ? [{ kq: kq, mau: XANH }, { kq: th, mau: CAM, net: "6 5" }] : [{ kq: kq, mau: XANH }]);
  }

  function datTrangThai(el, loai, html) {
    var lop = { tot: "bg-emerald-100 text-emerald-800", xau: "bg-rose-100 text-rose-800", trung: "bg-white text-slate-600" }[loai];
    el.className = "mt-4 rounded-xl px-3.5 py-3 text-sm font-medium " + lop;
    el.innerHTML = html;
  }

  function hienKetQua(d, kq, can) {
    var tt = $("trangThai"), gy = $("goiY");
    gy.innerHTML = ""; $("kqThuc").textContent = "";
    if (d.G <= 0) {
      ["kqCan", "kqThang", "kqDenHan", "kqLai"].forEach(function (id) { $(id).textContent = "–"; });
      datTrangThai(tt, "trung", "Nhập số tiền cần có để bắt đầu.");
      return;
    }
    var tongLai = 0;
    kq.dong.slice(0, d.n).forEach(function (r) { tongLai += r.lai; });
    $("kqCan").textContent = tien(can);
    $("kqThang").textContent = thoiGian(kq.thangDat) + (isFinite(kq.thangDat) && kq.thangDat > 0 ? " · " + thangLich(kq.thangDat) : "");
    $("kqDenHan").textContent = tien(kq.soDuDenHan);
    $("kqLai").textContent = tongLai > 0.5 ? "+" + tien(tongLai) : "0 đ";

    if (d.PV >= d.G) { datTrangThai(tt, "tot", "Số tiền bạn đang có đã đủ cho mục tiêu này."); return; }
    if (kq.thangDat <= d.n) {
      var som = d.n - kq.thangDat;
      datTrangThai(tt, "tot", "✓ Kịp hạn" + (som > 0 ? ", sớm " + som + " tháng so với dự định." : ", đúng hạn."));
    } else {
      datTrangThai(tt, "xau", "Chưa kịp hạn: đến tháng thứ " + d.n + " còn thiếu <strong>" + tien(d.G - kq.soDuDenHan) + "</strong>.");
      var li = ["Để dành <strong>" + tien(can) + "</strong> mỗi tháng" + (d.S > 0 && can > d.S ? " (thêm " + tien(can - d.S) + ")" : "") + " thì kịp hạn."];
      if (isFinite(kq.thangDat)) li.push("Giữ mức hiện tại và lùi hạn đến <strong>" + thoiGian(kq.thangDat) + "</strong>.");
      if (kq.soDuDenHan > 0) li.push("Giữ hạn và hạ mục tiêu xuống khoảng <strong>" + tien(kq.soDuDenHan) + "</strong>.");
      gy.innerHTML = li.map(function (x) {
        return '<li class="flex gap-2"><span class="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span><span>' + x + "</span></li>";
      }).join("");
    }
    if (d.lamPhatNam > 0) {
      $("kqThuc").textContent = "Với lạm phát " + d.lamPhatNam.toLocaleString("vi-VN") + "%/năm, " + tien(kq.soDuDenHan) +
        " lúc đến hạn tương đương khoảng " + tien(kq.soDuThucDenHan) + " theo giá hôm nay.";
    }
  }

  function hienSoSanh(d, can, r) {
    var box = $("so-sanh");
    if (d.G <= 0) { box.innerHTML = ""; return; }
    var muc = [
      { ten: "Mức của bạn", S: d.S, noi: true },
      { ten: "Để kịp hạn", S: can },
      { ten: "Thêm 200 nghìn", S: d.S + 200000 },
      { ten: "Thêm 500 nghìn", S: d.S + 500000 }
    ];
    var da = {};
    box.innerHTML = muc.filter(function (m) { var k = Math.round(m.S); if (!(m.S > 0) || da[k]) return false; da[k] = 1; return true; })
      .map(function (m) {
        var t = M.soThangDat(d.G, d.PV, m.S, r);
        var kip = t <= d.n;
        return '<div class="rounded-xl p-3.5 border ' + (m.noi ? "border-emerald-300 bg-emerald-50/60" : "border-slate-200 bg-white") + '">' +
          '<p class="text-xs font-semibold text-slate-500">' + m.ten + "</p>" +
          '<p class="money font-extrabold text-slate-900 mt-0.5">' + tien(m.S) + "</p>" +
          '<p class="text-sm mt-1 ' + (kip ? "text-emerald-700" : "text-rose-600") + ' font-semibold">' + thoiGian(t) + "</p>" +
          '<p class="money text-xs text-slate-500 mt-0.5">Đến hạn: ' + tien(M.giaTriTuongLai(d.PV, m.S, d.n, r)) + "</p></div>";
      }).join("");
  }

  function hienBangThang(d, kq) {
    var den = Math.max(d.n, isFinite(kq.thangDat) ? Math.min(kq.thangDat, 120) : d.n);
    var h = "";
    for (var i = 0; i < den && i < kq.dong.length; i++) {
      var r = kq.dong[i];
      h += '<tr class="border-b border-slate-50 ' + (r.thang === d.n ? "bg-emerald-50 font-semibold text-emerald-800" : "") + '">' +
        '<td class="py-2">' + r.thang + '</td><td class="text-right ' + (r.gui < 0 ? "text-rose-600" : "") + '">' + tien(r.gui) + "</td>" +
        '<td class="text-right">' + tien(r.lai) + '</td><td class="text-right">' + (r.chiDotXuat ? tien(r.chiDotXuat) : "") + "</td>" +
        '<td class="text-right ' + (r.soDu < 0 ? "text-rose-600" : "") + '">' + tien(r.soDu) + "</td></tr>";
    }
    $("bangThang").innerHTML = h;
  }

  function hienTinhHuong(d, kq, th) {
    var el = $("ttTinhHuong");
    $("thThuong").textContent = d.G > 0 ? thoiGian(kq.thangDat) : "–";
    if (!th || d.G <= 0) {
      $("thCo").textContent = "–";
      el.innerHTML = "Nhập thu nhập giảm hoặc khoản chi đột xuất ở bên trái để xem kết quả.";
      return;
    }
    $("thCo").textContent = thoiGian(th.thangDat);
    var cau = [];
    if (th.thangDat <= d.n) {
      cau.push("Vẫn <strong>kịp hạn</strong>, đạt sau " + thoiGian(th.thangDat) + (th.thangDat > kq.thangDat ? " (chậm " + (th.thangDat - kq.thangDat) + " tháng)." : "."));
    } else {
      cau.push("<strong>Không kịp hạn</strong>: đến tháng thứ " + d.n + " có khoảng " + tien(th.soDuDenHan) + ", thiếu " + tien(d.G - th.soDuDenHan) + "." +
        (isFinite(th.thangDat) ? " Cần " + thoiGian(th.thangDat) + " mới đạt." : " Với mức này sẽ không đạt mục tiêu."));
    }
    if (d.giamThuNhap.phanTram > 0 && d.thuNhap <= 0) cau.push("Hãy nhập thu nhập mỗi tháng để tính trường hợp thu nhập giảm.");
    if (th.coThangGuiAm) cau.push("Có tháng phần thu nhập bị giảm lớn hơn số tiền bạn để dành, nên phải rút vào tiền đã tích lũy.");
    if (th.coThangAm) cau.push("Có tháng số dư bị âm: tiền tích lũy không đủ bù khoản thiếu.");
    cau.push('<span class="block mt-2 text-slate-500">Gợi ý: giữ riêng một khoản dự phòng để những tháng như vậy không ảnh hưởng mục tiêu.</span>');
    el.innerHTML = cau.join(" ");
  }

  // ---------------- Biểu đồ SVG ----------------
  function buocDep(x) {
    if (!(x > 0)) return 1e6;
    var mu = Math.pow(10, Math.floor(Math.log10(x))), a = x / mu;
    return (a <= 1 ? 1 : a <= 2 ? 2 : a <= 2.5 ? 2.5 : a <= 5 ? 5 : 10) * mu;
  }
  function veBieuDo(boxId, d, ds) {
    var box = $(boxId);
    if (!box || box.offsetParent === null) return;   // tab đang ẩn: vẽ khi mở
    if (d.G <= 0) { box.innerHTML = ""; return; }
    var T = d.n;
    ds.forEach(function (x) { if (isFinite(x.kq.thangDat)) T = Math.max(T, x.kq.thangDat); });
    T = Math.min(T, Math.max(d.n * 2, 24), 600);
    var W = Math.max(280, Math.round(box.clientWidth)), H = W < 480 ? 220 : 280;
    var ml = 46, mr = 10, mt = 14, mb = 30;
    ds.forEach(function (x) {
      x.diem = [[0, d.PV]];
      for (var i = 0; i < T && i < x.kq.dong.length; i++) x.diem.push([x.kq.dong[i].thang, x.kq.dong[i].soDu]);
    });
    var yMax = d.G, yMin = 0;
    ds.forEach(function (x) { x.diem.forEach(function (p) { yMax = Math.max(yMax, p[1]); yMin = Math.min(yMin, p[1]); }); });
    var b = buocDep((yMax - yMin) / 4);
    yMax = Math.ceil(yMax / b) * b; yMin = Math.floor(yMin / b) * b;
    var X = function (t) { return ml + (t / T) * (W - ml - mr); };
    var Y = function (v) { return mt + (1 - (v - yMin) / (yMax - yMin)) * (H - mt - mb); };
    var gid = "g" + boxId;
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="w-full h-auto block" role="img" aria-label="Biểu đồ số tiền tích lũy">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + XANH + '" stop-opacity=".22"/><stop offset="1" stop-color="' + XANH + '" stop-opacity="0"/></linearGradient></defs>';
    for (var v = yMin; v <= yMax + 1; v += b) {
      s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e2e8f0"/>' +
        '<text x="' + (ml - 7) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="#94a3b8">' + trieu(v) + "</text>";
    }
    var bx = Math.max(1, Math.ceil(T / (W < 480 ? 5 : 8)));
    for (var t = 0; t <= T; t += bx) s += '<text x="' + X(t) + '" y="' + (H - mb + 17) + '" text-anchor="middle" font-size="11" fill="#94a3b8">T' + t + "</text>";
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(d.G) + '" y2="' + Y(d.G) + '" stroke="#94a3b8" stroke-dasharray="5 5"/>' +
      '<text x="' + (W - mr) + '" y="' + (Y(d.G) - 5) + '" text-anchor="end" font-size="11" font-weight="600" fill="#64748b">Mục tiêu ' + trieu(d.G) + "</text>" +
      '<line x1="' + X(d.n) + '" x2="' + X(d.n) + '" y1="' + mt + '" y2="' + (H - mb) + '" stroke="#cbd5e1" stroke-dasharray="2 4"/>';
    var duong = function (x) { return x.diem.map(function (p, i) { return (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1); }).join(" "); };
    var day = Y(Math.max(yMin, 0)).toFixed(1), c0 = ds[0].diem;
    s += '<path d="' + duong(ds[0]) + " L" + X(c0[c0.length - 1][0]).toFixed(1) + " " + day + " L" + X(0).toFixed(1) + " " + day + ' Z" fill="url(#' + gid + ')"/>';
    ds.forEach(function (x) {
      s += '<path d="' + duong(x) + '" fill="none" stroke="' + x.mau + '" stroke-width="2.75" stroke-linejoin="round" stroke-linecap="round"' + (x.net ? ' stroke-dasharray="' + x.net + '"' : "") + "/>";
    });
    s += '<line class="doc" y1="' + mt + '" y2="' + (H - mb) + '" stroke="#0f172a" stroke-width="1" visibility="hidden"/>' +
      '<circle class="cham" r="5" fill="#fff" stroke="' + XANH + '" stroke-width="2.5" visibility="hidden"/>' +
      '<rect class="vung" x="' + ml + '" y="0" width="' + (W - ml - mr) + '" height="' + H + '" fill="transparent" style="touch-action:pan-y"/></svg>' +
      '<div class="tip absolute -top-2 -translate-x-1/2 pointer-events-none bg-slate-900/90 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg whitespace-nowrap" hidden></div>';
    box.innerHTML = s;
    ganCham(box, { T: T, X: X, Y: Y, W: W, ml: ml, mr: mr, ds: ds });
  }
  function ganCham(box, b) {
    var svg = box.querySelector("svg"), vung = box.querySelector(".vung"), tip = box.querySelector(".tip"),
      doc = box.querySelector(".doc"), cham = box.querySelector(".cham"), keo = false;
    function hien(ev) {
      var rect = svg.getBoundingClientRect();
      var x = ((ev.clientX - rect.left) / rect.width) * b.W;
      var t = Math.max(0, Math.min(b.T, Math.round(((x - b.ml) / (b.W - b.ml - b.mr)) * b.T)));
      var p = b.ds[0].diem[t];
      tip.textContent = "Tháng " + t + " · " + b.ds.map(function (x) { return x.diem[t] ? tien(x.diem[t][1]) : ""; }).filter(Boolean).join(" / ");
      tip.hidden = false;
      var px = (b.X(t) / b.W) * rect.width, nua = tip.offsetWidth / 2 + 2;
      tip.style.left = Math.max(nua, Math.min(rect.width - nua, px)) + "px";
      doc.setAttribute("x1", b.X(t)); doc.setAttribute("x2", b.X(t)); doc.setAttribute("visibility", "visible");
      if (p) { cham.setAttribute("cx", b.X(t)); cham.setAttribute("cy", b.Y(p[1])); cham.setAttribute("visibility", "visible"); }
    }
    function an() { if (keo) return; tip.hidden = true; doc.setAttribute("visibility", "hidden"); cham.setAttribute("visibility", "hidden"); }
    vung.addEventListener("pointerdown", function (e) { keo = true; try { vung.setPointerCapture(e.pointerId); } catch (x) {} hien(e); });
    vung.addEventListener("pointermove", function (e) { if (keo || e.pointerType === "mouse") hien(e); });
    vung.addEventListener("pointerup", function () { keo = false; });
    vung.addEventListener("pointercancel", function () { keo = false; an(); });
    vung.addEventListener("pointerleave", an);
  }

  // ---------------- Thẻ ví dụ ở Tổng quan (tính thật) ----------------
  function veThe() {
    if (!$("demo-thang")) return;
    var kq = M.moPhong({ G: 8e6, PV: 0, S: 750000, n: 8, laiNam: 0, soThangToiDa: 24 });
    var m = kq.thangDat;
    $("demo-thang").textContent = m;
    $("demo-cuoi").textContent = "T" + m;
    var h = "";
    for (var t = 1; t <= m; t++) {
      var pt = Math.min(100, (kq.dong[t - 1].soDu / 8e6) * 100);
      var cuoi = t === m;
      h += '<div class="w-full rounded-t-md ' + (cuoi ? "bg-amber-300 shadow-lg shadow-amber-400/30" : "bg-white/50") + '" style="height:' + pt.toFixed(0) + '%"></div>';
    }
    $("demo-cot").innerHTML = h;
  }

  // ---------------- Mục tiêu của tôi ----------------
  function dsMucTieu() { return docLuu(KHOA_MT, []); }
  function luuMucTieu(ds) { ghiLuu(KHOA_MT, ds); capNhatBadge(ds); }
  function capNhatBadge(ds) { document.querySelectorAll(".goal-badge").forEach(function (b) { b.textContent = (ds || dsMucTieu()).length; }); }
  function soThangQua(tu) {
    var a = new Date(tu), b = new Date();
    return Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth());
  }

  function lichSuHtml(g) {
    var ls = (g.lichSu || []).slice(-4).reverse();
    if (!ls.length) return "";
    return '<div class="rounded-xl bg-slate-50 px-3 py-2"><p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Lần ghi gần đây</p>' +
      ls.map(function (x) {
        var d = new Date(x.ngay);
        return '<div class="flex justify-between text-xs py-0.5"><span class="text-slate-500">' + d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear() +
          '</span><span class="money font-semibold ' + (x.soTien < 0 ? "text-rose-600" : "text-emerald-700") + '">' + (x.soTien < 0 ? "− " + tien(-x.soTien) : "+ " + tien(x.soTien)) + "</span></div>";
      }).join("") + "</div>";
  }

  function veMucTieu() {
    var ds = dsMucTieu(), grid = $("goals-grid");
    capNhatBadge(ds);
    if (!ds.length) {
      grid.innerHTML = '<div class="md:col-span-2 lg:col-span-3 text-center py-14 px-4 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40">' +
        '<div class="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3"><i data-lucide="target" class="w-7 h-7"></i></div>' +
        '<p class="font-bold text-slate-800">Chưa có mục tiêu nào</p><p class="text-sm text-slate-500 mt-1">Lập kế hoạch rồi bấm "Lưu vào Mục tiêu của tôi" để theo dõi tiến độ.</p>' +
        '<button onclick="switchTab(\'plan\')" class="mt-4 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm active:scale-[0.98] transition">Lập kế hoạch</button></div>';
      icons(); return;
    }
    grid.innerHTML = ds.map(function (g) {
      var daGui = (g.lichSu || []).reduce(function (a, x) { return a + x.soTien; }, 0);
      var co = g.PV + daGui;
      var pt = Math.max(0, Math.min(100, Math.round((co / g.G) * 100)));
      var xong = co >= g.G;
      var qua = soThangQua(g.taoLuc);
      var nenCo = Math.min(g.G, g.PV + g.S * qua);
      var nhanh = co >= nenCo;
      return '<div class="rounded-2xl border ' + (xong ? "border-emerald-300 bg-emerald-50/40" : "border-slate-200/90 bg-white") + ' p-5 shadow-sm flex flex-col justify-between">' +
        '<div><div class="flex items-start justify-between gap-2"><div class="flex items-center gap-3">' +
        '<div class="w-11 h-11 rounded-2xl bg-emerald-100/80 flex items-center justify-center text-2xl">' + esc(g.icon) + "</div>" +
        '<div><h3 class="font-bold text-slate-900 leading-snug">' + esc(g.ten) + '</h3><span class="text-xs font-medium text-emerald-600">' + tien(g.S) + "/tháng · hạn " + thangLich(g.n, g.taoLuc) + "</span></div></div>" +
        '<span class="px-2.5 py-1 rounded-full text-xs font-extrabold ' + (xong ? "bg-emerald-600 text-white" : "bg-emerald-100 text-emerald-800") + '">' + pt + "%</span></div>" +
        '<div class="mt-5"><div class="flex justify-between text-xs font-medium text-slate-500 mb-1.5"><span>Đã có: <strong class="text-slate-800 money">' + tien(co) + '</strong></span><span class="money">/ ' + tien(g.G) + "</span></div>" +
        '<div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500" style="width:' + pt + '%"></div></div>' +
        '<p class="text-xs mt-2 ' + (xong ? "text-emerald-700" : nhanh ? "text-emerald-700" : "text-amber-700") + '">' +
        (xong ? "🎉 Đã đạt mục tiêu!" : qua === 0 ? "Tháng đầu tiên của kế hoạch. Còn thiếu " + tien(g.G - co) + "." :
          (nhanh ? "Đang đúng hoặc vượt kế hoạch" : "Chậm hơn kế hoạch " + tien(nenCo - co)) + " (sau " + qua + " tháng, theo kế hoạch nên có " + tien(nenCo) + ")") + "</p></div></div>" +
        '<div class="mt-5 pt-4 border-t border-slate-100 space-y-2.5">' +
        '<button data-nap="' + g.id + '" class="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm active:scale-[0.98] transition">+ Nạp ' + tien(g.S) + " (mức hằng tháng)</button>" +
        '<form data-form="' + g.id + '" class="flex items-stretch gap-2">' +
        '<div class="relative flex-1 min-w-0"><input name="soTien" class="tien money w-full pl-3 pr-7 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none text-sm font-bold" inputmode="numeric" placeholder="Số tiền khác" aria-label="Số tiền muốn nạp hoặc rút"><span class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">đ</span></div>' +
        '<button type="submit" data-loai="nap" class="px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-sm active:scale-[0.98] transition">Nạp</button>' +
        '<button type="submit" data-loai="rut" class="px-3 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 active:scale-[0.98] transition">Rút</button></form>' +
        lichSuHtml(g) +
        '<div class="flex justify-end"><button data-xoa="' + g.id + '" class="flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i>Xóa mục tiêu</button></div></div></div>';
    }).join("");
    icons();
  }

  function napVao(id, soTienNap) {
    var ds = dsMucTieu(), g = ds.find(function (x) { return x.id === id; });
    if (!g || !soTienNap) return;
    g.lichSu = g.lichSu || [];
    g.lichSu.push({ ngay: new Date().toISOString(), soTien: soTienNap });
    luuMucTieu(ds); veMucTieu();
    toast((soTienNap > 0 ? "Đã nạp " + tien(soTienNap) + " vào" : "Đã rút " + tien(-soTienNap) + " khỏi") + " \"" + g.ten + "\"", { nhan: "Hoàn tác", lam: function () {
      var d2 = dsMucTieu(), g2 = d2.find(function (x) { return x.id === id; });
      if (g2 && g2.lichSu) { g2.lichSu.pop(); luuMucTieu(d2); veMucTieu(); }
    } });
  }

  $("goals-grid").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.nap) { var g = dsMucTieu().find(function (x) { return String(x.id) === b.dataset.nap; }); if (g) napVao(g.id, g.S); }
    if (b.dataset.xoa) {
      var ds = dsMucTieu(), idx = ds.findIndex(function (x) { return String(x.id) === b.dataset.xoa; });
      if (idx < 0) return;
      var bo = ds.splice(idx, 1)[0];
      luuMucTieu(ds); veMucTieu();
      toast("Đã xóa \"" + bo.ten + "\"", { nhan: "Hoàn tác", lam: function () { var d2 = dsMucTieu(); d2.splice(idx, 0, bo); luuMucTieu(d2); veMucTieu(); } });
    }
  });

  // Nạp / rút số tiền tự nhập trong thẻ mục tiêu
  $("goals-grid").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, id = Number(f.dataset.form);
    var nut = e.submitter || f.querySelector('[data-loai="nap"]');
    var o = f.querySelector('input[name="soTien"]');
    var v = Number(o.value.replace(/[^\d]/g, ""));
    if (!(v > 0)) { o.focus(); toast("Hãy nhập số tiền trước."); return; }
    if (nut.dataset.loai === "rut") {
      var g = dsMucTieu().find(function (x) { return x.id === id; });
      var co = g ? g.PV + (g.lichSu || []).reduce(function (a, x) { return a + x.soTien; }, 0) : 0;
      if (v > co) { toast("Không thể rút nhiều hơn số đang có (" + tien(co) + ")."); return; }
      v = -v;
    }
    napVao(id, v);
  });

  $("nut-luu").addEventListener("click", function () {
    var d = docDuLieu();
    if (d.G <= 0) { toast("Hãy nhập số tiền cần có trước."); return; }
    var ds = dsMucTieu();
    ds.unshift({ id: Date.now(), icon: iconHienTai, ten: d.ten, G: d.G, n: d.n, PV: d.PV, S: d.S, laiNam: d.laiNam, taoLuc: new Date().toISOString(), lichSu: [] });
    luuMucTieu(ds);
    toast("Đã lưu \"" + d.ten + "\" vào Mục tiêu của tôi", { nhan: "Xem", lam: function () { switchTab("goals"); } });
  });

  // ---------------- Nhập liệu ----------------
  var CAC_O = ["ten", "G", "n", "PV", "S", "thuNhap", "laiNam", "lamPhatNam", "tdBuoc", "tdMoi", "tdToiDa", "giamPT", "giamTu", "dxTien", "dxThang"];
  function luuNhap() { var o = { icon: iconHienTai }; CAC_O.forEach(function (id) { o[id] = $(id).value; }); ghiLuu(KHOA_NHAP, o); }
  function napNhap() { var o = docLuu(KHOA_NHAP, null); if (!o) return; CAC_O.forEach(function (id) { if (o[id] != null) $(id).value = o[id]; }); if (o.icon) iconHienTai = o.icon; }

  // Phản hồi tức thì: gộp theo khung hình
  var cho = false;
  function tinhSau() { if (cho) return; cho = true; requestAnimationFrame(function () { cho = false; tinh(); }); }

  // Ô tiền: dùng chung cho mọi ô có lớp "tien", kể cả ô trong thẻ mục tiêu vẽ sau
  document.addEventListener("keydown", function (e) {
    var el = e.target;
    if (!el.classList || !el.classList.contains("tien") || el.selectionStart !== el.selectionEnd) return;
    var i = el.selectionStart;
    // Bấm xóa ngay sau/trước dấu chấm: xóa luôn chữ số bên cạnh thay vì không làm gì
    if (e.key === "Backspace" && i > 0 && el.value[i - 1] === ".") el.setSelectionRange(i - 1, i - 1);
    if (e.key === "Delete" && el.value[i] === ".") el.setSelectionRange(i + 1, i + 1);
  });
  document.addEventListener("input", function (e) {
    var el = e.target;
    if (!el.classList) return;
    // Bàn phím tiếng Việt (Telex/VNI) đang ghép chữ thì chưa định dạng, tránh lặp số
    if (el.classList.contains("tien") && !e.isComposing) dinhDang(el);
    if (el.closest && el.closest("#goals-grid")) return;
    if (el.id === "S") $("keoS").value = Math.min(5000000, soTien("S"));
    if (el.id === "G" || el.id === "n") danhDauMau(null);
    if (el.id === "keoS") { $("S").value = Number($("keoS").value).toLocaleString("vi-VN"); }
    tinhSau();
  });
  document.addEventListener("compositionend", function (e) {
    if (e.target.classList && e.target.classList.contains("tien")) { dinhDang(e.target); tinhSau(); }
  });
  // Rời ô: làm gọn số (000.500 thành 500)
  document.addEventListener("focusout", function (e) {
    var el = e.target;
    if (el.classList && el.classList.contains("tien")) setTimeout(function () { dinhDang(el); }, 0);
  });
  // Ô đang là 0 thì chạm vào sẽ chọn sẵn để gõ đè
  document.addEventListener("focusin", function (e) {
    var el = e.target;
    if (el.tagName === "INPUT" && (el.value === "0" || el.value === "")) { try { el.select(); } catch (x) {} }
  });

  function danhDauMau(nut) {
    document.querySelectorAll("#mau-muc-tieu .mau").forEach(function (b) {
      var on = b === nut;
      b.classList.toggle("border-emerald-500", on); b.classList.toggle("bg-emerald-50", on); b.classList.toggle("text-emerald-800", on);
      b.classList.toggle("border-slate-200", !on); b.classList.toggle("bg-white", !on);
    });
  }
  $("mau-muc-tieu").addEventListener("click", function (e) {
    var b = e.target.closest(".mau"); if (!b) return;
    $("G").value = Number(b.dataset.tien).toLocaleString("vi-VN");
    $("n").value = b.dataset.thang;
    $("ten").value = b.dataset.ten;
    iconHienTai = b.dataset.icon;
    danhDauMau(b); tinh();
  });

  $("mauBatLoi").addEventListener("click", function () {
    if (soTien("thuNhap") <= 0) $("thuNhap").value = "4.000.000";
    $("giamPT").value = 20; $("giamTu").value = 3; $("dxTien").value = "1.000.000"; $("dxThang").value = 4;
    tinh();
  });
  $("boTinhHuong").addEventListener("click", function () { $("giamPT").value = 0; $("dxTien").value = "0"; tinh(); });

  var rongCu = 0;
  window.addEventListener("resize", function () { var w = window.innerWidth; if (Math.abs(w - rongCu) > 20) { rongCu = w; tinhSau(); } });

  // ---------------- Khởi động ----------------
  napNhap();
  $("keoS").value = Math.min(5000000, soTien("S"));
  document.querySelectorAll("#mau-muc-tieu .mau").forEach(function (b) {
    if (b.dataset.ten === $("ten").value && Number(b.dataset.tien) === soTien("G")) danhDauMau(b);
  });
  icons();
  veThe();
  capNhatBadge();
  switchTab(docLuu(KHOA_TAB, "overview"));
  rongCu = window.innerWidth;
})();
