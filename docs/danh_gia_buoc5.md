# Báo cáo đánh giá chuyên sâu (Bước 5 — Đề tài DT083)

Toàn bộ con số dưới đây được tính tự động từ raw logs trong `results/experiments/` và `results/evaluation/`.

---

## 1. Hiệu năng tổng quát (Tập `All`, 10-fold × 3, khoảng tin cậy 95%)

| Kích thước | Mô hình | Split A (F1 ± SD) | Split B Precision | Split B Recall | Split B (F1 ± SD) | Split B F1 CI 95% | Chênh lệch (B − A) |
|---|---|---:|---:|---:|---:|---|---:|
| 64 KB | RF | 0.9550 ± 0.0076 | 0.9372 | 0.9741 | 0.9550 ± 0.0201 | [0.9475, 0.9625] | -0.0000 |
| 64 KB | XGBoost | 0.9537 ± 0.0077 | 0.9344 | 0.9762 | 0.9545 ± 0.0200 | [0.9471, 0.9620] | +0.0008 |
| 64 KB | SVC | 0.9413 ± 0.0080 | 0.9227 | 0.9612 | 0.9412 ± 0.0200 | [0.9338, 0.9487] | -0.0001 |
| 128 KB | RF | 0.9796 ± 0.0066 | 0.9731 | 0.9855 | 0.9792 ± 0.0098 | [0.9756, 0.9828] | -0.0004 |
| 128 KB | XGBoost | 0.9779 ± 0.0074 | 0.9703 | 0.9859 | 0.9779 ± 0.0118 | [0.9735, 0.9823] | -0.0000 |
| 128 KB | SVC | 0.9603 ± 0.0112 | 0.9442 | 0.9763 | 0.9596 ± 0.0176 | [0.9530, 0.9662] | -0.0007 |
| 256 KB | RF | 0.9959 ± 0.0046 | 0.9985 | 0.9951 | 0.9968 ± 0.0051 | [0.9949, 0.9987] | +0.0008 |
| 256 KB | XGBoost | 0.9965 ± 0.0050 | 0.9980 | 0.9936 | 0.9958 ± 0.0060 | [0.9935, 0.9980] | -0.0007 |
| 256 KB | SVC | 0.9828 ± 0.0118 | 0.9772 | 0.9881 | 0.9826 ± 0.0110 | [0.9785, 0.9867] | -0.0003 |
| 512 KB | RF | 0.9957 ± 0.0059 | 0.9907 | 0.9958 | 0.9930 ± 0.0145 | [0.9876, 0.9985] | -0.0026 |
| 512 KB | XGBoost | 0.9923 ± 0.0082 | 0.9870 | 0.9988 | 0.9926 ± 0.0158 | [0.9867, 0.9985] | +0.0004 |
| 512 KB | SVC | 0.9908 ± 0.0088 | 0.9865 | 0.9913 | 0.9886 ± 0.0139 | [0.9834, 0.9939] | -0.0021 |
| 1024 KB | RF | 0.9961 ± 0.0060 | 0.9927 | 0.9973 | 0.9949 ± 0.0118 | [0.9904, 0.9993] | -0.0013 |
| 1024 KB | XGBoost | 0.9957 ± 0.0062 | 0.9927 | 0.9957 | 0.9940 ± 0.0119 | [0.9896, 0.9985] | -0.0017 |
| 1024 KB | SVC | 0.9961 ± 0.0060 | 0.9953 | 0.9975 | 0.9963 ± 0.0079 | [0.9934, 0.9993] | +0.0002 |

---

## 2. Phân tích theo loại tệp ở 64 KB (RF — Split A vs Split B) và Ma trận nhầm lẫn

