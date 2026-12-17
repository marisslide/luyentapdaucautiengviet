# Hướng dẫn Cài đặt, Vận hành và Triển khai
## Ứng dụng: Luyện Tập Dấu Câu Tiếng Việt (Lớp 2 & Lớp 3 – Kết nối tri thức với cuộc sống)

### 1. Kiến trúc hệ thống
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons.
- **Backend**: Express (`server.ts`) quản lý xác thực học sinh/giáo viên (`scrypt` + HMAC Bearer token), ngân hàng câu hỏi, lưu trữ kết quả luyện tập (`data/store.json`), thống kê kỹ năng và xuất báo cáo CSV.
- **Tệp cấu hình tham khảo Firebase**: Thư mục gốc có sẵn `firebase-blueprint.json` và `firestore.rules` để nhà trường/IT sử dụng nếu chuyển sang hạ tầng Firebase Hosting + Cloud Firestore.

---

### 2. Cài đặt và Chạy tại máy cục bộ (Local)
1. Cài đặt thư viện:
   ```bash
   npm install
   ```
2. Sao chép tệp môi trường mẫu:
   ```bash
   cp .env.example .env
   ```
   - `TEACHER_ADMIN_PASSCODE`: Đặt mật mã cho Quản trị viên / Giáo viên (tùy chọn; nếu bỏ trống, hệ thống sẽ hiển thị biểu mẫu thiết lập mật mã lần đầu ngay khi mở trang Giáo viên).
   - `SESSION_SECRET`: Chuỗi bí mật ký phiên đăng nhập (tối thiểu 16 ký tự).
3. Chạy ứng dụng chế độ phát triển:
   ```bash
   npm run dev
   ```
   Truy cập `http://localhost:3000`.
4. Build và chạy bản hoàn chỉnh:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

---

### 3. Thông tin lớp học khởi tạo mặc định
- **Lớp 2A** (`Khối 2`): Mã lớp `KNT2`
- **Lớp 3A** (`Khối 3`): Mã lớp `KNT3`

Học sinh nhập **Mã học sinh** (ví dụ `HS201`), chọn **Lớp**, nhập **Mã lớp** (`KNT2` hoặc `KNT3`) là có thể vào học ngay. Giáo viên có thể tạo thêm lớp, cấp mã PIN riêng cho từng học sinh hoặc khóa/mở tài khoản trong **Trang Giáo viên**.

---

### 4. Hướng dẫn triển khai lên Firebase Hosting & Cloud Firestore (Tùy chọn mở rộng)
Nếu nhà trường muốn triển khai trên hạ tầng Google Firebase:
1. Tạo dự án trên [Firebase Console](https://console.firebase.google.com/), bật **Cloud Firestore** và **Firebase Authentication** (Google Sign-In).
2. Sử dụng cấu trúc dữ liệu trong `firebase-blueprint.json` để khởi tạo các collection: `students`, `classes`, `questions`, `learningSessions`, `studentAnswers`, `skillStatistics`, `teachers`.
3. Áp dụng bộ quy tắc bảo mật từ `firestore.rules`:
   ```bash
   firebase login
   firebase init hosting firestore
   firebase deploy --only firestore:rules
   npm run build
   firebase deploy --only hosting
   ```
4. Không lưu mật mã/PIN học sinh dạng văn bản thô trên Firestore; dùng Firebase Cloud Functions để xác thực mã PIN bằng `scrypt` và cấp Custom Token.
