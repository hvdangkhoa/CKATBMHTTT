# Phiếu tái lập bài báo (Bước 1 — Đề tài DT083)

- **Bài báo gốc:** Casino, F., Hurley-Smith, D., Hernandez-Castro, J., & Patsakis, C. (2025). *Not on my watch: ransomware detection through classification of high-entropy file segments*. Journal of Cybersecurity, 2025, tyaf009. DOI: `10.1093/cybsec/tyaf009` ([tyaf009.pdf](file:///c:/Hako/CK%20ATBMHTTT/tyaf009.pdf)).
- **Mã nguồn tham khảo:** [Ransomware_clean.ipynb](file:///c:/Hako/CK%20ATBMHTTT/Code/third_party/Ransomware_analysis/Ransomware_clean.ipynb), [tests/](file:///c:/Hako/CK%20ATBMHTTT/Code/third_party/Ransomware_analysis/tests), [datasets/](file:///c:/Hako/CK%20ATBMHTTT/Code/third_party/Ransomware_analysis/datasets) (từ `github.com/francasino/Ransomware_analysis`).
- **Tài liệu tiêu chí chấm:** [đè tài th Huynh.xlsx](file:///c:/Hako/CK%20ATBMHTTT/đè%20tài%20th%20Huynh.xlsx) (Mã đề tài: `DT083`).

---

## 1. Câu hỏi nghiên cứu, giả thuyết, đối tượng đánh giá

### Câu hỏi nghiên cứu (Research Questions)
1. **RQ1:** Các bài kiểm tra tính ngẫu nhiên thống kê (entropy, chi-square, normality, NIST SP 800-22, FIPS 140-2) kết hợp với học máy có phân biệt được chính xác đoạn dữ liệu bị mã hóa (encrypted) với đoạn dữ liệu nén hợp lệ (compressed — vốn cũng có entropy cao) trên các kích thước đoạn 64–1024 KB hay không? (Trang 2, 4).
2. **RQ2:** Có thể rút gọn tập đặc trưng theo từng kích thước đoạn (từ 13 xuống 9, 3, 2 hoặc 1 đặc trưng) để đạt tốc độ phân loại thời gian thực (mili-giây/đoạn) trên CPU phổ thông mà vẫn giữ độ chính xác cao hay không? (Trang 7–9, 14–15).

### Giả thuyết (Hypotheses)
- **H1:** Đoạn dữ liệu mã hóa có phân bố bit gần với phân bố đều ngẫu nhiên lý tưởng và ổn định giữa các loại tệp nguồn, trong khi đoạn nén vẫn giữ lại cấu trúc/độ lệch thống kê đặc trưng theo định dạng nguồn (nhất là TXT và Binary). (Trang 7–8, 14).
- **H2:** Khi kích thước đoạn tăng từ 64 KB lên 1024 KB, sự khác biệt giữa nén và mã hóa rõ nét hơn, giúp bộ phân loại (RF, XGBoost) đạt F1 tiến tới 1.0, ngược lại các phương pháp dựa ngưỡng thuần túy như FIPS-140-2 / HEDGE bị suy giảm độ chính xác ở kích thước lớn. (Trang 7, 11, 18).

### Đối tượng đánh giá (Evaluation Target)
- **Mức đoạn dữ liệu (segment-level):** Phân loại nhị phân các đoạn kích thước cố định $SZ \in \{64, 128, 256, 512, 1024\}$ KB thành hai lớp:
  - Lớp `0` (compressed / benign high-entropy): ZIP, RAR, BZIP2, GZIP.
  - Lớp `1` (encrypted / ransomware-like): AES-128/192/256, Camellia-128/192/256.
- **Loại tệp nguồn:** 6 nhóm (`0`: Binary, `1`: Image, `2`: MP3, `3`: PDF, `4`: TXT, `5`: Video) và thí nghiệm bổ sung với tập MS Office (`db_office_final`). (Trang 6, 11, 17).
- **Tác nhân PoC (Proof of Concept):** Giám sát ghi tệp trên Windows 10 VM bằng `watchdog` với cửa sổ lấy mẫu `SZ = 64 KB` và timer `10 ms` trên 8 họ ransomware. (Trang 13–14, Bảng 11).

---

## 2. Giả định và Threat Model

### Giả định (Assumptions)
- **A1:** Dịch vụ giám sát $S$ chạy nền với quyền kernel (ví dụ Windows minifilter driver hoặc Linux `inotify`) để bắt sự kiện ghi tệp (`write`), thu thập `pid`, tiến trình, đường dẫn và trích mẫu `SZ` byte. (Trang 5).
- **A2:** Có bảng chính sách (Policy Table — `PT`) chứa danh sách trắng (whitelist) các tiến trình/thư mục hợp lệ được phép ghi tệp nén hoặc mã hóa; các sự kiện ngoài `PT` mới bị quét. (Trang 5).
- **A3:** Các đoạn mã hóa một phần hoặc header cục bộ không kéo dài suốt độ dài đoạn `SZ` được lấy mẫu (64–1024 KB). (Trang 5).
- **A4:** Chi phí sai sót bất đối xứng: bỏ sót tệp mã hóa (False Negative) nghiêm trọng hơn chặn nhầm tệp nén (False Positive). (Trang 8, 14).

### Threat Model
- **Bối cảnh tấn công:** Kẻ tấn công đã xâm nhập endpoint và thiết lập kênh C2 (giai đoạn 6 của Cyber Kill Chain), bắt đầu giai đoạn mã hóa tệp người dùng trên đĩa. (Trang 2).
- **Năng lực kẻ tấn công:** Sử dụng thuật toán mã hóa mạnh (AES, Camellia) với khóa ngẫu nhiên; có thể né tránh API hooking (obfuscated calls, không dùng CryptoAPI chuẩn), xóa shadow copies, hoặc sinh tiến trình con. Không giả định kẻ tấn công vô hiệu hóa được kernel driver $S$ đang chạy (trust boundary nằm tại dịch vụ giám sát $S$ ở mức kernel). (Trang 4–5, 18).
- **Mục tiêu phòng thủ:** Phát hiện sớm luồng bit mã hóa ngay khi ghi tệp để tăng bộ đếm theo `pid`; khi vượt ngưỡng $T$, tạm dừng/chấm dứt tiến trình và các tiến trình con trước khi đạt ngưỡng "denial of capability". (Trang 4–5).

---

## 3. Pipeline, Dữ liệu, Feature, Mô hình, Metric và Kết quả mục tiêu

### Pipeline tổng thể (Trang 5–7, Hình 2, Algorithm 1)
1. **Tạo dữ liệu:** Chọn tệp nguồn $f_i$ từ 6 loại (Bảng 2) → tạo 10 biến thể (6 mã hóa + 4 nén, Bảng 1) → cắt thành các đoạn kích thước $1024, 512, 256, 128, 64$ KB → cân bằng hai lớp.
2. **Trích xuất đặc trưng:** Tính 13 thống kê ban đầu (Bảng 3), sau đó chuẩn hóa/rút gọn ở phần thực nghiệm.
3. **Huấn luyện & Đánh giá:** 10-fold Repeated Stratified K-Fold (3 lần lặp, `random_state=1` trong notebook), đánh giá riêng từng loại tệp và gộp chung (`All`).
4. **Hành động (PoC):** Khi ghi tệp → kiểm tra `PT` → lấy mẫu 64 KB → trích đặc trưng → dự đoán bằng mô hình đã huấn luyện → tăng bộ đếm `pid` / cảnh báo.

### Dữ liệu (Trang 5–6, Bảng 1 & Bảng 2)
- **Phương pháp (Bảng 1, trang 6):**
  - Mã hóa (6): AES (128 / 192 / 256), Camellia (128 / 192 / 256).
  - Nén (4): ZIP, RAR, BZIP2, GZIP.
- **Nguồn (Bảng 2, trang 6):**
  - `IMG`: COCO Dataset, Microsoft RGB-D 7 Scenes.
  - `PDF`: ArXiv.org e-Print Archive.
  - `TXT`: Project Gutenberg.
  - `MP3`: Classical music symphonies.
  - `VIDEO`: YouTube-8M.
  - `BIN/EXEC`: `%SystemRoot%\System32` (Win10 x64), `/sbin` (Ubuntu 16.04).
- **Quy mô:** Mỗi loại tệp sinh 100 MB mã hóa + 100 MB nén; cắt thành 5 bộ dữ liệu (~1.2 GB/bộ, tổng ~6 GB). Trong CSV trích sẵn ở repo (`final64.zip` .. `final1024.zip`): `final64.csv` có `19,200` dòng (`9,600` nén / `9,600` mã hóa; `3,200` dòng/loại tệp).

### Feature (Bảng 3, trang 7 & §5.2 trang 7–8, Cell 24 notebook)
- **Tập ban đầu (13 đặc trưng — Bảng 3):**
  1. `Shannon-Entropy`
  2. `Jarque-Bera`
  3. `Shapiro-Wilk`
  4. `Block_freq` (NIST SP 800-22)
  5. `Freq_average` (NIST SP 800-22 Frequency)
  6. `Cumu_sum` (NIST SP 800-22 Cumulative Sums)
  7. `Overlapping_template` (NIST SP 800-22)
  8. `Chi_score` (Chi-square)
  9. `Monobit` (FIPS-140-2)
  10. `Long Run` (FIPS-140-2)
  11. `Poker` (FIPS-140-2)
  12. `Run` (FIPS-140-2)
  13. `Fips_out` (kết quả tổng hợp 4 phép thử FIPS-140-2)
- **Tập sau khi lọc (§5.2 trang 7, Cell 24 notebook):** Loại bỏ `Poker`, `Run`, `Long Run`, `Fips_out`; giữ lại **9 đặc trưng** (`Entropy`, `Chi_score`, `Monobit`, `Jarque-Bera`, `Shapiro-Wilk`, `Block_freq`, `Freq_average`, `Cumu_sum`, `Overlapping_template`).
- **Tập rút gọn (Ablation — Bảng 7, trang 14):**
  - 1 feature: `Entropy`
  - 2 features: `Entropy`, `Chi_score`
  - 3 features: `Entropy`, `Chi_score`, `Monobit`
  - All features: 9 đặc trưng nêu trên.

### Mô hình & Siêu tham số (Bảng 4, trang 11; Cells 28, 30, 39, 46, 48 notebook)
- **Random Forest:** `n_estimators=100`, `max_depth=10` (notebook dùng thêm `oob_score=True`, `max_features=len(features)`).
- **XGBoost:** `learning_rate=0.01`, `max_depth=4`, `subsample=0.6`, `objective='binary:logistic'`.
- **SVC:** `kernel='rbf'`.
- **Kiểm định chéo:** `RepeatedStratifiedKFold(n_splits=10, n_repeats=3, random_state=1)`.

### Metric & Kết quả mục tiêu (Trang 8–18)
- **Metric báo cáo:** Precision, Recall, Accuracy, F1-score (trung bình và độ lệch chuẩn $\sigma$ qua 30 lần đánh giá của 10-fold × 3), thời gian trích xuất/huấn luyện/dự đoán.
- **Kết quả mục tiêu chính — Tập `All` (Bảng 5 & Bảng 6, trang 12–13):**
  - **64 KB:** RF (`P=0.9190, R=0.9893, Acc=0.9510, F1=0.9528 ± 0.0051`), XGB (`F1=0.9511`), SVC (`F1=0.9156`).
  - **128 KB:** RF (`P=0.9410, R=0.9911, Acc=0.9644, F1=0.9653 ± 0.0051`), XGB (`F1=0.9629`), SVC (`F1=0.9304`).
  - **256 KB:** RF (`P=0.9716, R=0.9905, Acc=0.9807, F1=0.9809 ± 0.0047`), XGB (`F1=0.9805`), SVC (`F1=0.9542`).
  - **512 KB:** RF (`P=0.9950, R=0.9980, Acc=0.9965, F1=0.9965 ± 0.0036`), XGB (`F1=0.9959`), SVC (`F1=0.9727`).
  - **1024 KB:** RF (`1.0000`), XGB (`1.0000`), SVC (`F1=0.9864`).
- **Kết quả Ablation RF (Bảng 7, trang 14):**
  - 64 KB: 1 feat `0.9192` → 2 feat `0.9202` → 3 feat `0.9353` → All `0.9528`.
  - 1024 KB: đều đạt `1`.
- **So sánh HEDGE (Bảng 10, trang 18):** F1 của HEDGE ($\gamma=2$) giảm từ `0.9424` (64 KB) xuống `0.6833` (1024 KB), trong khi RF tăng từ `0.9528` lên `1`.
- **PoC (Bảng 11, trang 18):** Thời gian phát hiện trung bình trên 8 họ ransomware dao động `0.005 s` (Fog) đến `1.165 s` (Chaos).

---

## 4. Hạn chế và các điểm cần kiểm chứng khi tái lập

Dưới đây là các hạn chế được xác minh trực tiếp từ `tyaf009.pdf` và mã nguồn `Ransomware_clean.ipynb`:

1. **[ĐÃ XÁC NHẬN] Rò rỉ dữ liệu train–test do chia đoạn từ cùng tệp gốc:**
   - *Bằng chứng:* Algorithm 1 (trang 7) tạo 10 biến thể từ mỗi tệp gốc $f_i$ rồi cắt thành nhiều đoạn 64–1024 KB. Trong dữ liệu CSV của repo (`final64.csv`..`final1024.csv`), hoàn toàn **không có cột định danh tệp gốc**, và notebook dùng `RepeatedStratifiedKFold` (Cells 39, 43, 46, 48) chia ngẫu nhiên ở mức đoạn. Do đó, các đoạn cắt từ cùng một tệp gốc (hoặc các biến thể khác nhau của cùng tệp gốc) có thể xuất hiện đồng thời ở cả tập train và tập test, làm thổi phồng kết quả so với kịch bản tệp chưa từng thấy.
   - *Hướng tái lập:* Cần chạy song song cả hai cách chia: (A) `RepeatedStratifiedKFold` giống paper và (B) `StratifiedGroupKFold` / `GroupKFold` gom nhóm theo tệp gốc để đo mức chênh lệch thực tế.

2. **[ĐÃ XÁC NHẬN] Nhầm lẫn nhãn cột ở Bảng 7 (cột `All features` trùng F1 ở Bảng 5/6 thay vì Accuracy):**
   - *Bằng chứng:* Trang 9 viết *"Table 7 shows the accuracy obtained in each case"*. Tuy nhiên, đối chiếu cột `All features` của Bảng 7 (trang 14) với Bảng 5–6 (trang 12–13) cho RF trên tập `All`:
     - `64 KB`: Bảng 7 ghi `0.9528` — trùng **F1-score** (`0.9528`), trong khi **Accuracy** ở Bảng 5 là `0.9510`.
     - `128 KB`: Bảng 7 ghi `0.9653` — trùng **F1-score** (`0.9653`), trong khi **Accuracy** ở Bảng 5 là `0.9644`.
     - `256 KB`: Bảng 7 ghi `0.9809` — trùng **F1-score** (`0.9809`), trong khi **Accuracy** ở Bảng 5 là `0.9807`.
     - `512 KB`: Bảng 7 ghi `0.9965` (`Accuracy = F1 = 0.9965`).
     - `1024 KB`: Bảng 7 ghi `1` (`Accuracy = F1 = 1`).
     - Các con số này cũng trùng hoàn toàn với cột `F1` của `Our approach (RF)` trong Bảng 10 (trang 18).

3. **[ĐÃ XÁC NHẬN] Khẳng định "precision lớp mã hóa đạt 100%" mâu thuẫn với Bảng 5/6:**
   - *Bằng chứng:* Trang 8 khẳng định: *"The misclassification errors occur exclusively in the case of compressed files (i.e. the precision in the case of encrypted files is 100%)"* và trang 14 khẳng định *"our system is able to detect and flag all encrypted files without error"*.
   - *Đối chiếu:* Trong code (`Cell 14`), lớp `1` là `encrypted` và lớp `0` là `compressed`. Nếu lỗi chỉ xảy ra do tệp nén bị nhận nhầm thành mã hóa (False Positive), thì đại lượng bằng `100%` phải là **Recall** (chứ không phải Precision — vì FP làm giảm Precision!). Hơn nữa, ngay trong Bảng 5–6 trên tập `All` của RF, **cả Precision lẫn Recall đều không đạt 100%** ở các kích thước 64–512 KB (`64 KB`: `P=0.9190, R=0.9893`; `128 KB`: `P=0.9410, R=0.9911`; `256 KB`: `P=0.9716, R=0.9905`; `512 KB`: `P=0.9950, R=0.9980`). Ngoài ra, ở Bảng 5 (`64 KB`, `Binary`, `RF`), `σ` của Precision là `0.0680` trong khi các `σ` xung quanh chỉ `0.0042–0.0084`, nhiều khả năng là lỗi đánh máy (ví dụ `0.0068`).

4. **[ĐÃ XÁC NHẬN] PoC chỉ lấy mẫu 64 KB và chưa đo False Positive trên hệ thống dùng thật:**
   - *Bằng chứng:* Trang 13–14 và Bảng 11 chỉ ghi nhận thời gian phát hiện (giây) cho 8 mẫu ransomware trên Windows 10 VM với `sampling = 64 KB`, `timer = 10 ms`. Không có phép đo nào về False Positive Rate (FPR) trên tác vụ người dùng bình thường (tạo file ZIP, tải ảnh/video, giải nén, cập nhật phần mềm) hay chi phí CPU/RAM khi chạy nền dài hạn.

5. **Thiếu chuẩn hóa đường ống trích xuất đặc trưng đầu-cuối trong repo:**
   - `tests/readme` ghi rõ các script trong `tests/` chỉ là khung minh họa, bỏ qua nhiều kiểm định và giả định có sẵn binary NIST SP 800-22 cục bộ; do đó không thể chạy trực tiếp từ file thô tới CSV mà phải cài đặt lại bộ trích xuất 13 đặc trưng bằng Python chuẩn/SciPy để tái lập hoàn toàn.

6. **Không tính đến đặc thù nén có mật khẩu / nén hiện đại và ảnh hưởng của tỷ lệ mất cân bằng thực tế:**
   - Dữ liệu huấn luyện cân bằng 50/50 giữa nén và mã hóa, trong khi trên hệ thống thật, tần suất ghi tệp nén/thường lớn hơn rất nhiều so với tệp mã hóa độc hại; với FPR ~8% ở 64 KB (suy ra từ `P=0.9190`), số cảnh báo giả thực tế sẽ rất cao nếu thiếu Policy Table hiệu quả.
