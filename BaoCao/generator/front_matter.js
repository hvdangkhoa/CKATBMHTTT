"use strict";

const {
  AlignmentType,
  BorderStyle,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
} = require("docx");

const {
  COLOR_PRIMARY,
  CONTENT_WIDTH,
  FONT,
  LINE_SPACING_15,
  h1,
  khoaBox,
  makeTable,
  p,
  pageBreak,
  run,
  tableCaption,
} = require("./helpers");

function coverPageContent(isInnerCover = false, annotated = true) {
  const noBorder = {
    top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
    bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
    left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
    right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  };

  const placeholder = annotated ? "[điền]" : "........................................";
  const infoRows = [
    ["Giảng viên hướng dẫn:", "ThS. Phạm Trọng Huynh"],
    ["Sinh viên thực hiện:", "Huỳnh Vũ Đăng Khoa"],
    ["Mã số sinh viên:", "1150070020"],
    ["Lớp:", placeholder],
    ["Khóa:", placeholder],
  ];

  const colW = [3400, 5671];
  const infoTable = new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: colW,
    rows: infoRows.map(
      ([k, v]) =>
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: colW[0], type: WidthType.DXA },
              borders: noBorder,
              margins: { top: 60, bottom: 60, left: 600, right: 80 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { before: 0, after: 0, line: 300, lineRule: "auto" },
                  children: [run(k, { bold: true, size: 26 })],
                }),
              ],
            }),
            new TableCell({
              width: { size: colW[1], type: WidthType.DXA },
              borders: noBorder,
              margins: { top: 60, bottom: 60, left: 80, right: 200 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { before: 0, after: 0, line: 300, lineRule: "auto" },
                  children: [run(v, { bold: k.includes("Sinh viên") || k.includes("Giảng viên"), size: 26 })],
                }),
              ],
            }),
          ],
        })
    ),
  });

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 40, line: 280, lineRule: "auto" },
      children: [run("TRƯỜNG ĐẠI HỌC TÀI NGUYÊN VÀ MÔI TRƯỜNG TP.HCM", { bold: true, size: 28, color: COLOR_PRIMARY })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 400, line: 280, lineRule: "auto" },
      children: [run("KHOA CÔNG NGHỆ THÔNG TIN", { bold: true, size: 28, color: COLOR_PRIMARY })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 700, after: 140, line: 280, lineRule: "auto" },
      children: [run("BÁO CÁO MÔN HỌC", { bold: true, size: 36, color: COLOR_PRIMARY })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 360, line: 280, lineRule: "auto" },
      children: [run("AN TOÀN VÀ BẢO MẬT HỆ THỐNG THÔNG TIN", { bold: true, size: 28 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240, after: 140, line: 340, lineRule: "auto" },
      children: [
        run("ĐỀ TÀI DT083: PHÁT HIỆN RANSOMWARE BẰNG ENTROPY THEO ĐOẠN TỆP", {
          bold: true,
          size: 32,
          color: COLOR_PRIMARY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 560, line: 300, lineRule: "auto" },
      children: [
        run(
          "Tái lập có chọn lọc và đánh giá chống rò rỉ dữ liệu theo tệp gốc từ công trình Casino et al. (2025)",
          { italics: true, size: 26 }
        ),
      ],
    }),
    infoTable,
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 420, after: 200, line: 300, lineRule: "auto" },
      children: [
        run("Link GitHub: ", { bold: true, size: 26 }),
        run(annotated ? "[điền]" : "........................................................", { italics: annotated, size: 26 }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: isInnerCover ? 900 : 1000, after: 0, line: 280, lineRule: "auto" },
      children: [run("TP. Hồ Chí Minh, tháng 12 năm 2026", { bold: true, size: 26 })],
    }),
  ];
}

function buildCoverSectionChildren(annotated = true) {
  return [...coverPageContent(false, annotated), pageBreak(), ...coverPageContent(true, annotated)];
}

