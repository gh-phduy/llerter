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

- `/` giữ nguyên luồng tải hiện tại.
- `/zalo-test/` chuẩn bị sẵn ảnh JPEG 1368×2048 theo nội dung hiện tại. Bấm **Tải Thiệp Mời** sẽ gọi bảng chia sẻ hệ thống ngay trong thao tác bấm; chọn mục lưu ảnh/tệp nếu thiết bị có cung cấp. Hủy bảng chia sẻ sẽ giữ nguyên form.
- Nếu trình duyệt không hỗ trợ hoặc chặn chia sẻ file, hiển thị ảnh và hướng dẫn mở bằng Chrome/Safari để thử lại; nhấn giữ ảnh là phương án dự phòng.
- Luồng thử không kích hoạt tải blob và không báo đã lưu vào thư viện. Mở màn hình ảnh thử không ghi thêm lịch sử tải vào Supabase.
- Cần kiểm tra trên Zalo Android và iOS thật: tên người nhận/người mời đúng, ảnh lưu là toàn bộ thiệp (không phải ảnh chụp giao diện), độ phân giải đúng, quay lại giữ thông tin. Kiểm tra cả việc hủy chia sẻ và mở bằng Chrome/Safari khi Zalo không có menu lưu ảnh.
- Đường dẫn thử trên website chỉ có sau khi triển khai phiên bản này. Build local thành công chưa xác nhận khả năng lưu ảnh của Zalo.

## Build sản phẩm (Static)

```bash
yarn build
```

Thư mục `dist/` sau khi build có thể triển khai trực tiếp lên Vercel, Netlify, Cloudflare Pages hoặc bất kỳ static host nào.
