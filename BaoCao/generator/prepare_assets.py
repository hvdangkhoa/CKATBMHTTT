"""Chuẩn bị 4 hình kỹ thuật bổ sung (tự vẽ từ dữ liệu thực) và đóng gói report_data.json
cho script docx-js tạo báo cáo Word DT083.
"""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.patches as patches
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import yaml

ROOT = Path(__file__).resolve().parents[2]
FIG_DIR = ROOT / "results" / "report_figures"
OUT_JSON = ROOT / "BaoCao" / "generator" / "report_data.json"


def draw_architecture_figure(out_path: Path) -> None:
    """Hình 4.1: Kiến trúc phát hiện ransomware dựa trên giám sát ghi tệp & Trust Boundary."""
    fig, ax = plt.subplots(figsize=(11.0, 5.4))
    ax.set_xlim(0, 11)
    ax.set_ylim(0, 5.4)
    ax.axis("off")

    # Trust boundary box (Kernel / Protected Service S)
    tb = patches.FancyBboxPatch(
        (2.45, 0.45), 8.25, 4.35,
        boxstyle="round,pad=0.12", linewidth=1.8, linestyle="--",
        edgecolor="#C44E52", facecolor="#FFF8F8",
    )
    ax.add_patch(tb)
    ax.text(6.55, 4.62, "Ranh giới tin cậy (Trust Boundary) — Dịch vụ giám sát S (Quyền Kernel / EDR)",
            ha="center", va="center", fontsize=10, fontweight="bold", color="#A02A2E")

    def box(x, y, w, h, title, sub, fc="#EBF3FA", ec="#2B5B84"):
        p = patches.FancyBboxPatch(
            (x, y), w, h, boxstyle="round,pad=0.08",
            linewidth=1.4, edgecolor=ec, facecolor=fc,
        )
        ax.add_patch(p)
        ax.text(x + w / 2, y + h * 0.65, title, ha="center", va="center", fontsize=9.2, fontweight="bold", color="#1A1A1A")
        ax.text(x + w / 2, y + h * 0.28, sub, ha="center", va="center", fontsize=7.8, color="#333333")

    def arrow(x1, y1, x2, y2, label="", ly_off=0.14):
        ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                    arrowprops=dict(arrowstyle="->", color="#333333", lw=1.4))
        if label:
            ax.text((x1 + x2) / 2, (y1 + y2) / 2 + ly_off, label, ha="center", va="center", fontsize=7.6, color="#333333")

    # User space process (untrusted)
    box(0.15, 2.85, 1.9, 1.25, "Tiến trình người dùng\n(Untrusted)", "Ghi tệp I/O\n(Ransomware / App)", fc="#FDEBD0", ec="#B9770E")
    # 1. File Watcher
    box(2.75, 2.85, 1.75, 1.25, "1. Giám sát I/O", "Minifilter (Win) /\ninotify (Linux)", fc="#E8F4FD", ec="#2B5B84")
    # 2. Policy Table
    box(5.1, 2.85, 1.85, 1.25, "2. Bảng chính sách\n(Policy Table - PT)", "Kiểm tra whitelist\n(PID, binary, path)", fc="#E8F8F5", ec="#1E8449")
    # 3. Sampler & Features
    box(7.55, 2.85, 2.9, 1.25, "3. Lấy mẫu đoạn SZ (64–1024 KB)\n& Trích 9 đặc trưng", "Entropy, Chi2, JB, SW,\nMonobit, 4x NIST SP 800-22", fc="#EBF3FA", ec="#2B5B84")
    # 4. ML Classifier
    box(7.55, 0.75, 2.9, 1.2, "4. Bộ phân loại học máy", "RF / XGBoost / SVC (RBF)\n(Đã huấn luyện sẵn)", fc="#F4ECF7", ec="#6C3483")
    # 5. PID Counter & Action
    box(2.75, 0.75, 4.1, 1.2, "5. Bộ đếm theo PID & Phản ứng EDR", "Nếu Encrypted -> tăng counter(pid)\nVượt ngưỡng T -> Tạm dừng / Cách ly tiến trình & con", fc="#FDEDEC", ec="#C0392B")

    arrow(2.12, 3.47, 2.68, 3.47, "Write", ly_off=0.22)
    arrow(4.56, 3.47, 5.04, 3.47, "Event", ly_off=0.22)
    arrow(7.02, 3.47, 7.48, 3.47, "Ngoài PT", ly_off=0.22)
    arrow(9.0, 2.78, 9.0, 2.02, "Vector 9D", ly_off=0.0)
    arrow(7.48, 1.35, 6.92, 1.35, "Encrypted (1)", ly_off=0.22)

    # Allow arrow from PT (cleanly positioned below box 2)
    ax.annotate("", xy=(6.02, 2.22), xytext=(6.02, 2.78),
                arrowprops=dict(arrowstyle="->", color="#1E8449", lw=1.3))
    ax.text(6.02, 2.1, "Thuộc whitelist → Cho qua", ha="center", va="top", fontsize=7.6, color="#1E8449", fontweight="bold")

    ax.set_title("Kiến trúc phát hiện ransomware theo đoạn tệp entropy cao và ranh giới tin cậy", fontsize=11, fontweight="bold", pad=8)
    plt.tight_layout()
    plt.savefig(out_path, dpi=160)
    plt.close()


