# Pianora – Phòng tập piano

Ứng dụng web tự học piano chạy **100% cục bộ / ngoại tuyến (PWA)** với:

- **36 bài học có lộ trình** (12 Cơ bản, 12 Trung cấp, 12 Nâng cao)
- **36 bài luyện ngón & rải hợp âm chuyên biệt** (Hanon, gam trưởng/thứ/sắc thái, hợp âm & thế đảo, arpeggio 1–2 quãng tám, Alberti Bass, Valse, mẫu Pop Ballad 1–5–8–9–10, Canon, quãng tám, tremolo, đa nhịp 3:2, Jazz Voicing ii–V–I)
- **38 tác phẩm cổ điển & nhạc trẻ** (*Moonlight Sonata Op. 27 nº 2*, *Für Elise*, *Menuet en Sol*, *Greensleeves*, *Prélude BWV 846*, *Sonata K.545*, *Rondo alla turca*, *Gymnopédie nº 1*, *Canon*…)
- **12 mô hình âm thanh piano (Yamaha, Kawai, Steinway, DSP thuần)** kèm tải & lưu offline các bộ mẫu mã nguồn mở thật trong IndexedDB:
  - *Yamaha C5 · Salamander Grand V3* (CC-BY 3.0, Alexander Holm)
  - *Kawai Upright KW · FreePats* (CC0 1.0)
  - *Kawai Grand · VCSL Player POV* (CC0 1.0, Versilian Studios)
  - Hỗ trợ mẫu riêng (`.wav/.mp3/.flac/.ogg`) và đàn USB MIDI (`Yamaha CLP-545`/Kawai/GM)
- **Mô phỏng bàn tay piano 3D** với chiều dài từng đốt cố định, góc gập liên kết và động tác chuẩn bị cho các nốt tiếp theo. Khi thế bấm vượt tầm tay hoặc số ngón mâu thuẫn, dấu tròn trên phím chỉ nốt chưa thể chạm tới. Có các chế độ *Minh họa*, *3D Trong suốt* và *Chỉ chấm ngón*.
- **Khắc nốt chuẩn & thanh nốt rơi dài rõ** (`1×` / `1,6×` / `2,1×` / `2,6×` tùy chỉnh)
- **Nhập sheet nhạc & tự chuyển thành bài luyện tập**: `.musicxml / .xml`, `.mxl` (MuseScore nén), `.mid / .midi` (lượng tử hóa thông minh 1/32 + liên ba, đọc pedal `CC64`, khóa biểu `FF 59`), `.abc` (tệp hoặc dán văn bản), và xem trước `.pdf`/ảnh sheet. Tự phân tay, gợi ý ngón DP, nhận diện hợp âm, đánh dấu ô khó và sinh **Kế hoạch tập** từng bước.

## Chạy ngoại tuyến trên máy
Nhấp đúp `Pianora.html` để mở trực tiếp trong Chrome, Edge, Firefox hoặc Safari.

## Build bản web (PWA + GitHub Pages)
```bash
npm test           # Kiểm tra tư thế và chuyển động bàn tay
npm run build      # Xuất bản web hoàn chỉnh ra thư mục dist/
npm run preview    # Chạy thử tại http://localhost:8765
```

Mỗi khi push lên nhánh `main`, GitHub Actions (`.github/workflows/deploy-pages.yml`) sẽ tự động build thư mục `dist/` và triển khai lên **GitHub Pages** (vào *Settings → Pages → Source: GitHub Actions*).

## Giấy phép
- Phông chữ `Inter` và `Noto Music`: SIL Open Font License 1.1 (chi tiết trong `Pianora-HUONG-DAN.txt`).
- Bộ mẫu ngoại tuyến mặc định `TimGM6mb`: GPL v2.
- Bộ mẫu mở tải thêm: Salamander Grand Piano (CC-BY 3.0), FreePats Upright KW & VCSL Kawai Grand (CC0 1.0).
