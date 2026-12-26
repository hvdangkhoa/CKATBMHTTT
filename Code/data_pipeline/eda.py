"""Kiểm tra chất lượng dữ liệu, tính EDA Shannon entropy, vẽ biểu đồ
và sinh báo cáo docs/eda_du_lieu.md hoàn toàn từ dữ liệu thực.
"""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import yaml

ROOT = Path(__file__).resolve().parents[2]
CONFIG_PATH = ROOT / "Code" / "config.yaml"

REQUIRED_COLS = [
    "segment_id",
    "segment_path",
    "source_name",
    "source_url",
    "license",
    "download_date",
    "sha256",
    "source_file",
    "source_sha256",
    "file_type",
    "method",
    "size_kb",
    "size_bytes",
    "label",
    "class_name",
]


def shannon_entropy_bytes(data: bytes) -> float:
    arr = np.frombuffer(data, dtype=np.uint8)
    counts = np.bincount(arr, minlength=256)
    probs = counts[counts > 0] / arr.size
    return float(-np.sum(probs * np.log2(probs)))


def plot_segment_counts(df: pd.DataFrame, out_path: Path) -> None:
    ct = df.groupby(["size_kb", "method"]).size().unstack(fill_value=0)
    ordered_cols = [c for c in ["zip", "bzip2", "gzip", "aes128", "aes192", "aes256", "camellia128", "camellia192", "camellia256"] if c in ct.columns]
    ct = ct[ordered_cols]

    ax = ct.plot(kind="bar", stacked=True, figsize=(10, 5.5), colormap="tab10")
    ax.set_title("Số lượng đoạn theo kích thước và phương pháp nén/mã hóa")
    ax.set_xlabel("Kích thước đoạn (KB)")
    ax.set_ylabel("Số đoạn")
    ax.legend(title="Phương pháp", bbox_to_anchor=(1.02, 1), loc="upper left", fontsize=8.5)
    plt.xticks(rotation=0)
    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    plt.close()


def plot_entropy_64kb(df64: pd.DataFrame, out_path: Path) -> None:
    ftypes = sorted(df64["file_type"].unique())
    fig, ax = plt.subplots(figsize=(10.5, 5.5))

    positions_comp = np.arange(len(ftypes)) * 2.4
    positions_enc = positions_comp + 0.85

    data_comp = [df64[(df64["file_type"] == ft) & (df64["label"] == 0)]["shannon_entropy"].values for ft in ftypes]
    data_enc = [df64[(df64["file_type"] == ft) & (df64["label"] == 1)]["shannon_entropy"].values for ft in ftypes]

    bp_c = ax.boxplot(data_comp, positions=positions_comp, widths=0.7, patch_artist=True, showfliers=False)
    bp_e = ax.boxplot(data_enc, positions=positions_enc, widths=0.7, patch_artist=True, showfliers=False)

    for patch in bp_c["boxes"]:
        patch.set_facecolor("#4C72B0")
        patch.set_alpha(0.78)
    for patch in bp_e["boxes"]:
        patch.set_facecolor("#C44E52")
        patch.set_alpha(0.78)

    ax.set_xticks(positions_comp + 0.425)
    ax.set_xticklabels([ft.upper() for ft in ftypes])
    ax.set_ylabel("Shannon entropy (bit/byte)")
    ax.set_xlabel("Loại tệp nguồn")
    ax.set_title("Phân bố Shannon entropy ở kích thước đoạn 64 KB (không vẽ outlier cực xa)")
    ax.grid(axis="y", linestyle="--", alpha=0.4)

    # Legend proxies
    from matplotlib.patches import Patch
    ax.legend(
        handles=[
            Patch(facecolor="#4C72B0", alpha=0.78, label="Compressed (ZIP/BZIP2/GZIP)"),
            Patch(facecolor="#C44E52", alpha=0.78, label="Encrypted (AES/Camellia)"),
        ],
        loc="lower right",
    )
    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    plt.close()


def plot_compression_ratio(comp_df: pd.DataFrame, out_path: Path) -> None:
    sub = comp_df[comp_df["method"].isin(["zip", "bzip2", "gzip"])]
    piv = sub.groupby(["file_type", "method"])["ratio"].mean().unstack()
    ordered = [c for c in ["zip", "bzip2", "gzip"] if c in piv.columns]
    piv = piv[ordered]

    ax = piv.plot(kind="bar", figsize=(9.5, 5.2))
    ax.set_title("Tỷ lệ kích thước sau nén trung bình (variant_bytes / raw_bytes)")
    ax.set_xlabel("Loại tệp nguồn")
    ax.set_ylabel("Tỷ lệ nén trung bình")
    ax.axhline(1.0, color="gray", linestyle="--", linewidth=1, label="ratio = 1.0")
    ax.legend(title="Thuật toán")
    plt.xticks(rotation=0)
    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    plt.close()


