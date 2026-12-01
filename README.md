# ACTA 2026 — Bộ Tạo Thiệp Mời (Invitation Generator)

Ứng dụng độc lập giúp Ban phụng sự và Lãnh đạo Liên minh ACTA tạo nhanh **Thư Mời Đại hội ACTA 2026 & Tiệc mừng Hành trình 7 năm** từ phôi chuẩn có chữ ký Chủ tịch và mộc đỏ ACTA.

## Tính năng chính
- **Thay thế tên người nhận** vào vị trí `Ông/Bà` (hỗ trợ chọn nhanh danh xưng `Ông`, `Bà`, `Ông/Bà`, `Anh`, `Chị`, `Quý Đối tác` hoặc gõ tự do).
- **Thay thế tên người mời** vào vị trí `Trần Anh Thư` trong câu *"Khách mời đặc biệt của lãnh đạo {Tên người mời} và Ban phụng sự Liên minh ACTA đến tham dự chương trình"*.
- **Xem trước trực tiếp 1:1 (Canvas HD `1368×2262`)** — tự động căn giữa, tự co chữ khi tên dài và tự co giãn 2 đường chỉ vàng hai bên tên người nhận.
- **Tạo 1 thiệp** (Tải PNG sắc nét hoặc Copy ảnh dán thẳng vào Zalo/Messenger).
- **Tạo hàng loạt (Batch ZIP)** — dán danh sách nhiều khách mời (mỗi dòng 1 tên) để xuất toàn bộ ảnh vào 1 file `.zip`.

## Chạy cục bộ

```bash
yarn install
yarn dev
```

Mở trình duyệt tại: `http://localhost:3005`

## Thử lưu ảnh trong Zalo

- `/` hiển thị màn hình mở trình duyệt nếu nhận diện Zalo/WebView qua user agent. Chrome/Safari ngoài ứng dụng tiếp tục dùng luồng tạo và tải thiệp hiện tại. `/open-browser/` dùng cùng màn hình; các nút mở ngoài và sao chép dẫn về `/`.
- `/zalo-test/` chuẩn bị sẵn ảnh JPEG 1368×2262 theo nội dung hiện tại. Bấm **Tải Thiệp Mời** sẽ gọi bảng chia sẻ hệ thống ngay trong thao tác bấm; chọn mục lưu ảnh/tệp nếu thiết bị có cung cấp. Hủy bảng chia sẻ sẽ giữ nguyên form.
- Nếu trình duyệt không hỗ trợ hoặc chặn chia sẻ file, hiển thị ảnh và hướng dẫn mở bằng Chrome/Safari để thử lại; nhấn giữ ảnh là phương án dự phòng.
- Luồng thử không kích hoạt tải blob và không báo đã lưu vào thư viện. Mở màn hình ảnh thử không ghi thêm lịch sử tải vào Supabase.
- Cần kiểm tra trên Zalo Android và iOS thật: tên người nhận/người mời đúng, ảnh lưu là toàn bộ thiệp (không phải ảnh chụp giao diện), độ phân giải đúng, quay lại giữ thông tin. Kiểm tra cả việc hủy chia sẻ và mở bằng Chrome/Safari khi Zalo không có menu lưu ảnh.
- Đường dẫn thử trên website chỉ có sau khi triển khai phiên bản này. Build local thành công chưa xác nhận khả năng lưu ảnh của Zalo.

## Hai phương án thử bổ sung

- `/zalo-download/`: chuẩn bị JPEG rồi submit form POST tới `/api/invitation-download`. Pages Function trả nguyên bytes ảnh bằng `Content-Disposition: attachment`; không dùng blob URL và không lưu ảnh vào database/storage. Zalo vẫn có thể không hỗ trợ tải response POST; cần thử trên máy thật. Ảnh tải xuống không đồng nghĩa tự vào thư viện ảnh.
- `/open-browser/`: nhận diện Zalo/Android WebView bằng user agent và chặn form tạo thiệp trong ứng dụng. Android có link Intent mở Chrome; nếu bị chặn hoặc không có Chrome thì dùng menu mở ngoài/copy link. Trình duyệt ngoài dùng luồng tải gốc. Nhận diện user agent không tuyệt đối, không thể buộc hệ điều hành mở app khi host chặn.
- API cần Cloudflare Pages Functions (thư mục `functions/` ở root repo); Git integration sẽ build cùng site. Vite `yarn dev` chỉ phục vụ frontend, không chạy API này. Không triển khai riêng `dist` bằng cách bỏ qua Functions.
- Kiểm tra handler: `node --test tests/invitation-download.test.js`. Sau deploy kiểm tra POST trả JPEG attachment; GET API phải trả 405 (không phải HTML SPA).
- Trên Zalo Android/iOS: thử tải đúng tên, đổi tên rồi tải lại, kiểm tra ảnh không phải screenshot; thử route mở ngoài, Chrome không được cài/chặn Intent, và đường `/` cũ.

## Gửi ảnh qua Zalo

- Trang `/` có ba nút trên mọi thiết bị: **Sao chép ảnh để gửi Zalo** (nút chính), **Chia sẻ ảnh qua Zalo**, **Tải Thiệp Mời**. Link thử cũ `/zalo-share/` hiện cùng nội dung; `/zalo-test/` và `/zalo-download/` giữ nút riêng.
- Ảnh được chuẩn bị trước khi bấm, vì Safari và bảng chia sẻ cần chạy ngay trong thao tác bấm. Sửa tên thì nút khóa tới khi có ảnh mới; trình duyệt không trả kết quả sau 5 giây thì nút mở khóa.
- **Sao chép:** PNG vào clipboard. Dán được hay không còn tùy ứng dụng Zalo.
- **Chia sẻ:** web không thể chọn sẵn Zalo để gửi kèm file.
  - Điện thoại (kể cả Android bật "Trang web cho máy tính"): mở bảng chia sẻ kèm JPEG. Không chia sẻ được file thì hiện ảnh để nhấn giữ.
  - Máy tính: sao chép PNG rồi gọi `zalo://`. Không sao chép được thì tải PNG; Zalo không mở thì có link Zalo Web.
- Mở `/` trong Zalo/Facebook vẫn hiện màn hình mở trình duyệt ngoài.
- `src/lib/canvasPolyfill.ts` bổ sung `roundRect` cho Safari/iOS trước 16 và Chrome/WebView trước 99; thiếu hàm này thì thiệp không vẽ được.
- Font nằm trong `src/assets/fonts` và khai báo ở `src/fonts.css`; trang không tải font từ Google. Đổi font trên thiệp thì thêm file, khai báo và giấy phép (`public/licenses`).
- Trước khi vẽ, thiệp chờ đủ bộ ký tự tiếng Việt để mạng chậm không làm sai font trong ảnh gửi đi.
- Chia sẻ và sao chép ảnh chỉ chạy trên HTTPS hoặc `localhost`.

## Build sản phẩm

```bash
yarn build
```

Thư mục `dist/` sau khi build có thể triển khai trực tiếp lên Vercel, Netlify, Cloudflare Pages hoặc bất kỳ static host nào.
