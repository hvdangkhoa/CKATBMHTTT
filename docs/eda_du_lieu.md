# Báo cáo dữ liệu và EDA (Bước 2 — Đề tài DT083)

- **Manifest đầy đủ:** [manifest.csv](file:///c:/Hako/CK%20ATBMHTTT/Code/data/manifest.csv) (`12866` đoạn dữ liệu, không trùng SHA-256)
- **Manifest tệp gốc:** [raw_sources.csv](file:///c:/Hako/CK%20ATBMHTTT/Code/sandbox/raw_sources.csv) (`72` tệp gốc độc lập, tổng `434.81` MB)
- **Cấu hình:** [config.yaml](file:///c:/Hako/CK%20ATBMHTTT/Code/config.yaml) (`seed = 42`)
- **Thống kê loại trùng:** [dedup_stats.json](file:///c:/Hako/CK%20ATBMHTTT/Code/data/dedup_stats.json)
- **Thống kê chất lượng:** [data_quality_summary.json](file:///c:/Hako/CK%20ATBMHTTT/Code/data/data_quality_summary.json)

---

## 1. Nguồn dữ liệu và các điểm thay thế so với bài báo gốc

| Loại tệp | Số tệp gốc | Dung lượng (MB) | Nguồn trong paper (Bảng 2) | Nguồn sử dụng thực tế | Giấy phép | Ghi chú thay thế |
|---|---:|---:|---|---|---|---|
| `bin` | 12 | 70.23 | `%SystemRoot%\System32` (Win10 x64), `/sbin` (Ubuntu 16.04) | Windows System32 DLL | Microsoft Windows System Binary (local read-only copy, academic use) | None (khop Bang 2: %SystemRoot%\System32) |
| `img` | 12 | 54.73 | COCO Dataset, Microsoft RGB-D 7 Scenes | Wikimedia Commons Featured Pictures | CC BY-SA 3.0; CC BY-SA 4.0; Public domain | Thay the COCO/Microsoft 7-Scenes (endpoint COCO loi SSL va anh trung binh ~150 KB qua nho so voi doan 1024 KB; 7-Scenes dung luong rat lon) bang anh JPEG do phan giai cao cong khai tu Wikimedia Commons. |
| `mp3` | 12 | 76.80 | Classical music symphonies | Archive.org Musopen Classical Music Collection | Public Domain / CC0 | Khop mo ta Bang 2 (Classical music symphonies) su dung bo suu tap nhac co dien cong khai Musopen tren Archive.org. |
| `pdf` | 12 | 61.45 | ArXiv.org e-Print Archive | arXiv.org e-Print Archive | arXiv.org perpetual non-exclusive license | None (khop Bang 2: ArXiv.org e-Print Archive) |
| `txt` | 12 | 63.11 | Project Gutenberg | Project Gutenberg | Public Domain / Project Gutenberg License | Khop Bang 2 (Project Gutenberg); ghep nhieu tac pham doc lap khong trung vao moi tep nguon (~5-6 MB) de ban nen BZIP2 dat >= 1024 KB. |
| `video` | 12 | 108.49 | YouTube-8M | Archive.org NASA Public Domain Videos | Public Domain | Thay the YouTube-8M (bo du lieu quy mo hang TB) bang video MP4 Public Domain tu bo suu tap NASA/Prelinger tren Archive.org. |

### Thay thế phương pháp nén/mã hóa so với Bảng 1 của bài báo
- **Mã hóa (lớp `1` — `encrypted`):** Đủ cả **6/6** thuật toán theo Bảng 1 (`aes128`, `aes192`, `aes256`, `camellia128`, `camellia192`, `camellia256`), chế độ CBC + PKCS7, mỗi cặp `(source_id, method)` có khóa/IV dẫn xuất xác định từ `seed = 42` bằng SHA-512.
- **Nén (lớp `0` — `compressed`):** Dùng **3/4** thuật toán chuẩn (`zip`, `bzip2`, `gzip`). **RAR được bỏ/thay thế** do trên máy chưa có công cụ tạo RAR mã nguồn mở hợp lệ (đã được người dùng xác nhận).

---

## 2. Kiểm tra chất lượng dữ liệu và loại trùng SHA-256

| Kiểm tra | Kết quả |
|---|---|
| Giá trị null ở cột bắt buộc | `0` |
| SHA-256 trùng lặp (toàn bộ manifest) | `0` |
| SHA-256 trùng lặp (trong từng kích thước) | `0` |
| Cân bằng lớp 50/50 ở mọi `(size_kb, file_type)` | `True` |
| Số `source_file` tối thiểu ở mọi `(size_kb, file_type)` | `12` (đạt `>= 10` cho 10-fold GroupKFold) |
| Kiểm tra mẫu tệp trên đĩa (số tệp kiểm / lỗi) | `12866 / 0` |

### Thống kê cắt đoạn, loại trùng và phân bổ theo kích thước

| Kích thước | Đoạn ứng viên | Trùng đã loại | Đoạn đã chọn | Lớp 0 / Lớp 1 | Số `source_file` | TB đoạn / `source_file` |
|---|---:|---:|---:|---|---|---:|
| 64 KB | 55308 | 0 | 5760 | 2880 / 2880 | 72 (min 12/loại) | 80.0 |
| 128 KB | 27491 | 0 | 3456 | 1728 / 1728 | 72 (min 12/loại) | 48.0 |
| 256 KB | 13565 | 0 | 1728 | 864 / 864 | 72 (min 12/loại) | 24.0 |
| 512 KB | 6636 | 0 | 1148 | 574 / 574 | 72 (min 12/loại) | 15.9 |
| 1024 KB | 3138 | 0 | 774 | 387 / 387 | 72 (min 12/loại) | 10.8 |

> **Nhận xét về nguy cơ rò rỉ train–test:** Ở `64 KB`, mỗi tệp gốc sinh trung bình gần `80` đoạn dữ liệu thuộc cả 2 lớp nén/mã hóa và 9 biến thể thuật toán. Nếu chia ngẫu nhiên ở mức đoạn (Cách A như trong paper), rất nhiều đoạn có cùng `source_file` sẽ xuất hiện đồng thời trong cả train và test. Bước 4 sẽ đo trực tiếp chênh lệch giữa Cách A (`RepeatedStratifiedKFold`) và Cách B (`GroupKFold` / `StratifiedGroupKFold` theo `source_file`).

---

## 3. Phân tích EDA sơ bộ

### 3.1. Tỷ lệ nén trung bình (`variant_bytes / raw_bytes`)

| Loại tệp | ZIP (DEFLATE-6) | BZIP2 (level 9) | GZIP (level 6) |
|---|---:|---:|---:|
| `bin` | 0.4433 | 0.4124 | 0.4433 |
| `img` | 0.9868 | 0.9794 | 0.9868 |
| `mp3` | 0.9969 | 0.9946 | 0.9969 |
| `pdf` | 0.9249 | 0.9049 | 0.9248 |
| `txt` | 0.3733 | 0.2704 | 0.3733 |
| `video` | 0.9870 | 0.9904 | 0.9870 |

Tệp `txt` nén mạnh nhất (nhiều cấu trúc lặp), tiếp đến `bin`; trong khi `mp3`, `img`, `video`, `pdf` vốn đã chứa luồng dữ liệu nén nên tỷ lệ nén gần `1.0` (thậm chí > `1.0` nhẹ với header nén).

### 3.2. Shannon entropy (bit/byte) — 64 KB và 1024 KB

| Kích thước | Loại tệp | Lớp | Số đoạn | Mean | SD | Min | Max |
|---|---|---|---:|---:|---:|---:|---:|
| 64 KB | `bin` | `compressed` | 480 | 7.989916 | 0.010665 | 7.886217 | 7.996916 |
| 64 KB | `bin` | `encrypted` | 480 | 7.997187 | 0.000253 | 7.996226 | 7.997778 |
| 64 KB | `img` | `compressed` | 480 | 7.984014 | 0.013317 | 7.956597 | 7.997618 |
| 64 KB | `img` | `encrypted` | 480 | 7.997191 | 0.000254 | 7.996405 | 7.997918 |
| 64 KB | `mp3` | `compressed` | 480 | 7.996024 | 0.001408 | 7.985373 | 7.997661 |
| 64 KB | `mp3` | `encrypted` | 480 | 7.997199 | 0.000243 | 7.996461 | 7.997893 |
| 64 KB | `pdf` | `compressed` | 480 | 7.993420 | 0.005504 | 7.962601 | 7.997566 |
| 64 KB | `pdf` | `encrypted` | 480 | 7.997192 | 0.000246 | 7.996458 | 7.997915 |
| 64 KB | `txt` | `compressed` | 480 | 7.990215 | 0.008293 | 7.941486 | 7.997113 |
| 64 KB | `txt` | `encrypted` | 480 | 7.997186 | 0.000245 | 7.996558 | 7.998003 |
| 64 KB | `video` | `compressed` | 480 | 7.995900 | 0.003915 | 7.950000 | 7.997675 |
| 64 KB | `video` | `encrypted` | 480 | 7.997179 | 0.000249 | 7.996330 | 7.997989 |
| 1024 KB | `bin` | `compressed` | 61 | 7.997593 | 0.001494 | 7.989852 | 7.999185 |
| 1024 KB | `bin` | `encrypted` | 61 | 7.999824 | 0.000017 | 7.999788 | 7.999853 |
| 1024 KB | `img` | `compressed` | 72 | 7.988518 | 0.011859 | 7.961591 | 7.999756 |
| 1024 KB | `img` | `encrypted` | 72 | 7.999825 | 0.000016 | 7.999788 | 7.999860 |
| 1024 KB | `mp3` | `compressed` | 72 | 7.999006 | 0.000484 | 7.998347 | 7.999753 |
| 1024 KB | `mp3` | `encrypted` | 72 | 7.999823 | 0.000013 | 7.999794 | 7.999853 |
| 1024 KB | `pdf` | `compressed` | 66 | 7.997641 | 0.002109 | 7.990127 | 7.999660 |
| 1024 KB | `pdf` | `encrypted` | 66 | 7.999823 | 0.000017 | 7.999765 | 7.999863 |
| 1024 KB | `txt` | `compressed` | 44 | 7.996065 | 0.004308 | 7.987341 | 7.999287 |
| 1024 KB | `txt` | `encrypted` | 44 | 7.999824 | 0.000016 | 7.999790 | 7.999850 |
| 1024 KB | `video` | `compressed` | 72 | 7.999180 | 0.000836 | 7.996033 | 7.999800 |
| 1024 KB | `video` | `encrypted` | 72 | 7.999826 | 0.000015 | 7.999796 | 7.999853 |

### 3.3. Shannon entropy ở 64 KB theo từng phương pháp

| Phương pháp | Lớp | Số đoạn | Mean | SD | Min | Max |
|---|---|---:|---:|---:|---:|---:|
| `bzip2` | `compressed` | 1008 | 7.992781 | 0.007235 | 7.941486 | 7.997661 |
| `gzip` | `compressed` | 936 | 7.990927 | 0.009965 | 7.932718 | 7.997675 |
| `zip` | `compressed` | 936 | 7.990945 | 0.010193 | 7.886217 | 7.997563 |
| `aes128` | `encrypted` | 504 | 7.997198 | 0.000257 | 7.996419 | 7.997989 |
| `aes192` | `encrypted` | 504 | 7.997182 | 0.000249 | 7.996330 | 7.997915 |
| `aes256` | `encrypted` | 504 | 7.997187 | 0.000248 | 7.996525 | 7.997918 |
| `camellia128` | `encrypted` | 504 | 7.997199 | 0.000246 | 7.996463 | 7.998003 |
| `camellia192` | `encrypted` | 432 | 7.997189 | 0.000238 | 7.996539 | 7.997778 |
| `camellia256` | `encrypted` | 432 | 7.997176 | 0.000250 | 7.996226 | 7.997857 |

---

## 4. Biểu đồ EDA

1. [eda_segment_counts.png](file:///c:/Hako/CK%20ATBMHTTT/results/eda/eda_segment_counts.png) — Số lượng đoạn theo kích thước và phương pháp nén/mã hóa.
2. [eda_entropy_64kb.png](file:///c:/Hako/CK%20ATBMHTTT/results/eda/eda_entropy_64kb.png) — Phân bố Shannon entropy ở 64 KB theo loại tệp và lớp.
3. [eda_compression_ratio.png](file:///c:/Hako/CK%20ATBMHTTT/results/eda/eda_compression_ratio.png) — Tỷ lệ kích thước sau nén trung bình theo loại tệp và thuật toán.
