# Công cụ mô phỏng kế hoạch tiết kiệm cho sinh viên

Trang web tĩnh (HTML, CSS, JavaScript thuần), không cần máy chủ, không thư viện ngoài, không gửi dữ liệu đi đâu.
Số liệu người dùng nhập chỉ được lưu trong trình duyệt của chính họ (localStorage).

## Các tệp
| Tệp | Nội dung |
|---|---|
| `index.html`, `style.css`, `app.js` | Giao diện, ưu tiên điện thoại |
| `mo_hinh.js` | Mô hình tính toán (Mục 3.6 báo cáo), dùng chung cho giao diện và kiểm thử |
| `kiem_thu.html` | Kiểm thử T1–T6, ca biên và lưới 375 tổ hợp số tháng (Mục 3.7, 4.5) |

## Chạy thử trên máy
Cách khuyên dùng (tự mở trình duyệt, không bị hiện bản cũ do trình duyệt lưu tạm):

```
python D:\doansl\cong_cu\chay.py
```

Cửa sổ dòng lệnh sẽ in địa chỉ (thường là http://localhost:8765; nếu cổng bận thì 8766, 8767...).
Trang kiểm thử: thêm `/kiem_thu.html` vào sau địa chỉ đó. Bấm Ctrl + C để dừng.

Nếu trình duyệt vẫn hiện giao diện cũ: bấm Ctrl + F5 để tải lại hoàn toàn.

## Đưa lên mạng để dùng trên điện thoại
Vì là trang tĩnh, có thể đưa cả thư mục lên GitHub Pages, Netlify hoặc Vercel (gói miễn phí) mà không cần sửa gì.

## Tính năng và yêu cầu trong báo cáo (Bảng 3.3)
| Tính năng | Câu khảo sát |
|---|---|
| Tính số tiền cần để dành mỗi tháng; cảnh báo khi không kịp hạn, kèm 3 cách điều chỉnh | D1, B5 (không biết cần bao nhiêu, không biết có khả thi) |
| Ước tính thời gian đạt mục tiêu, kèm tháng/năm dự kiến | D2 |
| So sánh 4 mức để dành | D3 |
| Tình huống thu nhập giảm | D4 |
| Tình huống chi đột xuất | D5 |
| Biểu đồ số dư theo tháng (chạm để xem từng tháng) | D6 |
| 5 ô nhập chính, mục tiêu mẫu theo khảo sát | D8, C5 |
| Giao diện điện thoại | D9 |
| Lãi suất, lạm phát (giá trị thực), giải thích lãi kép | C12 |
| Tăng dần số tiền để dành (Save More Tomorrow) | Mục 2.1.3 |

## Quy ước tính
Lãi tính theo tháng (lãi năm ÷ 12), gửi vào cuối tháng.
Số dư tháng t = số dư tháng trước × (1 + r) + tiền gửi − chi đột xuất.
Khi thu nhập giảm, giả định chi tiêu giữ nguyên, nên phần giảm được trừ thẳng vào tiền gửi.
