# KTV Studio — Desktop Solo Karaoke

Phần mềm hát karaoke desktop cho Windows & macOS xây dựng bằng **Electron + React + TypeScript + Tailwind CSS v4 + Web Audio API**.

## Tính năng chính

- **Kết hợp YouTube Karaoke & LRC Studio**:
  - Tìm kiếm bài Karaoke YouTube trực tiếp trong app hoặc dán link YouTube để hát ngay.
  - Hỗ trợ mở file nhạc beat (`.mp3`, `.wav`, `.m4a`, `.ogg`, `.flac`) từ máy và tự động nhận diện file lời `.lrc` cùng thư mục (hoặc chọn file `.lrc` riêng).
  - Có sẵn 2 bài Demo LRC kèm nhạc đệm synth để hát thử và test hiệu ứng micro ngay khi mở app.
- **Xử lý giọng hát trực tiếp (Web Audio API)**:
  - Bật/tắt Micro, chọn thiết bị Micro đầu vào, thanh đo tín hiệu VU thời gian thực.
  - Bộ chỉnh **Echo**, **Reverb**, **Âm lượng Micro**, **Âm lượng Nhạc** độc lập.
  - Chế độ **Nghe giọng trực tiếp (Monitor)** dành cho tai nghe.
- **Thu âm & Quản lý bản thu**:
  - Thu âm giọng hát kèm hiệu ứng Echo/Reverb thành file `.webm`, tự động lưu vào thư mục người dùng, nghe lại ngay trong tab **Thu âm** hoặc mở thư mục chứa file.
- **Hàng chờ bài hát (Queue)**:
  - Thêm bài, ưu tiên hát tiếp, sắp xếp thứ tự lên/xuống, chuyển bài nhanh.
- **Chế độ Toàn màn hình (TV Mode)**:
  - Phím tắt `F11` (hoặc nút **TV Mode**), tự động ẩn thanh điều khiển khi chuột đứng yên, kèm 3 chủ đề ánh sáng sân khấu phản ứng theo âm thanh.

## Chạy ứng dụng

```bash
npm.cmd install
npm.cmd run dev
```

## Đóng gói file cài đặt (Windows / macOS)

```bash
npm.cmd run build:win   # Tạo file cài đặt NSIS & Portable (.exe)
npm.cmd run build:mac   # Tạo file cài đặt DMG & ZIP
```