def draw_pipeline_splits_figure(out_path: Path) -> None:
    """Hình 5.1: Quy trình thực nghiệm & so sánh trực quan Split A vs Split B."""
    fig, ax = plt.subplots(figsize=(11.0, 5.0))
    ax.set_xlim(0, 11)
    ax.set_ylim(0, 5.0)
    ax.axis("off")

    def box(x, y, w, h, text, fc, ec, fs=8.5, bold=False):
        p = patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.07", lw=1.3, edgecolor=ec, facecolor=fc)
        ax.add_patch(p)
        ax.text(x + w / 2, y + h / 2, text, ha="center", va="center", fontsize=fs,
                fontweight="bold" if bold else "normal", color="#1A1A1A")

    # Top pipeline row
    box(0.2, 3.55, 2.1, 1.0, "72 tệp gốc độc lập\n(12 tệp x 6 loại)\nraw_sources.csv", "#EBF3FA", "#2B5B84", bold=True)
    box(2.7, 3.55, 2.3, 1.0, "648 biến thể\n6 Mã hóa (AES/Camellia)\n3 Nén (ZIP/BZIP2/GZIP)", "#E8F8F5", "#1E8449", bold=True)
    box(5.4, 3.55, 2.5, 1.0, "12,866 đoạn (64–1024 KB)\nLoại trùng SHA-256 = 0\nCân bằng 50/50 theo gốc", "#FEF9E7", "#B7950B", bold=True)
    box(8.3, 3.55, 2.5, 1.0, "Trích 13 -> 9 đặc trưng\n(features_all.csv)\n12/12 Pytest PASSED", "#F4ECF7", "#6C3483", bold=True)

    for (x1, x2) in [(2.32, 2.68), (5.02, 5.38), (7.92, 8.28)]:
        ax.annotate("", xy=(x2, 4.05), xytext=(x1, 4.05), arrowprops=dict(arrowstyle="->", lw=1.5, color="#333"))

    # Bottom comparison: Split A vs Split B
    pA = patches.FancyBboxPatch((0.2, 0.35), 5.0, 2.7, boxstyle="round,pad=0.1", lw=1.5, edgecolor="#C0392B", facecolor="#FFF6F6")
    ax.add_patch(pA)
    ax.text(2.7, 2.82, "Cách A (như bài báo): RepeatedStratifiedKFold (10 x 3)", ha="center", va="center", fontsize=9.2, fontweight="bold", color="#922B21")
    ax.text(2.7, 2.35, "Chia ngẫu nhiên ở mức ĐOẠN (segment-level)", ha="center", va="center", fontsize=8.3)
    box(0.5, 1.35, 2.0, 0.72, "Tập Train (90%)\nChứa đoạn của:\nvideo_01, img_02, ...", "#FADBD8", "#C0392B", fs=7.8)
    box(2.9, 1.35, 2.0, 0.72, "Tập Test (10%)\nCũng chứa đoạn của:\nvideo_01, img_02, ...", "#FADBD8", "#C0392B", fs=7.8)
    ax.text(2.7, 0.72, "Nguy cơ rò rỉ train–test: cùng tệp gốc xuất hiện ở cả hai tập\n-> Độ lệch chuẩn bị đánh giá quá lạc quan (±0.0076 ở 64 KB)", ha="center", va="center", fontsize=8.0, color="#922B21", style="italic")

    pB = patches.FancyBboxPatch((5.8, 0.35), 5.0, 2.7, boxstyle="round,pad=0.1", lw=1.5, edgecolor="#1E8449", facecolor="#F4FBF7")
    ax.add_patch(pB)
    ax.text(8.3, 2.82, "Cách B (bổ sung chính): StratifiedGroupKFold (10 x 3)", ha="center", va="center", fontsize=9.2, fontweight="bold", color="#145A32")
    ax.text(8.3, 2.35, "Gom nhóm tuyệt đối theo TỆP GỐC (source_file)", ha="center", va="center", fontsize=8.3)
    box(6.1, 1.35, 2.0, 0.72, "Tập Train (~90%)\nChỉ chứa nhóm tệp:\nvideo_01 .. video_10", "#D4EFDF", "#1E8449", fs=7.8)
    box(8.5, 1.35, 2.0, 0.72, "Tập Test (~10%)\nChỉ chứa nhóm mới:\nvideo_11, video_12", "#D4EFDF", "#1E8449", fs=7.8)
    ax.text(8.3, 0.72, "0% rò rỉ tệp gốc (assertion mọi fold): phản ánh đúng kịch bản\ntệp chưa từng thấy -> Độ biến thiên thực tế (±0.0201 ở 64 KB)", ha="center", va="center", fontsize=8.0, color="#145A32", style="italic")

    ax.annotate("", xy=(2.7, 3.1), xytext=(9.55, 3.52), arrowprops=dict(arrowstyle="->", lw=1.2, color="#555", connectionstyle="arc3,rad=0.08"))
    ax.annotate("", xy=(8.3, 3.1), xytext=(9.55, 3.52), arrowprops=dict(arrowstyle="->", lw=1.2, color="#555", connectionstyle="arc3,rad=-0.05"))

    ax.set_title("Đường ống thực nghiệm và thiết kế đối chứng hai chiến lược chia Train–Test (Split A vs Split B)", fontsize=10.8, fontweight="bold", pad=6)
    plt.tight_layout()
    plt.savefig(out_path, dpi=160)
    plt.close()


