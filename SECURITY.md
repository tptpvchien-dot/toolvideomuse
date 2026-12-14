# Chính sách Bảo mật & Bản quyền — Muse Director Studio

## 1. Bản quyền độc quyền
Phần mềm **Muse Director Studio (Tool Video Muse)** được bảo vệ theo giấy phép độc quyền (**All Rights Reserved**, xem chi tiết tại file `LICENSE`).
- Phần mềm **không phải mã nguồn mở**.
- Mọi hành vi dịch ngược, giải mã gói `runtime/muse.vault`, chỉnh sửa mã bằng công cụ AI (Codex, Antigravity, Cursor, Copilot...) hoặc phát triển công cụ tương tự đều bị nghiêm cấm.

## 2. Cơ chế bảo vệ tích hợp
- **Encrypted Runtime Vault (`runtime/muse.vault`)**: Toàn bộ mã nguồn xử lý nghiệp vụ, hệ thống xác thực 2FA (`auth_hashes.json`), kịch bản AI Director, tự động hóa Playwright và giao diện người dùng được nén và mã hóa **AES-256-CBC + HMAC-SHA256** (Encrypt-then-MAC).
- **Cryptographic Copyright Binding**: Khóa giải mã được dẫn xuất động từ chữ ký SHA-256 của tệp `LICENSE`, thông tin chủ sở hữu trong `package.json` và tệp khởi chạy `server.js`. Bất kỳ sửa đổi nào đối với bản quyền hoặc tệp hệ thống sẽ vô hiệu hóa phần mềm ngay lập tức.
- **Anti-Debug & Anti-Preload**: Chặn các cờ gắn trình gỡ lỗi (`--inspect`, `--inspect-brk`) và chèn mã ngoài qua `NODE_OPTIONS`.
- **Xác thực 2FA dùng một lần**: Chỉ các mã kích hoạt hợp lệ do Tác giả phát hành mới có thể mở khóa thiết bị.

## 3. Báo cáo vi phạm bản quyền / lỗ hổng bảo mật
Nếu phát hiện bản sao trái phép, hành vi bẻ khóa hoặc lỗ hổng bảo mật, vui lòng liên hệ trực tiếp Chủ sở hữu bản quyền của dự án này.
