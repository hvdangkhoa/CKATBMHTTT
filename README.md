# Đề tài DT083: Phát hiện Ransomware bằng Entropy theo Đoạn Tệp

Dự án tái lập có chọn lọc và phân tích mở rộng bài báo Q1:
> Casino, F., Hurley-Smith, D., Hernandez-Castro, J., & Patsakis, C. (2025). *Not on my watch: ransomware detection through classification of high-entropy file segments*. Journal of Cybersecurity, 2025, tyaf009. DOI: `10.1093/cybsec/tyaf009`.

> **Ràng buộc an toàn:** Dự án **không tải hay chạy mã độc thật**. Mọi thao tác mã hóa/nén chỉ thực hiện trên bản sao dữ liệu công khai trong thư mục `Code/sandbox/`, tuyệt đối không sửa đổi hoặc xóa tệp gốc trên hệ thống.

---

## 1. Cấu trúc thư mục

```text
.
├── README.md                                  # Hướng dẫn tái lập từ đầu
├── tyaf009.pdf                                # Bài báo gốc
├── Code/
│   ├── config.yaml                            # Seed (42), tham số dữ liệu và đường dẫn
│   ├── requirements.txt                       # Phiên bản thư viện đã khóa
│   ├── env_info.json                          # Cấu hình phần cứng và môi trường
│   ├── data_pipeline/
│   │   ├── download_raw.py                    # Tải/sao chép 72 tệp gốc (12 tệp x 6 loại)
│   │   ├── build_dataset.py                   # Sinh biến thể mã hóa/nén, cắt đoạn, loại trùng SHA-256
│   │   └── eda.py                             # Kiểm tra chất lượng dữ liệu, EDA và vẽ biểu đồ
│   ├── features/
│   │   ├── extractor.py                       # 13 đặc trưng Bảng 3 & tập 9 đặc trưng bài báo
│   │   └── extract_all.py                     # Trích xuất đa tiến trình cho toàn bộ manifest
│   ├── experiments/
│   │   ├── run_experiments.py                 # Baseline, RF/XGB/SVC (Split A vs Split B), Ablation
│   │   └── verify_paper_csv.py                # Kiểm chứng tái lập trên CSV gốc của tác giả
│   ├── evaluation/
│   │   ├── benchmark_speed.py                 # Benchmark tốc độ đơn luồng, CPU/RAM, lưu rf_64kb.joblib
│   │   └── evaluate_all.py                    # CI 95%, FPR theo ZIP/BZIP2/GZIP, phân tích lỗi, bảng ánh xạ
│   ├── demo/
│   │   └── classify_file.py                   # CLI demo phân loại một tệp bất kỳ
│   ├── tests/                                 # Unit, integration và negative tests (pytest)
│   ├── utils/env_snapshot.py                  # Tự động khóa requirements.txt & env_info.json
│   ├── data/                                  # manifest.csv, features_all.csv, thống kê chất lượng
│   ├── models/rf_64kb.joblib                  # Mô hình RF 64 KB dùng cho demo
│   ├── sandbox/                               # Dữ liệu thô, biến thể và đoạn cắt (cô lập)
│   └── third_party/Ransomware_analysis/       # Repo tham khảo của tác giả bài báo
├── results/
│   ├── eda/                                   # Bảng & biểu đồ EDA
│   ├── experiments/                           # CSV thô theo từng fold, OOF predictions, log
│   └── evaluation/                            # Bảng CI 95%, FPR nén, tốc độ, lỗi, bảng ánh xạ & 6 hình
└── docs/
    ├── phieu_tai_lap.md                       # Bước 1: Phiếu tái lập & kiểm chứng 4 điểm nghi vấn
    ├── eda_du_lieu.md                         # Bước 2: Báo cáo dữ liệu, thay thế & EDA
    ├── danh_gia_buoc5.md                      # Bước 5: Báo cáo đánh giá chuyên sâu
    └── tom_tat_ket_qua.md                     # Bước 6: Tóm tắt toàn bộ số liệu & hình cho báo cáo Word
```

---

## 2. Yêu cầu hệ thống & Cài đặt trên máy mới

- **Python:** 3.11+ (thực nghiệm gốc chạy trên Python `3.14.6`, Windows 11 x64, `i5-12450HX`, 12 GB RAM).
- **Dung lượng đĩa trống:** tối thiểu ~5 GB (cho tệp gốc, 648 biến thể và 12,866 đoạn trong `Code/sandbox/`).
- **Kết nối Internet:** chỉ cần ở bước tải tệp công khai (`download_raw.py`).

```powershell
# 1. Tạo và kích hoạt môi trường ảo (khuyến nghị)
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# 2. Cài đặt đúng các phiên bản thư viện đã khóa
pip install -r Code/requirements.txt

# 3. (Tùy chọn) Ghi lại cấu hình máy hiện tại
python Code/utils/env_snapshot.py
```

---

## 3. Quy trình tái lập từ đầu (End-to-End)

Chạy tuần tự các lệnh sau từ thư mục gốc của dự án:

```powershell
# Bước 2: Chuẩn bị 72 tệp gốc, sinh 648 biến thể, cắt đoạn 64–1024 KB, xuất manifest & EDA
python Code/data_pipeline/download_raw.py
python Code/data_pipeline/build_dataset.py
python Code/data_pipeline/eda.py

# Bước 3: Chạy kiểm thử tự động (unit, integration, negative tests) và trích xuất 13 đặc trưng
pytest -v Code/tests
python Code/features/extract_all.py

# Bước 4: Chạy toàn bộ thí nghiệm (Baseline, RF/XGB/SVC Split A vs B, Ablation) & kiểm chứng CSV tác giả
python Code/experiments/run_experiments.py
python Code/experiments/verify_paper_csv.py

# Bước 5: Benchmark tốc độ đơn luồng (CPU/RAM), lưu model demo và tổng hợp đánh giá + biểu đồ
python Code/evaluation/benchmark_speed.py
python Code/evaluation/evaluate_all.py
```

---

## 4. Chạy Demo phân loại một tệp

Sau khi có mô hình `Code/models/rf_64kb.joblib`, có thể kiểm tra bất kỳ tệp nào (tối thiểu `2,500` byte):

```powershell
# Phân loại một đoạn tệp bất kỳ (mặc định quét tối đa 5 đoạn 64 KB)
python Code/demo/classify_file.py Code/sandbox/segments/64kb/64kb_txt_01_com_zip_001.bin

# Xuất kết quả dạng JSON
python Code/demo/classify_file.py Code/sandbox/segments/64kb/64kb_txt_01_enc_aes256_001.bin --json
```

---

## 5. Tài liệu tổng hợp kết quả

- Phiếu tái lập & 6 hạn chế đã xác minh: [docs/phieu_tai_lap.md](docs/phieu_tai_lap.md)
- Báo cáo dữ liệu & EDA: [docs/eda_du_lieu.md](docs/eda_du_lieu.md)
- Báo cáo đánh giá chi tiết: [docs/danh_gia_buoc5.md](docs/danh_gia_buoc5.md)
- **Tóm tắt số liệu & danh mục hình cho giai đoạn viết báo cáo Word:** [docs/tom_tat_ket_qua.md](docs/tom_tat_ket_qua.md)
