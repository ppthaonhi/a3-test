# DOOME · v83

## Chạy trên máy

Giải nén toàn bộ tệp ZIP. Mở Terminal trong thư mục chứa `index.html`, rồi chạy lệnh sau nếu máy có Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Trên Windows có thể thay `python3` bằng `py`. Mở [Học đàn](http://127.0.0.1:8080/#/learn) trong trình duyệt. Nhấn Ctrl+C trong Terminal để dừng máy chủ.

## Đưa lên web

Có thể dùng trực tiếp thư mục này với GitHub Pages hoặc dịch vụ lưu trữ web tĩnh. Đặt `index.html` ở thư mục gốc của trang. Giữ nguyên cấu trúc các thư mục và tệp đi kèm, kể cả tệp `.gz`. Bật HTTPS cho mic và camera.

Mã nguồn HTML, CSS, JavaScript cùng tài nguyên của trang nằm trong bản ZIP. Đăng nhập và đồng bộ cần Internet và dùng cấu hình Supabase công khai của DOOME trong `app.js`. Bản ZIP không chứa cơ sở dữ liệu, tài khoản cá nhân, bản nhạc người dùng tải lên hay lịch sử luyện tập.

## Learn và camera

- Ở Hợp âm, mở Cài đặt sẵn từ cả ba thẻ Hợp âm, Bài hát và Camera hoặc khi luyện tập. Chọn một trong sáu vòng để xem sơ đồ. Nếu đang sửa bài hát, quay lại thẻ Bài hát để tiếp tục bản nháp.
- Vào Học đàn để chọn một trong sáu bài mẫu của mỗi loại đàn, nhập hợp âm hoặc tải bản nhạc. Chọn Bài mẫu hoặc bấm lại Học đàn để quay về trang đầu. Mở Đã lưu để học tiếp các lộ trình đã tạo và xem điểm theo hồ sơ trên trình duyệt này.
- Khảo sát gồm 8 bước trong `song-learn.js` và `learn-preferences.js`. Khi tạo tài khoản, người chơi có thể lưu nhạc cụ, trình độ và tay gảy. Trong Cài đặt → Hồ sơ, tùy chọn **Tự điền khảo sát từ Hồ sơ** mặc định tắt. Khi bật, khảo sát mới dùng ba lựa chọn đã lưu. Bài mẫu luôn dùng nhạc cụ thuộc nhóm bài đã chọn. Tùy chọn được lưu riêng theo tài khoản. Chế độ khách có cài đặt riêng trên trình duyệt này. Có thể chỉnh từng câu trả lời riêng cho mỗi bài. Để chỉnh một bài đã lưu, mở lộ trình rồi bấm nút hai thanh chỉnh cạnh dấu hỏi. Sau khi xác nhận, phiên bản mới bắt đầu từ bài đầu tiên. Lộ trình và điểm cũ vẫn nằm trong Đã lưu.
- `learn-plan.js` chọn bài đầu tiên, nội dung và độ dài bài tập theo mục tiêu. `learn-notation.js` tạo TAB, khuông nhạc và mẫu quạt từ câu luyện dựa trên hợp âm. Giai điệu có thể khác bản nhạc gốc.
- Trước mỗi bài kiểm tra cuối chặng, chọn **Trên màn hình** hoặc **Đàn và mic** rồi bấm nút hồng để bắt đầu. Chọn **Đổi cách làm bài** nếu cần. Lựa chọn này chỉ áp dụng cho lượt kiểm tra hiện tại.
- Bật camera trong bài học, ở Chords → Camera hoặc Settings → Advanced → Test camera. Đưa cả hai tay vào khung hình. Xanh ngọc đánh dấu tay bấm, hồng đánh dấu tay gảy. Dùng Đổi tay để đảo hướng đàn.
- `hand-tracking.js` tải bộ nhận diện từ `assets/tracking` khi cần. Hai bàn tay định vị mô hình đàn. Camera chỉ giúp quan sát tư thế. Điểm khi chơi với mic dựa trên nhịp và cao độ. Trình duyệt xử lý video tại chỗ và dừng camera khi rời trang tập hoặc ẩn thẻ.
