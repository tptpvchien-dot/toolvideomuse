# 🎬 Muse Director Studio (Tool Video Muse) — Protected Edition

> **⚠️ BẢN QUYỀN ĐỘC QUYỀN (PROPRIETARY SOFTWARE — ALL RIGHTS RESERVED)**
> Copyright (c) 2026 **Muse Director Studio (All Rights Reserved)**.
> Phần mềm này được bảo vệ bản quyền và mã hóa toàn bộ lõi thực thi trong `runtime/muse.vault`.
> Nghiêm cấm sao chép, chỉnh sửa, dịch ngược, gỡ rối mã, bẻ khóa 2FA hoặc sử dụng các công cụ AI (Codex, Antigravity, Cursor, Copilot...) để tạo ra công cụ tương tự. Xem chi tiết tại [`LICENSE`](./LICENSE) và [`SECURITY.md`](./SECURITY.md).

---

## ✨ Tính năng chính
- **Đạo diễn AI & Đồng nhất nhân vật (Consistency Bible)**: Ý tưởng → Kịch bản phân cảnh → Tạo ảnh Banana 3 → Tạo Video Muse → Ghép Video FFmpeg.
- **Multi-Profile Chromium**: Quản lý nhiều tài khoản Muse độc lập, tự động lưu phiên đăng nhập và chạy song song.
- **Tự động cài đặt Chromium & FFmpeg**: Không cần cài FFmpeg thủ công; tự động tải Playwright Chromium hoặc fallback sang Chrome/Edge có sẵn.
- **Bảo mật bản quyền trực tuyến (1 Key / 1 Máy tính / 1 Trình duyệt)**: Mỗi mã kích hoạt được khóa cứng trực tuyến theo phần cứng máy tính và duy nhất 1 trình duyệt (không thể dùng chung dù chung IP/mạng, không reset thời gian khi cài lại, tính thời hạn từ lần kích hoạt đầu tiên).

---

## 🚀 Hướng dẫn cài đặt & sử dụng

### Yêu cầu hệ thống
- [Node.js](https://nodejs.org/) phiên bản **18 trở lên** (khuyên dùng bản LTS).
- Kết nối Internet để kích hoạt và xác thực bản quyền trực tuyến.

### Cách 1: Tải trực tiếp file ZIP trên Windows (Khuyên dùng — không cần cài Git)
1. Bấm nút xanh **`<> Code`** ở đầu trang GitHub → chọn **`Download ZIP`**.
2. Giải nén thư mục vừa tải về.
3. Nhấn đúp vào **`Start_Muse_Tool.bat`**.
   - Lần đầu tiên chạy, script sẽ tự động cài đặt `node_modules` và trình duyệt Chromium.
   - Sau đó tự động mở giao diện tại `http://localhost:3456`.
4. Nhập **Mã kích hoạt 2FA** chính chủ do Tác giả cấp.
5. Để tắt server: nhấn đúp vào **`Stop_Muse_Tool.bat`**.

### Cách 2: Tải & chạy nhanh bằng PowerShell trên Windows (không cần cài Git)
Mở **Windows PowerShell** tại thư mục muốn lưu, dán và chạy lệnh sau:
```powershell
Invoke-WebRequest "https://github.com/tptpvchien-dot/toolvideomuse/archive/refs/heads/main.zip" -OutFile "toolvideomuse.zip"
Expand-Archive "toolvideomuse.zip" -DestinationPath . -Force
Remove-Item "toolvideomuse.zip"
cd toolvideomuse-main
.\Start_Muse_Tool.bat
```

### Cách 3: Clone bằng Git (nếu máy đã cài Git)
```bash
git clone https://github.com/tptpvchien-dot/toolvideomuse
cd toolvideomuse
```
Sau đó chạy **`Start_Muse_Tool.bat`** (Windows) hoặc **`chmod +x Start_Muse_Tool.sh && ./Start_Muse_Tool.sh`** (macOS/Linux).

---

## 🔒 Lưu ý toàn vẹn bản quyền
- **Không chỉnh sửa** các tệp `LICENSE`, `package.json`, `server.js`, `runtime/core.js` hoặc `runtime/muse.vault`.
- Hệ thống tự động kiểm tra chữ ký mật mã khi khởi động; mọi can thiệp trái phép sẽ khiến ứng dụng từ chối chạy.