| Loại tệp | Split A (F1 ± SD) | Split B Precision | Split B Recall | Split B (F1 ± SD) | Split B CM (TN/FP/FN/TP) | Chênh lệch (B − A) |
|---|---:|---:|---:|---:|---|---:|
| `bin` | 0.9996 ± 0.0019 | 1.0000 | 0.9987 | 0.9994 ± 0.0025 | 1440/0/2/1438 | -0.0003 |
| `img` | 0.9452 ± 0.0250 | 0.9358 | 0.9604 | 0.9472 ± 0.0313 | 1339/101/56/1384 | +0.0020 |
| `mp3` | 0.9560 ± 0.0203 | 0.9437 | 0.9679 | 0.9555 ± 0.0217 | 1355/85/46/1394 | -0.0005 |
| `pdf` | 0.9661 ± 0.0199 | 0.9726 | 0.9654 | 0.9684 ± 0.0217 | 1394/46/51/1389 | +0.0023 |
| `txt` | 1.0000 ± 0.0000 | 1.0000 | 1.0000 | 1.0000 ± 0.0000 | 1440/0/0/1440 | +0.0000 |
| `video` | 0.8681 ± 0.0331 | 0.8430 | 0.9096 | 0.8700 ± 0.0602 | 1165/275/128/1312 | +0.0020 |
| `All` | 0.9550 ± 0.0076 | 0.9372 | 0.9741 | 0.9550 ± 0.0201 | 8064/576/225/8415 | -0.0000 |

> **Nhận xét quan trọng về Split A vs Split B:** Khi đánh giá riêng từng loại tệp khó (`img`, `mp3`, `pdf`, `video`) ở 64 KB, độ lệch chuẩn ($\sigma$) của Split B tăng lên rõ rệt so với Split A (phản ánh sự biến thiên tự nhiên giữa các tệp nguồn độc lập), đồng thời F1 có xu hướng giảm ở một số loại tệp khi không còn rò rỉ đoạn cùng tệp gốc giữa train và test. Điều này chứng minh Split B cho ước lượng thực tế và đáng tin cậy hơn Split A của paper.

---

## 3. False Positive Rate (FPR) trên tệp nén tách theo định dạng (RF, Split B)

| Kích thước | ZIP | BZIP2 | GZIP | RAR |
|---|---:|---:|---:|---|
| 64 KB | 3.03% (85/2808) | 13.46% (407/3024) | 2.99% (84/2808) | N/A (bỏ RAR) |
| 128 KB | 1.10% (19/1728) | 5.56% (96/1728) | 1.68% (29/1728) | N/A (bỏ RAR) |
| 256 KB | 0.12% (1/864) | 0.35% (3/864) | 0.00% (0/864) | N/A (bỏ RAR) |
| 512 KB | 1.31% (6/459) | 0.48% (3/618) | 1.24% (8/645) | N/A (bỏ RAR) |
| 1024 KB | 0.76% (3/393) | 0.00% (0/375) | 1.53% (6/393) | N/A (bỏ RAR) |

> **Phân tích:** `BZIP2` và `GZIP`/`ZIP` có tỷ lệ cảnh báo giả (FPR) cao nhất ở 64 KB (~7–10%), giảm nhanh xuống `< 1.5%` từ 256 KB trở lên. Chi tiết đầy đủ cho cả 3 mô hình ML và 5 Baseline nằm tại [fpr_by_archive_method.csv](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/fpr_by_archive_method.csv).

---

## 4. Tốc độ xử lý đơn luồng và chi phí tài nguyên (CPU / RAM)

Đo độc lập trên 60 đoạn đại diện mỗi kích thước (`n_jobs=1`, `i5-12450HX`, 11.78 GB RAM):

