"use strict";

const { AlignmentType } = require("docx");
const {
  bullet,
  figureBlock,
  fmt,
  h1,
  h2,
  h3,
  makeTable,
  p,
  tableCaption,
} = require("./helpers");

function buildChapters1to3(data) {
  const out = [];

  // =========================================================================
  // CHƯƠNG 1. KHẢO SÁT VÀ TỔNG QUAN
  // =========================================================================
  out.push(h1("CHƯƠNG 1. KHẢO SÁT VÀ TỔNG QUAN", false));

  out.push(h2("1.1. Bối cảnh, động cơ và câu hỏi nghiên cứu"));
  out.push(
    p(
      "Mã độc tống tiền (ransomware) hiện là một trong những mối đe dọa an ninh mạng gây thiệt hại trực tiếp lớn nhất đối với doanh nghiệp, hạ tầng trọng yếu và tổ chức công. Theo tổng hợp trích dẫn trong công trình gốc của Casino và cộng sự (2025) [1], chi phí khắc phục trung bình cho mỗi sự cố ransomware trong năm 2023 đã vượt mốc 2 triệu USD theo khảo sát trên hơn 3.000 doanh nghiệp tại 14 quốc gia, và thiệt hại toàn cầu được dự báo có thể chạm ngưỡng 265 tỷ USD vào năm 2031. Điểm nguy hiểm của ransomware hiện đại không chỉ nằm ở hành vi mã hóa dữ liệu bằng các thuật toán mật mã mạnh với khóa ngẫu nhiên, mà còn ở mô hình tống tiền kép (double extortion — vừa mã hóa vừa đe dọa phát tán dữ liệu nhạy cảm, như các họ Maze, Conti) và hệ sinh thái Mã độc như một dịch vụ (Malware-as-a-Service — MaaS).",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Xét theo chuỗi tiêu diệt mạng (Cyber Kill Chain), khi kẻ tấn công đã vượt qua lớp phòng thủ biên, xâm nhập thành công vào điểm cuối (endpoint) và thiết lập kênh điều khiển C2 (Command and Control — giai đoạn 6), cơ hội phòng thủ cuối cùng để ngăn chặn thảm họa là phát hiện và cô lập tiến trình mã hóa ngay trong những giây đầu tiên trước khi số lượng tệp bị phá hủy đạt tới ngưỡng làm tê liệt hoạt động (denial of capability). Nhiều cơ chế phòng thủ truyền thống như bắt hàm gọi thư viện mật mã (API hooking), cài tệp mồi (honey files) hay chặn lệnh xóa bản sao dự phòng (Volume Shadow Copy — vssadmin) đã liên tục bị các họ ransomware thế hệ mới né tránh bằng cách tự đóng gói thư viện mã hóa tĩnh, làm rối mã hoặc tiêm mã vào tiến trình hợp pháp.",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Vì vậy, hướng tiếp cận giám sát trực tiếp các sự kiện ghi tệp (file write events) ở mức hệ thống tệp và phân loại xem luồng dữ liệu đang được ghi ra đĩa có phải là dữ liệu mã hóa hay không tỏ ra đặc biệt hứa hẹn: dù kẻ tấn công ẩn giấu cơ chế gọi hàm ra sao, bản chất đầu ra của ransomware vẫn bắt buộc phải ghi các khối bản mã (ciphertext) có độ ngẫu nhiên thống kê rất cao. Tuy nhiên, thách thức cốt lõi nằm ở chỗ không phải mọi tệp có entropy cao đều là ransomware — các định dạng nén hợp lệ như ZIP, GZIP, BZIP2, RAR, cùng các tệp đa phương tiện đã nén sẵn như JPEG, MP3, MP4, PDF cũng sở hữu giá trị Shannon entropy tiệm cận ngưỡng lý thuyết 8 bit/byte. Nếu bộ phát hiện chỉ dựa vào một ngưỡng entropy đơn lẻ, hệ thống sẽ phát sinh lượng cảnh báo giả (False Positive — FP) khổng lồ, làm gián đoạn công việc bình thường của người dùng.",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Xuất phát từ bài toán thực tiễn trên và bài báo nền của Casino và cộng sự (2025) [1], đề tài DT083 tập trung giải quyết hai câu hỏi nghiên cứu (Research Questions) cốt lõi:",
      { firstLine: 560 }
    )
  );
  out.push(
    bullet(
      "RQ1 (Khả năng phân biệt nén và mã hóa): ",
      "Các phép kiểm định tính ngẫu nhiên thống kê (Shannon entropy, Chi-square, Jarque–Bera, Shapiro–Wilk, NIST SP 800-22 và FIPS-140-2) kết hợp với các mô hình học máy có phân biệt chính xác được các đoạn tệp bị mã hóa (AES, Camellia) với các đoạn tệp nén hợp lệ (ZIP, BZIP2, GZIP) trên các kích thước đoạn từ 64 KB đến 1024 KB hay không, đặc biệt khi đánh giá nghiêm ngặt trên các tệp gốc hoàn toàn chưa từng thấy (chống rò rỉ train–test)?"
    )
  );
  out.push(
    bullet(
      "RQ2 (Đánh đổi tốc độ và độ chính xác trong triển khai thực tế): ",
      "Có thể rút gọn tập đặc trưng theo từng kích thước đoạn (từ 13 xuống 9, 3, 2 hoặc 1 đặc trưng) để giảm độ trễ tính toán xuống mức phù hợp với giám sát thời gian thực trên CPU phổ thông, đồng thời kiểm soát tỷ lệ cảnh báo giả (FPR) trên từng định dạng nén hay không?"
    )
  );

  out.push(h2("1.2. Entropy, mã hóa và nén dữ liệu"));
  out.push(
    p(
      "Trong lý thuyết thông tin của Shannon (1948) [2], entropy đo lường mức độ bất định trung bình của một nguồn dữ liệu rời rạc. Đối với một đoạn tệp gồm N byte, ký hiệu tần suất xuất hiện tương đối của giá trị byte i ∈ {0, 1, ..., 255} là p_i, giá trị Shannon entropy (đơn vị bit/byte) được định nghĩa bởi công thức H = -∑ p_i · log2(p_i). Giá trị H nằm trong đoạn [0, 8]: một tệp toàn byte giống nhau có H = 0, văn bản ASCII thuần túy thường có H ≈ 4.5–5.2, trong khi một luồng ngẫu nhiên đều lý tưởng có H tiệm cận 8.0.",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Các thuật toán mã hóa khối đối xứng hiện đại như AES (Advanced Encryption Standard) và Camellia (đều hỗ trợ độ dài khóa 128, 192, 256 bit, kích thước khối 128 bit) khi vận hành ở các chế độ an toàn như CBC (Cipher Block Chaining) với vector khởi tạo (IV) ngẫu nhiên được thiết kế để thỏa mãn tính chất bất khả phân biệt với nhiễu ngẫu nhiên (IND-CPA). Kết quả là bản mã sinh ra có phân bố byte rất gần phân bố đều trên 256 giá trị và các bit độc lập nhau, không phụ thuộc vào định dạng của tệp gốc (dù tệp gốc là văn bản TXT, mã thực thi DLL hay video MP4).",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Ngược lại, các thuật toán nén không mất dữ liệu (lossless compression) nhằm loại bỏ tính dư thừa thống kê để rút gọn dung lượng, nên đầu ra của chúng cũng có entropy rất cao (thường > 7.95 bit/byte trên đoạn 64 KB). Tuy nhiên, cơ chế nội tại của từng chuẩn nén vẫn để lại các dấu vết cấu trúc nhất định:",
      { firstLine: 560 }
    )
  );
  out.push(
    bullet(
      "ZIP và GZIP (chuẩn DEFLATE): ",
      "Kết hợp mã hóa từ điển LZ77 và mã hóa Huffman. Luồng bit đầu ra chứa các khối tiêu đề bảng cây Huffman, con trỏ độ dài/khoảng cách và phần đầu/đuôi đóng gói (header, CRC32). Trên tệp văn bản hoặc nhị phân có nhiều mẫu lặp, phân bố byte vẫn còn độ lệch rõ rệt so với phân bố đều."
    )
  );
  out.push(
    bullet(
      "BZIP2 (biến đổi Burrows–Wheeler): ",
      "Sử dụng chuỗi biến đổi BWT (Burrows–Wheeler Transform), mã hóa Move-to-Front (MTF), Run-Length Encoding (RLE) và mã hóa Huffman theo khối lớn (mặc định 900 KB ở mức nén 9). Nhờ BWT tái sắp xếp và mã hóa entropy rất chặt, luồng đầu ra BZIP2 có độ phẳng thống kê cao hơn DEFLATE trên các cửa sổ ngắn 64 KB, làm tăng nguy cơ bị nhận nhầm là dữ liệu mã hóa."
    )
  );
  out.push(
    bullet(
      "Tệp đa phương tiện đã nén sẵn (JPEG, MP3, MP4, PDF): ",
      "Bản thân ảnh JPEG (DCT + Huffman), âm thanh MP3, video MP4 (H.264/CABAC) hay tài liệu PDF nhúng ảnh đã được nén sâu ở tầng định dạng. Khi tiếp tục đóng gói bằng ZIP/BZIP2/GZIP, tỷ lệ nén gần bằng 1.0 và các đoạn 64 KB bên trong mang độ ngẫu nhiên rất sát bản mã — đây chính là nhóm khó phân loại nhất."
    )
  );

  out.push(h2("1.3. Tổng quan các nghiên cứu liên quan"));
  out.push(
    p(
      "Các công trình phát hiện ransomware trên điểm cuối có thể chia thành hai nhánh chính: (i) nhánh giám sát hành vi hệ thống (API hooking, tệp mồi, chặn xóa bản sao dự phòng) và (ii) nhánh phân loại trực tiếp nội dung luồng dữ liệu entropy cao ở mức hệ thống tệp hoặc lưu lượng mạng. Nhánh hành vi như PayBreak [3] (móc hàm thư viện mật mã để khôi phục khóa) hay Raccine [4] (chặn tiến trình gọi vssadmin xóa shadow copies) dễ bị vô hiệu hóa khi mã độc tự tích hợp thư viện mật mã hoặc làm rối lời gọi hệ thống.",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Ở nhánh phân loại dữ liệu entropy cao, nhiều công trình đã đề xuất kết hợp các phép thử ngẫu nhiên thống kê với học máy hoặc học sâu. Bảng 1.1 tổng hợp và đối chiếu các công trình tiêu biểu được trình bày trong phần liên quan và Bảng 9 của bài báo gốc [1].",
      { firstLine: 560 }
    )
  );

  out.push(tableCaption("1.1", "Đối chiếu các nghiên cứu tiêu biểu về phân loại luồng dữ liệu entropy cao (tổng hợp từ [1], Bảng 9 tr. 17)"));
  out.push(
    makeTable(
      ["Công trình", "Mô hình / Kỹ thuật", "Kích thước đoạn", "Độ chính xác báo cáo", "Hạn chế chính"],
      [
        ["Lin (2015) [5]", "SVM với đặc trưng lưu lượng", "> 1 KB (biến thiên)", "0.798", "Độ chính xác thấp dưới 0.80, phụ thuộc ngữ cảnh gói tin."],
        ["Hahn et al. (2018) [6]", "k-NN và CNN", "1 KB", "0.669", "Độ chính xác thấp trên đoạn rất nhỏ 1 KB."],
        ["Casino et al. — HEDGE (2019) [7]", "Ngưỡng Chi-square + FIPS-140-2", "1 KB – 64 KB", "0.69 – 0.95 (giảm mạnh > 64 KB)", "Khi đoạn > 64 KB, số khối FIPS tăng khiến FN tăng vọt, F1 tụt sâu."],
        ["Kozachok & Spirin (2019) [8]", "Random Forest (~250 đặc trưng)", "50 KB – 600 KB", "0.81 (50 KB) – 0.97 (600 KB)", "Cần ~250 đặc trưng (chi phí cao); tập dữ liệu chủ yếu là TXT dễ phân loại."],
        ["De Gaspari et al. — EnCoD (2020) [9]", "Mạng nơ-ron sâu (DNN)", "512 B – 8 KB", "0.94 (8 KB)", "Chỉ thử nghiệm đoạn nhỏ (<= 8 KB) trên tập dữ liệu nén TXT kém đa dạng."],
        ["De Gaspari et al. (2022) [10]", "DNN + Autoencoder", "512 B – 8 KB", "0.83 – 0.94", "Chỉ đánh giá đoạn nhỏ <= 8 KB; chưa khảo sát đoạn lớn 64–1024 KB."],
        ["Casino et al. (2025) [1]", "RF / XGBoost / SVC (9 đặc trưng)", "64 KB – 1024 KB", "F1: 0.9528 (64 KB) – 1.0000 (1024 KB)", "Chia train–test ở mức đoạn (rò rỉ tệp gốc); PoC chưa đo FPR thực tế (xem Chương 2)."],
      ],
      [1.8, 1.8, 1.3, 1.5, 2.6],
      { alignCols: [AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.LEFT] }
    )
  );
  out.push(
    p(
      "Qua đối chiếu ở Bảng 1.1, bài báo của Casino và cộng sự (2025) [1] là công trình mới nhất (đăng trên tạp chí Q1 Journal of Cybersecurity) cung cấp bộ dữ liệu đa định dạng (6 loại tệp) cùng quy trình trích xuất gọn nhẹ (9 đặc trưng), đạt độ chính xác vượt trội so với HEDGE và các phương pháp trước đó ở dải kích thước 64–1024 KB. Đây là lý do bài báo này được chọn làm nền tảng tái lập và phân tích chuyên sâu trong đề tài DT083.",
      { firstLine: 560, before: 100 }
    )
  );

  // =========================================================================
  // CHƯƠNG 2. KHOẢNG TRỐNG VÀ MỤC TIÊU
  // =========================================================================
  out.push(h1("CHƯƠNG 2. KHOẢNG TRỐNG VÀ MỤC TIÊU", true));

  out.push(h2("2.1. Hạn chế của bài báo gốc và kiểm chứng 4 điểm nghi vấn"));
  out.push(
    p(
      "Trước khi tiến hành thực nghiệm, toàn bộ 20 trang bài báo gốc [1] và mã nguồn công khai trên GitHub của tác giả (Ransomware_clean.ipynb, thư mục tests/ và 5 tệp dữ liệu đặc trưng final64.zip–final1024.zip) đã được kiểm kê và đối chiếu chéo chi tiết trong Phiếu tái lập (docs/phieu_tai_lap.md). Quá trình kiểm tra đã xác nhận 6 hạn chế và điểm cần làm rõ, trong đó xác minh đúng cả 4 điểm nghi vấn trọng yếu được nêu ra trong yêu cầu đề tài.",
      { firstLine: 560 }
    )
  );

  out.push(tableCaption("2.1", "Tổng hợp 6 hạn chế và kết quả xác minh 4 điểm kiểm chứng của bài báo gốc [1]"));
  out.push(
    makeTable(
      ["STT", "Hạn chế / Điểm kiểm chứng", "Trạng thái & Bằng chứng trực tiếp từ PDF / Mã nguồn tác giả", "Hướng xử lý trong DT083"],
      [
        [
          "1",
          "Rò rỉ train–test do chia đoạn từ cùng tệp gốc",
          "ĐÃ XÁC NHẬN. Thuật toán 1 (tr. 7) sinh 10 biến thể từ mỗi tệp gốc rồi cắt thành nhiều đoạn. Các tệp CSV trong repo (final64.csv) không có cột ID tệp gốc; notebook dùng RepeatedStratifiedKFold(10, 3) (Cells 39, 43, 46, 48) chia ngẫu nhiên ở mức đoạn, khiến các đoạn cùng tệp gốc rơi vào cả train và test.",
          "Chạy đối chứng song song Cách A (như paper) và Cách B (StratifiedGroupKFold gom nhóm theo source_file, kiểm chứng 0% rò rỉ).",
        ],
        [
          "2",
          "Nhầm nhãn cột 'accuracy' ở Bảng 7 (trùng F1 Bảng 5/6)",
          "ĐÃ XÁC NHẬN. Trang 9 viết 'Table 7 shows the accuracy obtained in each case', nhưng cột All features của Bảng 7 (tr. 14) ghi 0.9528, 0.9653, 0.9809, 0.9965, 1 — trùng khít F1-score ở Bảng 5–6 và Bảng 10, trong khi Accuracy ở Bảng 5 là 0.9510, 0.9644, 0.9807.",
          "Báo cáo tách bạch đủ Precision, Recall, Accuracy, F1 và ghi rõ sự sai khác nhãn cột này khi lập bảng đối chiếu.",
        ],
        [
          "3",
          "Khẳng định 'precision lớp mã hóa đạt 100%' mâu thuẫn với Bảng 5/6",
          "ĐÃ XÁC NHẬN. Trang 8 khẳng định lỗi chỉ ở tệp nén nên precision lớp mã hóa là 100%; trang 14 nói phát hiện mọi tệp mã hóa không sai sót. Thực tế: (a) FP trên tệp nén làm giảm Precision chứ không phải Recall; (b) trong Bảng 5–6 (All, RF, 64–512 KB), cả Precision (0.9190–0.9950) lẫn Recall (0.9893–0.9980) đều < 1.0. Ngoài ra ở Bảng 5 (64 KB/Binary/RF), SD của Precision là 0.0680 bất thường so với các SD xung quanh (0.0042–0.0084).",
          "Báo cáo đầy đủ ma trận nhầm lẫn (TN/FP/FN/TP) và tách riêng phân tích lỗi FP vs FN theo loại tệp và phương pháp nén.",
        ],
        [
          "4",
          "PoC chỉ lấy mẫu 64 KB và chưa đo FPR trên hệ thống thật",
          "ĐÃ XÁC NHẬN. Trang 13–14 và Bảng 11 chỉ đo thời gian phát hiện (0.005–1.165 s) trên 8 mẫu ransomware trong Windows 10 VM với sampling 64 KB, hoàn toàn không đo FPR trên tác vụ nén/sử dụng thông thường hay chi phí CPU/RAM nền.",
          "Đo chi tiết FPR trên từng định dạng nén (ZIP, BZIP2, GZIP) và benchmark tốc độ đơn luồng (mean, SD, p95) cùng RAM RSS.",
        ],
        [
          "5",
          "Thiếu đường ống trích xuất đặc trưng đầu-cuối chạy trực tiếp",
          "Thư mục tests/ của repo ghi rõ chỉ là khung minh họa, bỏ qua nhiều phép thử và giả định có sẵn binary NIST SP 800-22 cục bộ; không thể tái lập từ tệp thô tới CSV nếu không cài đặt lại bộ trích xuất.",
          "Cài đặt lại hoàn chỉnh 13 đặc trưng chuẩn toán học bằng NumPy/SciPy kèm 12 ca kiểm thử tự động (pytest).",
        ],
        [
          "6",
          "Huấn luyện cân bằng 50/50 chưa phản ánh tỷ lệ nền thực tế",
          "Trên hệ thống thật, tần suất ghi tệp nén/thường áp đảo tệp mã hóa. Với FPR ~8% ở 64 KB (từ Precision 0.9190), số cảnh báo giả thực tế sẽ lớn nếu thiếu Policy Table hiệu quả hoặc bộ đếm ngưỡng theo PID.",
          "Phân tích rõ FPR theo kích thước và định dạng nén để đề xuất chính sách lấy mẫu thích ứng (adaptive sampling).",
        ],
      ],
      [0.5, 2.0, 3.8, 2.7],
      { alignCols: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.LEFT], fontSize: 19 }
    )
  );

  out.push(h2("2.2. Mục tiêu, phạm vi và giả thuyết nghiên cứu"));
  out.push(
    p(
      "Mục tiêu của đề tài DT083 là xây dựng một khung thực nghiệm sạch, tự động, có khả năng tái lập hoàn toàn bằng Python/NumPy/scikit-learn/XGBoost nhằm: (1) tái lập có chọn lọc phương pháp phân loại đoạn tệp entropy cao của Casino và cộng sự (2025) [1]; (2) định lượng ảnh hưởng của rò rỉ dữ liệu theo tệp gốc thông qua đối chứng Split A và Split B; và (3) đánh giá toàn diện các tiêu chí triển khai thực tế gồm F1-score kèm khoảng tin cậy 95%, tỷ lệ cảnh báo giả tách riêng theo từng chuẩn nén, tốc độ xử lý đơn luồng và phân tích lỗi.",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Phạm vi đánh giá tập trung vào bài toán phân loại nhị phân mức đoạn tệp (segment-level) giữa hai lớp: lớp 0 (compressed — nén hợp lệ) và lớp 1 (encrypted — mã hóa mô phỏng hành vi ransomware) trên 5 kích thước đoạn 64, 128, 256, 512 và 1024 KB, phủ 6 loại tệp nguồn (Binary, Image, MP3, PDF, TXT, Video). Để đảm bảo an toàn tuyệt đối, đề tài không thu thập hay thực thi mẫu mã độc thật mà sử dụng thuật toán mã hóa chuẩn (AES, Camellia) chạy trong thư mục cô lập Code/sandbox/.",
      { firstLine: 560 }
    )
  );
  out.push(p("Hai giả thuyết nghiên cứu (Hypotheses) cần kiểm chứng bằng thực nghiệm:", { firstLine: 560 }));
  out.push(
    bullet(
      "Giả thuyết H1: ",
      "Các đoạn bị mã hóa bằng AES/Camellia có đặc trưng thống kê gần với phân bố đều ngẫu nhiên và ổn định giữa các loại tệp nguồn, trong khi đoạn nén vẫn giữ độ lệch thống kê phụ thuộc định dạng nguồn (dễ phân biệt nhất ở TXT, Binary và khó nhất ở Video, Image, MP3)."
    )
  );
  out.push(
    bullet(
      "Giả thuyết H2: ",
      "Khi kích thước đoạn tăng từ 64 KB lên 1024 KB, hiệu năng của các bộ phân loại học máy (RF, XGBoost, SVC) tăng đơn điệu tiến sát 1.0, ngược lại các phương pháp dựa ngưỡng FIPS-140-2 thuần túy (FIPS-140-2, HEDGE) bị suy giảm mạnh do xác suất trượt ít nhất một khối 20.000 bit tăng theo số khối."
    )
  );

  out.push(h2("2.3. Đóng góp của bài báo gốc và phần mở rộng của nhóm"));
  out.push(tableCaption("2.2", "So sánh đóng góp của bài báo gốc [1] và phần mở rộng thực nghiệm của đề tài DT083"));
  out.push(
    makeTable(
      ["Khía cạnh", "Bài báo gốc — Casino et al. (2025) [1]", "Đóng góp thực hiện & mở rộng của đề tài DT083"],
      [
        ["Bộ dữ liệu & Truy nguyên", "6 loại tệp, 6 mã hóa + 4 nén, 64–1024 KB (~6 GB); CSV không có cột định danh tệp gốc.", "Tự xây dựng corpus sạch 72 tệp gốc độc lập -> 12.866 đoạn (SHA-256 duy nhất), có manifest.csv đầy đủ nguồn, giấy phép, ngày tải và source_file."],
        ["Bộ trích xuất đặc trưng", "Dùng binary NIST SP 800-22 bên ngoài và script khung minh họa trong tests/.", "Cài đặt hoàn chỉnh 13 đặc trưng chuẩn toán học bằng NumPy/SciPy, tích hợp 12 ca pytest (unit, integration, 5 nhóm negative tests)."],
        ["Kiểm định chéo & Chống rò rỉ", "Chỉ dùng RepeatedStratifiedKFold (10x3) ở mức đoạn (Split A).", "Chạy song song Split A và Split B (StratifiedGroupKFold 10x3 theo source_file với assertion 0% rò rỉ), định lượng độ tăng phương sai thực tế (2.6 lần ở 64 KB)."],
        ["Đánh giá Baseline & Ablation", "So sánh HEDGE (Bảng 10) và Ablation 1–9 đặc trưng (Bảng 7, nhầm nhãn accuracy).", "Bổ sung Baseline Entropy chọn ngưỡng chặt trên train, kiểm chứng Ablation cả tập 13 đặc trưng (Bảng 3) và chạy kiểm chứng đối chiếu trực tiếp trên CSV gốc của tác giả."],
        ["Phân tích FPR & Tốc độ", "Không tách FPR theo thuật toán nén; báo cáo tốc độ định tính trên Colab.", "Tách FPR theo từng chuẩn nén (phát hiện BZIP2 có FPR 13.46% ở 64 KB, gấp 4.5 lần ZIP/GZIP); đo đơn luồng mean/SD/p95, RAM RSS và phân rã thời gian từng nhóm đặc trưng."],
        ["Đóng gói & Demo", "Notebook Colab + PoC watchdog 64 KB.", "Đóng gói hoàn chỉnh (README.md, requirements.txt đã khóa, env_info.json, CLI demo classify_file.py) đảm bảo tái lập từ đầu trên máy mới."],
      ],
      [1.8, 3.3, 3.9],
      { boldFirstCol: true, fontSize: 19 }
    )
  );

  // =========================================================================
  // CHƯƠNG 3. NGUỒN DỮ LIỆU VÀ QUY TRÌNH
  // =========================================================================
  out.push(h1("CHƯƠNG 3. NGUỒN DỮ LIỆU VÀ QUY TRÌNH", true));

  out.push(h2("3.1. Nguồn dữ liệu, giấy phép và các phần thay thế"));
  out.push(
    p(
      "Theo Bảng 2 của bài báo gốc [1] (trang 6), bộ dữ liệu chuẩn gồm 6 nhóm loại tệp đại diện cho hệ thống người dùng thực tế: nhị phân thực thi (BIN/EXEC), hình ảnh (IMG), âm thanh (MP3), tài liệu PDF, văn bản thuần (TXT) và video (VIDEO). Để đảm bảo đủ ít nhất 10 tệp gốc độc lập cho kiểm định chéo 10-fold GroupKFold ở mọi kích thước — kể cả kích thước lớn nhất 1024 KB sau khi nén BZIP2 — đề tài lựa chọn đúng 12 tệp gốc độc lập cho mỗi loại tệp (tổng cộng 72 tệp gốc, tổng dung lượng thô 419.65 MB), trong đó mọi tệp gốc đều được kiểm tra bắt buộc có kích thước sau khi nén BZIP2 (level 9) đạt tối thiểu 1.15 MiB (~1.21 MB).",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Một số nguồn gốc trong Bảng 2 của bài báo không khả dụng trực tiếp trong điều kiện học phần (ví dụ YouTube-8M có quy mô hàng terabyte, điểm cuối ảnh COCO gặp lỗi chứng chỉ SSL và mỗi ảnh COCO trung bình chỉ ~150 KB quá nhỏ để cắt đoạn 1024 KB, và công cụ tạo tệp nén RAR là phần mềm thương mại độc quyền chưa có sẵn trên máy). Mọi điểm thay thế đều được ghi nhận minh bạch trong Bảng 3.1 và trong từng dòng của tệp Code/data/manifest.csv.",
      { firstLine: 560 }
    )
  );

  // Aggregate raw_sources by file_type from real JSON
  const rawByType = {};
  for (const r of data.raw_sources) {
    if (!rawByType[r.file_type]) rawByType[r.file_type] = { count: 0, bytes: 0, src: new Set(), lic: new Set(), note: r.substitution_note };
    rawByType[r.file_type].count += 1;
    rawByType[r.file_type].bytes += Number(r.size_bytes);
    rawByType[r.file_type].src.add(r.source_name);
    rawByType[r.file_type].lic.add(r.license);
  }
  const paperSrcMap = {
    bin: "%SystemRoot%\\System32 (Win10 x64), /sbin (Ubuntu)",
    img: "COCO Dataset, Microsoft 7-Scenes",
    mp3: "Classical music symphonies",
    pdf: "ArXiv.org e-Print Archive",
    txt: "Project Gutenberg",
    video: "YouTube-8M",
  };
  const noteViMap = {
    bin: "Khớp Bảng 2 (sao chép read-only 12 DLL 4–8 MB từ System32).",
    img: "Thay COCO/7-Scenes bằng 12 ảnh JPEG độ phân giải cao (2.3–7.6 MB) từ Wikimedia Commons.",
    mp3: "Khớp mô tả nhạc cổ điển Bảng 2 (12 bản thu Musopen trên Archive.org, 5.1–7.6 MB).",
    pdf: "Khớp Bảng 2 (12 bài báo cs.CV từ arXiv.org, 2.3–9.5 MB).",
    txt: "Khớp Bảng 2 (Project Gutenberg); ghép nhiều sách độc lập không trùng (~4.6–6.7 MB/tệp) để bản nén BZIP2 >= 1.25 MB.",
    video: "Thay YouTube-8M bằng 12 video MP4 Public Domain từ bộ sưu tập NASA trên Archive.org (2.2–13.6 MB).",
  };
  const t31Rows = ["bin", "img", "mp3", "pdf", "txt", "video"].map((ft) => {
    const info = rawByType[ft];
    return [
      ft.toUpperCase(),
      String(info.count),
      (info.bytes / 1e6).toFixed(2),
      paperSrcMap[ft],
      Array.from(info.src).join("; "),
      Array.from(info.lic).slice(0, 2).join("; "),
      noteViMap[ft],
    ];
  });

  out.push(tableCaption("3.1", "Nguồn dữ liệu thực tế (72 tệp gốc) đối chiếu với Bảng 2 của bài báo gốc và các điểm thay thế"));
  out.push(
    makeTable(
      ["Loại", "Số tệp", "Tổng MB", "Nguồn paper (Bảng 2)", "Nguồn sử dụng thực tế", "Giấy phép", "Ghi chú thay thế"],
      t31Rows,
      [0.65, 0.65, 0.8, 1.55, 1.65, 1.4, 2.3],
      { alignCols: [AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.LEFT], fontSize: 18, boldFirstCol: true }
    )
  );
  out.push(
    p(
      "Về phương pháp biến đổi (Bảng 1 của bài báo gốc): đề tài triển khai đầy đủ 6/6 thuật toán mã hóa đối xứng gồm AES (128, 192, 256 bit) và Camellia (128, 192, 256 bit) ở chế độ CBC với đệm PKCS7 bằng thư viện cryptography (50.0.2). Đối với lớp nén, đề tài sử dụng 3/4 định dạng chuẩn mã nguồn mở sẵn có trong Python là ZIP (DEFLATE mức 6), BZIP2 (mức 9) và GZIP (mức 6); định dạng RAR được bỏ qua (ghi nhận N/A) do không có trình nén RAR mã nguồn mở hợp lệ trên máy thử nghiệm.",
      { firstLine: 560, before: 100 }
    )
  );

  out.push(h2("3.2. Quy trình tạo đoạn, loại trùng SHA-256 và manifest.csv"));
  out.push(
    p(
      "Toàn bộ quá trình xử lý dữ liệu được tự động hóa trong hai kịch bản Code/data_pipeline/download_raw.py và Code/data_pipeline/build_dataset.py, tuân thủ chặt chẽ quy tắc cô lập: mọi bản sao tệp gốc, 648 biến thể (72 tệp × 9 phương pháp) và 12.866 đoạn dữ liệu đầu ra đều nằm gọn trong Code/sandbox/. Để đảm bảo khả năng tái lập chính xác đến từng bit (bit-exact reproducibility), khóa mật mã và vector khởi tạo IV cho mỗi cặp (source_id, method) được dẫn xuất xác định từ seed = 42 bằng hàm băm SHA-512, đồng thời dấu thời gian mtime của ZIP/GZIP được cố định.",
      { firstLine: 560 }
    )
  );
  out.push(
    p(
      "Quy trình cắt đoạn và cân bằng lớp được thiết kế đặc biệt để bảo toàn cấu trúc nhóm theo tệp gốc (group-preserving balancing): với từng kích thước SZ ∈ {64, 128, 256, 512, 1024} KB, mỗi biến thể được cắt thành các đoạn không chồng lấn kích thước SZ × 1024 byte (loại bỏ phần dư cuối). Mỗi đoạn ứng viên được băm SHA-256 để loại bỏ tuyệt đối mọi đoạn trùng lặp trong cùng kích thước. Tiếp theo, trong từng nhóm (size_kb, source_file), hệ thống tính k = min(số đoạn nén khả dụng, số đoạn mã hóa khả dụng, ngưỡng trần theo kích thước) và chọn đúng k đoạn nén (phân bổ vòng tròn đều qua ZIP, BZIP2, GZIP) cùng đúng k đoạn mã hóa (phân bổ vòng tròn đều qua 6 thuật toán AES/Camellia). Cách thiết kế này bảo đảm hai lớp cân bằng tuyệt đối 50/50 không chỉ trên toàn tập mà còn bên trong từng tệp gốc và từng fold của GroupKFold.",
      { firstLine: 560 }
    )
  );

  out.push(tableCaption("3.2", "Cấu trúc các cột bắt buộc trong tệp Code/data/manifest.csv"));
  out.push(
    makeTable(
      ["Tên cột", "Kiểu dữ liệu", "Ý nghĩa và vai trò kiểm soát chất lượng"],
      [
        ["segment_id, segment_path", "Chuỗi", "Định danh duy nhất và đường dẫn tương đối tới tệp đoạn .bin trong Code/sandbox/segments/."],
        ["source_name, source_url", "Chuỗi", "Tên nguồn công khai và URL tải trực tiếp phục vụ truy nguyên nguồn gốc."],
        ["license, download_date", "Chuỗi / Ngày", "Giấy phép sử dụng (Public Domain, CC0, CC BY-SA, arXiv, Windows local) và ngày thu thập (YYYY-MM-DD)."],
        ["sha256, source_sha256", "Hex 64 ký tự", "Mã băm SHA-256 của đoạn dữ liệu (dùng kiểm chứng 0 trùng lặp) và của tệp gốc."],
        ["source_file, file_type", "Chuỗi", "Định danh tệp gốc (ví dụ txt_01..video_12 — khóa gom nhóm cho Split B) và loại tệp."],
        ["method, size_kb, size_bytes", "Chuỗi / Số nguyên", "Thuật toán biến đổi (zip, bzip2, gzip, aes128..camellia256) và kích thước chính xác của đoạn."],
        ["label, class_name, substitution_note", "0/1 & Chuỗi", "Nhãn nhị phân (0 = compressed, 1 = encrypted) và ghi chú đầy đủ các điểm thay thế so với bài báo."],
      ],
      [2.4, 1.4, 5.2],
      { boldFirstCol: true, fontSize: 19 }
    )
  );

  const dedupBySz = data.dedup_stats.by_size_kb;
  const t33Rows = [64, 128, 256, 512, 1024].map((sz) => {
    const st = dedupBySz[String(sz)];
    const nHalf = st.selected_total / 2;
    return [
      `${sz} KB`,
      st.candidates_total.toLocaleString("en-US"),
      String(st.duplicates_removed),
      st.selected_total.toLocaleString("en-US"),
      `${nHalf} / ${nHalf}`,
      "72 (12/loại)",
      (st.selected_total / 72).toFixed(1),
    ];
  });
  out.push(tableCaption("3.3", "Thống kê cắt đoạn, loại trùng SHA-256 và phân bổ nhóm tệp gốc theo kích thước (từ dedup_stats.json)"));
  out.push(
    makeTable(
      ["Kích thước", "Đoạn ứng viên", "Trùng đã loại", "Đoạn đã chọn", "Lớp 0 / Lớp 1", "Số source_file", "TB đoạn / gốc"],
      t33Rows,
      [1.1, 1.3, 1.1, 1.3, 1.4, 1.4, 1.4],
      { alignCols: [AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.RIGHT], boldFirstCol: true }
    )
  );

  out.push(h2("3.3. Thống kê chất lượng dữ liệu và phân tích EDA"));
  out.push(
    p(
      "Kịch bản kiểm định chất lượng Code/data_pipeline/eda.py đã xác nhận toàn bộ 12.866 đoạn trong Code/data/manifest.csv đạt 100% tiêu chí đầu vào: 0 giá trị null ở các cột bắt buộc, 0 mã băm SHA-256 trùng lặp trên toàn bộ 106.138 đoạn ứng viên và 12.866 đoạn được chọn, 0 lỗi thiếu/sai kích thước tệp trên đĩa, cân bằng tuyệt đối 50/50 ở mọi cặp (size_kb, file_type) và có đủ 12 nhóm source_file độc lập cho mọi loại tệp ở cả 5 kích thước. Đáng chú ý, ở kích thước 64 KB, mỗi tệp gốc sinh trung bình 80.0 đoạn (40 nén + 40 mã hóa) — con số này trực quan hóa mức độ nghiêm trọng của nguy cơ rò rỉ dữ liệu nếu chia ngẫu nhiên ở mức đoạn.",
      { firstLine: 560 }
    )
  );

  // Compression ratios table from real compression_stats.csv
  const compAcc = {};
  for (const r of data.compression_stats) {
    if (!["zip", "bzip2", "gzip"].includes(r.method)) continue;
    const key = `${r.file_type}:${r.method}`;
    if (!compAcc[key]) compAcc[key] = [];
    compAcc[key].push(Number(r.ratio));
  }
  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const t34Rows = ["bin", "img", "mp3", "pdf", "txt", "video"].map((ft) => [
    ft.toUpperCase(),
    avg(compAcc[`${ft}:zip`]).toFixed(4),
    avg(compAcc[`${ft}:bzip2`]).toFixed(4),
    avg(compAcc[`${ft}:gzip`]).toFixed(4),
  ]);
  out.push(tableCaption("3.4", "Tỷ lệ kích thước sau nén trung bình (variant_bytes / raw_bytes) theo loại tệp và thuật toán"));
  out.push(
    makeTable(
      ["Loại tệp", "ZIP (DEFLATE-6)", "BZIP2 (level 9)", "GZIP (level 6)"],
      t34Rows,
      [2.0, 2.3, 2.4, 2.3],
      { alignCols: [AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT], boldFirstCol: true }
    )
  );

  out.push(
    p(
      "Bảng 3.4 phản ánh rõ bản chất dư thừa thông tin của 6 định dạng nguồn: văn bản TXT nén mạnh nhất (BZIP2 giảm còn trung bình 26.8% dung lượng gốc, ZIP/GZIP còn ~38.4%), tiếp theo là mã thực thi nhị phân BIN (~38–42%). Ngược lại, bốn định dạng vốn đã chứa dòng dữ liệu nén nội bộ là IMG (JPEG), MP3, VIDEO (MP4) và PDF có tỷ lệ nén xấp xỉ 0.89–1.00, thậm chí lớn hơn 1.00 nhẹ với ZIP/GZIP do chi phí tiêu đề đóng gói.",
      { firstLine: 560, before: 100 }
    )
  );

  // Entropy summary 64 KB and 1024 KB from eda_entropy_summary.csv
  const t35Rows = data.eda_entropy_summary
    .filter((r) => Number(r.size_kb) === 64 || Number(r.size_kb) === 1024)
    .sort((a, b) => Number(a.size_kb) - Number(b.size_kb) || a.file_type.localeCompare(b.file_type) || a.class_name.localeCompare(b.class_name))
    .map((r) => [
      `${r.size_kb} KB`,
      r.file_type.toUpperCase(),
      r.class_name,
      String(r.count),
      fmt(r.mean, 5),
      fmt(r.std, 5),
      fmt(r.min, 5),
      fmt(r.max, 5),
    ]);

  out.push(tableCaption("3.5", "Thống kê Shannon entropy (bit/byte) ở kích thước 64 KB và 1024 KB (từ eda_entropy_summary.csv)"));
  out.push(
    makeTable(
      ["Kích thước", "Loại", "Lớp", "Số đoạn", "Mean", "SD", "Min", "Max"],
      t35Rows,
      [1.0, 0.75, 1.25, 0.85, 1.3, 1.3, 1.3, 1.3],
      { alignCols: [AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT], fontSize: 18 }
    )
  );

  out.push(
    p(
      "Số liệu ở Bảng 3.5 minh họa rõ lý do ngưỡng Shannon entropy đơn lẻ không đủ tin cậy ở 64 KB: các đoạn mã hóa (encrypted) luôn tập trung cực kỳ hẹp quanh 7.99718 ± 0.00025 bit/byte trên mọi loại tệp (xác nhận trực giác của giả thuyết H1), trong khi các đoạn nén của VIDEO (7.99124), IMG (7.99499) và MP3 (7.99575) có giá trị cực đại lên tới 7.99746–7.99755 — hoàn toàn chồng lấn vào miền giá trị của lớp mã hóa. Tuy nhiên, khi tăng kích thước đoạn lên 1024 KB, độ lệch chuẩn của lớp mã hóa co lại xuống chỉ ~0.00002 (mean 7.99982), tạo khoảng cách tách biệt rõ rệt hơn nhiều so với các tệp nén.",
      { firstLine: 560, before: 100 }
    )
  );

  out.push(...figureBlock("results/eda/eda_segment_counts.png", "3.1", "Số lượng đoạn dữ liệu theo kích thước và 9 phương pháp nén/mã hóa", 540, 300));
  out.push(...figureBlock("results/eda/eda_entropy_64kb.png", "3.2", "Phân bố Shannon entropy ở kích thước 64 KB theo 6 loại tệp và 2 lớp", 540, 290));
  out.push(...figureBlock("results/eda/eda_compression_ratio.png", "3.3", "Tỷ lệ kích thước sau nén trung bình (ZIP, BZIP2, GZIP) theo loại tệp", 520, 290));

  return out;
}

module.exports = { buildChapters1to3 };
