/*
 * Mô hình tính toán của công cụ (Mục 3.6 báo cáo).
 * Quy ước: tính theo tháng, gửi cuối kỳ, lãi suất tháng r = lãi suất năm / 12.
 * Số dư kỳ t: B_t = B_(t-1) * (1 + r) + S_t - chi đột xuất_t
 * Không phụ thuộc giao diện; dùng chung cho index.html và kiem_thu.html.
 */
(function (g) {
  "use strict";

  function laiThang(laiNamPhanTram) {
    return (laiNamPhanTram || 0) / 100 / 12;
  }

  // Số tiền cần để dành mỗi tháng để đạt G sau n tháng (có vốn ban đầu PV).
  function canDeDanh(G, PV, n, r) {
    if (!(n > 0)) return NaN;
    var f = Math.pow(1 + r, n);
    var conThieu = G - PV * f;
    if (conThieu <= 0) return 0;
    if (r === 0) return conThieu / n;
    return (conThieu * r) / (f - 1);
  }

  // Giá trị tương lai sau n tháng khi gửi đều S mỗi tháng.
  function giaTriTuongLai(PV, S, n, r) {
    if (r === 0) return PV + S * n;
    var f = Math.pow(1 + r, n);
    return PV * f + (S * (f - 1)) / r;
  }

  // Số tháng ít nhất để đạt G khi gửi đều S (công thức đóng). Infinity nếu không đạt.
  function soThangDat(G, PV, S, r) {
    if (PV >= G) return 0;
    if (r === 0) {
      if (S <= 0) return Infinity;
      return Math.ceil((G - PV) / S - 1e-9);
    }
    var tu = G * r + S;
    var mau = PV * r + S;
    if (mau <= 0 || tu <= 0) return Infinity;
    return Math.ceil(Math.log(tu / mau) / Math.log(1 + r) - 1e-9);
  }

  // Số tiền gửi tháng t (có tăng dần và thu nhập giảm).
  function tienGuiThang(p, t) {
    var S = p.S;
    var td = p.tangDan;
    if (td && td.buoc > 0 && td.moiSoThang > 0) {
      S = p.S + td.buoc * Math.floor((t - 1) / td.moiSoThang);
      if (td.toiDa > 0) S = Math.min(S, Math.max(td.toiDa, p.S));
    }
    var gi = p.giamThuNhap;
    if (gi && gi.phanTram > 0 && t >= (gi.tuThang || 1)) {
      S -= ((p.thuNhap || 0) * gi.phanTram) / 100;
    }
    return S;
  }

  /*
   * Mô phỏng tất định theo tháng.
   * p = { G, PV, S, n, laiNam, lamPhatNam, thuNhap,
   *       giamThuNhap: {phanTram, tuThang}, dotXuat: {soTien, thang},
   *       tangDan: {buoc, moiSoThang, toiDa}, soThangToiDa }
   */
  function moPhong(p) {
    var r = laiThang(p.laiNam);
    var piThang = Math.pow(1 + (p.lamPhatNam || 0) / 100, 1 / 12) - 1;
    var T = Math.max(p.n || 0, p.soThangToiDa || 0);
    var B = p.PV || 0;
    var dong = [];
    var thangDat = (p.PV || 0) >= p.G ? 0 : null;
    var coThangAm = false;
    var coThangGuiAm = false;
    for (var t = 1; t <= T; t++) {
      var S = tienGuiThang(p, t);
      if (S < 0 && t <= (p.n || T)) coThangGuiAm = true;
      var chi = p.dotXuat && p.dotXuat.soTien > 0 && t === p.dotXuat.thang ? p.dotXuat.soTien : 0;
      var lai = B * r;
      B = B + lai + S - chi;
      if (B < 0 && t <= (p.n || T)) coThangAm = true;
      dong.push({
        thang: t,
        gui: S,
        lai: lai,
        chiDotXuat: chi,
        soDu: B,
        soDuThuc: B / Math.pow(1 + piThang, t)
      });
      if (thangDat === null && B >= p.G - 0.5) thangDat = t;
    }
    var han = p.n > 0 && dong[p.n - 1] ? dong[p.n - 1] : null;
    return {
      dong: dong,
      thangDat: thangDat === null ? Infinity : thangDat,
      soDuDenHan: han ? han.soDu : p.PV || 0,
      soDuThucDenHan: han ? han.soDuThuc : p.PV || 0,
      coThangAm: coThangAm,
      coThangGuiAm: coThangGuiAm
    };
  }

  g.MoHinh = {
    laiThang: laiThang,
    canDeDanh: canDeDanh,
    giaTriTuongLai: giaTriTuongLai,
    soThangDat: soThangDat,
    tienGuiThang: tienGuiThang,
    moPhong: moPhong
  };
})(typeof window !== "undefined" ? window : globalThis);
