# Ôn tập Học kì 1 Lớp 8 — Kết nối tri thức với cuộc sống

Web ôn tập trắc nghiệm đơn giản, sáng và dễ thao tác dành cho học sinh **Lớp 8 (HK1)** theo bộ SGK **Kết nối tri thức với cuộc sống**.

## 10 môn học (300 câu hỏi)
- **Toán 8** (30 câu)
- **Ngữ văn 8** (30 câu)
- **KHTN 8 (Vật lí)** (30 câu)
- **KHTN 8 (Hóa học)** (30 câu)
- **KHTN 8 (Sinh học)** (30 câu)
- **Lịch sử & Địa lí 8** (30 câu)
- **Tiếng Anh 8 — Global Success** (30 câu)
- **Tin học 8** (30 câu)
- **Công nghệ 8** (30 câu)
- **GDCD 8** (30 câu)

## Chế độ làm bài
- **3 mức thời gian**: 10 phút (10 câu), 15 phút (15 câu), 30 phút (30 câu)
- **3 phân bậc độ khó**: **Dễ** (Nhận biết), **Vừa** (Thông hiểu), **Khá** (Vận dụng)
- Mỗi lần làm đề đều **xáo trộn câu hỏi và đáp án**
- **Nộp bài xem điểm thang 10**, lọc riêng câu làm sai và đọc **giải thích chi tiết**
- **Lưu lịch sử điểm** tự động lên **Firebase Cloud Firestore** (lịch sử chung cho tất cả mọi người, có lọc theo môn học và tìm theo tên/lớp) đồng thời lưu dự phòng bằng `localStorage`
- **Phím tắt**: `←` / `→` chuyển câu • `1`–`4` chọn đáp án • `Enter` sang câu tiếp
- Hỗ trợ giao diện **Sáng / Tối** và tối ưu cho cả máy tính lẫn điện thoại

## Cấu hình Firebase
- Dự án Firebase: `lop8-kntt-quiz` (Cloud Firestore, region `asia-southeast1`)
- File cấu hình web: `firebase-config.js`
- Quy tắc bảo mật Firestore: `firestore.rules` (chỉ cho phép đọc lịch sử chung và thêm bài làm mới hợp lệ; cấm sửa/xóa)