function buildFrontMatterChildren(annotated = true) {
  const figuresList = [
    ["Hình 3.1", "Số lượng đoạn dữ liệu theo kích thước và 9 phương pháp nén/mã hóa", "Chương 3"],
    ["Hình 3.2", "Phân bố Shannon entropy ở kích thước 64 KB theo 6 loại tệp và 2 lớp", "Chương 3"],
    ["Hình 3.3", "Tỷ lệ kích thước sau nén trung bình (ZIP, BZIP2, GZIP) theo loại tệp", "Chương 3"],
    ["Hình 4.1", "Kiến trúc phát hiện ransomware theo đoạn tệp entropy cao và ranh giới tin cậy", "Chương 4"],
    ["Hình 5.1", "Đường ống thực nghiệm và thiết kế đối chứng hai cách chia Split A vs Split B", "Chương 5"],
    ["Hình 6.1", "So sánh F1-score giữa các mô hình ML (kèm 95% CI) và Baseline theo kích thước đoạn", "Chương 6"],
    ["Hình 6.2", "Bản đồ nhiệt F1-score theo loại tệp và kích thước đoạn (Random Forest, Split B)", "Chương 6"],
    ["Hình 6.3", "Ma trận nhầm lẫn tổng hợp ở 64 KB (Split B) của RF, XGBoost và SVC", "Chương 6"],
    ["Hình 6.4", "So sánh Split A (như bài báo) và Split B (GroupKFold theo tệp gốc) — RF 64 KB", "Chương 6"],
    ["Hình 6.5", "Thí nghiệm Ablation: F1-score của RF theo 5 tập đặc trưng và kích thước đoạn", "Chương 6"],
    ["Hình 6.6", "False Positive Rate trên tệp nén tách theo ZIP, BZIP2, GZIP (RF, Split B)", "Chương 6"],
    ["Hình 6.7", "Độ trễ xử lý đơn luồng (mean và p95, ms/đoạn) theo kích thước đoạn", "Chương 6"],
    ["Hình 6.8", "Phân rã thời gian trích xuất trung bình theo từng nhóm đặc trưng", "Chương 6"],
  ];

  const tablesList = [
    ["Bảng 1.1", "Đối chiếu các nghiên cứu tiêu biểu về phân loại luồng dữ liệu entropy cao", "Chương 1"],
    ["Bảng 2.1", "Tổng hợp 6 hạn chế và kết quả xác minh 4 điểm kiểm chứng của bài báo gốc", "Chương 2"],
    ["Bảng 2.2", "So sánh đóng góp của bài báo gốc và phần mở rộng thực nghiệm của đề tài DT083", "Chương 2"],
    ["Bảng 3.1", "Nguồn dữ liệu theo Bảng 2 bài báo, giấy phép và các điểm thay thế thực tế", "Chương 3"],
    ["Bảng 3.2", "Cấu trúc các cột bắt buộc trong tệp manifest.csv", "Chương 3"],
    ["Bảng 3.3", "Thống kê cắt đoạn, loại trùng SHA-256 và phân bổ nhóm tệp gốc theo kích thước", "Chương 3"],
    ["Bảng 3.4", "Tỷ lệ kích thước sau nén trung bình theo loại tệp và thuật toán (ZIP, BZIP2, GZIP)", "Chương 3"],
    ["Bảng 3.5", "Thống kê Shannon entropy ở 64 KB và 1024 KB theo loại tệp và lớp", "Chương 3"],
    ["Bảng 4.1", "Danh mục 13 đặc trưng ban đầu (Bảng 3 bài báo) và tập 9 đặc trưng được chọn", "Chương 4"],
    ["Bảng 4.2", "Cấu hình siêu tham số các mô hình học máy và phương pháp Baseline", "Chương 4"],
    ["Bảng 4.3", "Phân tích Threat Model, tài sản cần bảo vệ, năng lực kẻ tấn công và giả định", "Chương 4"],
    ["Bảng 5.1", "Cấu hình phần cứng và phiên bản thư viện đã khóa (requirements.txt)", "Chương 5"],
    ["Bảng 5.2", "Danh mục 12 ca kiểm thử tự động (Unit, Integration và Negative Tests)", "Chương 5"],
    ["Bảng 6.1", "Bảng ánh xạ đối chiếu kết quả giữa bài báo gốc và thực nghiệm của đề tài DT083", "Chương 6"],
    ["Bảng 6.2", "So sánh F1-score giữa Baseline và mô hình học máy trên tập All (Split B, 95% CI)", "Chương 6"],
    ["Bảng 6.3", "Hiệu năng phân loại chi tiết theo loại tệp cho kích thước 64–256 KB (RF, Split B)", "Chương 6"],
    ["Bảng 6.4", "Hiệu năng phân loại chi tiết theo loại tệp cho kích thước 512–1024 KB (RF, Split B)", "Chương 6"],
    ["Bảng 6.5", "Kết quả thí nghiệm Ablation trên 5 tập đặc trưng (RF, tập All, Split A vs Split B)", "Chương 6"],
    ["Bảng 6.6", "False Positive Rate (%) trên tệp nén tách theo ZIP, BZIP2, GZIP (RF, XGBoost, SVC)", "Chương 6"],
    ["Bảng 6.7", "Benchmark tốc độ xử lý đơn luồng (mean, SD, p95) và mức tiêu thụ RAM (RSS)", "Chương 6"],
    ["Bảng 6.8", "Phân rã thời gian trích xuất trung bình (ms/đoạn) theo từng nhóm đặc trưng", "Chương 6"],
    ["Bảng 6.9", "Phân tích lỗi: Top 10 tệp gốc phát sinh nhiều mẫu sai nhất ở 64 KB (RF, Split B)", "Chương 6"],
    ["Bảng PL.1", "Tóm tắt danh mục 72 tệp gốc độc lập theo loại tệp, nguồn và giấy phép", "Phụ lục B"],
    ["Bảng PL.2", "Bảng ánh xạ toàn bộ Hình/Bảng của báo cáo với script và tệp log nguồn", "Phụ lục C"],
  ];

  const abbrevList = [
    ["AES", "Advanced Encryption Standard", "Chuẩn mã hóa đối xứng khối AES (khóa 128/192/256 bit)"],
    ["BWT", "Burrows-Wheeler Transform", "Biến đổi Burrows-Wheeler (lõi thuật toán nén BZIP2)"],
    ["CBC", "Cipher Block Chaining", "Chế độ móc xích khối mã hóa"],
    ["CI", "Confidence Interval", "Khoảng tin cậy thống kê (mức 95%)"],
    ["CV", "Cross-Validation", "Kiểm định chéo"],
    ["EDA", "Exploratory Data Analysis", "Phân tích khám phá dữ liệu"],
    ["EDR", "Endpoint Detection and Response", "Hệ thống phát hiện và phản ứng trên điểm cuối"],
    ["FIPS", "Federal Information Processing Standards", "Chuẩn xử lý thông tin liên bang Hoa Kỳ (FIPS-140-2)"],
    ["FN / FP", "False Negative / False Positive", "Âm tính giả (bỏ sót mã hóa) / Dương tính giả (cảnh báo nhầm nén)"],
    ["FPR", "False Positive Rate", "Tỷ lệ dương tính giả trên lớp nén (FP / (FP + TN))"],
    ["HEDGE", "High-Entropy Detection ...", "Phương pháp phát hiện mã hóa dựa ngưỡng Chi-square + FIPS-140-2"],
    ["NIST", "National Institute of Standards and Technology", "Viện Tiêu chuẩn và Công nghệ Quốc gia Hoa Kỳ (SP 800-22)"],
    ["OOF", "Out-of-Fold", "Dự đoán ngoài tập huấn luyện trong kiểm định chéo"],
    ["PoC", "Proof of Concept", "Nguyên mẫu kiểm chứng khái niệm"],
    ["PT", "Policy Table", "Bảng chính sách danh sách trắng tiến trình/thư mục"],
    ["RBF", "Radial Basis Function", "Hàm nhân cơ sở xuyên tâm (dùng trong SVC)"],
    ["RF", "Random Forest", "Mô hình rừng ngẫu nhiên"],
    ["RSS", "Resident Set Size", "Dung lượng bộ nhớ RAM vật lý tiến trình đang chiếm giữ"],
    ["SHA-256", "Secure Hash Algorithm 256-bit", "Hàm băm mật mã 256 bit dùng kiểm tra toàn vẹn và loại trùng"],
    ["SVC", "Support Vector Classifier", "Bộ phân loại máy vector hỗ trợ"],
    ["XGBoost", "Extreme Gradient Boosting", "Mô hình cây tăng cường độ dốc cực đại"],
  ];

  return [
    // Lời cam đoan & Tuyên bố sử dụng AI
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 180, line: 280, lineRule: "auto" },
      children: [run("LỜI CAM ĐOAN VÀ TUYÊN BỐ SỬ DỤNG CÔNG CỤ AI", { bold: true, size: 32, color: COLOR_PRIMARY })],
    }),
    p(
      "Tôi xin cam đoan toàn bộ quy trình thực nghiệm, mã nguồn trong thư mục Code/, dữ liệu thực nghiệm trong Code/sandbox/, kết quả đo đạc trong results/ và nội dung báo cáo này được thực hiện nghiêm túc, trung thực, tuân thủ đầy đủ quy định an toàn và đạo đức học thuật của học phần An toàn và Bảo mật Hệ thống thông tin. Dự án tuyệt đối không tải hay thực thi mã độc thật; mọi phép mã hóa chỉ được thực hiện trên bản sao dữ liệu công khai trong môi trường cô lập. Mọi số liệu báo cáo đều truy nguyên trực tiếp về kịch bản thực nghiệm, tệp cấu hình và tệp log gốc, không chỉnh sửa hay bịa đặt.",
      { firstLine: 560 }
    ),
    p(
      "Tuyên bố minh bạch về hỗ trợ của công cụ Trí tuệ nhân tạo (AI): Theo quy định của học phần, trong quá trình thực hiện đề tài DT083, sinh viên có sử dụng trợ lý AI để hỗ trợ các hạng mục sau: (1) rà soát cấu trúc bài báo gốc tiếng Anh và đối chiếu chéo các bảng số liệu với mã nguồn công khai của tác giả; (2) hỗ trợ viết mã nguồn Python tự động hóa quy trình tải dữ liệu công khai, trích xuất đặc trưng, kiểm thử tự động và chạy ma trận thí nghiệm tái lập; (3) hỗ trợ trình bày cấu trúc báo cáo và sinh biểu đồ kỹ thuật từ kết quả đo thực tế. Sinh viên trực tiếp kiểm duyệt toàn bộ kế hoạch, giám sát việc chạy thực nghiệm, xác minh số liệu đầu ra từ log/CSV và chịu trách nhiệm hoàn toàn về nội dung khoa học của báo cáo này.",
      { firstLine: 560 }
    ),
    ...(annotated
      ? [
          khoaBox("Xác nhận cá nhân và mô tả cụ thể mức độ sử dụng AI", [
            "Bạn đã tự kiểm tra, chạy lại hoặc chỉnh sửa những phần code/kết quả nào sau khi có AI hỗ trợ?",
            "Bạn rút ra lưu ý gì khi dùng AI để kiểm chứng số liệu khoa học (ví dụ việc đối chiếu trực tiếp với file CSV/PDF gốc)?",
          ]),
        ]
      : [
          p(
            "Sinh viên đã trực tiếp đối chiếu lại toàn bộ số liệu báo cáo với các tệp CSV/JSON thực nghiệm, chạy kiểm chứng độc lập bộ kiểm thử tự động (12/12 PASSED) và xác minh kết quả chạy trên công cụ demo trước khi hoàn thiện bản báo cáo này.",
            { firstLine: 560 }
          ),
        ]),
    pageBreak(),

    // Mục lục tự động (Word TOC field)
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 180, line: 280, lineRule: "auto" },
      children: [run("MỤC LỤC", { bold: true, size: 32, color: COLOR_PRIMARY })],
    }),
    new TableOfContents("Mục lục", {
      hyperlink: true,
      headingStyleRange: "1-3",
    }),
    ...(annotated
      ? [
          p(
            "(Lưu ý: Mục lục được tạo bằng trường TOC tự động của Microsoft Word dựa trên Heading 1–3; sau khi bạn điền các mục [Khoa tự viết], hãy nhấn chuột phải vào Mục lục → Update Field → Update entire table để cập nhật lại số trang.)",
            { italics: true, size: 22, alignment: AlignmentType.CENTER, before: 120 }
          ),
        ]
      : []),
    pageBreak(),

    // Danh mục Hình ảnh
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 180, line: 280, lineRule: "auto" },
      children: [run("DANH MỤC HÌNH ẢNH", { bold: true, size: 32, color: COLOR_PRIMARY })],
    }),
    makeTable(["Ký hiệu", "Tên hình ảnh", "Vị trí"], figuresList, [1.4, 6.2, 1.4], {
      alignCols: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.CENTER],
      boldFirstCol: true,
    }),
    pageBreak(),

    // Danh mục Bảng biểu
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 180, line: 280, lineRule: "auto" },
      children: [run("DANH MỤC BẢNG BIỂU", { bold: true, size: 32, color: COLOR_PRIMARY })],
    }),
    makeTable(["Ký hiệu", "Tên bảng biểu", "Vị trí"], tablesList, [1.4, 6.2, 1.4], {
      alignCols: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.CENTER],
      boldFirstCol: true,
    }),
    pageBreak(),

    // Danh mục Từ viết tắt
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 180, line: 280, lineRule: "auto" },
      children: [run("DANH MỤC TỪ VIẾT TẮT", { bold: true, size: 32, color: COLOR_PRIMARY })],
    }),
    makeTable(["Từ viết tắt", "Thuật ngữ tiếng Anh", "Giải nghĩa tiếng Việt"], abbrevList, [1.6, 3.6, 3.8], {
      alignCols: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT],
      boldFirstCol: true,
    }),
  ];
}

module.exports = {
  buildCoverSectionChildren,
  buildFrontMatterChildren,
};
