# LiveTune

LiveTune là ứng dụng web quản lý nhạc cho livestream. Khán giả gửi `!p <tên bài>` trong chat, streamer điều khiển hàng chờ và người xem thấy tên bài cùng người yêu cầu trên màn hình.

**Bản chạy cục bộ** có một phòng nhạc chung với 5 đoạn nhạc mẫu, bảng điều khiển và overlay. Khung chat mô phỏng các nguồn YouTube, TikTok hoặc nền tảng khác. Ứng dụng chưa đọc bình luận từ phiên LIVE thật và chưa có tài khoản riêng cho từng streamer.

![Bảng điều khiển LiveTune đang phát Mưa đầu mùa với các yêu cầu từ YouTube và TikTok](docs/studio.png)

## Chạy trên máy

Cài Git và [Node.js](https://nodejs.org/) kèm npm. Dùng Node.js 22.13 trở lên trong dòng 22, hoặc Node.js 24 trở lên. Bản mặc định dùng SQLite và tự tạo dữ liệu khi khởi động.

```sh
git clone https://github.com/hoag-le/LiveTune.git
cd LiveTune
npm ci
npm run dev
```

Mở **[http://127.0.0.1:3001](http://127.0.0.1:3001)**. Giữ cửa sổ terminal mở trong lúc sử dụng. Nhấn `Ctrl+C` để dừng.

Nếu đã có mã nguồn, chạy hai lệnh npm trong thư mục chứa `package.json`. Sau lần cài đầu tiên, chỉ cần `npm run dev` để mở lại ứng dụng.

## Thử một lượt yêu cầu

1. Trong **Mô phỏng chat**, chọn YouTube, nhập tên người gửi và gửi `!p Mưa đầu mùa`.
2. Đổi sang TikTok rồi gửi `!p gio bien`. Có thể nhập tên bài có dấu hoặc không dấu. Nút **+** trong thư viện cũng thêm được bài.
3. Nhấn **Phát nhạc**. Thử tua, tạm dừng, phát tiếp hoặc bỏ qua. Hết bài, máy chủ tự chuyển sang bài kế tiếp.
4. Nhấn **Mở overlay** để xem tên bài và người yêu cầu ở cửa sổ khác. Tab **Lịch sử** hiển thị tối đa 50 lượt gần nhất, phân biệt bài đã phát hết và bài bị bỏ qua.

Hàng chờ tính cả bài hiện tại. Khi mở thêm tab, các tab nhận cùng thứ tự và vị trí phát. Khi khởi động lại máy chủ, LiveTune giữ hàng chờ và lịch sử, đưa bài đầu về trạng thái tạm dừng ở giây 0.

## Đưa nhạc lên livestream

Dùng liên kết bên dưới làm nguồn trình duyệt trong phần mềm phát sóng có hỗ trợ nguồn web. Có thể đặt khung hình 1920 × 1080. Overlay có nền trong suốt và tự ẩn khi hàng chờ trống.

| Liên kết | Cách dùng |
| --- | --- |
| [`/overlay`](http://127.0.0.1:3001/overlay) | Chỉ hiển thị thông tin bài. Thu âm thanh từ bảng điều khiển. |
| [`/overlay?audio=1`](http://127.0.0.1:3001/overlay?audio=1) | Hiển thị thông tin và phát nhạc. Tắt tiếng ở bảng điều khiển để tránh âm thanh bị lặp. |

Nếu trình duyệt chặn phát tự động, nhấn **Bật âm thanh** trong cửa sổ phát. Chỉ thu âm từ một nguồn. Âm lượng điều chỉnh riêng ở mỗi tab.

## Cấu hình

Có thể bỏ qua phần này khi dùng SQLite. Để đổi cổng hoặc dùng MySQL, sao chép [`.env.example`](.env.example) thành `.env` ở thư mục gốc, sửa giá trị rồi khởi động lại máy chủ.

| Biến | Ý nghĩa |
| --- | --- |
| `PORT` | Cổng HTTP cho giao diện, API và Socket.IO. Mặc định là `3001`. Nếu đổi cổng, cập nhật cả URL overlay. |
| `SQLITE_FILE` | Đường dẫn tệp dữ liệu, mặc định là `data/livetune.db`. |
| `MYSQL_URL` | Khi có giá trị, ứng dụng dùng MySQL thay cho SQLite. Ví dụ `mysql://livetune:YOUR_PASSWORD@127.0.0.1:3306/livetune`. |
| `MYSQL_PUBLIC_KEY` | Đường dẫn đến tệp `public_key.pem` đáng tin cậy của máy chủ MySQL nếu phương thức xác thực yêu cầu. |

Với MySQL 8, tạo trước một database riêng và cấp quyền tạo bảng, đọc, thêm và cập nhật dữ liệu cho tài khoản ứng dụng. LiveTune tự tạo bảng `songs` và `requests`, sau đó nạp danh mục mẫu. Đổi hệ quản trị sẽ dùng kho dữ liệu riêng. Không đưa tệp `.env` vào Git.

Máy chủ chỉ lắng nghe trên `127.0.0.1`. Bản cục bộ chưa có xác thực, nên giữ cổng điều khiển trên máy cá nhân.

## Phát triển

| Lệnh | Chức năng |
| --- | --- |
| `npm run dev` | Chạy Express và Vite trên cùng một cổng. Giao diện tự cập nhật khi sửa mã. Khởi động lại lệnh khi sửa máy chủ. |
| `npm test` | Chạy kiểm thử bằng Node.js với SQLite trong bộ nhớ. |
| `npm run build` | Biên dịch giao diện React vào `web/dist/`. |
| `npm start` | Chạy máy chủ với giao diện đã build. Chạy `npm run build` trước lần đầu và sau khi sửa giao diện. |

### Kiến trúc

- [`web/src/`](web/src/) chứa giao diện React, trình phát HTML Audio, khung chat, hàng chờ và overlay.
- [`server/catalog.js`](server/catalog.js) quản lý danh mục và kiểm tra lệnh. Các nguồn chat dùng chung định dạng `{ source, eventId, viewer, comment }`. Cùng một nguồn và mã sự kiện chỉ tạo một yêu cầu.
- [`server/player.js`](server/player.js) điều khiển phát nhạc và chuyển bài ở máy chủ để nhiều cửa sổ cùng mở vẫn chỉ chuyển một lần.
- [`server/app.js`](server/app.js) cung cấp API Express và gửi sự kiện `state` qua Socket.IO khi kết nối hoặc thay đổi trạng thái.
- [`server/database.js`](server/database.js) lưu danh mục, yêu cầu và lịch sử bằng SQLite hoặc MySQL.

Kiểm tra máy chủ tại [`GET /api/health`](http://127.0.0.1:3001/api/health) và xem trạng thái phòng tại [`GET /api/state`](http://127.0.0.1:3001/api/state).

Năm đoạn nhạc trong [`web/public/audio/`](web/public/audio/) được tạo bằng Sound cho bản demo LiveTune và cắt thành từng tệp MP3.
