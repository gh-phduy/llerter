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

## Build sản phẩm (Static)

```bash
yarn build
```

Thư mục `dist/` sau khi build có thể triển khai trực tiếp lên Vercel, Netlify, Cloudflare Pages hoặc bất kỳ static host nào.
