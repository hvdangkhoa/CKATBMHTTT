"use strict";

const { AlignmentType } = require("docx");
const {
  bullet,
  codeBlock,
  figureBlock,
  fmt,
  h1,
  h2,
  h3,
  khoaBox,
  makeTable,
  p,
  tableCaption,
} = require("./helpers");

function findRow(arr, pred) {
  return arr.find(pred) || {};
}

function buildChapters6to7AndAppendix(data, annotated = true) {
  const out = [];
  const ci = data.metrics_with_ci95;
  const base = data.baseline_summary;
  const ab = data.ablation_summary;
  const fpr = data.fpr_by_archive_method;
  const speed = data.speed_resource_benchmark;
  const ftime = data.feature_timing_breakdown;
  const errSrc = data.error_analysis_by_source_64kb;
  const mapping = data.paper_mapping;

  // =========================================================================
  // CHƯƠNG 6. KẾT QUẢ VÀ THẢO LUẬN
  // =========================================================================
  out.push(h1("CHƯƠNG 6. KẾT QUẢ VÀ THẢO LUẬN", true));

  out.push(h2("6.1. Bảng đối chiếu kết quả giữa bài báo gốc và thực nghiệm DT083"));
  out.push(
    p(
      "Toàn bộ ma trận thí nghiệm trong Bước 4 gồm 10.500 lần đánh giá Baseline, 6.300 lần đánh giá ba mô hình ML (Split A và Split B) và 1.500 lần đánh giá Ablation đã hoàn tất trong 1.053,23 giây với seed = 42. Bên cạnh bộ dữ liệu tự xây dựng có khóa tệp gốc, đề tài còn chạy kiểm chứng trực tiếp trên 5 tệp CSV đặc trưng gốc trong repo của tác giả (final64.zip–final1024.zip) qua kịch bản verify_paper_csv.py. Kết quả kiểm chứng trên CSV tác giả khớp sát với Bảng 5 và Bảng 6 của bài báo (ví dụ Random Forest 128 KB đạt đúng 0.9653, 1024 KB đạt đúng 1.0000; SVC khớp đến chữ số thập phân thứ 4 ở 64–512 KB), qua đó xác nhận môi trường và cài đặt mô hình của nhóm hoàn toàn tương đương với tác giả. Bảng 6.1 tổng hợp ánh xạ đối chiếu chi tiết giữa số liệu của bài báo gốc và kết quả thực nghiệm của đề tài.",
      { firstLine: 560 }
    )
  );

  const t61Rows = mapping.map((r) => [
    r.paper_ref,
    r.paper_value !== "" ? fmt(r.paper_value, 4) : "Định tính",
    r.my_value_author_csv !== "" ? fmt(r.my_value_author_csv, 4) : "—",
    r.my_value_split_A !== "" ? fmt(r.my_value_split_A, 4) : "—",
    r.my_value_split_B !== "" ? fmt(r.my_value_split_B, 4) : "—",
    r.diff_B_minus_paper !== "" ? (Number(r.diff_B_minus_paper) >= 0 ? "+" : "") + fmt(r.diff_B_minus_paper, 4) : "—",
    r.reason,
  ]);
  out.push(tableCaption("6.1", "Bảng ánh xạ đối chiếu kết quả giữa bài báo gốc [1] và thực nghiệm của đề tài DT083 (từ paper_mapping.csv)"));
  out.push(
    makeTable(
      ["Bảng/Hình paper", "Số paper", "CSV tác giả", "Split A", "Split B", "B − Paper", "Giải thích chênh lệch"],
      t61Rows,
      [1.8, 0.85, 0.85, 0.85, 0.85, 0.85, 2.95],
      { alignCols: [AlignmentType.LEFT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.LEFT], fontSize: 17 }
    )
  );

  out.push(h2("6.2. So sánh Baseline và các mô hình học máy trên tập All"));
  out.push(
    p(
      "Bảng 6.2 và Hình 6.1 so sánh hiệu năng F1-score trung bình (qua 30 folds, Split B chống rò rỉ tệp gốc) giữa năm phương pháp Baseline và ba mô hình học máy trên tập gộp toàn bộ 6 loại tệp (All). Kết quả khẳng định mạnh mẽ cả hai giả thuyết nghiên cứu:",
      { firstLine: 560 }
    )
  );
  out.push(
    bullet(
      "Vượt trội hoàn toàn trước Baseline ngưỡng đơn giản: ",
      "Ở 64 KB, Random Forest đạt F1 = 0.9550 (CI 95% [0.9475, 0.9625]) và XGBoost đạt 0.9545, bỏ xa Baseline chọn ngưỡng Shannon entropy tối ưu trên train (0.8898, chênh +6.5 điểm phần trăm) cũng như HEDGE γ=2 (0.8809) và FIPS-140-2 thuần (0.8678)."
    )
  );
  out.push(
    bullet(
      "Suy giảm nghiêm trọng của FIPS-140-2 và HEDGE trên đoạn lớn (xác nhận H2): ",
      "Khi kích thước đoạn tăng từ 64 KB lên 1024 KB, F1 của HEDGE γ=2 tụt mạnh từ 0.8809 xuống chỉ còn 0.2518 và FIPS-140-2 tụt từ 0.8678 xuống 0.2559. Nguyên nhân toán học rõ ràng: ở 1024 KB có tới 419 khối 20.000 bit liên tiếp; dù mỗi khối mã hóa thật có xác suất vượt qua bộ kiểm định FIPS cao (~99.6%), xác suất đồng thời vượt qua cả 419 khối giảm theo lũy thừa, khiến số ca bỏ sót bản mã (FN) tăng vọt. Trái lại, ba mô hình học máy (RF, XGBoost, SVC) tăng ổn định lên 0.9940–0.9963 ở 1024 KB."
    )
  );

  const sizes = [64, 128, 256, 512, 1024];
  const t62Rows = sizes.map((sz) => {
    const getB = (m) => fmt(findRow(base, (r) => r.split === "split_B_group" && Number(r.size_kb) === sz && r.file_type === "All" && r.model === m).f1_mean, 4);
    const getM = (m) => findRow(ci, (r) => r.split === "split_B_group" && Number(r.size_kb) === sz && r.file_type === "All" && r.model === m);
    const rf = getM("RF");
    const xgb = getM("XGBoost");
    const svc = getM("SVC");
    return [
      `${sz} KB`,
      getB("EntropyThreshold"),
      getB("FIPS-140-2"),
      getB("HEDGE_g2"),
      fmt(svc.f1_mean, 4),
      fmt(xgb.f1_mean, 4),
      `${fmt(rf.f1_mean, 4)} ± ${fmt(rf.f1_std, 4)}`,
      `[${fmt(rf.f1_ci95_low, 4)}, ${fmt(rf.f1_ci95_high, 4)}]`,
    ];
  });
  out.push(tableCaption("6.2", "So sánh F1-score giữa Baseline và mô hình học máy trên tập All (Split B — GroupKFold, 30 folds)"));
  out.push(
    makeTable(
      ["Kích thước", "EntropyThresh", "FIPS-140-2", "HEDGE γ=2", "SVC (RBF)", "XGBoost", "RF (F1 ± SD)", "RF CI 95%"],
      t62Rows,
      [0.95, 1.1, 1.0, 1.0, 0.95, 0.95, 1.45, 1.6],
      { alignCols: [AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.CENTER], fontSize: 18, boldFirstCol: true }
    )
  );
  out.push(...figureBlock("results/evaluation/eval_f1_by_size_models.png", "6.1", "So sánh F1-score giữa các mô hình ML (kèm 95% CI) và Baseline theo kích thước đoạn (Split B)", 540, 300));

  out.push(h2("6.3. Hiệu năng phân loại chi tiết theo loại tệp và kích thước đoạn"));
  out.push(
    p(
      "Tương tự cấu trúc Bảng 5 và Bảng 6 của bài báo gốc [1], Bảng 6.3 và Bảng 6.4 trình bày chi tiết Precision, Recall, Accuracy, F1-score và Ma trận nhầm lẫn tổng hợp (3 repeats) của mô hình Random Forest theo từng loại tệp nguồn trên chiến lược Split B (không rò rỉ tệp gốc).",
      { firstLine: 560 }
    )
  );

  const buildSizeTypeRows = (szList) => {
    const rows = [];
    for (const sz of szList) {
      for (const ft of ["bin", "img", "mp3", "pdf", "txt", "video", "All"]) {
        const r = findRow(ci, (x) => x.split === "split_B_group" && Number(x.size_kb) === sz && x.file_type === ft && x.model === "RF");
        rows.push([
          `${sz} KB`,
          ft === "All" ? "All" : ft.toUpperCase(),
          fmt(r.precision_mean, 4),
          fmt(r.recall_mean, 4),
          fmt(r.accuracy_mean, 4),
          `${fmt(r.f1_mean, 4)} ± ${fmt(r.f1_std, 4)}`,
          `${r.tn_sum}/${r.fp_sum}/${r.fn_sum}/${r.tp_sum}`,
        ]);
      }
    }
    return rows;
  };

  out.push(tableCaption("6.3", "Hiệu năng phân loại chi tiết theo loại tệp cho kích thước 64–256 KB (Random Forest, Split B)"));
  out.push(
    makeTable(
      ["Kích thước", "Loại tệp", "Precision", "Recall", "Accuracy", "F1 ± SD", "CM (TN/FP/FN/TP)"],
      buildSizeTypeRows([64, 128, 256]),
      [1.0, 0.9, 1.05, 1.05, 1.05, 1.75, 2.2],
      { alignCols: [AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.CENTER], fontSize: 18 }
    )
  );

  out.push(tableCaption("6.4", "Hiệu năng phân loại chi tiết theo loại tệp cho kích thước 512–1024 KB (Random Forest, Split B)"));
  out.push(
    makeTable(
      ["Kích thước", "Loại tệp", "Precision", "Recall", "Accuracy", "F1 ± SD", "CM (TN/FP/FN/TP)"],
      buildSizeTypeRows([512, 1024]),
      [1.0, 0.9, 1.05, 1.05, 1.05, 1.75, 2.2],
      { alignCols: [AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.CENTER], fontSize: 18 }
    )
  );

  const vid256 = fmt(findRow(ci, (x) => x.split === "split_B_group" && Number(x.size_kb) === 256 && x.file_type === "video" && x.model === "RF").f1_mean, 4);
  out.push(
    p(
      `Các kết quả ở Bảng 6.3, Bảng 6.4 và Hình 6.2 tái khẳng định quy luật cấu trúc tệp của giả thuyết H1: hai nhóm tệp có cấu trúc cao là TXT (F1 = 1.0000 ngay ở 64 KB, 0 lỗi trên 2.880 đánh giá) và BIN (F1 = 0.9994 ở 64 KB, chỉ 2 ca FN trên 2.880 đánh giá) được phân biệt gần như tuyệt đối. Ngược lại, các định dạng đa phương tiện đã nén sẵn gặp khó khăn nhất ở 64 KB, dẫn đầu là VIDEO (F1 = 0.8700 ± 0.0602), IMG (0.9472 ± 0.0313) và MP3 (0.9555 ± 0.0217). Tuy nhiên, ngay khi tăng kích thước đoạn lên 256 KB, F1 của VIDEO đã nhảy vọt lên ${vid256} và toàn bộ các loại tệp còn lại đều vượt 0.993.`,
      { firstLine: 560, before: 100 }
    )
  );
  out.push(...figureBlock("results/report_figures/fig6_2_heatmap_f1_splitB.png", "6.2", "Bản đồ nhiệt F1-score theo loại tệp và kích thước đoạn (Random Forest, Split B)", 530, 290));
  out.push(...figureBlock("results/evaluation/eval_confusion_matrices_64kb.png", "6.3", "Ma trận nhầm lẫn tổng hợp ở 64 KB (Split B, 3 repeats = 17.280 đánh giá) của RF, XGBoost và SVC", 560, 200));

  out.push(h2("6.4. Phân tích đối chứng Split A vs Split B và Kết quả Ablation"));
  out.push(
    p(
      "Một phát hiện khoa học trọng tâm của đề tài đến từ phép so sánh trực tiếp giữa Cách A (RepeatedStratifiedKFold ở mức đoạn như bài báo gốc) và Cách B (StratifiedGroupKFold gom nhóm tuyệt đối theo tệp gốc). Trên tập All, mặc dù giá trị F1 trung bình giữa Split A và Split B chênh lệch rất nhỏ (-0.0026 đến +0.0008, chứng tỏ 9 đặc trưng thống kê khái quát tốt sang tệp mới), độ lệch chuẩn (SD) của Split B tăng lên rõ rệt so với Split A: ở 64 KB (RF, All), SD tăng gấp 2.6 lần từ ±0.0076 (Split A) lên ±0.0201 (Split B); riêng nhóm VIDEO 64 KB tăng gần gấp đôi từ ±0.0331 lên ±0.0602 (Hình 6.4). Điều này chứng minh bằng định lượng rằng việc chia ngẫu nhiên ở mức đoạn trong bài báo gốc đã đánh giá quá lạc quan về độ ổn định (underestimate variance) do các đoạn cùng tệp gốc xuất hiện đồng thời ở cả train và test.",
      { firstLine: 560 }
    )
  );
  out.push(...figureBlock("results/evaluation/eval_splitA_vs_splitB_64kb.png", "6.4", "So sánh F1-score và độ lệch chuẩn giữa Split A (như bài báo) và Split B (GroupKFold) — RF 64 KB", 540, 295));

  const abSets = ["1_Entropy", "2_Entropy+Chi", "3_Entropy+Chi+Monobit", "4_All_Paper9", "5_All_Table3_13"];
  const t65Rows = sizes.map((sz) => {
    const valsB = abSets.map((s) => fmt(findRow(ab, (r) => r.split === "split_B_group" && Number(r.size_kb) === sz && r.feature_set === s).f1_mean, 4));
    const valA9 = fmt(findRow(ab, (r) => r.split === "split_A_paper" && Number(r.size_kb) === sz && r.feature_set === "4_All_Paper9").f1_mean, 4);
    return [`${sz} KB`, ...valsB, valA9];
  });
  out.push(tableCaption("6.5", "Kết quả thí nghiệm Ablation trên 5 tập đặc trưng (RF, tập All, F1 trung bình 30 folds)"));
  out.push(
    makeTable(
      ["Kích thước", "1: Entropy", "2: +Chi2", "3: +Monobit", "4: Paper 9 (B)", "5: Bảng 3 (13, B)", "Paper 9 (A)"],
      t65Rows,
      [1.0, 1.2, 1.2, 1.35, 1.45, 1.55, 1.25],
      { alignCols: [AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT], fontSize: 18, boldFirstCol: true }
    )
  );
  out.push(
    p(
      "Bảng 6.5 và Hình 6.5 cho thấy đóng góp tăng dần rõ rệt của từng nhóm đặc trưng ở kích thước nhỏ (64 KB, Split B): từ chỉ Entropy (0.8803) → thêm Chi_score (0.8864) → thêm Monobit (0.9056, bước nhảy +1.92%) → thêm 6 đặc trưng thống kê/NIST (0.9550, bước nhảy +4.94%). Đáng chú ý, việc giữ đầy đủ cả 13 đặc trưng Bảng 3 đạt 0.9588 (nhỉnh hơn +0.0038 so với tập 9 đặc trưng của bài báo). Tuy nhiên, ở kích thước từ 512 KB trở lên, tập rút gọn chỉ gồm 3 đặc trưng siêu nhẹ (Entropy + Chi_score + Monobit) đã đạt F1 = 0.9902 (512 KB) và 0.9945 (1024 KB) — mở ra chiến lược tối ưu tốc độ mạnh mẽ mà chỉ đánh đổi < 0.3% F1.",
      { firstLine: 560, before: 100 }
    )
  );
  out.push(...figureBlock("results/evaluation/eval_ablation_rf.png", "6.5", "Thí nghiệm Ablation: F1-score của Random Forest theo 5 tập đặc trưng và kích thước đoạn (Split B)", 540, 295));

  out.push(h2("6.5. False Positive Rate trên tệp nén tách theo định dạng ZIP / BZIP2 / GZIP"));
  out.push(
    p(
      "Một đóng góp phân tích quan trọng chưa có trong bài báo gốc là tách riêng tỷ lệ cảnh báo giả (FPR) trên lớp tệp nén theo từng thuật toán nén (Bảng 6.6, Hình 6.6). Định dạng RAR được ghi nhận N/A do không có công cụ tạo RAR mã nguồn mở hợp lệ trên máy.",
      { firstLine: 560 }
    )
  );
  const t66Rows = [];
  for (const sz of sizes) {
    for (const m of ["RF", "XGBoost", "SVC"]) {
      const getF = (am) => {
        const r = findRow(fpr, (x) => x.split === "split_B_group" && Number(x.size_kb) === sz && x.model === m && x.archive_method === am);
        return `${fmt(r.fpr_pct, 2)}% (${r.false_positives}/${r.total_compressed_evals})`;
      };
      t66Rows.push([`${sz} KB`, m, getF("zip"), getF("bzip2"), getF("gzip"), "N/A (bỏ RAR)"]);
    }
  }
  out.push(tableCaption("6.6", "False Positive Rate (%) trên tệp nén tách theo định dạng ZIP, BZIP2, GZIP (Split B, 3 repeats)"));
  out.push(
    makeTable(
      ["Kích thước", "Mô hình", "ZIP", "BZIP2", "GZIP", "RAR"],
      t66Rows,
      [0.95, 1.0, 1.95, 1.95, 1.95, 1.2],
      { alignCols: [AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.CENTER], fontSize: 17, boldFirstCol: true }
    )
  );
  out.push(
    p(
      "Kết quả ở Bảng 6.6 hé lộ một phát hiện thực tiễn nổi bật: ở 64 KB (Random Forest, Split B), BZIP2 có FPR lên tới 13.46% (407/3.024 đánh giá), cao gấp 4.5 lần so với ZIP (3.03%) và GZIP (2.99%). Xu hướng này lặp lại nhất quán trên cả XGBoost (BZIP2 13.86% vs ZIP/GZIP ~3.2–3.5%) và SVC (BZIP2 16.24%). Nguyên nhân là biến đổi Burrows–Wheeler kết hợp Move-to-Front và Huffman khối lớn của BZIP2 tạo ra luồng bit có tính ngẫu nhiên gần bản mã hơn nhiều so với DEFLATE (ZIP/GZIP) trên cửa sổ ngắn 64 KB. Khi tăng cửa sổ lấy mẫu lên 256 KB, FPR của BZIP2 lập tức giảm mạnh về 0.35% (3/864) và về 0.00% ở 1024 KB. Điều này hàm ý rằng trong triển khai EDR thực tế, nếu phát hiện một cảnh báo đáng ngờ ở cửa sổ 64 KB, hệ thống nên kiểm tra xác minh lại trên cửa sổ 256 KB trước khi chấm dứt tiến trình để triệt tiêu hầu hết cảnh báo giả trên tệp nén BZIP2.",
      { firstLine: 560, before: 100 }
    )
  );
  out.push(...figureBlock("results/evaluation/eval_fpr_by_archive_method.png", "6.6", "False Positive Rate (%) trên tệp nén tách riêng theo ZIP, BZIP2 và GZIP (RF, Split B)", 530, 290));

  out.push(h2("6.6. Tốc độ xử lý đơn luồng, phân rã độ trễ và tài nguyên CPU/RAM"));
  out.push(
    p(
      "Kịch bản Code/evaluation/benchmark_speed.py đo độc lập tốc độ xử lý đơn luồng (n_jobs = 1) trên 60 đoạn đại diện cho mỗi kích thước (tổng 300 đoạn) cùng mức tiêu thụ RAM vật lý (RSS qua Win32 API GetProcessMemoryInfo). Bảng 6.7 và Bảng 6.8 trình bày chi tiết độ trễ trung bình, độ lệch chuẩn, phân vị p95 và phân rã thời gian từng nhóm đặc trưng.",
      { firstLine: 560 }
    )
  );

  const t67Rows = speed.map((r) => [
    `${r.size_kb} KB`,
    r.model,
    `${fmt(r.extract_mean_ms, 2)} ± ${fmt(r.extract_std_ms, 2)}`,
    fmt(r.extract_p95_ms, 2),
    `${fmt(r.predict_mean_ms, 3)} (${fmt(r.predict_p95_ms, 3)})`,
    `${fmt(r.total_mean_ms, 2)} (${fmt(r.total_p95_ms, 2)})`,
    fmt(r.throughput_seg_per_s, 1),
    `${fmt(r.rss_mb, 1)} MB`,
  ]);
  out.push(tableCaption("6.7", "Benchmark tốc độ xử lý đơn luồng (ms/đoạn) và bộ nhớ RAM RSS trên Intel Core i5-12450HX"));
  out.push(
    makeTable(
      ["Kích thước", "Mô hình", "Trích feat mean ± SD", "Trích p95", "Dự đoán mean (p95)", "Tổng mean (p95)", "Đoạn/s", "RAM RSS"],
      t67Rows,
      [0.85, 0.85, 1.55, 0.85, 1.45, 1.5, 0.75, 1.2],
      { alignCols: [AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT], fontSize: 17, boldFirstCol: true }
    )
  );

  const t68Rows = ftime.map((r) => [
    `${r.size_kb} KB`,
    fmt(r.byte_stats_ms_mean, 2),
    fmt(r.fips_ms_mean, 2),
    fmt(r.nist_freq_ms_mean, 2),
    fmt(r.nist_block_ms_mean, 2),
    fmt(r.nist_overlap_ms_mean, 2),
    fmt(r.nist_cusum_ms_mean, 2),
    fmt(r.total_extract_mean_ms, 2),
  ]);
  out.push(tableCaption("6.8", "Phân rã thời gian trích xuất trung bình (ms/đoạn) theo từng nhóm đặc trưng (từ feature_timing_breakdown.csv)"));
  out.push(
    makeTable(
      ["Kích thước", "Byte stats (4)", "FIPS-140-2", "NIST Freq", "NIST Block", "NIST Overlap", "NIST Cumu_sum", "Tổng trích"],
      t68Rows,
      [0.95, 1.2, 1.15, 1.0, 1.05, 1.15, 1.35, 1.15],
      { alignCols: [AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT], fontSize: 18, boldFirstCol: true }
    )
  );

  out.push(
    p(
      "Bảng 6.7 và 6.8 chỉ ra hai phát hiện cực kỳ giá trị cho bài toán tối ưu hóa hệ thống: (1) Thời gian suy luận mô hình học máy cực nhanh — XGBoost và SVC chỉ mất ~1.0–1.8 ms/đoạn và Random Forest mất ~13 ms/đoạn, chiếm chưa đầy 5% tổng độ trễ; (2) Hơn 90% thời gian trích xuất nằm ở duy nhất một đặc trưng là NIST Cumulative Sums (Cumu_sum), khớp hoàn toàn với nhận xét định tính ở trang 11 của bài báo gốc. Trong khi đó, nhóm Byte stats (Entropy, Chi_score, Jarque–Bera, Shapiro–Wilk) chỉ tốn vỏn vẹn 3.4–6.2 ms/đoạn ngay cả ở 1024 KB. Mức tiêu thụ RAM rất gọn (288–346 MB RSS cho toàn bộ tiến trình Python + dữ liệu). Kết hợp với kết quả Ablation (Bảng 6.5), triển khai thực tế có thể chạy tầng lọc nhanh bằng 3 đặc trưng (Entropy + Chi_score + Monobit, chỉ tốn ~10–20 ms) và chỉ kích hoạt đủ 9 đặc trưng cho các ca nghi ngờ ở ngưỡng ranh giới.",
      { firstLine: 560, before: 100 }
    )
  );
  out.push(...figureBlock("results/evaluation/eval_latency_breakdown.png", "6.7", "Độ trễ xử lý đơn luồng (mean và p95, ms/đoạn) của Random Forest theo kích thước đoạn", 530, 285));
  out.push(...figureBlock("results/report_figures/fig6_8_feature_timing_breakdown.png", "6.8", "Phân rã thời gian trích xuất trung bình theo từng nhóm đặc trưng (điểm nghẽn tập trung tại Cumu_sum)", 540, 290));

  out.push(h2(annotated ? "6.7. Phân tích các mẫu phân loại sai và nhận xét cá nhân" : "6.7. Phân tích các mẫu phân loại sai và thảo luận"));
  out.push(
    p(
      "Để hiểu rõ giới hạn của phương pháp, toàn bộ các mẫu dự đoán sai trên Split B (Random Forest, 64 KB, tổng 17.280 lượt đánh giá qua 3 repeats) đã được truy vết theo từng tệp gốc (Bảng 6.9). Tổng cộng có 576 ca False Positive (nén bị nhận nhầm là mã hóa) và 225 ca False Negative (mã hóa bị bỏ sót nhận nhầm là nén) — qua đó một lần nữa kiểm chứng thực tế rằng ở 64 KB cả Precision (0.9372) lẫn Recall (0.9741) đều chưa đạt 100%.",
      { firstLine: 560 }
    )
  );
  const t69Rows = errSrc.slice(0, 10).map((r) => [
    r.source_file,
    r.file_type.toUpperCase(),
    String(r.total_evals),
    String(r.fp),
    String(r.fn),
    `${fmt(r.error_rate_pct, 2)}%`,
    fmt(r.mean_entropy_err, 5),
  ]);
  out.push(tableCaption("6.9", "Top 10 tệp gốc phát sinh nhiều mẫu phân loại sai nhất ở 64 KB (RF, Split B, 3 repeats)"));
  out.push(
    makeTable(
      ["Tệp gốc", "Loại tệp", "Tổng đánh giá", "FP (nén→mã)", "FN (mã→nén)", "Tỷ lệ lỗi", "Entropy TB mẫu sai"],
      t69Rows,
      [1.3, 1.0, 1.3, 1.3, 1.3, 1.2, 1.6],
      { alignCols: [AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT], boldFirstCol: true }
    )
  );
  out.push(
    p(
      "Nhìn vào Bảng 6.9, 6/10 tệp gây nhiều lỗi nhất thuộc nhóm VIDEO (video_06 chiếm 34.17% tỷ lệ lỗi với 82 ca FP và 0 ca FN; video_08 chiếm 30.00%; video_10 chiếm 29.17%), tiếp theo là 3 tệp IMG độ phân giải cao (img_03, img_04, img_11 ~10%) và 1 tệp PDF chứa nhiều hình ảnh (pdf_05: 8.75%). Giá trị Shannon entropy trung bình của các mẫu sai này nằm ở 7.99702–7.99723 — trùng khít dải đặc trưng của luồng mã hóa AES/Camellia 64 KB (7.99718). Ngược lại, không có bất kỳ tệp TXT hay BIN nào xuất hiện trong nhóm lỗi cao.",
      { firstLine: 560, before: 100 }
    )
  );
  if (annotated) {
    out.push(
      khoaBox("Nhận xét cá nhân về kết quả thực nghiệm Chương 6", [
        "Trong các kết quả đo được (Split A vs Split B, FPR của BZIP2 cao gấp 4.5 lần ZIP/GZIP, hay điểm nghẽn Cumu_sum chiếm >90% thời gian), phát hiện nào khiến bạn bất ngờ nhất và vì sao?",
        "Nếu triển khai mô hình này làm một thành phần trong EDR trên máy trạm thật, bạn sẽ chọn kích thước đoạn (64 KB hay 256 KB) và tập đặc trưng nào (3 hay 9 đặc trưng)?",
      ])
    );
  } else {
    out.push(
      p(
        "Tổng hợp các bằng chứng thực nghiệm ở Chương 6 cho thấy việc triển khai bộ phân loại đoạn tệp entropy cao vào hệ thống EDR đòi hỏi cách tiếp cận thích ứng hai tầng: tầng lọc nhanh sử dụng 3 đặc trưng siêu nhẹ (Entropy, Chi_score, Monobit) trên cửa sổ 64 KB để xử lý kịp tốc độ ghi đĩa cao, kết hợp tầng xác minh trên cửa sổ 256 KB đối với các sự kiện nghi ngờ nhằm kéo tỷ lệ cảnh báo giả trên tệp nén BZIP2 từ 13.46% xuống còn 0.35% trước khi kích hoạt hành động chấm dứt tiến trình.",
        { firstLine: 560 }
      )
    );
  }

  // =========================================================================
  // CHƯƠNG 7. KẾT LUẬN
  // =========================================================================
  out.push(h1("CHƯƠNG 7. KẾT LUẬN", true));

  out.push(h2("7.1. Kết luận chung"));
  out.push(
    p(
      "Đề tài DT083 đã hoàn thành việc tái lập có chọn lọc và đánh giá mở rộng công trình Q1 của Casino và cộng sự (2025) [1] về phát hiện ransomware thông qua phân loại đoạn tệp entropy cao. Trên cả hai câu hỏi nghiên cứu và hai giả thuyết đặt ra ban đầu, thực nghiệm đã đưa ra các câu trả lời định lượng rõ ràng, truy nguyên trực tiếp từ log và mã nguồn:",
      { firstLine: 560 }
    )
  );
  out.push(
    bullet(
      "Trả lời RQ1 và kiểm chứng H1: ",
      "Bộ 9 đặc trưng thống kê kết hợp với Random Forest và XGBoost phân biệt hiệu quả dữ liệu mã hóa (AES/Camellia 128–256 bit) với dữ liệu nén hợp lệ (ZIP/BZIP2/GZIP) ngay cả dưới điều kiện kiểm định chặt chống rò rỉ tệp gốc (Split B): F1 của Random Forest tăng từ 0.9550 ± 0.0201 (64 KB) lên 0.9792 (128 KB), 0.9968 (256 KB) và 0.9949 (1024 KB), vượt trội so với ngưỡng Shannon entropy (0.8898 ở 64 KB). Mức độ khó phân loại phụ thuộc rõ rệt vào cấu trúc tệp nguồn (TXT/BIN đạt ~1.000; VIDEO/IMG/MP3 khó nhất ở 64 KB)."
    )
  );
  out.push(
    bullet(
      "Trả lời RQ2 và kiểm chứng H2: ",
      "Xác nhận các phương pháp dựa ngưỡng FIPS-140-2/HEDGE suy giảm nghiêm trọng khi kích thước đoạn tăng (HEDGE γ=2 giảm từ 0.8809 xuống 0.2518 ở 1024 KB). Đồng thời, thực nghiệm định lượng chỉ ra hai phát hiện quan trọng cho triển khai thực tế: (i) Split A của bài báo gốc đánh giá quá lạc quan độ ổn định (SD thấp hơn 2.6 lần so với Split B ở 64 KB); (ii) BZIP2 là nguồn cảnh báo giả chính ở 64 KB (FPR 13.46%, giảm về 0.35% ở 256 KB); và (iii) NIST Cumu_sum là điểm nghẽn tính toán chính (>90% thời gian trích xuất), có thể khắc phục bằng kiến trúc lọc phân tầng 3 đặc trưng (Entropy + Chi_score + Monobit)."
    )
  );

  out.push(h2("7.2. Giới hạn nghiên cứu và hướng phát triển tiếp theo"));
  out.push(
    bullet(
      "Giới hạn về định dạng nén và quy mô dữ liệu: ",
      "Do hạn chế công cụ tạo RAR độc quyền, đề tài chưa bao gồm định dạng nén RAR (ghi nhận N/A); quy mô corpus tự xây dựng (12.866 đoạn từ 72 tệp gốc) gọn hơn bộ 6 GB của bài báo gốc và sử dụng nguồn thay thế hợp pháp cho IMG (Wikimedia Commons) và VIDEO (NASA Archive.org). Ngoài ra, vì ràng buộc an toàn học thuật, đề tài chưa thử nghiệm trên mẫu mã độc sống trong sandbox Windows Minifilter."
    )
  );
  out.push(
    bullet(
      "Giới hạn trước kỹ thuật né tránh mới: ",
      "Phương pháp dựa trên đoạn cố định 64–1024 KB vẫn gặp thách thức với ransomware mã hóa gián đoạn (intermittent encryption — chỉ mã hóa vài KB đầu hoặc mã hóa cách quãng) và các định dạng nén có mật khẩu hợp pháp (password-protected ZIP/7z, vốn bản chất đã được mã hóa AES)."
    )
  );
  out.push(
    bullet(
      "Hướng phát triển tiếp theo: ",
      "(1) Viết lại lõi trích xuất 9 đặc trưng (đặc biệt Cumu_sum và FIPS) bằng C/C++ hoặc Rust/Cython để đưa độ trễ 64 KB từ ~300 ms xuống dưới 5 ms; (2) Kết hợp chiến lược lấy mẫu hai pha (nhanh 3 đặc trưng ở 64 KB → xác minh 256 KB cho ca nghi ngờ) nhằm giảm FPR của BZIP2 xuống dưới 0.5%; (3) Tích hợp thêm ngữ cảnh hành vi tiến trình (tần suất ghi tệp/giây, số thư mục bị chạm, đổi phần mở rộng) vào bộ đếm PID của EDR."
    )
  );

  if (annotated) {
    out.push(h2("7.3. Khó khăn gặp phải và bài học kinh nghiệm"));
    out.push(
      khoaBox("Khó khăn thực tế và bài học rút ra của sinh viên", [
        "Trong quá trình tải dữ liệu công khai (lỗi SSL trên Gutenberg, xử lý tệp TXT bị nén BZIP2 quá nhỏ dưới 1024 KB, chọn nguồn hợp pháp thay thế COCO/YouTube-8M), bạn gặp khó khăn nào và rút ra bài học gì về kỹ thuật xử lý dữ liệu?",
        "Bài học lớn nhất của bạn về tái lập nghiên cứu khoa học (đối chiếu từng con số trong Bảng 5–7 với code gốc, phát hiện rò rỉ train–test và nhầm lẫn nhãn cột) là gì?",
      ])
    );
  } else {
    out.push(h2("7.3. Tổng kết kinh nghiệm tái lập thực nghiệm"));
    out.push(
      p(
        "Quá trình tái lập độc lập công trình Casino và cộng sự (2025) cho thấy giá trị thiết yếu của kỷ luật tái lập trong nghiên cứu an toàn thông tin: chỉ khi kiểm tra trực tiếp mã nguồn công khai và chạy đối chứng chống rò rỉ theo tệp gốc (Split B), những điểm ẩn như sự đánh giá thấp độ lệch chuẩn ở Split A, nhầm lẫn nhãn cột giữa F1 và Accuracy ở Bảng 7, hay đặc thù cảnh báo giả cao của BZIP2 ở 64 KB mới được bộc lộ định lượng rõ ràng. Quy trình khóa phiên bản, quản lý cấu hình tập trung, kiểm thử tự động và truy nguyên toàn bộ số liệu từ tệp log gốc là nền tảng quan trọng để các thực nghiệm tiếp theo có thể mở rộng tin cậy.",
        { firstLine: 560 }
      )
    );
  }

  // =========================================================================
  // TÀI LIỆU THAM KHẢO (IEEE)
  // =========================================================================
  out.push(h1("TÀI LIỆU THAM KHẢO", true));
  const refs = [
    "[1] F. Casino, D. Hurley-Smith, J. Hernandez-Castro, and C. Patsakis, \"Not on my watch: ransomware detection through classification of high-entropy file segments,\" Journal of Cybersecurity, vol. 11, no. 1, Art. no. tyaf009, 2025, doi: 10.1093/cybsec/tyaf009.",
    "[2] C. E. Shannon, \"A mathematical theory of communication,\" Bell System Technical Journal, vol. 27, no. 3, pp. 379–423, Jul. 1948.",
    "[3] E. Kolodenker, W. Koch, G. Stringhini, and M. Egele, \"PayBreak: Defense against cryptographic ransomware,\" in Proc. 2017 ACM Asia Conf. Computer and Communications Security (ASIA CCS), Abu Dhabi, UAE, 2017, pp. 599–611.",
    "[4] F. Roth, J. Lambert, and E. Yom-Tov, \"Raccine: A simple ransomware vaccine,\" GitHub repository, 2021. [Online]. Available: https://github.com/Neo23x0/Raccine",
    "[5] Y. Lin, \"Classification of encrypted and compressed traffic,\" M.S. thesis, 2015 (cited in Casino et al., 2025, Table 9 [33]).",
    "[6] D. Hahn, N. Apthorpe, and N. Feamster, \"Detecting compressed cleartext traffic from consumer Internet of Things devices,\" arXiv preprint arXiv:1805.02722, 2018.",
    "[7] F. Casino, K.-K. R. Choo, and C. Patsakis, \"HEDGE: Efficient traffic classification of encrypted and compressed packets,\" IEEE Trans. Information Forensics and Security, vol. 14, no. 11, pp. 2916–2926, Nov. 2019.",
    "[8] A. V. Kozachok and A. A. Spirin, \"Model of a mechanism for detecting encrypted and compressed files,\" Programming and Computer Software, vol. 45, pp. 423–432, 2019.",
    "[9] F. De Gaspari, D. Hitaj, G. Pagnotta, L. De Carli, and L. V. Mancini, \"The naked sun: Malicious cooperation between benign-looking processes,\" in Applied Cryptography and Network Security (ACNS), 2020 (EnCoD, cited in [1]).",
    "[10] F. De Gaspari, D. Hitaj, G. Pagnotta, L. De Carli, and L. V. Mancini, \"Reliable detection of compressed and encrypted data,\" Neural Computing and Applications, vol. 34, pp. 20379–20393, 2022.",
    "[11] National Institute of Standards and Technology (NIST), \"Security Requirements for Cryptographic Modules,\" Federal Information Processing Standards Publication 140-2 (FIPS PUB 140-2), May 2001.",
    "[12] A. Rukhin et al., \"A Statistical Test Suite for Random and Pseudorandom Number Generators for Cryptographic Applications,\" NIST Special Publication 800-22 Rev. 1a, Apr. 2010.",
    "[13] F. Pedregosa et al., \"Scikit-learn: Machine learning in Python,\" Journal of Machine Learning Research, vol. 12, pp. 2825–2830, 2011.",
    "[14] T. Chen and C. Guestrin, \"XGBoost: A scalable tree boosting system,\" in Proc. 22nd ACM SIGKDD Int. Conf. Knowledge Discovery and Data Mining, San Francisco, CA, USA, 2016, pp. 785–794.",
    "[15] F. Casino, \"Ransomware_analysis: Official source code and feature datasets,\" GitHub & Zenodo Record 5148542, 2021–2025. [Online]. Available: https://github.com/francasino/Ransomware_analysis",
  ];
  for (const r of refs) {
    out.push(p(r, { indent: { left: 420, hanging: 420 }, after: 80, line: 310 }));
  }

  // =========================================================================
  // PHỤ LỤC
  // =========================================================================
  out.push(h1("PHỤ LỤC", true));

  out.push(h2("Phụ lục A. Hướng dẫn tái lập từ đầu trên máy mới và cấu hình chính"));
  out.push(
    p(
      "Toàn bộ mã nguồn sạch nằm trong thư mục Code/ và hướng dẫn chi tiết nằm tại README.md. Trên một máy tính mới cài Python 3.11+ (còn trống tối thiểu 5 GB ổ đĩa), thực hiện tuần tự các lệnh sau:",
      { firstLine: 560 }
    )
  );
  out.push(
    codeBlock([
      "# 1. Tạo môi trường ảo và cài đặt đúng phiên bản đã khóa",
      "python -m venv .venv",
      ".\\.venv\\Scripts\\Activate.ps1",
      "pip install -r Code/requirements.txt",
      "",
      "# 2. Chuẩn bị 72 tệp gốc, sinh 648 biến thể, cắt 12.866 đoạn, xuất manifest & EDA",
      "python Code/data_pipeline/download_raw.py",
      "python Code/data_pipeline/build_dataset.py",
      "python Code/data_pipeline/eda.py",
      "",
      "# 3. Chạy 12 ca kiểm thử tự động và trích xuất 13 đặc trưng",
      "pytest -v Code/tests",
      "python Code/features/extract_all.py",
      "",
      "# 4. Chạy ma trận thí nghiệm (Baseline, Split A vs B, Ablation) & kiểm chứng CSV tác giả",
      "python Code/experiments/run_experiments.py",
      "python Code/experiments/verify_paper_csv.py",
      "",
      "# 5. Benchmark tốc độ đơn luồng, lưu model RF 64 KB & tổng hợp đánh giá",
      "python Code/evaluation/benchmark_speed.py",
      "python Code/evaluation/evaluate_all.py",
      "",
      "# 6. Chạy demo phân loại một tệp bất kỳ",
      "python Code/demo/classify_file.py Code/sandbox/variants/txt/txt_01__aes256.enc --max-segments 3",
    ])
  );

  out.push(h2("Phụ lục B. Tóm tắt danh mục 72 tệp gốc độc lập và giấy phép"));
  out.push(
    p(
      "Danh mục đầy đủ từng tệp (kèm URL tải, ngày tải và mã băm SHA-256) được lưu tại Code/sandbox/raw_sources.csv và liên kết tới 12.866 đoạn trong Code/data/manifest.csv. Bảng PL.1 tóm tắt phạm vi kích thước và mã định danh theo từng loại tệp.",
      { firstLine: 560 }
    )
  );
  const pl1Rows = ["bin", "img", "mp3", "pdf", "txt", "video"].map((ft) => {
    const items = data.raw_sources.filter((x) => x.file_type === ft);
    const sizesMb = items.map((x) => Number(x.size_bytes) / 1e6);
    const minMb = Math.min(...sizesMb).toFixed(2);
    const maxMb = Math.max(...sizesMb).toFixed(2);
    const totMb = sizesMb.reduce((a, b) => a + b, 0).toFixed(2);
    return [
      ft.toUpperCase(),
      `${ft}_01 .. ${ft}_12`,
      `${minMb} – ${maxMb} MB`,
      `${totMb} MB`,
      items[0].source_name,
      items[0].license,
    ];
  });
  out.push(tableCaption("PL.1", "Tóm tắt danh mục 72 tệp gốc độc lập theo loại tệp, kích thước và giấy phép (từ raw_sources.csv)"));
  out.push(
    makeTable(
      ["Loại", "Mã định danh", "Kích thước tệp", "Tổng dung lượng", "Nguồn công khai", "Giấy phép chính"],
      pl1Rows,
      [0.7, 1.35, 1.35, 1.15, 2.25, 2.2],
      { alignCols: [AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.LEFT, AlignmentType.LEFT], fontSize: 18, boldFirstCol: true }
    )
  );

  out.push(h2("Phụ lục C. Bảng ánh xạ Hình/Bảng của báo cáo với script và tệp log nguồn"));
  out.push(tableCaption("PL.2", "Ánh xạ truy nguyên toàn bộ Hình ảnh và Bảng biểu của báo cáo với mã nguồn và tệp log"));
  out.push(
    makeTable(
      ["Hình / Bảng trong báo cáo", "Kịch bản tạo ra (Code/)", "Tệp dữ liệu / Log nguồn (results/ hoặc Code/data/)"],
      [
        ["Bảng 3.1, PL.1", "Code/data_pipeline/download_raw.py", "Code/sandbox/raw_sources.csv"],
        ["Bảng 3.2, 3.3, 3.4", "Code/data_pipeline/build_dataset.py", "Code/data/manifest.csv, dedup_stats.json, compression_stats.csv"],
        ["Bảng 3.5, Hình 3.1–3.3", "Code/data_pipeline/eda.py", "results/eda/eda_entropy_summary.csv, eda_*.png"],
        ["Hình 4.1, Hình 5.1", "BaoCao/generator/prepare_assets.py", "results/report_figures/fig4_1_*.png, fig5_1_*.png"],
        ["Bảng 5.1", "Code/utils/env_snapshot.py", "Code/env_info.json, Code/requirements.txt"],
        ["Bảng 5.2", "pytest -v Code/tests", "Code/tests/test_*.py (12/12 PASSED)"],
        ["Bảng 6.1", "Code/experiments/run_experiments.py & verify_paper_csv.py", "results/evaluation/paper_mapping.csv, paper_csv_replication.csv"],
        ["Bảng 6.2–6.5, Hình 6.1–6.5", "Code/experiments/run_experiments.py & Code/evaluation/evaluate_all.py", "results/evaluation/metrics_with_ci95.csv, baseline_summary.csv, ablation_summary.csv"],
        ["Bảng 6.6, Hình 6.6", "Code/evaluation/evaluate_all.py", "results/evaluation/fpr_by_archive_method.csv, eval_fpr_by_archive_method.png"],
        ["Bảng 6.7–6.8, Hình 6.7–6.8", "Code/evaluation/benchmark_speed.py & prepare_assets.py", "results/evaluation/speed_resource_benchmark.csv, feature_timing_breakdown.csv"],
        ["Bảng 6.9", "Code/evaluation/evaluate_all.py", "results/evaluation/error_analysis_by_source_64kb.csv"],
      ],
      [2.1, 3.2, 3.7],
      { boldFirstCol: true, fontSize: 18 }
    )
  );

  return out;
}

module.exports = { buildChapters6to7AndAppendix };
