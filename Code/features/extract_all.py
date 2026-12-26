"""Trích xuất toàn bộ 13 đặc trưng Bảng 3 cho toàn bộ manifest.csv
bằng đa tiến trình và lưu ra Code/data/features_all.csv cùng thống kê thời gian.
"""

from __future__ import annotations

import json
import os
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd
import yaml

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT / "Code") not in sys.path:
    sys.path.insert(0, str(ROOT / "Code"))

from features.extractor import ALL_13_FEATURES, extract_features_timed

CONFIG_PATH = ROOT / "Code" / "config.yaml"


def _process_one(args: tuple[int, str]) -> tuple[int, dict[str, float], float]:
    idx, rel_path = args
    data = (ROOT / rel_path).read_bytes()
    feats, timings = extract_features_timed(data)
    return idx, feats, timings["total_s"]


def main() -> None:
    cfg = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8"))
    manifest_path = ROOT / cfg["paths"]["manifest"]
    df = pd.read_csv(manifest_path)

    n_workers = max(1, min(8, (os.cpu_count() or 4) - 2))
    print(f"Extracting 13 features for {len(df)} segments using {n_workers} workers...", flush=True)

    tasks = [(i, p) for i, p in enumerate(df["segment_path"].tolist())]
    feat_rows: list[dict[str, float] | None] = [None] * len(df)
    times_s = np.empty(len(df), dtype=np.float64)

    t_start = time.perf_counter()
    with ProcessPoolExecutor(max_workers=n_workers) as pool:
        done = 0
        for idx, feats, elapsed in pool.map(_process_one, tasks, chunksize=64):
            feat_rows[idx] = feats
            times_s[idx] = elapsed
            done += 1
            if done % 2000 == 0 or done == len(df):
                print(f"  processed {done}/{len(df)} segments ({time.perf_counter()-t_start:.1f}s)", flush=True)

    wall_s = time.perf_counter() - t_start
    feat_df = pd.DataFrame(feat_rows, columns=ALL_13_FEATURES)

    meta_cols = [
        "segment_id",
        "source_file",
        "file_type",
        "method",
        "size_kb",
        "size_bytes",
        "label",
        "class_name",
        "sha256",
    ]
    out_df = pd.concat([df[meta_cols].reset_index(drop=True), feat_df], axis=1)
    out_df["extract_time_s"] = times_s

    # Verify no NaN / Inf
    bad = int((~np.isfinite(out_df[ALL_13_FEATURES].values)).sum())
    assert bad == 0, f"Found {bad} non-finite feature values!"

    out_csv = ROOT / "Code" / "data" / "features_all.csv"
    out_df.to_csv(out_csv, index=False)

    # Save timing summary by size_kb
    timing_summary = {
        "total_segments": int(len(df)),
        "workers": n_workers,
        "wall_time_s": round(wall_s, 3),
        "by_size_kb": {},
    }
    for sz, g in out_df.groupby("size_kb"):
        arr_t = g["extract_time_s"].values * 1000.0  # ms
        timing_summary["by_size_kb"][str(int(sz))] = {
            "count": int(len(g)),
            "mean_ms": round(float(np.mean(arr_t)), 3),
            "std_ms": round(float(np.std(arr_t)), 3),
            "p95_ms": round(float(np.percentile(arr_t, 95)), 3),
            "min_ms": round(float(np.min(arr_t)), 3),
            "max_ms": round(float(np.max(arr_t)), 3),
        }

    timing_path = ROOT / "Code" / "data" / "feature_extraction_timing.json"
    timing_path.write_text(json.dumps(timing_summary, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"\nDONE in {wall_s:.1f}s! Saved {out_csv}")
    print(json.dumps(timing_summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
