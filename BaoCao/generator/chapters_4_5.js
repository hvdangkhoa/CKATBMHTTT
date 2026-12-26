"use strict";

const { AlignmentType } = require("docx");
const {
  bullet,
  codeBlock,
  figureBlock,
  h1,
  h2,
  h3,
  makeTable,
  p,
  tableCaption,
} = require("./helpers");

function buildChapters4to5(data) {
  const out = [];

  // =========================================================================
  // CHƯƠNG 4. CƠ SỞ LÝ THUYẾT VÀ MÔ HÌNH
  // =========================================================================
  out.push(h1("CHƯƠNG 4. CƠ SỞ LÝ THUYẾT VÀ MÔ HÌNH", true));

  out.push(h2("4.1. Các kiểm định thống kê và bộ đặc trưng (13 → 9 đặc trưng)"));
  out.push(
    p(
      "Theo đề xuất của Casino và cộng sự (2025) [1] (Bảng 3, trang 7), bộ đặc trưng khởi tạo gồm 13 phép đo ngẫu nhiên và kiểm định giả thuyết thống kê được chia làm ba nhóm: (i) thống kê phân bố byte trên biểu đồ tần suất 256 mức; (ii) bộ bốn phép kiểm định tính ngẫu nhiên bit theo chuẩn liên bang FIPS-140-2 [11] kèm kết quả tổng hợp; và (iii) bốn phép kiểm định chọn lọc từ bộ chuẩn NIST SP 800-22 Rev. 1a [12]. Các bộ kiểm định quá tốn kém tính toán như Diehard hay TestU01 Crush được loại bỏ ngay từ đầu để đảm bảo mục tiêu vận hành thời gian thực.",
      { firstLine: 560 }
    )
  );

  out.push(h3("4.1.1. Nhóm đặc trưng phân bố tần suất byte"));
  out.push(
    bullet(
      "Shannon Entropy (Entropy): ",
      "Đo lượng tin trung bình H = -∑_{i=0}^{255} p_i log2(p_i) với p_i = c_i / N là tần suất tương đối của byte i trong đoạn dài N byte. Với bản mã AES/Camellia 64 KB, H ≈ 7.9972; với tệp nén có cấu trúc, H thấp hơn hoặc có phương sai lớn hơn."
    )
  );
  out.push(
    bullet(
      "Kiểm định Chi-bình phương (Chi_score): ",
      "Đo độ lệch của tần suất quan sát c_i so với kỳ vọng phân bố đều E = N / 256 theo thống kê χ² = ∑_{i=0}^{255} (c_i - E)² / E với 255 bậc tự do. Luồng mã hóa ngẫu nhiên thường có χ² tập trung quanh 255 (độ lệch chuẩn √510 ≈ 22.6), trong khi tệp nén có thể vượt xa 300–1000+."
    )
  );
  out.push(
    bullet(
      "Kiểm định Jarque–Bera (Jarque-Bera): ",
      "Đo độ lệch và độ nhọn (skewness S, kurtosis K) của vector tần suất 256 byte so với phân bố chuẩn: JB = (n/6) · [S² + (K - 3)² / 4]. Tần suất byte của bản mã tuân gần phân bố nhị thức xấp xỉ chuẩn quanh E, cho JB nhỏ; ngược lại tệp nén có một số giá trị byte trội bất thường làm JB tăng mạnh."
    )
  );
  out.push(
    bullet(
      "Kiểm định Shapiro–Wilk (Shapiro-Wilk): ",
      "Tính thống kê W ∈ (0, 1] đánh giá tính chuẩn của phân bố 256 tần suất byte (W càng gần 1 thì phân bố tần suất byte càng gần chuẩn, đặc trưng cho dữ liệu mã hóa đều). Trong cài đặt thực tế (Code/features/extractor.py), trường hợp biên mọi tần suất bằng nhau tuyệt đối được xử lý an toàn trả về JB = 0.0 và W = 1.0."
    )
  );

  out.push(h3("4.1.2. Nhóm phép kiểm định FIPS-140-2"));
  out.push(
    p(
      "Chuẩn FIPS-140-2 [11] chia luồng bit đầu vào thành các khối không chồng lấn kích thước đúng 20.000 bit (2.500 byte). Ví dụ một đoạn 64 KB (65.536 byte) chứa 26 khối; một đoạn 1024 KB chứa 419 khối. Theo cài đặt trong mã nguồn gốc của bài báo (Ransomware_clean.ipynb, Cell 5), một phép kiểm định FIPS được coi là đạt (giá trị 1) nếu TẤT CẢ các khối 20.000 bit trong đoạn đều nằm trong biên chấp nhận (có thể nới lỏng bằng hệ số γ >= 0):",
      { firstLine: 560 }
    )
  );
  out.push(
    bullet(
      "Monobit: ",
      "Đếm tổng số bit 1 trong mỗi khối 20.000 bit; đạt khi nằm trong [9725·(1 - γ), 10275·(1 + γ)]."
    )
  );
  out.push(
    bullet(
      "Poker: ",
      "Chia khối 20.000 bit thành 5.000 nhóm 4-bit (nibble), tính X = (16/5000)·∑_{i=0}^{15} f_i² - 5000; đạt khi X ∈ [2.16·(1 - γ), 46.17·(1 + γ)]."
    )
  );
  out.push(
    bullet(
      "Runs (Run): ",
      "Đếm số chuỗi bit 0 và bit 1 liên tiếp có độ dài 1, 2, 3, 4, 5 và >= 6; đạt khi cả 6 mức đều nằm trong các khoảng chuẩn [2343, 2657], [1135, 1365], [542, 708], [251, 373], [111, 201], [111, 201] (nhân hệ số γ)."
    )
  );
  out.push(
    bullet(
      "Long Run (Long_run) và Fips_out: ",
      "Long_run đạt khi không có chuỗi bit giống nhau nào dài >= 26·(1 + γ). Fips_out là phép AND logic của cả 4 phép thử trên."
    )
  );
  out.push(
    p(
      "Qua phân tích ở mục 5.2 của bài báo gốc [1] (trang 7–8, Hình 6) và Cell 24 của notebook tác giả, Monobit ở cấu hình chặt nhất (γ = 0) đạt độ chính xác cao nhất và ổn định nhất trong 4 phép thử FIPS, trong khi Poker, Run, Long_run và Fips_out làm tăng tỷ lệ âm tính giả ở kích thước lớn. Do đó, bài báo gốc loại bỏ 4 đặc trưng FIPS này và chỉ giữ lại Monobit trong tập 9 đặc trưng chính.",
      { firstLine: 560 }
    )
  );

  out.push(h3("4.1.3. Nhóm phép kiểm định NIST SP 800-22"));
  out.push(
    bullet(
      "Frequency / Monobit Test (Freq_average, NIST §2.1): ",
      "Chuyển bit 0/1 sang -1/+1, tính tổng S_n và p-value = erfc(|S_n| / √(2n)) đo độ cân bằng toàn cục của tỷ lệ bit 0 và bit 1."
    )
  );
  out.push(
    bullet(
      "Frequency Test within a Block (Block_freq, NIST §2.2): ",
      "Chia chuỗi bit thành các khối M = 128 bit, tính tỷ lệ bit 1 (π_i) từng khối, thống kê χ² = 4M·∑(π_i - 0.5)² và p-value = gammaincc(N/2, χ²/2) để phát hiện mất cân bằng cục bộ."
    )
  );
  out.push(
    bullet(
      "Cumulative Sums Test (Cumu_sum, NIST §2.13): ",
      "Tính độ lệch cực đại z = max_k |S_k| của tổng tích lũy theo cả chiều xuôi và chiều ngược; lấy trung bình hai p-value. Đây là phép thử phát hiện mạnh các vùng tích tụ bit lệch cục bộ nhưng có chi phí tính toán cao nhất trong toàn bộ 13 đặc trưng."
    )
  );
  out.push(
    bullet(
      "Overlapping Template Matching Test (Overlapping_template, NIST §2.8): ",
      "Dùng mẫu chuẩn B = 1^9 (m = 9) trên các khối M = 1032 bit, đếm số lần khớp chồng lấn phân vào 6 nhóm (0..>=5), so sánh χ² với phân bố xác suất lý thuyết NIST π = [0.364091, 0.185659, 0.139381, 0.100571, 0.070432, 0.139865] và tính p-value = gammaincc(5/2, χ²/2)."
    )
  );

  out.push(tableCaption("4.1", "Danh mục 13 đặc trưng ban đầu (Bảng 3 bài báo [1]) và tập 9 đặc trưng chọn lọc cho thực nghiệm chính"));
  out.push(
    makeTable(
      ["STT", "Tên đặc trưng", "Nhóm kiểm định", "Kiểu giá trị", "Trong tập 9 paper?", "Trong Ablation"],
      [
        ["1", "Entropy", "Phân bố byte", "Thực [0, 8]", "Có", "Set 1, 2, 3, 4, 5"],
        ["2", "Chi_score", "Phân bố byte", "Thực >= 0", "Có", "Set 2, 3, 4, 5"],
        ["3", "Monobit", "FIPS-140-2", "Nhị phân {0, 1}", "Có", "Set 3, 4, 5"],
        ["4", "Jarque-Bera", "Phân bố byte", "Thực >= 0", "Có", "Set 4, 5"],
        ["5", "Shapiro-Wilk", "Phân bố byte", "Thực (0, 1]", "Có", "Set 4, 5"],
        ["6", "Block_freq", "NIST SP 800-22 (§2.2)", "p-value [0, 1]", "Có", "Set 4, 5"],
        ["7", "Freq_average", "NIST SP 800-22 (§2.1)", "p-value [0, 1]", "Có", "Set 4, 5"],
        ["8", "Cumu_sum", "NIST SP 800-22 (§2.13)", "p-value [0, 1]", "Có", "Set 4, 5"],
        ["9", "Overlapping_template", "NIST SP 800-22 (§2.8)", "p-value [0, 1]", "Có", "Set 4, 5"],
        ["10", "Poker", "FIPS-140-2", "Nhị phân {0, 1}", "Loại (§5.2)", "Chỉ Set 5 (13 feat)"],
        ["11", "Run", "FIPS-140-2", "Nhị phân {0, 1}", "Loại (§5.2)", "Chỉ Set 5 (13 feat)"],
        ["12", "Long_run", "FIPS-140-2", "Nhị phân {0, 1}", "Loại (§5.2)", "Chỉ Set 5 (13 feat)"],
        ["13", "Fips_out", "FIPS-140-2 tổng hợp", "Nhị phân {0, 1}", "Loại (§5.2)", "Chỉ Set 5 (13 feat)"],
      ],
      [0.6, 2.1, 2.0, 1.4, 1.3, 1.6],
      { alignCols: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.CENTER], fontSize: 19 }
    )
  );

  out.push(h2("4.2. Các mô hình phân loại và phương pháp Baseline"));
  out.push(
    p(
      "Trên dữ liệu dạng bảng (tabular) với số chiều gọn (9 đặc trưng), các thuật toán cây quyết định tổ hợp và máy vector hỗ trợ hiệu quả hơn, ít quá khớp (overfitting) hơn và dự đoán nhanh hơn nhiều so với mạng nơ-ron sâu. Theo Bảng 4 của bài báo gốc [1] (trang 11), đề tài triển khai đúng ba mô hình học máy và hai nhóm Baseline đối chứng (Bảng 4.2).",
      { firstLine: 560 }
    )
  );
  out.push(tableCaption("4.2", "Cấu hình siêu tham số các mô hình học máy (theo Bảng 4 bài báo [1]) và phương pháp Baseline"));
  out.push(
    makeTable(
      ["Nhóm", "Mô hình / Phương pháp", "Cấu hình siêu tham số & Nguyên lý hoạt động"],
      [
        ["Baseline 1", "EntropyThreshold", "Phân loại ngưỡng đơn y_pred = (Entropy >= t). Ngưỡng t được tối ưu F1 bằng thuật toán quét chính xác trên tập TRAIN của từng fold (tuyệt đối không chạm tập test)."],
        ["Baseline 2", "FIPS-140-2 & HEDGE (γ ∈ {0,1,2})", "FIPS-140-2: y_pred = Fips_out. HEDGE [7]: y_pred = (Fips_out == 1) AND (Chi_score < 255 + 22·γ), khớp chính xác Cell 5 trong mã nguồn tác giả."],
        ["ML 1", "Random Forest (RF)", "n_estimators = 100, max_depth = 10, random_state = seed + repeat. Kết hợp 100 cây quyết định song song theo bagging, bất biến với tỷ lệ đặc trưng."],
        ["ML 2", "XGBoost", "learning_rate = 0.01, max_depth = 4, subsample = 0.6, objective = 'binary:logistic', eval_metric = 'logloss'. Cây tăng cường độ dốc với lấy mẫu con chống quá khớp."],
        ["ML 3", "Support Vector Classifier (SVC)", "Pipeline(MinMaxScaler(), SVC(kernel = 'rbf')). Bộ chuẩn hóa MinMaxScaler được đặt bên trong từng fold pipeline để ngăn rò rỉ thống kê từ tập test và tránh Chi_score/JB lấn át các đặc trưng [0, 1]."],
      ],
      [1.4, 2.2, 5.4],
      { boldFirstCol: true, fontSize: 19 }
    )
  );

  out.push(h2("4.3. Kiến trúc phát hiện dựa trên giám sát ghi tệp và Threat Model"));
  out.push(
    p(
      "Ở tầng hệ thống, bộ phân loại đoạn tệp được đặt bên trong một dịch vụ giám sát nền S chạy với quyền nhân hệ điều hành (Windows Minifilter Driver hoặc Linux inotify API) nhằm chặn và phân tích các sự kiện ghi tệp (write). Khi một tiến trình người dùng ghi tệp, S ghi nhận định danh tiến trình (pid), đường dẫn tệp thực thi, người dùng khởi tạo và đường dẫn tệp đích, sau đó đối chiếu với Bảng chính sách (Policy Table — PT). Nếu hành động nằm trong danh sách trắng (ví dụ trình nén hợp lệ hoặc tiến trình sao lưu được phép), S cho qua để tiết kiệm tài nguyên. Ngược lại, S lấy mẫu một đoạn kích thước SZ (64–1024 KB), trích xuất vector 9 đặc trưng và đưa qua mô hình ML đã huấn luyện. Nếu kết quả là Encrypted (lớp 1), S tăng bộ đếm riêng của pid đó; khi vượt ngưỡng T, S đánh dấu tiến trình là ransomware và tạm dừng hoặc chấm dứt cả tiến trình lẫn cây tiến trình con (Hình 4.1).",
      { firstLine: 560 }
    )
  );
  out.push(...figureBlock("results/report_figures/fig4_1_architecture_threat_model.png", "4.1", "Kiến trúc phát hiện ransomware theo đoạn tệp entropy cao và ranh giới tin cậy (tự vẽ dựa trên mô tả §4.1 bài báo [1])", 560, 275));

  out.push(tableCaption("4.3", "Phân tích Threat Model, tài sản cần bảo vệ, năng lực kẻ tấn công và các giả định thiết kế"));
  out.push(
    makeTable(
      ["Thành phần Threat Model", "Mô tả chi tiết trong bối cảnh đề tài DT083"],
      [
        ["Tài sản cần bảo vệ", "Tính toàn vẹn và tính sẵn sàng của tệp dữ liệu người dùng (văn bản, tài liệu PDF, ảnh, âm thanh, video, tệp thực thi) trên điểm cuối."],
        ["Ranh giới tin cậy (Trust Boundary)", "Nằm giữa không gian người dùng (user-space — không tin cậy, nơi tiến trình mã độc có thể chạy hoặc tiêm mã) và dịch vụ giám sát S ở mức nhân hệ điều hành (kernel-space — được tin cậy)."],
        ["Năng lực kẻ tấn công", "Đã xâm nhập điểm cuối và kết nối C2 (Cyber Kill Chain giai đoạn 6); sử dụng mã hóa mạnh (AES, Camellia) với khóa ngẫu nhiên; có thể tự đóng gói thuật toán để né API hooking, xóa shadow copies hoặc sinh tiến trình con."],
        ["Giới hạn kẻ tấn công & Giả định (A1–A4)", "A1: Kẻ tấn công không vô hiệu hóa được kernel driver S. A2: Bảng chính sách PT được bảo vệ không bị giả mạo. A3: Đoạn mã hóa bao phủ ít nhất cửa sổ lấy mẫu SZ (64–1024 KB). A4: Chi phí bỏ sót mã hóa (FN) nghiêm trọng hơn chặn nhầm tệp nén (FP)."],
        ["Nguy cơ né tránh còn tồn tại", "Ransomware mã hóa từng phần (intermittent encryption) chỉ mã hóa vài KB đầu tệp nhỏ hơn SZ, hoặc mã hóa chậm (low-and-slow) dưới ngưỡng bộ đếm T, hoặc lạm dụng tiến trình nằm trong whitelist PT (living-off-the-land)."],
      ],
      [2.6, 6.4],
      { boldFirstCol: true, fontSize: 19 }
    )
  );

  // =========================================================================
  // CHƯƠNG 5. PHƯƠNG PHÁP VÀ TRIỂN KHAI
  // =========================================================================
  out.push(h1("CHƯƠNG 5. PHƯƠNG PHÁP VÀ TRIỂN KHAI", true));

  out.push(h2("5.1. Môi trường thực nghiệm, khóa phiên bản và cấu hình phần cứng"));
  out.push(
    p(
      "Nhằm đảm bảo khả năng tái lập hoàn toàn trên máy mới, toàn bộ tham số thực nghiệm (seed = 42, danh sách kích thước đoạn, thuật toán, ngưỡng trần mẫu và đường dẫn) được quản lý tập trung tại tệp Code/config.yaml. Cấu hình phần cứng và danh sách phiên bản thư viện được trích xuất tự động bằng kịch bản Code/utils/env_snapshot.py vào hai tệp Code/env_info.json và Code/requirements.txt (Bảng 5.1).",
      { firstLine: 560 }
    )
  );

  const hw = data.env_info.hardware;
  const pkgs = data.env_info.packages;
  out.push(tableCaption("5.1", "Cấu hình phần cứng và các phiên bản thư viện đã khóa trong Code/requirements.txt và Code/env_info.json"));
  out.push(
    makeTable(
      ["Hạng mục", "Thông số ghi nhận thực tế"],
      [
        ["Hệ điều hành", `${data.env_info.platform} (${data.env_info.machine})`],
        ["Bộ xử lý (CPU)", `${hw.cpu_name} — ${hw.physical_cores} nhân vật lý / ${hw.logical_cores} luồng logic (tối đa ${hw.max_clock_mhz} MHz)`],
        ["Bộ nhớ RAM", `${hw.total_ram_gb} GB (${hw.total_ram_bytes.toLocaleString("en-US")} bytes)`],
        ["Môi trường Python", `Python ${data.env_info.python_version.split(" ")[0]} (seed cố định = ${data.env_info.seed})`],
        ["Thư viện cốt lõi (đã khóa)", `numpy==${pkgs.numpy}, scipy==${pkgs.scipy}, pandas==${pkgs.pandas}, scikit-learn==${pkgs["scikit-learn"]}, xgboost==${pkgs.xgboost}`],
        ["Thư viện mật mã & tiện ích", `cryptography==${pkgs.cryptography}, matplotlib==${pkgs.matplotlib}, PyYAML==${pkgs.PyYAML}, httpx==${pkgs.httpx}, pytest==${pkgs.pytest}, joblib==${pkgs.joblib}`],
      ],
      [2.8, 6.2],
      { boldFirstCol: true }
    )
  );

  out.push(h2("5.2. Đường ống triển khai, hai cách chia Train–Test và thiết kế Ablation"));
  out.push(
    p(
      "Mã nguồn được tổ chức theo kiến trúc mô-đun sạch trong thư mục Code/ gồm năm gói chức năng: (1) Code/data_pipeline/ (tải 72 tệp gốc, sinh 648 biến thể, cắt đoạn, loại trùng SHA-256 và chạy EDA); (2) Code/features/ (bộ trích xuất 13 đặc trưng vector hóa bằng NumPy/SciPy và kịch bản trích xuất đa tiến trình extract_all.py hoàn tất 12.866 đoạn trong 603.8 giây với 8 worker); (3) Code/experiments/ (chạy toàn bộ ma trận thí nghiệm và kiểm chứng trực tiếp trên 5 tệp CSV gốc của tác giả); (4) Code/evaluation/ (benchmark tốc độ đơn luồng, đo RAM RSS bằng Win32 API 64-bit, tính CI 95%, FPR theo định dạng nén, phân tích lỗi và vẽ biểu đồ); và (5) Code/demo/ (công cụ CLI phân loại một tệp bất kỳ).",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Điểm nhấn phương pháp luận cốt lõi của đề tài là thiết kế đối chứng song song hai chiến lược kiểm định chéo 10-fold lặp 3 lần (tổng 30 folds cho mỗi cấu hình) trên cùng một tập dữ liệu đặc trưng features_all.csv (Hình 5.1):",
      { firstLine: 560 }
    )
  );
  out.push(
    bullet(
      "Cách A (Split A — theo bài báo gốc): ",
      "Sử dụng RepeatedStratifiedKFold(n_splits=10, n_repeats=3, random_state=42) chia ngẫu nhiên ở mức đoạn dữ liệu. Các đoạn khác nhau cắt từ cùng một tệp gốc (source_file) có thể cùng nằm ở tập huấn luyện và tập kiểm thử."
    )
  );
  out.push(
    bullet(
      "Cách B (Split B — phân tích bổ sung chống rò rỉ): ",
      "Sử dụng StratifiedGroupKFold(n_splits=10, shuffle=True, random_state=42+r) lặp 3 lần (r ∈ {0, 1, 2}) với khóa gom nhóm là source_file. Toàn bộ biến thể mã hóa và nén cùng mọi đoạn cắt của một tệp gốc bắt buộc nằm trọn trong một fold duy nhất. Mã nguồn gắn câu lệnh kiểm chứng bắt buộc assert set(groups[train]).isdisjoint(set(groups[test])) trên mọi fold để bảo đảm 0% rò rỉ dữ liệu."
    )
  );
  out.push(
    bullet(
      "Thí nghiệm Ablation (theo Bảng 7 bài báo, mở rộng thêm tập 13 đặc trưng): ",
      "Đánh giá mô hình Random Forest trên tập All qua 5 tập đặc trưng tăng dần: (1) chỉ Entropy; (2) Entropy + Chi_score; (3) Entropy + Chi_score + Monobit; (4) tập 9 đặc trưng chọn lọc của bài báo; và (5) đầy đủ 13 đặc trưng theo Bảng 3, chạy trên cả Split A và Split B."
    )
  );
  out.push(...figureBlock("results/report_figures/fig5_1_pipeline_splits.png", "5.1", "Đường ống thực nghiệm và thiết kế đối chứng hai chiến lược chia Train–Test (Split A vs Split B)", 560, 260));

  out.push(h2("5.3. Bộ chỉ số đánh giá, kiểm thử tự động và công cụ Demo CLI"));
  out.push(
    p(
      "Thay vì chỉ báo cáo Accuracy, hệ thống ghi nhận đầy đủ Precision, Recall, Accuracy, F1-score, Ma trận nhầm lẫn (TN, FP, FN, TP) và False Positive Rate (FPR = FP / (FP + TN)) cho từng fold, từ đó tính trung bình, độ lệch chuẩn (SD), khoảng tin cậy 95% (phân bố Student-t với df = 29 bậc tự do) và độ ổn định giữa các lần lặp. Toàn bộ dự đoán ngoài tập huấn luyện (Out-of-Fold — OOF) được lưu ra CSV để tách chính xác FPR theo từng thuật toán nén (ZIP, BZIP2, GZIP) và truy vết từng tệp gốc gây lỗi.",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Trước khi chạy thí nghiệm, bộ kiểm thử tự động gồm 12 ca kiểm thử (pytest -v Code/tests) bao phủ Unit, Integration và đủ 5 nhóm Negative test đã được thực thi và đạt 12/12 PASSED (trong 3.68 giây ở lần kiểm tra đóng gói), tóm tắt tại Bảng 5.2.",
      { firstLine: 560 }
    )
  );

  out.push(tableCaption("5.2", "Danh mục 12 ca kiểm thử tự động trong Code/tests/ (kết quả: 12/12 PASSED)"));
  out.push(
    makeTable(
      ["Nhóm kiểm thử", "Tệp kiểm thử", "Các ca kiểm thử và điều kiện xác minh"],
      [
        ["Unit Tests (5 ca)", "test_features_unit.py", "Kiểm tra buffer toàn 0 (Entropy=0, FIPS=0), phân bố 256 byte đều tuyệt đối (Entropy=8.0, Chi2=0, JB=0, SW=1), tính xác định 13 & 9 đặc trưng, định nghĩa 5 tập Ablation và phép đo thời gian dương."],
        ["Integration Tests (2 ca)", "test_pipeline_integration.py", "Kiểm tra đường ống đầu-cuối (mã hóa 6 thuật toán AES/Camellia + nén ZIP/BZIP2/GZIP -> cắt 64 KB -> trích đặc trưng không NaN/Inf) và đọc trực tiếp mẫu thật từ Code/data/manifest.csv."],
        ["Negative & Edge Tests (5 ca)", "test_negative_cases.py", "(1) File rỗng 0 byte -> raise SegmentValidationError; (2) File quá ngắn < 2.500 byte -> raise SegmentValidationError; (3) File không tồn tại / ZIP & GZIP hỏng header -> phát hiện hỏng hợp lệ và không crash khi trích byte; (4) Dữ liệu ngẫu nhiên thuần 64 KB -> Entropy > 7.99, Monobit = 1; (5) Archive ZIP/BZIP2/GZIP hợp lệ -> giải nén đối khớp toàn vẹn và trích đặc trưng hữu hạn."],
      ],
      [1.8, 2.2, 5.0],
      { boldFirstCol: true, fontSize: 19 }
    )
  );

  out.push(
    p(
      "Ngoài ra, đề tài đã đóng gói công cụ dòng lệnh Demo phân loại một tệp bất kỳ tại Code/demo/classify_file.py sử dụng mô hình Random Forest 64 KB đã huấn luyện (Code/models/rf_64kb.joblib). Khi kiểm thử trực tiếp trên hai biến thể thực tế của tệp văn bản txt_01 (mẫu 3 đoạn 64 KB), công cụ phân loại chính xác tuyệt đối với độ trễ chỉ ~40–113 ms/đoạn:",
      { firstLine: 560, before: 100 }
    )
  );
  out.push(
    codeBlock([
      "$ python Code/demo/classify_file.py Code/sandbox/variants/txt/txt_01__zip.zip --max-segments 3",
      "Decision : COMPRESSED / BENIGN (votes=0/3, mean_p_enc=0.0000)",
      "  Seg #0 | COMPRESSED_OR_BENIGN | p_enc=0.0000 | H=7.99572 | chi2=390.90 | mono=0 | t=55.8 ms",
      "",
      "$ python Code/demo/classify_file.py Code/sandbox/variants/txt/txt_01__aes256.enc --max-segments 3",
      "Decision : ENCRYPTED (SUSPICIOUS) (votes=3/3, mean_p_enc=0.9085)",
      "  Seg #0 | ENCRYPTED            | p_enc=0.9502 | H=7.99686 | chi2=286.47 | mono=1 | t=99.8 ms",
    ])
  );

  return out;
}

module.exports = { buildChapters4to5 };
