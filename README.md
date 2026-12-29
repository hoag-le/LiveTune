# LiveTune

LiveTune là ứng dụng web quản lý nhạc cho livestream. Khán giả gửi `!p <tên bài>` trong chat, streamer điều khiển hàng chờ và người xem thấy tên bài cùng người yêu cầu trên màn hình.

**Bản chạy cục bộ** có một phòng nhạc chung với 5 đoạn nhạc mẫu, bảng điều khiển và overlay. Khung chat mô phỏng các nguồn YouTube, TikTok hoặc nền tảng khác. Ứng dụng chưa đọc bình luận từ phiên LIVE thật và chưa có tài khoản riêng cho từng streamer.

![Bảng điều khiển LiveTune đang phát Mưa đầu mùa với các yêu cầu từ YouTube và TikTok](docs/studio.png)

## Chạy trên máy

Cài Git và [Node.js 24](https://nodejs.org/) kèm npm. LiveTune dùng SQLite mặc định. Có thể chạy ngay mà không cần tạo tệp `.env` hay cài MySQL.

```sh
git clone https://github.com/hoag-le/LiveTune.git
cd LiveTune
```

Mở **hai terminal tại thư mục LiveTune**. Nếu đã có mã nguồn, bắt đầu từ đây. Mỗi thư mục có `package.json` và `package-lock.json` riêng.

### Terminal 1 — Backend

```sh
cd backend
npm ci
npm run dev
```

Kiểm tra [API trên cổng 3001](http://127.0.0.1:3001/api/health). Với cấu hình mặc định, kết quả là `{"ok":true,"database":"sqlite"}`.

### Terminal 2 — Frontend

```sh
cd frontend
npm ci
npm run dev
```

Mở **[LiveTune trên cổng 5173](http://127.0.0.1:5173)**. Giữ cả hai terminal mở. Nhấn `Ctrl+C` ở từng cửa sổ để dừng.

Những lần sau, chỉ cần chạy `npm run dev` trong từng thư mục. Chạy lại `npm ci` khi thư viện thay đổi hoặc gặp lỗi thiếu gói. Trên Windows, dừng dịch vụ trước khi cài để tránh lỗi khóa tệp.

Nếu đang dùng bản cũ chạy chung một cổng, dừng máy chủ cũ trước khi khởi động backend. Cập nhật liên kết overlay từ cổng 3001 sang 5173. Dữ liệu SQLite vẫn ở `data/livetune.db` tại thư mục gốc.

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
| [`/overlay`](http://127.0.0.1:5173/overlay) | Chỉ hiển thị thông tin bài. Thu âm thanh từ bảng điều khiển. |
| [`/overlay?audio=1`](http://127.0.0.1:5173/overlay?audio=1) | Hiển thị thông tin và phát nhạc. Tắt tiếng ở bảng điều khiển để tránh âm thanh bị lặp. |

Nếu trình duyệt chặn phát tự động, nhấn **Bật âm thanh** trong cửa sổ phát. Chỉ thu âm từ một nguồn. Âm lượng điều chỉnh riêng ở mỗi tab.

## Cấu hình

Sao chép [backend/.env.example](backend/.env.example) thành `backend/.env` để đổi cấu hình máy chủ. Nếu đổi cổng, sao chép [frontend/.env.example](frontend/.env.example) thành `frontend/.env` và đặt `BACKEND_URL` theo địa chỉ mới. Khởi động lại cả hai dịch vụ. Vite chuyển tiếp `/api`, `/socket.io` và `/audio` tới backend.

| Biến | Ý nghĩa |
| --- | --- |
| `PORT` | Cổng backend, mặc định `3001`. |
| `MUSIC_DIR` | Thư mục MP3 thay cho 5 bài mẫu. Có thể dùng đường dẫn tuyệt đối hoặc tương đối tính từ `backend/`. |
| `SQLITE_FILE` | Đường dẫn tệp dữ liệu, tính từ backend, mặc định là `../data/livetune.db`. |
| `MYSQL_URL` | Khi có giá trị, ứng dụng dùng MySQL thay cho SQLite. Ví dụ `mysql://livetune:YOUR_PASSWORD@127.0.0.1:3306/livetune`. |
| `MYSQL_PUBLIC_KEY` | Đường dẫn đến tệp `public_key.pem` đáng tin cậy của máy chủ MySQL nếu phương thức xác thực yêu cầu. |

Với MySQL 8.0.19 trở lên, tạo trước một database riêng và cấp quyền tạo bảng, đọc, thêm và cập nhật dữ liệu cho tài khoản ứng dụng. LiveTune tự tạo bảng `songs` và `requests`, sau đó nạp danh mục đang dùng. Đổi hệ quản trị sẽ dùng kho dữ liệu riêng. Không đưa tệp `.env` vào Git.

Máy chủ chỉ lắng nghe trên `127.0.0.1`. Bản cục bộ chưa có xác thực, nên giữ cổng điều khiển trên máy cá nhân.

### Dùng thư viện MP3 riêng

1. Cài FFmpeg và kiểm tra lệnh `ffprobe -version` trong terminal chạy backend.
2. Tạo thư mục `music/` ở thư mục gốc LiveTune và đặt các tệp MP3 trực tiếp vào đó. Thêm `MUSIC_DIR=../music` vào `backend/.env`. Cũng có thể trỏ tới một thư mục có sẵn, ví dụ `MUSIC_DIR="D:/Nhạc của tôi"`.
3. Khởi động lại backend sau mỗi lần thay đổi thư viện. Xóa hoặc bỏ trống `MUSIC_DIR` để dùng lại 5 bài mẫu.

LiveTune bỏ qua thư mục con, liên kết tượng trưng và tệp có tên bắt đầu bằng dấu chấm. Tệp hỏng hoặc thiếu thời lượng sẽ có cảnh báo. Nếu không có bài hợp lệ, backend dừng và báo lỗi.

Tên bài lấy từ tên tệp, bỏ đuôi `.mp3` và phần lặp như `Song [Song]` thành `Song`. LiveTune giữ tối đa 100 ký tự cho tên bài và 50 cho nghệ sĩ, hiển thị `MP3` nếu thiếu nghệ sĩ. Dùng tên hiển thị khi gửi lệnh `!p`. Khi có nhiều bài trùng tên, dùng nút **+** để chọn đúng tệp.

Hàng chờ và 50 lượt lịch sử gần nhất chỉ hiển thị các bài thuộc thư viện hiện tại. Các yêu cầu cũ vẫn được lưu. ID bài phụ thuộc vào tên tệp nên đổi tên sẽ tạo ID mới.

## Kiểm thử và build

Chạy từ thư mục gốc sau khi đã cài thư viện của cả hai phần.

| Lệnh | Chức năng |
| --- | --- |
| `npm --prefix backend test` | Kiểm thử API, Socket.IO, thư viện MP3 và SQLite. Bài kiểm thử phát MP3 thật cần `ffprobe`. |
| `npm --prefix backend start` | Chạy API không theo dõi thay đổi mã nguồn |
| `npm --prefix frontend test` | Kiểm thử hiển thị thư viện, trình phát và khung chat |
| `npm --prefix frontend run build` | Biên dịch React vào `frontend/dist/` |
| `npm --prefix frontend run preview` | Xem bản build tại [cổng 4173](http://127.0.0.1:4173) khi backend đang chạy |

GitHub Actions kiểm tra [frontend](.github/workflows/frontend.yml) và [backend](.github/workflows/backend.yml) theo đường dẫn thay đổi. Mỗi workflow kiểm tra riêng phần tương ứng rồi build Docker image. Chưa cấu hình tự động triển khai.

## Chạy bằng Docker Compose

Nếu đã cài Docker Compose, dừng hai dịch vụ trên máy rồi chạy `docker compose up --build` ở thư mục gốc. Mở [LiveTune](http://127.0.0.1:5173). Nginx phục vụ frontend và chuyển tiếp yêu cầu tới backend. Docker lưu SQLite trong volume riêng. Dùng `docker compose down` để dừng.

Image backend đã có `ffprobe`. Để dùng nhạc riêng, tạo `docker-compose.override.yml` cạnh `docker-compose.yml` với nội dung dưới đây rồi chạy lại `docker compose up --build`. Thư mục `music/` được gắn ở chế độ chỉ đọc.

```yaml
services:
  backend:
    environment:
      MUSIC_DIR: /music
    volumes:
      - ./music:/music:ro
```

## Kiến trúc

- [`frontend/src/`](frontend/src/) chứa giao diện React, trình phát HTML Audio, khung chat, hàng chờ và overlay.
- [`backend/src/localLibrary.js`](backend/src/localLibrary.js) đọc thời lượng và nghệ sĩ từ MP3 khi cấu hình `MUSIC_DIR`.
- [`backend/src/catalog.js`](backend/src/catalog.js) quản lý danh mục và kiểm tra lệnh. Các nguồn chat dùng chung định dạng `{ source, eventId, viewer, comment }`. Các nút trong Studio gửi `songId` thay cho `comment`. Cùng một nguồn và mã sự kiện chỉ tạo một yêu cầu.
- [`backend/src/player.js`](backend/src/player.js) điều khiển phát nhạc và chuyển bài ở máy chủ để nhiều cửa sổ cùng mở vẫn chỉ chuyển một lần.
- [`backend/src/app.js`](backend/src/app.js) cung cấp API Express và gửi sự kiện `state` qua Socket.IO khi kết nối hoặc thay đổi trạng thái.
- [`backend/src/database.js`](backend/src/database.js) lưu danh mục, yêu cầu và lịch sử bằng SQLite hoặc MySQL.

Kiểm tra máy chủ tại [`GET /api/health`](http://127.0.0.1:3001/api/health) và xem trạng thái phòng tại [`GET /api/state`](http://127.0.0.1:3001/api/state).

Năm đoạn nhạc trong [`backend/public/audio/`](backend/public/audio/) được tạo bằng Sound cho bản demo LiveTune và cắt thành từng tệp MP3.