def write_eda_markdown(
    out_md: Path,
    raw_df: pd.DataFrame,
    manifest_df: pd.DataFrame,
    dedup_stats: dict,
    quality: dict,
    ent_by_ft: pd.DataFrame,
    ent_by_method: pd.DataFrame,
    comp_df: pd.DataFrame,
) -> None:
    # Build raw sources summary table
    paper_src_map = {
        "bin": "`%SystemRoot%\\System32` (Win10 x64), `/sbin` (Ubuntu 16.04)",
        "img": "COCO Dataset, Microsoft RGB-D 7 Scenes",
        "mp3": "Classical music symphonies",
        "pdf": "ArXiv.org e-Print Archive",
        "txt": "Project Gutenberg",
        "video": "YouTube-8M",
    }

    src_lines = []
    for ft, grp in raw_df.groupby("file_type"):
        total_mb = grp["size_bytes"].sum() / 1e6
        src_name = "; ".join(sorted(grp["source_name"].unique()))
        lic = "; ".join(sorted(grp["license"].unique()))
        note = grp["substitution_note"].iloc[0]
        src_lines.append(
            f"| `{ft}` | {len(grp)} | {total_mb:.2f} | {paper_src_map.get(ft, '')} | {src_name} | {lic} | {note} |"
        )

    # Size summary table
    size_lines = []
    for sz in sorted(manifest_df["size_kb"].unique()):
        st = dedup_stats["by_size_kb"][str(sz)]
        sub = manifest_df[manifest_df["size_kb"] == sz]
        n0 = int((sub["label"] == 0).sum())
        n1 = int((sub["label"] == 1).sum())
        ng = int(sub["source_file"].nunique())
        min_ng_per_ft = int(sub.groupby("file_type")["source_file"].nunique().min())
        avg_seg_per_src = len(sub) / ng if ng else 0.0
        size_lines.append(
            f"| {sz} KB | {st['candidates_total']} | {st['duplicates_removed']} | "
            f"{len(sub)} | {n0} / {n1} | {ng} (min {min_ng_per_ft}/loại) | {avg_seg_per_src:.1f} |"
        )

    # Entropy 64 KB & 1024 KB table
    ent_lines = []
    for sz in [64, 1024]:
        sub = ent_by_ft[ent_by_ft["size_kb"] == sz].sort_values(["file_type", "class_name"])
        for _, r in sub.iterrows():
            ent_lines.append(
                f"| {int(r['size_kb'])} KB | `{r['file_type']}` | `{r['class_name']}` | "
                f"{int(r['count'])} | {r['mean']:.6f} | {r['std']:.6f} | {r['min']:.6f} | {r['max']:.6f} |"
            )

    # Entropy by method (64 KB)
    meth_lines = []
    sub_m = ent_by_method[ent_by_method["size_kb"] == 64].sort_values(["class_name", "method"])
    for _, r in sub_m.iterrows():
        meth_lines.append(
            f"| `{r['method']}` | `{r['class_name']}` | {int(r['count'])} | "
            f"{r['mean']:.6f} | {r['std']:.6f} | {r['min']:.6f} | {r['max']:.6f} |"
        )

    # Compression ratios
    comp_piv = (
        comp_df[comp_df["method"].isin(["zip", "bzip2", "gzip"])]
        .groupby(["file_type", "method"])["ratio"]
        .mean()
        .unstack()
    )
    comp_lines = []
    for ft, row in comp_piv.iterrows():
        comp_lines.append(
            f"| `{ft}` | {row.get('zip', float('nan')):.4f} | "
            f"{row.get('bzip2', float('nan')):.4f} | {row.get('gzip', float('nan')):.4f} |"
        )

    total_raw_mb = raw_df["size_bytes"].sum() / 1e6
    md = f"""# Báo cáo dữ liệu và EDA (Bước 2 — Đề tài DT083)

- **Manifest đầy đủ:** [manifest.csv](file:///c:/Hako/CK%20ATBMHTTT/Code/data/manifest.csv) (`{len(manifest_df)}` đoạn dữ liệu, không trùng SHA-256)
- **Manifest tệp gốc:** [raw_sources.csv](file:///c:/Hako/CK%20ATBMHTTT/Code/sandbox/raw_sources.csv) (`{len(raw_df)}` tệp gốc độc lập, tổng `{total_raw_mb:.2f}` MB)
- **Cấu hình:** [config.yaml](file:///c:/Hako/CK%20ATBMHTTT/Code/config.yaml) (`seed = {dedup_stats['seed']}`)
- **Thống kê loại trùng:** [dedup_stats.json](file:///c:/Hako/CK%20ATBMHTTT/Code/data/dedup_stats.json)
- **Thống kê chất lượng:** [data_quality_summary.json](file:///c:/Hako/CK%20ATBMHTTT/Code/data/data_quality_summary.json)

---

## 1. Nguồn dữ liệu và các điểm thay thế so với bài báo gốc

| Loại tệp | Số tệp gốc | Dung lượng (MB) | Nguồn trong paper (Bảng 2) | Nguồn sử dụng thực tế | Giấy phép | Ghi chú thay thế |
|---|---:|---:|---|---|---|---|
{chr(10).join(src_lines)}

### Thay thế phương pháp nén/mã hóa so với Bảng 1 của bài báo
- **Mã hóa (lớp `1` — `encrypted`):** Đủ cả **6/6** thuật toán theo Bảng 1 (`aes128`, `aes192`, `aes256`, `camellia128`, `camellia192`, `camellia256`), chế độ CBC + PKCS7, mỗi cặp `(source_id, method)` có khóa/IV dẫn xuất xác định từ `seed = {dedup_stats['seed']}` bằng SHA-512.
- **Nén (lớp `0` — `compressed`):** Dùng **3/4** thuật toán chuẩn (`zip`, `bzip2`, `gzip`). **RAR được bỏ/thay thế** do trên máy chưa có công cụ tạo RAR mã nguồn mở hợp lệ (đã được người dùng xác nhận).

---

## 2. Kiểm tra chất lượng dữ liệu và loại trùng SHA-256

| Kiểm tra | Kết quả |
|---|---|
| Giá trị null ở cột bắt buộc | `{quality['null_required_cells']}` |
| SHA-256 trùng lặp (toàn bộ manifest) | `{quality['duplicate_sha256_global']}` |
| SHA-256 trùng lặp (trong từng kích thước) | `{quality['duplicate_sha256_within_size']}` |
| Cân bằng lớp 50/50 ở mọi `(size_kb, file_type)` | `{quality['balanced_every_size_and_type']}` |
| Số `source_file` tối thiểu ở mọi `(size_kb, file_type)` | `{quality['min_source_groups_per_size_type']}` (đạt `>= 10` cho 10-fold GroupKFold) |
| Kiểm tra mẫu tệp trên đĩa (số tệp kiểm / lỗi) | `{quality['disk_checked']} / {quality['disk_errors']}` |

### Thống kê cắt đoạn, loại trùng và phân bổ theo kích thước

| Kích thước | Đoạn ứng viên | Trùng đã loại | Đoạn đã chọn | Lớp 0 / Lớp 1 | Số `source_file` | TB đoạn / `source_file` |
|---|---:|---:|---:|---|---|---:|
{chr(10).join(size_lines)}

> **Nhận xét về nguy cơ rò rỉ train–test:** Ở `64 KB`, mỗi tệp gốc sinh trung bình gần `80` đoạn dữ liệu thuộc cả 2 lớp nén/mã hóa và 9 biến thể thuật toán. Nếu chia ngẫu nhiên ở mức đoạn (Cách A như trong paper), rất nhiều đoạn có cùng `source_file` sẽ xuất hiện đồng thời trong cả train và test. Bước 4 sẽ đo trực tiếp chênh lệch giữa Cách A (`RepeatedStratifiedKFold`) và Cách B (`GroupKFold` / `StratifiedGroupKFold` theo `source_file`).

---

## 3. Phân tích EDA sơ bộ

### 3.1. Tỷ lệ nén trung bình (`variant_bytes / raw_bytes`)

| Loại tệp | ZIP (DEFLATE-6) | BZIP2 (level 9) | GZIP (level 6) |
|---|---:|---:|---:|
{chr(10).join(comp_lines)}

Tệp `txt` nén mạnh nhất (nhiều cấu trúc lặp), tiếp đến `bin`; trong khi `mp3`, `img`, `video`, `pdf` vốn đã chứa luồng dữ liệu nén nên tỷ lệ nén gần `1.0` (thậm chí > `1.0` nhẹ với header nén).

### 3.2. Shannon entropy (bit/byte) — 64 KB và 1024 KB

| Kích thước | Loại tệp | Lớp | Số đoạn | Mean | SD | Min | Max |
|---|---|---|---:|---:|---:|---:|---:|
{chr(10).join(ent_lines)}

### 3.3. Shannon entropy ở 64 KB theo từng phương pháp

| Phương pháp | Lớp | Số đoạn | Mean | SD | Min | Max |
|---|---|---:|---:|---:|---:|---:|
{chr(10).join(meth_lines)}

---

## 4. Biểu đồ EDA

1. [eda_segment_counts.png](file:///c:/Hako/CK%20ATBMHTTT/results/eda/eda_segment_counts.png) — Số lượng đoạn theo kích thước và phương pháp nén/mã hóa.
2. [eda_entropy_64kb.png](file:///c:/Hako/CK%20ATBMHTTT/results/eda/eda_entropy_64kb.png) — Phân bố Shannon entropy ở 64 KB theo loại tệp và lớp.
3. [eda_compression_ratio.png](file:///c:/Hako/CK%20ATBMHTTT/results/eda/eda_compression_ratio.png) — Tỷ lệ kích thước sau nén trung bình theo loại tệp và thuật toán.
"""
    out_md.parent.mkdir(parents=True, exist_ok=True)
    out_md.write_text(md, encoding="utf-8")


