# LiveTune · Hồ sơ Sprint 1

**Task #1145 · Lê Xuân Hoàng · 29/12/2026 · Chờ mentor duyệt thiết kế**

Trong 45 mục “Có trong mã”, **45 mục đạt**. VH10 xác nhận Nginx phục vụ giao diện, chuyển tiếp API, MP3 và Socket.IO. Hàng chờ SQLite giữ đúng lượt yêu cầu sau khi tạo lại container.

## Tài liệu gửi duyệt

| Nội dung | Tệp |
|---|---|
| Bảng kết quả có bộ lọc, thao tác và kỳ vọng gốc | [Excel](test-results.xlsx) · [Đọc nhanh](test-results.md) |
| Quyền sở hữu, khóa dữ liệu, xử lý đồng thời và phương án chuyển dữ liệu | [Thiết kế nhiều kênh](database-design.md) |
| Sơ đồ năm bảng | [PNG](erd.png) · [SVG](erd.svg) |
| Kiểm chứng thiết kế trên MySQL 8.0.43 | [DDL cho schema trống](schema.mysql.sql) · [Kết quả thử ràng buộc](evidence/schema.json) |
| Kiểm tra Docker | [VH10](evidence/VH10.txt) · [Bài kiểm tra Docker](check-vh10.mjs) |

**Xin ý kiến mentor** về mô hình một chủ sở hữu cho mỗi kênh, thư viện dùng chung và việc duy trì hàng chờ riêng theo kênh khi khởi động lại. Nhờ mentor xác nhận phương án gán dữ liệu phòng cũ cho một kênh do chủ dự án chỉ định trước khi triển khai.

## Cách kiểm tra

- Đối chiếu sheet **Chức năng** trong LiveTune.xlsx, cột D có giá trị “Có trong mã”. Giữ mã, nhóm, tên, thao tác và kết quả mong đợi từ file gốc. Không tính 12 mục kế hoạch và 3 mục dự kiến thử.
- Chạy bản sao [LiveTune tại d30e6f7](https://github.com/hoag-le/LiveTune/tree/d30e6f7ee795bde7e5048761f4a83b70c4fc7cd4) trên Windows, Node 26.14.0, SQLite và MySQL 8.0.43 thử riêng. Dùng bản build React qua Vite preview, backend cổng 39145 và giao diện cổng 39149. Chat dùng dữ liệu mô phỏng. Không kết nối tài khoản livestream.
- [16 test backend và 3 test frontend](evidence/tests.txt) đạt. Đây là kiểm tra bổ sung, không cộng vào 45 mục. Có thể chạy lại bằng `npm --prefix backend test`, `npm --prefix frontend test` và `npm --prefix frontend run build` sau khi cài phụ thuộc.
- [Chrome 159](evidence/chrome.json) chạy qua Playwright, nhiều cửa sổ riêng. Mô phỏng mất kết nối bằng cách dừng backend và khởi động lại. AT04 chủ động chặn lần tải MP3 đầu tiên. PH09 tua sát cuối rồi để máy chủ tự chuyển bài. LS02 thêm 52 lượt để kiểm tra giới hạn 50 dòng.
- OBS Studio 33.0.3 dùng cấu hình thử riêng và nguồn trình duyệt 1920×1080. Lần đầu qua Vite dev cho ảnh trống, chưa xác định nguyên nhân. Kết quả OB02–03 lấy từ bản build qua Vite preview. [Ảnh không âm thanh](evidence/obs0.png) và [ảnh có âm thanh](evidence/obs1.png) hiển thị cùng nội dung. [Đồng hồ mức âm OBS](evidence/obs.json) ghi đỉnh 0 và 0,478 tương ứng. Đây là phép đo tại nguồn, chưa phát sóng ra ngoài.

## Đọc minh chứng

- [Chrome](evidence/chrome.json) lưu theo mã mục. Các mẫu HTML Audio có dạng `[giây, paused, volume, readyState]`. HC04 lưu trước và sau khi khởi động lại. PH09 lưu số lượt còn lại, trạng thái phát, lượt vừa kết thúc và nội dung tab thứ hai.
- [API](evidence/api.json) ghi mã HTTP theo thứ tự thao tác. YC07 và VH05 dùng chung ba lần gửi. YC04 có thêm trường hợp tên bài không đầy đủ của YC03. PH05 có hai giá trị ngoài miền. [YC05](evidence/YC05.json) và [AT03](evidence/AT03.json) dùng lần chạy riêng để đối chiếu chính xác phản hồi và chính sách tự phát.
- [Thư viện MP3](evidence/TV05.json) dùng bản sao Gió biển đặt tên Test.mp3 và gắn nhãn nghệ sĩ LiveTune QA. [MySQL](evidence/VH09.json) ghi health, kết quả thêm bài và snapshot phòng.
- Ảnh giao diện gồm [Studio](evidence/studio.png), [màn hình nhỏ](evidence/mobile.png), [tên bài sai](evidence/invalid.png), [mất kết nối](evidence/offline.png), [chặn tự phát](evidence/unlock.png) và [lịch sử](evidence/history.png).
- VH10 cần Docker Compose v2 trở lên, Node 24 trở lên và cổng 39151, 39152 trống. Từ gốc repo chạy `node docs/sprint-1/check-vh10.mjs`. Script chỉ đổi hai cổng phía máy chủ từ 3001, 5173 sang 39151, 39152 để tránh xung đột. Script tạo project riêng, kiểm tra giao diện, API, MP3, WebSocket, tạo lại container để kiểm tra volume rồi dọn project thử. Chỉ dùng script trong bản mã nguồn có docker-compose.yml.