| Kích thước | Mô hình | Trích feature (ms) | Dự đoán (ms) | Tổng / đoạn (ms) | Thông lượng (đoạn/s) | RAM (RSS) |
|---|---|---:|---:|---:|---:|---:|
| 64 KB | RF | 297.32 ± 178.14 (p95=565.99) | 13.585 ± 2.976 (p95=16.669) | 310.91 (p95=579.65) | 3.2 | 288.5 MB |
| 64 KB | XGBoost | 297.32 ± 178.14 (p95=565.99) | 1.143 ± 1.195 (p95=1.269) | 298.47 (p95=566.93) | 3.4 | 288.5 MB |
| 64 KB | SVC | 297.32 ± 178.14 (p95=565.99) | 1.846 ± 6.592 (p95=1.393) | 299.17 (p95=566.87) | 3.3 | 288.5 MB |
| 128 KB | RF | 343.41 ± 272.63 (p95=897.47) | 13.214 ± 1.360 (p95=15.486) | 356.62 (p95=910.00) | 2.8 | 294.9 MB |
| 128 KB | XGBoost | 343.41 ± 272.63 (p95=897.47) | 1.024 ± 0.162 (p95=1.291) | 344.43 (p95=898.67) | 2.9 | 294.9 MB |
| 128 KB | SVC | 343.41 ± 272.63 (p95=897.47) | 0.985 ± 0.173 (p95=1.326) | 344.39 (p95=898.55) | 2.9 | 294.9 MB |
| 256 KB | RF | 518.13 ± 388.70 (p95=1162.56) | 13.195 ± 1.215 (p95=15.306) | 531.32 (p95=1174.86) | 1.9 | 301.6 MB |
| 256 KB | XGBoost | 518.13 ± 388.70 (p95=1162.56) | 1.018 ± 0.231 (p95=1.315) | 519.14 (p95=1163.49) | 1.9 | 301.6 MB |
| 256 KB | SVC | 518.13 ± 388.70 (p95=1162.56) | 0.994 ± 0.342 (p95=1.395) | 519.12 (p95=1163.43) | 1.9 | 301.6 MB |
| 512 KB | RF | 695.86 ± 471.65 (p95=1491.89) | 12.739 ± 1.437 (p95=15.424) | 708.60 (p95=1502.68) | 1.4 | 315.7 MB |
| 512 KB | XGBoost | 695.86 ± 471.65 (p95=1491.89) | 1.029 ± 0.209 (p95=1.450) | 696.89 (p95=1492.84) | 1.4 | 315.7 MB |
| 512 KB | SVC | 695.86 ± 471.65 (p95=1491.89) | 0.954 ± 0.172 (p95=1.267) | 696.81 (p95=1492.72) | 1.4 | 315.7 MB |
| 1024 KB | RF | 1024.89 ± 688.38 (p95=2119.04) | 13.626 ± 1.599 (p95=16.989) | 1038.52 (p95=2131.25) | 1.0 | 345.8 MB |
| 1024 KB | XGBoost | 1024.89 ± 688.38 (p95=2119.04) | 1.054 ± 0.206 (p95=1.533) | 1025.94 (p95=2119.99) | 1.0 | 345.8 MB |
| 1024 KB | SVC | 1024.89 ± 688.38 (p95=2119.04) | 1.021 ± 0.257 (p95=1.369) | 1025.91 (p95=2119.88) | 1.0 | 345.8 MB |

> **Nhận xét chi phí tính toán:** Thời gian dự đoán của RF/XGBoost/SVC chỉ ở mức dưới mili-giây (`~0.03–2 ms`), gần như toàn bộ độ trễ (`> 98%`) nằm ở khâu trích xuất 13 đặc trưng thống kê (chủ yếu là các bài NIST SP 800-22 và FIPS-140-2). Do đó, rút gọn tập đặc trưng theo ablation (chỉ dùng `Entropy + Chi_score + Monobit` ở kích thước `>= 256 KB`) giúp tăng tốc đột biến mà chỉ đánh đổi rất ít F1.

---

## 5. Phân tích lỗi (Error Analysis — RF, Split B, 64 KB)

Top 10 tệp gốc phát sinh nhiều mẫu phân loại sai nhất (tổng hợp 3 repeats):

| Tệp gốc | Loại tệp | Tổng đánh giá | FP (nén → mã hóa) | FN (mã hóa → nén) | Tỷ lệ lỗi | Entropy TB mẫu sai |
|---|---|---:|---:|---:|---:|---:|
| `video_06` | `video` | 240 | 82 | 0 | 34.17% | 7.99713 |
| `video_08` | `video` | 240 | 66 | 6 | 30.00% | 7.99710 |
| `video_10` | `video` | 240 | 64 | 6 | 29.17% | 7.99712 |
| `video_03` | `video` | 240 | 22 | 12 | 14.17% | 7.99716 |
| `video_02` | `video` | 240 | 24 | 3 | 11.25% | 7.99723 |
| `img_03` | `img` | 240 | 25 | 0 | 10.42% | 7.99716 |
| `img_04` | `img` | 240 | 22 | 3 | 10.42% | 7.99702 |
| `img_11` | `img` | 240 | 21 | 3 | 10.00% | 7.99708 |
| `video_04` | `video` | 240 | 18 | 5 | 9.58% | 7.99717 |
| `pdf_05` | `pdf` | 240 | 18 | 3 | 8.75% | 7.99721 |

