# Tóm tắt kết quả thực nghiệm (Dùng cho giai đoạn viết báo cáo Word — Đề tài DT083)

> Mọi con số dưới đây đều truy nguyên trực tiếp từ script, config (`seed = 42`) và raw log/CSV trong `Code/` và `results/`. Không chỉnh sửa hay làm tròn tùy tiện.

---

## 1. Môi trường và Cấu hình thực nghiệm

- **Nguồn log:** [Code/env_info.json](file:///c:/Hako/CK%20ATBMHTTT/Code/env_info.json), [Code/config.yaml](file:///c:/Hako/CK%20ATBMHTTT/Code/config.yaml), [Code/requirements.txt](file:///c:/Hako/CK%20ATBMHTTT/Code/requirements.txt)
- **Phần cứng:** `12th Gen Intel(R) Core(TM) i5-12450HX` (8 physical cores / 12 logical threads, max 2.4 GHz), RAM `11.78 GB` (`12,649,881,600` bytes), `Windows 11` x64.
- **Phần mềm đã khóa:** `Python 3.14.6`, `numpy==2.5.4`, `scipy==1.18.1`, `pandas==3.0.6`, `scikit-learn==1.9.1`, `xgboost==3.4.1`, `cryptography==50.0.2`, `matplotlib==3.11.2`, `pytest==9.1.1`.
- **Kiểm thử tự động:** `pytest -v Code/tests` đạt **12/12 PASSED** (unit, integration, và 5 nhóm negative test: file rỗng, file quá ngắn `< 2,500 B`, file hỏng/thiếu, dữ liệu ngẫu nhiên thuần, archive ZIP/BZIP2/GZIP hợp lệ).

---

## 2. Xác minh 4 điểm kiểm chứng của bài báo (Bước 1)

Nguồn chi tiết: [docs/phieu_tai_lap.md](file:///c:/Hako/CK%20ATBMHTTT/docs/phieu_tai_lap.md). Cả 4 điểm đều được **xác nhận đúng**:

1. **Rò rỉ train–test theo tệp gốc:** CSV gốc của tác giả (`final64.csv`–`final1024.csv`) không có cột định danh tệp gốc và notebook dùng `RepeatedStratifiedKFold(10, 3)` chia ngẫu nhiên ở mức đoạn. Thực nghiệm đối chứng Split A vs Split B của ta cho thấy trên tập `All` 64 KB (RF), độ lệch chuẩn $\sigma$ tăng **2.6 lần** ở Split B (`± 0.0201` vs `± 0.0076`), và riêng `video` tăng từ `± 0.0331` lên `± 0.0602`.
2. **Nhầm nhãn cột Bảng 7:** Trang 9 gọi Bảng 7 là *accuracy*, nhưng cột `All features` (`0.9528, 0.9653, 0.9809, 0.9965, 1`) trùng khít **F1-score** ở Bảng 5/6 và Bảng 10, không phải Accuracy (`0.9510, 0.9644, 0.9807...`).
3. **Khẳng định precision lớp mã hóa đạt 100% mâu thuẫn với Bảng 5/6:** Trang 8 nói lỗi chỉ ở tệp nén nên precision lớp mã hóa là 100%, nhưng (a) lỗi FP trên tệp nén làm giảm Precision chứ không phải Recall, và (b) trong Bảng 5–6 (64–512 KB, All, RF), cả Precision (`0.9190–0.9950`) lẫn Recall (`0.9893–0.9980`) đều `< 1.0`. Thực nghiệm của ta ở 64 KB Split B cũng cho `Precision = 0.9372`, `Recall = 0.9741` (có cả `576` FP và `225` FN).
4. **PoC chỉ lấy mẫu 64 KB và chưa đo FPR trên hệ thống thật:** Bảng 11 chỉ báo cáo thời gian phát hiện (0.005–1.165 s) trên 8 mẫu ransomware trong VM Windows 10, chưa đo FPR trên tác vụ người dùng thường hay chi phí CPU/RAM nền.

---

## 3. Dữ liệu và Chất lượng (Bước 2)

- **Nguồn:** [Code/data/manifest.csv](file:///c:/Hako/CK%20ATBMHTTT/Code/data/manifest.csv), [docs/eda_du_lieu.md](file:///c:/Hako/CK%20ATBMHTTT/docs/eda_du_lieu.md)
- **72 tệp gốc độc lập** (12 tệp/loại, tổng `419.65 MB`): `bin` (System32 DLL read-only), `txt` (Project Gutenberg, ghép tác phẩm không trùng `~5–6 MB`), `pdf` (arXiv `cs.CV`), `mp3` (Archive.org Musopen nhạc cổ điển), `img` (Wikimedia Commons JPEG 2.2–8 MB — thay COCO/7-Scenes), `video` (Archive.org NASA MP4 — thay YouTube-8M).
- **Phương pháp:** Đủ 6 phương pháp mã hóa (`aes128/192/256`, `camellia128/192/256`, CBC+PKCS7) và 3 phương pháp nén (`zip`, `bzip2`, `gzip`; bỏ `rar` do hạn chế công cụ tạo RAR độc quyền).
- **Tổng số đoạn đã chọn:** **`12,866` đoạn** (`64 KB: 5,760` | `128 KB: 3,456` | `256 KB: 1,728` | `512 KB: 1,148` | `1024 KB: 774`).
- **Kiểm tra chất lượng:** `0` giá trị null, `0` SHA-256 trùng lặp (trên `106,138` ứng viên), cân bằng chính xác **50/50** ở mọi `(size_kb, file_type)`, mỗi ô có đúng **12 `source_file` độc lập** (`>= 10` cho 10-fold GroupKFold), `0` lỗi tệp trên đĩa.

---

## 4. Kết quả Thí nghiệm chính (Bước 4 & Bước 5)

### 4.1. So sánh Baseline vs Mô hình học máy (Tập `All`, Split B — GroupKFold chống rò rỉ, F1 trung bình 30 folds)

Nguồn: [baseline_summary.csv](file:///c:/Hako/CK%20ATBMHTTT/results/experiments/baseline_summary.csv), [metrics_with_ci95.csv](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/metrics_with_ci95.csv).

| Kích thước | EntropyThreshold | FIPS-140-2 | HEDGE ($\gamma=2$) | SVC (RBF) | XGBoost | RF (F1 ± SD) | RF CI 95% |
|---|---:|---:|---:|---:|---:|---:|---|
| 64 KB | 0.8898 | 0.8678 | 0.8809 | 0.9412 | 0.9545 | **0.9550 ± 0.0201** | [0.9475, 0.9625] |
| 128 KB | 0.9216 | 0.8462 | 0.8488 | 0.9596 | 0.9779 | **0.9792 ± 0.0098** | [0.9756, 0.9828] |
| 256 KB | 0.9560 | 0.7721 | 0.7729 | 0.9826 | 0.9958 | **0.9968 ± 0.0051** | [0.9949, 0.9987] |
| 512 KB | 0.9914 | 0.5580 | 0.5524 | 0.9886 | 0.9926 | **0.9930 ± 0.0145** | [0.9876, 0.9985] |
| 1024 KB | 0.9949 | 0.2559 | 0.2518 | **0.9963** | 0.9940 | 0.9949 ± 0.0118 | [0.9904, 0.9993] |

### 4.2. So sánh Split A (như paper) vs Split B (GroupKFold) và kiểm chứng CSV gốc của tác giả (RF, Tập `All`)

Nguồn: [paper_mapping.csv](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/paper_mapping.csv), [paper_csv_replication.csv](file:///c:/Hako/CK%20ATBMHTTT/results/experiments/paper_csv_replication.csv).

| Kích thước | Paper (Bảng 5/6) | Tái lập CSV gốc tác giả | Split A (tự xây, F1 ± SD) | Split B (tự xây, F1 ± SD) | Chênh lệch (B − Paper) |
|---|---:|---:|---:|---:|---:|
| 64 KB | 0.9528 | 0.9535 | 0.9550 ± 0.0076 | 0.9550 ± 0.0201 | +0.0022 |
| 128 KB | 0.9653 | 0.9653 | 0.9796 ± 0.0066 | 0.9792 ± 0.0098 | +0.0139 |
| 256 KB | 0.9809 | 0.9805 | 0.9959 ± 0.0046 | 0.9968 ± 0.0051 | +0.0159 |
| 512 KB | 0.9965 | 0.9963 | 0.9957 ± 0.0059 | 0.9930 ± 0.0145 | -0.0035 |
| 1024 KB | 1.0000 | 1.0000 | 0.9961 ± 0.0060 | 0.9949 ± 0.0118 | -0.0051 |

### 4.3. Kết quả theo loại tệp ở 64 KB (RF, Split B)

| Loại tệp | Precision | Recall | F1 ± SD | CM (TN / FP / FN / TP) |
|---|---:|---:|---:|---|
| `txt` | 1.0000 | 1.0000 | 1.0000 ± 0.0000 | 1440 / 0 / 0 / 1440 |
| `bin` | 1.0000 | 0.9987 | 0.9994 ± 0.0025 | 1440 / 0 / 2 / 1438 |
| `pdf` | 0.9726 | 0.9654 | 0.9684 ± 0.0217 | 1394 / 46 / 51 / 1389 |
| `mp3` | 0.9437 | 0.9679 | 0.9555 ± 0.0217 | 1355 / 85 / 46 / 1394 |
| `img` | 0.9358 | 0.9604 | 0.9472 ± 0.0313 | 1339 / 101 / 56 / 1384 |
| `video` | 0.8430 | 0.9096 | 0.8700 ± 0.0602 | 1165 / 275 / 128 / 1312 |

### 4.4. False Positive Rate (FPR) trên tệp nén theo định dạng (RF, Split B)

Nguồn: [fpr_by_archive_method.csv](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/fpr_by_archive_method.csv).

| Kích thước | ZIP | BZIP2 | GZIP | RAR |
|---|---:|---:|---:|---|
| 64 KB | 3.03% (85/2808) | **13.46%** (407/3024) | 2.99% (84/2808) | N/A |
| 128 KB | 1.10% (19/1728) | 5.56% (96/1728) | 1.68% (29/1728) | N/A |
| 256 KB | 0.12% (1/864) | 0.35% (3/864) | 0.00% (0/864) | N/A |
| 512 KB | 1.31% (6/459) | 0.48% (3/618) | 1.24% (8/645) | N/A |
| 1024 KB | 0.76% (3/393) | 0.00% (0/375) | 1.53% (6/393) | N/A |

### 4.5. Ablation (RF, Tập `All`, Split B, F1)

Nguồn: [ablation_summary.csv](file:///c:/Hako/CK%20ATBMHTTT/results/experiments/ablation_summary.csv).

| Kích thước | 1: Entropy | 2: +Chi_score | 3: +Monobit | 4: Paper 9 feat | 5: Table 3 (13 feat) |
|---|---:|---:|---:|---:|---:|
| 64 KB | 0.8803 | 0.8864 | 0.9056 | 0.9550 | 0.9588 |
| 128 KB | 0.9075 | 0.9180 | 0.9228 | 0.9792 | 0.9819 |
| 256 KB | 0.9410 | 0.9521 | 0.9601 | 0.9968 | 0.9972 |
| 512 KB | 0.9861 | 0.9853 | 0.9902 | 0.9930 | 0.9953 |
| 1024 KB | 0.9922 | 0.9923 | 0.9945 | 0.9949 | 0.9966 |

### 4.6. Tốc độ đơn luồng và Tài nguyên (CPU / RAM)

Nguồn: [speed_resource_benchmark.csv](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/speed_resource_benchmark.csv), [feature_timing_breakdown.csv](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/feature_timing_breakdown.csv).

| Kích thước | Trích 13 feat mean / p95 (ms) | Dự đoán RF / XGB / SVC mean (ms) | Tổng RF mean / p95 (ms) | RAM RSS |
|---|---:|---:|---:|---:|
| 64 KB | 297.32 / 565.99 | 13.59 / 1.14 / 1.85 | 310.91 / 579.65 | 288.5 MB |
| 128 KB | 343.41 / 897.47 | 13.21 / 1.02 / 0.99 | 356.62 / 910.00 | 294.9 MB |
| 256 KB | 518.13 / 1162.56 | 13.20 / 1.02 / 0.99 | 531.32 / 1174.86 | 301.6 MB |
| 512 KB | 695.86 / 1491.89 | 12.74 / 1.03 / 0.95 | 708.60 / 1502.68 | 315.7 MB |
| 1024 KB | 1024.89 / 2119.04 | 13.63 / 1.05 / 1.02 | 1038.52 / 2131.25 | 345.8 MB |

> Điểm nghẽn tốc độ nằm chủ yếu ở phép thử NIST `Cumu_sum` (khớp nhận xét trang 11 của paper), trong khi `byte_stats` (`Entropy + Chi_score + JB + SW`) chỉ tốn `~4.0–6.2 ms/đoạn`.

---

## 5. Danh mục toàn bộ hình ảnh để chèn vào báo cáo Word

### Nhóm EDA (`results/eda/`)
1. [eda_segment_counts.png](file:///c:/Hako/CK%20ATBMHTTT/results/eda/eda_segment_counts.png) — Số lượng đoạn theo kích thước và 9 phương pháp nén/mã hóa.
2. [eda_entropy_64kb.png](file:///c:/Hako/CK%20ATBMHTTT/results/eda/eda_entropy_64kb.png) — Phân bố Shannon entropy ở 64 KB theo 6 loại tệp và 2 lớp.
3. [eda_compression_ratio.png](file:///c:/Hako/CK%20ATBMHTTT/results/eda/eda_compression_ratio.png) — Tỷ lệ nén trung bình của ZIP, BZIP2, GZIP theo loại tệp.

### Nhóm Đánh giá (`results/evaluation/`)
4. [eval_f1_by_size_models.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_f1_by_size_models.png) — F1-score (± 95% CI) của RF, XGBoost, SVC so với EntropyThreshold, HEDGE ($\gamma=2$) và FIPS-140-2.
5. [eval_splitA_vs_splitB_64kb.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_splitA_vs_splitB_64kb.png) — So sánh Split A (như paper) vs Split B (GroupKFold theo tệp gốc) cho từng loại tệp ở 64 KB.
6. [eval_fpr_by_archive_method.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_fpr_by_archive_method.png) — FPR (%) trên tệp nén tách riêng theo ZIP, BZIP2, GZIP.
7. [eval_ablation_rf.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_ablation_rf.png) — Đường cong Ablation (1, 2, 3, 9 và 13 đặc trưng) theo kích thước đoạn.
8. [eval_confusion_matrices_64kb.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_confusion_matrices_64kb.png) — Ma trận nhầm lẫn tổng hợp (64 KB, Split B) của RF, XGBoost và SVC.
9. [eval_latency_breakdown.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_latency_breakdown.png) — Độ trễ xử lý đơn luồng (mean & p95, ms/đoạn) theo kích thước đoạn.