def draw_heatmap_f1(ci_df: pd.DataFrame, out_path: Path) -> None:
    """Hình 6.2: Heatmap F1-score (RF, Split B) theo 6 loại tệp và 5 kích thước đoạn."""
    sub = ci_df[(ci_df["split"] == "split_B_group") & (ci_df["model"] == "RF") & (ci_df["file_type"] != "All")]
    ftypes = ["txt", "bin", "pdf", "mp3", "img", "video"]
    sizes = [64, 128, 256, 512, 1024]
    mat = np.zeros((len(ftypes), len(sizes)), dtype=float)
    for i, ft in enumerate(ftypes):
        for j, sz in enumerate(sizes):
            mat[i, j] = float(sub[(sub["file_type"] == ft) & (sub["size_kb"] == sz)]["f1_mean"].iloc[0])

    fig, ax = plt.subplots(figsize=(8.8, 4.8))
    im = ax.imshow(mat, cmap="YlGnBu", vmin=0.85, vmax=1.00, aspect="auto")
    ax.set_xticks(range(len(sizes)))
    ax.set_xticklabels([f"{s} KB" for s in sizes])
    ax.set_yticks(range(len(ftypes)))
    ax.set_yticklabels([ft.upper() for ft in ftypes])
    ax.set_xlabel("Kích thước đoạn")
    ax.set_ylabel("Loại tệp nguồn")
    ax.set_title("Bản đồ nhiệt F1-score theo loại tệp và kích thước đoạn (Random Forest, Split B)")

    for i in range(len(ftypes)):
        for j in range(len(sizes)):
            val = mat[i, j]
            ax.text(j, i, f"{val:.4f}", ha="center", va="center",
                    color="white" if val > 0.955 else "#1A1A1A", fontsize=9.5, fontweight="bold")

    cbar = plt.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    cbar.set_label("F1-score trung bình (30 folds)")
    plt.tight_layout()
    plt.savefig(out_path, dpi=160)
    plt.close()