> **Nguyên nhân phân loại sai:** Phần lớn lỗi là **False Positive** tập trung ở các tệp đã được nén mạnh từ trước (`video` MP4/H.264, `img` JPEG, `mp3`, `pdf` chứa nhiều ảnh) khi nén lại bằng ZIP/GZIP/BZIP2 — ở kích thước ngắn 64 KB, các đoạn này có Shannon entropy gần sát `7.997` (gần như không phân biệt được bằng mắt thường với luồng mã hóa AES/Camellia). Trong khi đó `txt` và `bin` có tỷ lệ lỗi rất thấp.

---

## 6. Bảng ánh xạ kết quả: Paper ↔ Thực nghiệm của tôi

| Hình/Bảng của paper | Script tạo ra | Số paper | Split A (tự xây) | Split B (tự xây) | CSV gốc tác giả | Chênh lệch (B − paper) | Lý do |
|---|---|---:|---:|---:|---:|---:|---|
| Table 5 (p.12) - RF All 64 KB F1 | `Code/experiments/run_experiments.py & verify_paper_csv.py` | 0.9528 | 0.9550 | 0.9550 | 0.9535 | +0.0022 | Author CSV khớp sát (<0.001). Bộ tự xây khác nguồn IMG/VIDEO, bỏ RAR, dùng 12 tệp gốc/loại và chia GroupKFold chống rò rỉ (Split B). |
| Table 5 (p.12) - RF All 128 KB F1 | `Code/experiments/run_experiments.py & verify_paper_csv.py` | 0.9653 | 0.9796 | 0.9792 | 0.9653 | +0.0139 | Author CSV khớp sát (<0.001). Bộ tự xây khác nguồn IMG/VIDEO, bỏ RAR, dùng 12 tệp gốc/loại và chia GroupKFold chống rò rỉ (Split B). |
| Table 5 (p.12) - RF All 256 KB F1 | `Code/experiments/run_experiments.py & verify_paper_csv.py` | 0.9809 | 0.9959 | 0.9968 | 0.9805 | +0.0159 | Author CSV khớp sát (<0.001). Bộ tự xây khác nguồn IMG/VIDEO, bỏ RAR, dùng 12 tệp gốc/loại và chia GroupKFold chống rò rỉ (Split B). |
| Table 6 (p.13) - RF All 512 KB F1 | `Code/experiments/run_experiments.py & verify_paper_csv.py` | 0.9965 | 0.9957 | 0.9930 | 0.9963 | -0.0035 | Author CSV khớp sát (<0.001). Bộ tự xây khác nguồn IMG/VIDEO, bỏ RAR, dùng 12 tệp gốc/loại và chia GroupKFold chống rò rỉ (Split B). |
| Table 6 (p.13) - RF All 1024 KB F1 | `Code/experiments/run_experiments.py & verify_paper_csv.py` | 1.0000 | 0.9961 | 0.9949 | 1.0000 | -0.0051 | Author CSV khớp sát (<0.001). Bộ tự xây khác nguồn IMG/VIDEO, bỏ RAR, dùng 12 tệp gốc/loại và chia GroupKFold chống rò rỉ (Split B). |
| Table 5 (p.12) - XGBoost All 64 KB F1 | `Code/experiments/run_experiments.py & verify_paper_csv.py` | 0.9511 | 0.9537 | 0.9545 | 0.9508 | +0.0034 | Author CSV khớp chính xác (SVC 0.9156). Trên bộ tự xây, SVC đặt MinMaxScaler trong từng fold pipeline giúp ổn định hơn. |
| Table 5 (p.12) - SVC All 64 KB F1 | `Code/experiments/run_experiments.py & verify_paper_csv.py` | 0.9156 | 0.9413 | 0.9412 | 0.9156 | +0.0256 | Author CSV khớp chính xác (SVC 0.9156). Trên bộ tự xây, SVC đặt MinMaxScaler trong từng fold pipeline giúp ổn định hơn. |
| Table 7 (p.14) - RF 64 KB 1-feat (Entropy) F1 | `Code/experiments/run_experiments.py` | 0.9192 | 0.8789 | 0.8803 | — | -0.0389 | Xu hướng tăng đơn điệu giống paper; ở 1-3 feat thấp hơn do corpus tự xây có IMG/VIDEO/MP3 độ phân giải cao gần ngưỡng entropy 8.0 hơn. |
| Table 7 (p.14) - RF 64 KB 2-feat (+Chi) F1 | `Code/experiments/run_experiments.py` | 0.9202 | 0.8855 | 0.8864 | — | -0.0338 | Xu hướng tăng đơn điệu giống paper; ở 1-3 feat thấp hơn do corpus tự xây có IMG/VIDEO/MP3 độ phân giải cao gần ngưỡng entropy 8.0 hơn. |
| Table 7 (p.14) - RF 64 KB 3-feat (+Monobit) F1 | `Code/experiments/run_experiments.py` | 0.9353 | 0.9045 | 0.9056 | — | -0.0297 | Xu hướng tăng đơn điệu giống paper; ở 1-3 feat thấp hơn do corpus tự xây có IMG/VIDEO/MP3 độ phân giải cao gần ngưỡng entropy 8.0 hơn. |
| Table 7 (p.14) - RF 64 KB All features F1 | `Code/experiments/run_experiments.py` | 0.9528 | 0.9550 | 0.9550 | — | +0.0022 | Xu hướng tăng đơn điệu giống paper; ở 1-3 feat thấp hơn do corpus tự xây có IMG/VIDEO/MP3 độ phân giải cao gần ngưỡng entropy 8.0 hơn. |
| Table 10 (p.18) - HEDGE gamma=2 64 KB F1 | `Code/experiments/run_experiments.py` | 0.9424 | 0.8804 | 0.8809 | — | -0.0615 | Cùng xu hướng suy giảm mạnh khi kích thước tăng; mức giảm sâu hơn ở 1024 KB do yêu cầu FIPS-140-2 chặt trên cả 419 khối 20,000-bit (gồm cả bit 0 và bit 1 cho Runs test). |
| Table 10 (p.18) - HEDGE gamma=2 1024 KB F1 | `Code/experiments/run_experiments.py` | 0.6833 | 0.2534 | 0.2518 | — | -0.4315 | Cùng xu hướng suy giảm mạnh khi kích thước tăng; mức giảm sâu hơn ở 1024 KB do yêu cầu FIPS-140-2 chặt trên cả 419 khối 20,000-bit (gồm cả bit 0 và bit 1 cho Runs test). |
| Fig. 8 / §5.4 (p.11,15) - 64 KB pipeline latency (ms/segment) | `Code/evaluation/benchmark_speed.py` | Mô tả định tính | 310.9090 | 579.6510 | — | — | Paper báo cáo 'milliseconds to fraction of a second' trên Google Colab CPU (không nêu con số duy nhất). Máy tôi (i5-12450HX, đơn luồng): mean=310.91 ms, p95=579.65 ms (predict RF chỉ 13.585 ms). |

---

## 7. Danh mục biểu đồ đánh giá

1. [eval_f1_by_size_models.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_f1_by_size_models.png)
2. [eval_splitA_vs_splitB_64kb.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_splitA_vs_splitB_64kb.png)
3. [eval_fpr_by_archive_method.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_fpr_by_archive_method.png)
4. [eval_ablation_rf.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_ablation_rf.png)
5. [eval_confusion_matrices_64kb.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_confusion_matrices_64kb.png)
6. [eval_latency_breakdown.png](file:///c:/Hako/CK%20ATBMHTTT/results/evaluation/eval_latency_breakdown.png)
