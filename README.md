# LiveTune

**Hệ thống nhận yêu cầu và phát nhạc cho livestream đa nền tảng.**

Với LiveTune, khán giả chọn nhạc ngay trong khung chat. Streamer quản lý hàng chờ trên web, còn tên bài và người yêu cầu xuất hiện trên màn hình livestream.

> **Trạng thái** · Dự án đang ở giai đoạn thiết kế. Các chức năng và tích hợp dưới đây chưa có bản chạy thử.

## Cách hoạt động

Khi khán giả gửi `!p Mưa đầu mùa` trên YouTube Live hoặc TikTok LIVE, LiveTune tìm bài trong thư viện. Nếu có bài phù hợp, LiveTune thêm bài vào hàng chờ của kênh. Khi đến lượt, trình phát tự chuyển bài và cập nhật thông tin trên lớp hiển thị (overlay).

```mermaid
flowchart LR
    Y["YouTube Live"] --> C["Tiếp nhận yêu cầu"]
    T["TikTok LIVE"] --> C
    C --> L["Tìm trong thư viện"]
    L -->|Tìm thấy| Q["Hàng chờ của kênh"]
    Q <--> D["Bảng điều khiển web"]
    Q --> P["Trình phát và overlay"]
```

## Chức năng chính

| Chức năng | Mô tả |
| --- | --- |
| Nhận yêu cầu từ chat | Đọc lệnh `!p <tên bài>`, kiểm tra bài trong thư viện và loại bỏ sự kiện trùng lặp. |
| Quản lý hàng chờ | Cập nhật thứ tự bài theo thời gian thực và đồng bộ lại khi kết nối được khôi phục. |
| Điều khiển phát nhạc | Tạm dừng, phát tiếp, bỏ qua bài hoặc tự động chuyển sang bài kế tiếp. |
| Hiển thị trên livestream | Hiện tên bài và người yêu cầu qua liên kết overlay riêng mà chủ kênh có thể thu hồi. |
| Phân quyền theo kênh | Mỗi streamer quản lý hàng chờ, quyền điều khiển và lịch sử riêng. |
| Thống kê | Xem lượt phát, bài đã bỏ qua, tổng số yêu cầu và những bài được yêu cầu nhiều nhất. |

## Tích hợp đa nền tảng

LiveTune tách phần **đọc chat** khỏi phần **phát nhạc và hiển thị**. Streamer có thể chọn công cụ phát sóng độc lập với nền tảng nhận yêu cầu.

- **Đầu vào** — Bộ kết nối của từng nền tảng chuyển tin nhắn về cùng định dạng. Nhờ vậy, có thể thêm nguồn chat mới mà vẫn giữ nguyên cách xử lý hàng chờ.
- **Đầu ra** — Trình phát và overlay chạy trên web. Streamer có thể mở liên kết trong trình duyệt hoặc thêm làm nguồn web trong phần mềm phát sóng, chẳng hạn OBS Studio hay Streamlabs Desktop.

## Công nghệ

| Thành phần | Công nghệ | Vai trò |
| --- | --- | --- |
| Giao diện | React, Vite | Bảng điều khiển, hàng chờ và lịch sử phát |
| Máy chủ | Node.js, Express | API, xác thực và xử lý yêu cầu nhạc |
| Thời gian thực | Socket.IO | Đồng bộ trạng thái phát và hàng chờ theo kênh |
| Phát nhạc | HTML Audio, HTML/CSS | Phát âm thanh và hiển thị overlay trên trình duyệt |
| Cơ sở dữ liệu | MySQL | Lưu tài khoản, kênh, bài hát, yêu cầu và lượt phát |
| Triển khai | Docker Compose, Nginx | Chạy các dịch vụ và cung cấp kết nối HTTPS |
