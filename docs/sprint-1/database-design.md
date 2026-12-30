# LiveTune · Thiết kế dữ liệu nhiều kênh

**Sprint 1 · #1145 · Lê Xuân Hoàng · 29/12/2026 · Bản 1.0 chờ mentor duyệt**

Mục tiêu của Sprint 2 là để hai streamer mở hai kênh cùng lúc mà mỗi người chỉ có thể xem dữ liệu riêng và điều khiển nhạc trong kênh mình sở hữu. Ví dụ, nếu hai kênh cùng nhận sự kiện YouTube có mã `evt1`, mỗi kênh ghi một lượt. Bỏ qua bài ở kênh A không được làm thay đổi vị trí phát của B.

## 1. Các quyết định xin duyệt

| Nội dung | Đề xuất | Hệ quả |
|---|---|---|
| Quyền sở hữu | Mỗi tài khoản có thể có nhiều kênh. Mỗi kênh có đúng một chủ. | V1 chưa có đồng quản trị. |
| Danh mục | Các kênh dùng chung thư viện do hệ thống quản lý. | Không cho streamer đọc đường dẫn tệp hay sửa danh mục của nhau. Thư viện cá nhân là phạm vi riêng cần bổ sung nếu có yêu cầu. |
| Hàng chờ và lịch sử | Dùng chung bảng requests, phân tách theo channelId và trạng thái. | Một lượt chỉ có một bản ghi trong suốt vòng đời. |
| Khôi phục | Giữ thứ tự và lịch sử, tạm dừng đầu hàng tại giây 0 khi máy chủ khởi động lại. | Giữ hành vi HC04 và tránh tự phát ngoài ý muốn. |
| Âm lượng | Mỗi tab tự quản lý âm lượng. | Có thể tắt tiếng Studio và chỉ thu âm từ OBS, phù hợp AT01–AT02. |

## 2. Sơ đồ quan hệ

![ERD gồm users, channels, requests, songs và player_state](erd.png)

[Bản vector](erd.svg) · [DDL MySQL 8.0.19+](schema.mysql.sql) · [Kết quả kiểm tra ràng buộc](evidence/schema.json)

Các đường thể hiện quan hệ giữa bảng. Khóa ngoại ghép bên dưới bảo đảm một kênh không thể chọn nhầm lượt đang phát của kênh khác. DDL chỉ dành cho cơ sở dữ liệu trống.

| Bảng | Dữ liệu và quy tắc |
|---|---|
| users | id tự tăng. Chuẩn hóa email về dạng thống nhất trước khi kiểm tra duy nhất. Chỉ lưu passwordHash do thư viện băm mật khẩu tạo. displayName là tên hiển thị. |
| channels | userId tham chiếu users.id. name để hiển thị. slug duy nhất, chuẩn hóa chữ thường, dùng cho đường dẫn. Slug không cấp quyền điều khiển. |
| songs | Giữ id dạng chuỗi để hỗ trợ cả bài mẫu và MP3 cục bộ. title, genre và duration theo giây giống mã hiện tại. Với MP3, genre hiện chứa nhãn nghệ sĩ. |
| requests | id tự tăng, channelId và songId bắt buộc. source, eventId xác định sự kiện. viewer là người gửi, không phải tài khoản quản trị. createdAt và endedAt là thời gian Unix theo mili giây. |
| player_state | Mỗi kênh có tối đa một dòng. currentRequestId có thể trống. playing, positionMs và updatedAt mô tả mốc phát gần nhất. version tăng sau mỗi lần thay đổi để nhận diện bản tin cũ. |

**Ràng buộc quan trọng**

- UNIQUE (channelId, source, eventId) thay thế UNIQUE (source, eventId) hiện tại. Khi nhận trùng trong cùng kênh, trả lại kết quả đã ghi. Không nuốt lỗi dữ liệu khác như lỗi trùng.
- UNIQUE (channelId, id) trên requests là đích của khóa ngoại ghép (channelId, currentRequestId) trong player_state. Kiểm tra riêng ở tầng ứng dụng để lượt này đang chờ, nằm đầu hàng và bài còn trong thư viện.
- waiting yêu cầu endedAt trống. played và skipped yêu cầu endedAt không sớm hơn createdAt. Khi hàng trống, currentRequestId là NULL, playing là false, positionMs bằng 0.
- Chỉ mục (channelId, status, id) hỗ trợ truy vấn hàng chờ. Chỉ mục (channelId, endedAt, id) hỗ trợ lịch sử. Giữ liên kết cũ bằng cách hạn chế xóa bản ghi cha khi còn tham chiếu.

## 3. Luồng xử lý theo kênh

**Nhận bài.** Máy chủ lấy định danh tài khoản từ phiên đăng nhập và xác nhận quyền trên kênh. Kết nối chat tự động phải được gắn với đúng kênh ở máy chủ. Kiểm tra cú pháp, tìm bài trong danh mục hiện hành, lưu lượt waiting. Nếu đây là lượt đầu, đặt currentRequestId bằng ID vừa ghi. Mặc định tạm dừng trừ khi người dùng chọn phát ngay.

**Phát và chuyển bài.** Tuần tự hóa các thao tác theo từng kênh. Khóa dòng player_state trong giao dịch MySQL, so sánh ID đầu hàng với ID trong lệnh. Khi tự kết thúc hoặc bỏ qua, chỉ cập nhật lượt còn waiting của chính kênh đó. Chọn lượt kế, đặt lại vị trí, tăng version và commit trước khi phát sự kiện. Lệnh cũ hoặc hai lệnh cùng ID không được chuyển bài hai lần. Máy chủ giữ một bộ hẹn giờ cho mỗi kênh đang phát. V1 giả định một tiến trình backend.