def draw_feature_timing_breakdown(ft_df: pd.DataFrame, out_path: Path) -> None:
    """Hình 6.8: Phân rã thời gian trích xuất trung bình theo từng nhóm đặc trưng."""
    ft_df = ft_df.sort_values("size_kb")
    sizes = [f"{int(s)} KB" for s in ft_df["size_kb"]]
    x = np.arange(len(sizes))

    cols = [
        ("byte_stats_ms_mean", "Byte stats (Entropy, Chi2, JB, SW)", "#4C72B0"),
        ("fips_ms_mean", "FIPS-140-2 (4 tests)", "#55A868"),
        ("nist_freq_ms_mean", "NIST Frequency", "#8172B3"),
        ("nist_block_ms_mean", "NIST Block Freq", "#CCB974"),
        ("nist_overlap_ms_mean", "NIST Overlapping Template", "#64B5CD"),
        ("nist_cusum_ms_mean", "NIST Cumulative Sums (điểm nghẽn)", "#C44E52"),
    ]
    fig, ax = plt.subplots(figsize=(9.5, 5.0))
    bottom = np.zeros(len(sizes))
    for col, label, color in cols:
        vals = ft_df[col].values
        ax.bar(x, vals, width=0.55, bottom=bottom, label=label, color=color)
        bottom += vals

    ax.set_xticks(x)
    ax.set_xticklabels(sizes)
    ax.set_ylabel("Thời gian trung bình (ms / đoạn)")
    ax.set_xlabel("Kích thước đoạn")
    ax.set_title("Phân rã thời gian trích xuất đơn luồng theo từng nhóm đặc trưng")
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    ax.legend(loc="upper left", fontsize=8.5)
    plt.tight_layout()
    plt.savefig(out_path, dpi=160)
    plt.close()


def main() -> None:
    FIG_DIR.mkdir(parents=True, exist_ok=True)
    ci_df = pd.read_csv(ROOT / "results" / "evaluation" / "metrics_with_ci95.csv")
    ft_df = pd.read_csv(ROOT / "results" / "evaluation" / "feature_timing_breakdown.csv")

    draw_architecture_figure(FIG_DIR / "fig4_1_architecture_threat_model.png")
    draw_pipeline_splits_figure(FIG_DIR / "fig5_1_pipeline_splits.png")
    draw_heatmap_f1(ci_df, FIG_DIR / "fig6_2_heatmap_f1_splitB.png")
    draw_feature_timing_breakdown(ft_df, FIG_DIR / "fig6_8_feature_timing_breakdown.png")

    # Bundle all real CSV/JSON metrics into one clean JSON for docx-js
    bundle = {
        "env_info": json.loads((ROOT / "Code" / "env_info.json").read_text(encoding="utf-8")),
        "config": yaml.safe_load((ROOT / "Code" / "config.yaml").read_text(encoding="utf-8")),
        "dedup_stats": json.loads((ROOT / "Code" / "data" / "dedup_stats.json").read_text(encoding="utf-8")),
        "quality_summary": json.loads((ROOT / "Code" / "data" / "data_quality_summary.json").read_text(encoding="utf-8")),
        "exp_log": json.loads((ROOT / "results" / "experiments" / "experiment_run_log.json").read_text(encoding="utf-8")),
        "raw_sources": pd.read_csv(ROOT / "Code" / "sandbox" / "raw_sources.csv").to_dict(orient="records"),
        "compression_stats": pd.read_csv(ROOT / "Code" / "data" / "compression_stats.csv").to_dict(orient="records"),
        "eda_entropy_summary": pd.read_csv(ROOT / "results" / "eda" / "eda_entropy_summary.csv").to_dict(orient="records"),
        "eda_entropy_by_method": pd.read_csv(ROOT / "results" / "eda" / "eda_entropy_by_method.csv").to_dict(orient="records"),
        "baseline_summary": pd.read_csv(ROOT / "results" / "experiments" / "baseline_summary.csv").to_dict(orient="records"),
        "ablation_summary": pd.read_csv(ROOT / "results" / "experiments" / "ablation_summary.csv").to_dict(orient="records"),
        "paper_csv_replication": pd.read_csv(ROOT / "results" / "experiments" / "paper_csv_replication.csv").to_dict(orient="records"),
        "metrics_with_ci95": ci_df.to_dict(orient="records"),
        "fpr_by_archive_method": pd.read_csv(ROOT / "results" / "evaluation" / "fpr_by_archive_method.csv").to_dict(orient="records"),
        "speed_resource_benchmark": pd.read_csv(ROOT / "results" / "evaluation" / "speed_resource_benchmark.csv").to_dict(orient="records"),
        "feature_timing_breakdown": ft_df.to_dict(orient="records"),
        "error_analysis_by_source_64kb": pd.read_csv(ROOT / "results" / "evaluation" / "error_analysis_by_source_64kb.csv").fillna("").to_dict(orient="records"),
        "paper_mapping": pd.read_csv(ROOT / "results" / "evaluation" / "paper_mapping.csv").fillna("").to_dict(orient="records"),
    }
    OUT_JSON.write_text(json.dumps(bundle, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8")
    print(f"Generated 4 figures in {FIG_DIR} and bundled {OUT_JSON} ({OUT_JSON.stat().st_size/1024:.1f} KB)")


if __name__ == "__main__":
    main()
