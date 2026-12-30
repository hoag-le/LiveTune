# Kết quả Sprint 1 · LiveTune

29/12/2026 · d30e6f7 · **45 đạt / 45 mục**. [Bảng Excel có thao tác và kỳ vọng](test-results.xlsx) · [Hướng dẫn đọc minh chứng](README.md)

| Mã | Chức năng | Kết quả | Quan sát | Minh chứng |
|---|---|---|---|---|
| TV01 | Xem thư viện nhạc | Đạt | 5 bài, đủ 5 bìa SVG, tên, thể loại và thời lượng 0:21–0:23. | [studio.png](evidence/studio.png) |
| TV02 | Tìm và lọc bài hát | Đạt | “mƯa” cho Mưa đầu mùa, “bOSSa” cho Gió biển. “zzz” trả danh sách rỗng. | [chrome.json](evidence/chrome.json) |
| TV03 | Xóa bộ lọc tìm kiếm | Đạt | Sau khi xóa bộ lọc, ô tìm kiếm trống và hiện lại 5 bài. | [chrome.json](evidence/chrome.json) |
| TV04 | Thêm bài từ thư viện | Đạt | Nút + thêm Gió biển, người gửi Streamer, nguồn Studio, lượt 2. | [chrome.json](evidence/chrome.json) |
| TV05 | Dùng thư mục MP3 riêng | Đạt | MUSIC_DIR đọc Test.mp3 bằng ffprobe. Tên Test, nghệ sĩ LiveTune QA, dài 23,64 giây. | [TV05.json](evidence/TV05.json) |
| YC01 | Mô phỏng bình luận | Đạt | Ba lượt giữ đúng cặp An / YouTube, Mai / TikTok và Bình / Khác. | [studio.png](evidence/studio.png) |
| YC02 | Đặt bài bằng lệnh !p | Đạt | HTTP 201, số lượt từ 1 lên 2, ô bình luận trống và tab Hàng chờ được chọn. | [chrome.json](evidence/chrome.json) |
| YC03 | Nhận diện tên không dấu | Đạt | Hai lệnh đều nhận HTTP 201 và cùng trỏ tới mua-dau-mua. Tên thiếu “!p mua” bị từ chối 400. | [chrome.json](evidence/chrome.json) |
| YC04 | Kiểm tra dữ liệu gửi lên | Đạt | Tên trống, tên 41 ký tự, bình luận 151 ký tự, nguồn lạ và eventId có dấu cách đều trả 400. | [api.json](evidence/api.json) |
| YC05 | Báo sai cú pháp | Đạt | “hello” và “!p” đều trả 400, kèm gợi ý “Nhập !p và tên bài”. Hàng chờ vẫn có 0 lượt. | [YC05.json](evidence/YC05.json) |
| YC06 | Báo không tìm thấy bài | Đạt | “!p Abcxyz” báo không tìm thấy, giữ nội dung để sửa. Lệnh đúng tiếp theo được nhận. | [invalid.png](evidence/invalid.png) |
| YC07 | Loại bình luận trùng | Đạt | Cùng nguồn và mã gửi hai lần chỉ ghi một lượt. Đổi mã thêm lượt thứ hai. | [api.json](evidence/api.json) |
| HC01 | Xem thứ tự và số lượt | Đạt | Đủ 4 lượt theo thứ tự Streamer → An → Mai → Bình. Có nguồn và thời lượng từng bài. | [studio.png](evidence/studio.png) |
| HC02 | Đồng bộ giữa các tab | Đạt | Tab thứ hai nhận cùng thứ tự và trạng thái phát Gió biển. Hai vị trí đo được 0,69 và 0,81 giây. | [chrome.json](evidence/chrome.json) |
| HC03 | Khôi phục sau khi kết nối lại | Đạt | Sau khi kết nối lại, tab nhận đủ Mai, Bình và lượt mới của Lan được thêm lúc gián đoạn. | [chrome.json](evidence/chrome.json) |
| HC04 | Giữ hàng chờ sau khi khởi động lại | Đạt | Trước khi tắt, lượt 4 và 5 đang xếp hàng. Khởi động lại SQLite giữ thứ tự 4, 5 và dừng tại 0 giây. | [chrome.json](evidence/chrome.json) |
| PH01 | Xem bài hiện tại | Đạt | Trình phát có bìa Gió biển, Streamer, Tạm dừng, 0:00 và tổng 0:23. | [chrome.json](evidence/chrome.json) |
| PH02 | Bắt đầu phát | Đạt | Hàng trống tự thêm và phát Mưa đầu mùa. Với 4 lượt sẵn có, phát đúng Gió biển đầu hàng. | [chrome.json](evidence/chrome.json) |
| PH03 | Tạm dừng | Đạt | Hai tab cùng dừng tại 7,99 và 8,06 giây. Máy chủ ghi 8,11 giây. | [chrome.json](evidence/chrome.json) |
| PH04 | Phát tiếp | Đạt | Phát tiếp ở lượt 2. Vị trí tăng từ khoảng 8 lên 8,55 giây. | [chrome.json](evidence/chrome.json) |
| PH05 | Tua đến vị trí khác | Đạt | Thanh tua đặt hai tab và máy chủ tại 11,8 giây. API trả 400 với −1 và đúng cuối bài 23,4 giây. | [chrome.json](evidence/chrome.json) |
| PH06 | Phát lại từ đầu | Đạt | Khi phát, đo 0,11 giây ngay sau khi đặt lại. Khi tạm dừng, về 0 và vẫn dừng. | [chrome.json](evidence/chrome.json) |
| PH07 | Bỏ qua bài | Đạt | Bỏ qua khi dừng và khi phát đều giữ trạng thái cho bài sau. Lượt cũ mang nhãn skipped. | [chrome.json](evidence/chrome.json) |
| PH08 | Chặn lệnh cho bài cũ | Đạt | Gửi lại skip cho lượt cũ trả 400. Lượt kế vẫn còn trong hàng. | [api.json](evidence/api.json) |
| PH09 | Tự chuyển bài | Đạt | Tua sát cuối rồi để hai bài tự kết thúc. Hàng từ 2 → 1 → 0, tiếp tục phát rồi dừng. Mỗi lượt ghi played một lần. | [chrome.json](evidence/chrome.json) |
| AT01 | Chỉnh âm lượng từng tab | Đạt | Hai tab ban đầu 70%. Chỉnh tab đầu xuống 10%, tab kia vẫn 70%. | [chrome.json](evidence/chrome.json) |
| AT02 | Tắt và bật tiếng | Đạt | Mức âm tab đầu đổi 0% → 70%. Tab kia giữ 70% và tiếp tục phát. | [chrome.json](evidence/chrome.json) |
| AT03 | Cho phép phát âm thanh | Đạt | Chrome chặn tự phát. Sau khi bấm Bật âm thanh, audio phát tại 2,69 giây so với phòng 2,76 giây. | [AT03.json](evidence/AT03.json) |
| AT04 | Thử tải lại khi lỗi | Đạt | Chặn lần tải MP3 đầu tiên. Sau Thử lại, audio đạt readyState 4 và cảnh báo biến mất. | [chrome.json](evidence/chrome.json) |
| OB01 | Xem trước overlay | Đạt | Cửa sổ riêng mở /overlay?preview=1, hiện Đang chờ bài. | [chrome.json](evidence/chrome.json) |
| OB02 | Hiện thông tin bài trên OBS | Đạt | OBS 1920×1080 hiển thị Mưa đầu mùa, Minh Anh, bìa và trạng thái trên nền trong suốt. Đỉnh âm bằng 0. | [obs0.png](evidence/obs0.png) |
| OB03 | Phát âm thanh qua overlay | Đạt | OBS nhận đỉnh âm 0,478 khi bật audio=1. Trong Chrome, Studio ở mức 0 và overlay phát ở mức 1. | [obs.json](evidence/obs.json) |
| OB04 | Tự ẩn lớp phủ | Đạt | Không còn thẻ main trên overlay khi mất kết nối và khi hết bài. Bản xem trước hiện Đang chờ bài. | [chrome.json](evidence/chrome.json) |
| LS01 | Ghi kết quả từng lượt | Đạt | Lượt 5, 6 có trạng thái played. Các lượt 1–4 có trạng thái skipped. Đều có endedAt. | [chrome.json](evidence/chrome.json) |
| LS02 | Xem lịch sử gần đây | Đạt | Sau 52 lượt bỏ qua bổ sung và khởi động lại, có 50 dòng từ QA 52 xuống QA 3, gồm nguồn và kết quả. | [chrome.json](evidence/chrome.json) |
| VH01 | Hiển thị kết nối phòng | Đạt | Khi backend dừng, trạng thái đổi sang Đang kết nối… và main.inert=true. Tự kết nối lại sau khi bật. | [offline.png](evidence/offline.png) |
| VH02 | Điều chỉnh bố cục | Đạt | Tại 390×844, ba bảng cùng cách trái 12 px, rộng 367 px và xếp dọc. | [mobile.png](evidence/mobile.png) |
| VH03 | Kiểm tra máy chủ | Đạt | GET health trả ok=true và database=sqlite. | [api.json](evidence/api.json) |
| VH04 | Xem trạng thái phòng | Đạt | GET state có 5 bài, 2 lượt chờ, lịch sử rỗng, playing=false và position=0. | [api.json](evidence/api.json) |
| VH05 | Nhận yêu cầu qua API | Đạt | Thêm mới, gửi trùng rồi đổi mã lần lượt trả 201, 200, 201. | [api.json](evidence/api.json) |
| VH06 | Điều khiển qua API | Đạt | Các lệnh play, pause, seek và skip với đúng ID đều trả HTTP 200. | [api.json](evidence/api.json) |
| VH07 | Giới hạn truy cập API | Đạt | Origin khác trả 403. POST text/plain trả 415. | [api.json](evidence/api.json) |
| VH08 | Lưu dữ liệu bằng SQLite | Đạt | SQLite mặc định tự tạo songs và requests trong data/livetune.db của bản sao sạch. | [api.json](evidence/api.json) |
| VH09 | Dùng MySQL | Đạt | MySQL 8.0.43 riêng trả database=mysql, nạp 5 bài và nhận yêu cầu mới HTTP 201. | [VH09.json](evidence/VH09.json) |
| VH10 | Chạy bằng Docker Compose | Đạt | Nginx phục vụ UI, API, MP3 và Socket.IO. Sau down/up, hàng chờ vẫn chứa đúng người gửi và bài hát. | [VH10.txt](evidence/VH10.txt) |