**Đọc dữ liệu.** Bài đang phát vẫn thuộc hàng chờ. Với danh mục thay đổi, lọc songId theo thư viện đang hoạt động trước khi giới hạn lịch sử như bản cục bộ. Ví dụ sau giả định toàn bộ danh mục đều đang hoạt động.

```sql
SELECT id FROM channels WHERE id = ? AND userId = ?;

SELECT id, viewer, songId, source, createdAt
FROM requests WHERE channelId = ? AND status = 'waiting'
ORDER BY id ASC;

SELECT id, viewer, songId, source, status, endedAt
FROM requests WHERE channelId = ? AND endedAt IS NOT NULL
ORDER BY endedAt DESC, id DESC LIMIT 50;
```

**API và Socket.IO.** Đề xuất đặt state, requests và player dưới `/api/channels/:channelId/`. Kiểm tra phiên và quyền cho từng lần đọc, ghi và khi tham gia lại phòng. Không lấy userId từ nội dung yêu cầu. Đổi broadcast chung thành gửi tới phòng `channel:<id>`. Khi kết nối lại, gửi snapshot mới nhất của kênh đã xác thực. Từ chối khách chưa đăng nhập hoặc truy cập chéo. Tắt các đường dẫn điều khiển cũ khi chuyển sang chế độ nhiều người dùng.

**OBS.** Chỉ cấp quyền đọc dữ liệu cần hiển thị và phát âm thanh của một kênh. Đề xuất liên kết có mã truy cập giới hạn theo kênh, thu hồi được, tách khỏi phiên chủ kênh. Không gửi lịch sử, thông tin tài khoản hoặc nút điều khiển tới overlay. Vòng đời phiên đăng nhập và mã OBS sẽ được thiết kế ở bước triển khai, chưa nằm trong DDL này.

## 4. Chuyển dữ liệu hiện có

Bản [database.js](https://github.com/hoag-le/LiveTune/blob/d30e6f7ee795bde7e5048761f4a83b70c4fc7cd4/backend/src/database.js) chỉ có songs và requests. [app.js](https://github.com/hoag-le/LiveTune/blob/d30e6f7ee795bde7e5048761f4a83b70c4fc7cd4/backend/src/app.js) tạo một player và phát state chung. [player.js](https://github.com/hoag-le/LiveTune/blob/d30e6f7ee795bde7e5048761f4a83b70c4fc7cd4/backend/src/player.js) giữ hàng chờ và đồng hồ trong một phòng. Thiết kế trên chưa thay đổi ba tệp đó.

1. Tạm dừng ghi, sao lưu cơ sở dữ liệu và ghi lại số bài, số lượt theo trạng thái, thứ tự hàng chờ và 50 lượt gần nhất.
2. Xác nhận với chủ dự án tài khoản và kênh nhận dữ liệu phòng cũ. Không tự gán dữ liệu khi chưa biết chủ sở hữu.
3. Tạo bảng mới trong bản sao. Giữ nguyên ID bài, ID lượt, nguồn, mã sự kiện và thời gian. Gán channelId đã xác nhận cho các lượt cũ, thay khóa duy nhất cũ và kiểm tra khóa ngoại.
4. Tạo player_state cho kênh cũ theo HC04. Đối chiếu số dòng, thứ tự, lịch sử và xác nhận kênh mới trống. Với SQLite, tạo lại bảng requests khi đổi ràng buộc và bật kiểm tra khóa ngoại trên từng kết nối.
5. Chỉ chuyển ứng dụng sang kho mới sau khi kiểm tra. Nếu sai lệch, dừng ghi, quay về bản ứng dụng và bản sao lưu cùng thời điểm. Không chạy trực tiếp tệp schema trên dữ liệu cũ.

## 5. Bằng chứng và phạm vi kiểm tra

Đã tạo đủ 5 bảng trên MySQL 8.0.43 trong schema thử riêng. [Kết quả](evidence/schema.json) cho thấy hai kênh cùng ghi được evt1, ghi lại trong cùng kênh bị từ chối, chọn lượt của kênh khác bị chặn, thiếu thời điểm kết thúc hoặc phát khi không có lượt đều bị từ chối. Khi kết thúc lượt kênh 1, kênh 2 vẫn giữ lượt 2 và version 0.

**Kiểm tra tích hợp sau khi triển khai Sprint 2**

| Tình huống | Kết quả cần đạt |
|---|---|
| A thay ID trên URL, API hoặc Socket.IO thành kênh của B | Không nhận dữ liệu hoặc điều khiển được kênh B. |
| A mở hai kênh riêng và yêu cầu cùng bài | Hai hàng chờ, lịch sử và trạng thái độc lập. |
| Nút bỏ qua và bộ hẹn giờ chạy đồng thời | Chỉ một lượt kết thúc, một lượt kế được chọn. |
| OBS kênh A kết nối lại hoặc thử gửi lệnh | Chỉ xem kênh A khi còn quyền. Không điều khiển được. |
| Khởi động lại với hai kênh có bài chờ | Mỗi kênh khôi phục đúng thứ tự, dừng ở giây 0. |

Các kiểm tra này dành cho phiên bản nhiều kênh. Kết quả Sprint 1 chỉ xác nhận hành vi bản một phòng và các ràng buộc SQL đã thử riêng.