def main() -> None:
    cfg = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8"))
    raw_manifest = ROOT / cfg["paths"]["raw_manifest"]
    manifest_path = ROOT / cfg["paths"]["manifest"]
    dedup_path = ROOT / cfg["paths"]["dedup_stats"]
    comp_path = ROOT / cfg["paths"]["compression_stats"]
    quality_path = ROOT / cfg["paths"]["quality_summary"]
    eda_dir = ROOT / cfg["paths"]["eda_dir"]
    eda_doc = ROOT / cfg["paths"]["eda_doc"]

    eda_dir.mkdir(parents=True, exist_ok=True)

    raw_df = pd.read_csv(raw_manifest)
    df = pd.read_csv(manifest_path)
    dedup_stats = json.loads(dedup_path.read_text(encoding="utf-8"))
    comp_df = pd.read_csv(comp_path)

    # Quality checks
    null_req = int(df[REQUIRED_COLS].isna().sum().sum())
    dup_global = int(df["sha256"].duplicated().sum())
    dup_within = int(sum(g["sha256"].duplicated().sum() for _, g in df.groupby("size_kb")))

    bal_ct = df.groupby(["size_kb", "file_type", "label"]).size().unstack(fill_value=0)
    balanced_all = bool((bal_ct[0] == bal_ct[1]).all())

    ng_ct = df.groupby(["size_kb", "file_type"])["source_file"].nunique()
    min_ng = int(ng_ct.min())

    # Check every segment file exists and matches size_bytes
    # (also compute Shannon entropy across all segments in one pass!)
    entropies = np.empty(len(df), dtype=np.float64)
    disk_errors = 0
    for i, row in enumerate(df.itertuples(index=False)):
        p = ROOT / row.segment_path
        if not p.exists() or p.stat().st_size != int(row.size_bytes):
            disk_errors += 1
            entropies[i] = np.nan
            continue
        entropies[i] = shannon_entropy_bytes(p.read_bytes())

    df["shannon_entropy"] = entropies

    quality = {
        "total_raw_files": int(len(raw_df)),
        "total_segments": int(len(df)),
        "null_required_cells": null_req,
        "duplicate_sha256_global": dup_global,
        "duplicate_sha256_within_size": dup_within,
        "balanced_every_size_and_type": balanced_all,
        "min_source_groups_per_size_type": min_ng,
        "disk_checked": int(len(df)),
        "disk_errors": disk_errors,
        "methods_present": sorted(df["method"].unique().tolist()),
        "sizes_kb_present": sorted(int(x) for x in df["size_kb"].unique().tolist()),
    }
    quality_path.write_text(json.dumps(quality, indent=2, ensure_ascii=False), encoding="utf-8")

    # Assertions
    assert null_req == 0, f"Found {null_req} null values in required columns"
    assert dup_within == 0, f"Found {dup_within} duplicate SHA-256 within segment sizes"
    assert balanced_all, "Classes are not balanced 50/50 in every (size_kb, file_type)"
    assert min_ng >= 10, f"Min source groups per (size_kb, file_type) is {min_ng} < 10"
    assert disk_errors == 0, f"Found {disk_errors} missing or mismatched segment files on disk"

    # Entropy summaries
    ent_by_ft = (
        df.groupby(["size_kb", "file_type", "class_name"])["shannon_entropy"]
        .agg(["count", "mean", "std", "min", "max"])
        .reset_index()
    )
    ent_by_method = (
        df.groupby(["size_kb", "method", "class_name"])["shannon_entropy"]
        .agg(["count", "mean", "std", "min", "max"])
        .reset_index()
    )
    ent_by_ft.to_csv(eda_dir / "eda_entropy_summary.csv", index=False)
    ent_by_method.to_csv(eda_dir / "eda_entropy_by_method.csv", index=False)

    # Plots
    plot_segment_counts(df, eda_dir / "eda_segment_counts.png")
    plot_entropy_64kb(df[df["size_kb"] == 64], eda_dir / "eda_entropy_64kb.png")
    plot_compression_ratio(comp_df, eda_dir / "eda_compression_ratio.png")

    # Markdown report
    write_eda_markdown(eda_doc, raw_df, df, dedup_stats, quality, ent_by_ft, ent_by_method, comp_df)

    print("EDA & Quality Checks PASSED!", flush=True)
    print(json.dumps(quality, indent=2, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
