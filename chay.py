"""Chạy trang SmartSave trên máy: python chay.py
- Phục vụ thư mục chứa file này (không phụ thuộc đang đứng ở thư mục nào)
- Báo trình duyệt KHÔNG lưu tạm, để luôn thấy bản code mới nhất
- Nếu cổng 8765 đang bận thì tự dùng cổng kế tiếp
- Tự mở trình duyệt
"""
import functools
import http.server
import os
import socketserver
import webbrowser

THU_MUC = os.path.dirname(os.path.abspath(__file__))


class KhongLuuTam(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, *args):
        pass


Handler = functools.partial(KhongLuuTam, directory=THU_MUC)

for cong in range(8765, 8785):
    try:
        may = socketserver.ThreadingTCPServer(("127.0.0.1", cong), Handler)
        break
    except OSError:
        continue
else:
    raise SystemExit("Không tìm được cổng trống từ 8765 đến 8784.")

url = "http://localhost:%d" % cong
print("SmartSave đang chạy tại", url)
print("Thư mục:", THU_MUC)
print("Bấm Ctrl + C để dừng.")
webbrowser.open(url)
try:
    may.serve_forever()
except KeyboardInterrupt:
    pass
