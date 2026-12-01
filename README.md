# ACTA 2026 — Bộ Tạo Thiệp Mời (Invitation Generator)

Ứng dụng độc lập giúp Ban phụng sự và Lãnh đạo Liên minh ACTA tạo nhanh **Thư Mời Đại hội ACTA 2026 & Tiệc mừng Hành trình 7 năm** từ phôi chuẩn có chữ ký Chủ tịch và mộc đỏ ACTA.

## Tính năng chính
- **Thay thế tên người nhận** vào vị trí `Ông/Bà` (hỗ trợ chọn nhanh danh xưng `Ông`, `Bà`, `Ông/Bà`, `Anh`, `Chị`, `Quý Đối tác` hoặc gõ tự do).
- **Thay thế tên người mời** vào vị trí `Trần Anh Thư` trong câu *"Khách mời đặc biệt của lãnh đạo {Tên người mời} và Ban phụng sự Liên minh ACTA đến tham dự chương trình"*.
- **Xem trước trực tiếp 1:1 (Canvas HD `1368×2048`)** — tự động căn giữa, tự co chữ khi tên dài và tự co giãn 2 đường chỉ vàng hai bên tên người nhận.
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
- `/zalo-test/` chuẩn bị sẵn ảnh JPEG 1368×2048 theo nội dung hiện tại. Bấm **Tải Thiệp Mời** sẽ gọi bảng chia sẻ hệ thống ngay trong thao tác bấm; chọn mục lưu ảnh/tệp nếu thiết bị có cung cấp. Hủy bảng chia sẻ sẽ giữ nguyên form.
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

## Thử chia sẻ ảnh qua Zalo

- `/zalo-share/` thêm nút **Chia sẻ ảnh qua Zalo**. Web không thể chọn sẵn Zalo để gửi kèm file ảnh, nên nút chạy theo thiết bị:
  - Điện thoại: mở bảng chia sẻ hệ thống kèm ảnh JPEG, người dùng chọn Zalo (nếu Zalo có trong bảng) rồi chọn người nhận. Nếu trình duyệt không chia sẻ được file thì hiện ảnh để nhấn giữ; trong Zalo/Facebook có thêm nút mở trình duyệt ngoài (phải nhập lại tên). Android bật "Trang web cho máy tính" cũng dùng luồng này.
  - Máy tính: sao chép ảnh PNG, gọi `zalo://` để mở ứng dụng; người dùng chọn người nhận rồi dán ảnh. Nếu Zalo không mở thì có link Zalo Web. Nếu không sao chép được ảnh thì tự chuyển sang tải PNG.
  - Nếu bảng chia sẻ không trả kết quả sau 5 giây, nút mở khóa để bấm lại.
  - Điện thoại có thêm nút phụ **Sao chép ảnh để gửi Zalo** (PNG chuẩn bị sẵn trước khi bấm). Trang chỉ biết ảnh đã vào clipboard; cần thử dán vào Zalo trên Android và iPhone thật.
- Ở route này, trên máy tính **Sao chép ảnh để gửi Zalo** là nút chính; nút tải là nút phụ. Trang `/` không đổi.
- `src/lib/canvasPolyfill.ts` bổ sung `roundRect` cho Safari/iOS trước 16 và Chrome/WebView trước 99. Hiện chỉ bật ở `/zalo-share/`.
- `/zalo-share/` chờ đủ bộ ký tự tiếng Việt (`src/lib/invitationFonts.ts`) trước khi vẽ thiệp, để mạng chậm không làm sai font trong ảnh gửi đi. Các route khác chưa dùng bước này.
- Chia sẻ và sao chép ảnh chỉ chạy trên HTTPS hoặc `localhost`. Cần thử trên Android và iPhone thật qua đường dẫn HTTPS.

## Build sản phẩm

```bash
yarn build
```

Thư mục `dist/` sau khi build có thể triển khai trực tiếp lên Vercel, Netlify, Cloudflare Pages hoặc bất kỳ static host nào.
