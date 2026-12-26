"""Benchmark tốc độ đơn luồng (trích đặc trưng, dự đoán, tổng/đoạn: mean, std, p95),
đo mức tiêu thụ CPU và RAM, đồng thời lưu mô hình RF 64 KB (huấn luyện toàn tập) cho demo Bước 6.
"""

from __future__ import annotations

import ctypes
import json
import os
import sys
import time
import tracemalloc
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import yaml
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import MinMaxScaler
from sklearn.svm import SVC
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT / "Code") not in sys.path:
    sys.path.insert(0, str(ROOT / "Code"))

from features.extractor import PAPER_SELECTED_FEATURES, extract_features_timed

CONFIG_PATH = ROOT / "Code" / "config.yaml"
MANIFEST_CSV = ROOT / "Code" / "data" / "manifest.csv"
FEATURES_CSV = ROOT / "Code" / "data" / "features_all.csv"
OUT_DIR = ROOT / "results" / "evaluation"
MODEL_DIR = ROOT / "Code" / "models"


class PROCESS_MEMORY_COUNTERS(ctypes.Structure):
    _fields_ = [
        ("cb", ctypes.c_ulong),
        ("PageFaultCount", ctypes.c_ulong),
        ("PeakWorkingSetSize", ctypes.c_size_t),
        ("WorkingSetSize", ctypes.c_size_t),
        ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
        ("QuotaPagedPoolUsage", ctypes.c_size_t),
        ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
        ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
        ("PagefileUsage", ctypes.c_size_t),
        ("PeakPagefileUsage", ctypes.c_size_t),
    ]


def get_rss_mb() -> tuple[float, float]:
    """Trả về (WorkingSetSize_MB, PeakWorkingSetSize_MB) trên Windows bằng Win32 API (64-bit safe)."""
    if os.name == "nt":
        from ctypes import wintypes
        pmc = PROCESS_MEMORY_COUNTERS()
        pmc.cb = ctypes.sizeof(pmc)
        k32 = ctypes.windll.kernel32
        k32.GetCurrentProcess.restype = wintypes.HANDLE
        psapi = ctypes.windll.psapi
        psapi.GetProcessMemoryInfo.argtypes = [
            wintypes.HANDLE,
            ctypes.POINTER(PROCESS_MEMORY_COUNTERS),
            wintypes.DWORD,
        ]
        psapi.GetProcessMemoryInfo.restype = wintypes.BOOL
        if psapi.GetProcessMemoryInfo(k32.GetCurrentProcess(), ctypes.byref(pmc), pmc.cb):
            return pmc.WorkingSetSize / (1024 ** 2), pmc.PeakWorkingSetSize / (1024 ** 2)
    return 0.0, 0.0


def main() -> None:
    cfg = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8"))
    seed = int(cfg["seed"])
    sizes = [int(s) for s in cfg["segment_sizes_kb"]]

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    manifest = pd.read_csv(MANIFEST_CSV)
    feats_df = pd.read_csv(FEATURES_CSV)

    rng = np.random.default_rng(seed)
    speed_rows: list[dict] = []
    breakdown_rows: list[dict] = []

    tracemalloc.start()
    rss_start, _ = get_rss_mb()

    for sz in sizes:
        sub_f = feats_df[feats_df["size_kb"] == sz].reset_index(drop=True)
        sub_m = manifest[manifest["size_kb"] == sz].reset_index(drop=True)
        X = sub_f[PAPER_SELECTED_FEATURES].values.astype(np.float64)
        y = sub_f["label"].values.astype(np.int32)

        # Huấn luyện 3 mô hình trên toàn bộ dữ liệu kích thước sz (đơn luồng n_jobs=1 để đo chuẩn)
        models = {
            "RF": RandomForestClassifier(n_estimators=100, max_depth=10, random_state=seed, n_jobs=1),
            "XGBoost": XGBClassifier(
                learning_rate=0.01, max_depth=4, subsample=0.6,
                objective="binary:logistic", eval_metric="logloss", random_state=seed, n_jobs=1,
            ),
            "SVC": Pipeline([("scaler", MinMaxScaler()), ("svc", SVC(kernel="rbf", random_state=seed))]),
        }
        fit_times: dict[str, float] = {}
        for mname, clf in models.items():
            t0 = time.perf_counter()
            clf.fit(X, y)
            fit_times[mname] = time.perf_counter() - t0

        # Lưu mô hình RF 64 KB cho demo Bước 6
        if sz == 64:
            joblib.dump(
                {
                    "model": models["RF"],
                    "features": PAPER_SELECTED_FEATURES,
                    "size_kb": 64,
                    "seed": seed,
                },
                MODEL_DIR / "rf_64kb.joblib",
            )

        # Chọn 60 đoạn đại diện (5 nén + 5 mã hóa cho mỗi loại tệp) để đo tốc độ đơn luồng
        sample_paths: list[Path] = []
        for ft in sorted(sub_m["file_type"].unique()):
            for lbl in (0, 1):
                cand = sub_m[(sub_m["file_type"] == ft) & (sub_m["label"] == lbl)]["segment_path"].tolist()
                chosen = rng.choice(cand, size=min(5, len(cand)), replace=False)
                sample_paths.extend(ROOT / p for p in chosen)

        # Đọc trước vào RAM để đo thuần tốc độ xử lý (không lẫn disk seek ngẫu nhiên)
        sample_blobs = [p.read_bytes() for p in sample_paths]
        n_samples = len(sample_blobs)

        # Warm-up 2 đoạn
        for blob in sample_blobs[:2]:
            f_warm, _ = extract_features_timed(blob)
            x_warm = np.array([[f_warm[k] for k in PAPER_SELECTED_FEATURES]], dtype=np.float64)
            for clf in models.values():
                clf.predict(x_warm)

        ext_ms = np.empty(n_samples, dtype=np.float64)
        pred_ms: dict[str, np.ndarray] = {m: np.empty(n_samples, dtype=np.float64) for m in models}
        comp_times = {
            "byte_stats_ms": [],
            "fips_ms": [],
            "nist_freq_ms": [],
            "nist_block_ms": [],
            "nist_cusum_ms": [],
            "nist_overlap_ms": [],
        }

        cpu_t0 = time.process_time()
        wall_t0 = time.perf_counter()
        for i, blob in enumerate(sample_blobs):
            fdict, tdict = extract_features_timed(blob)
            ext_ms[i] = tdict["total_s"] * 1000.0
            for k in comp_times:
                comp_times[k].append(tdict[k.replace("_ms", "_s")] * 1000.0)
            x_row = np.array([[fdict[k] for k in PAPER_SELECTED_FEATURES]], dtype=np.float64)
            for mname, clf in models.items():
                tp0 = time.perf_counter()
                clf.predict(x_row)
                pred_ms[mname][i] = (time.perf_counter() - tp0) * 1000.0

        wall_elapsed = time.perf_counter() - wall_t0
        cpu_elapsed = time.process_time() - cpu_t0
        cpu_util_pct = (cpu_elapsed / wall_elapsed * 100.0) if wall_elapsed > 0 else 0.0
        rss_cur, rss_peak = get_rss_mb()
        _, py_peak_bytes = tracemalloc.get_traced_memory()

        breakdown_rows.append({
            "size_kb": sz,
            "n_samples": n_samples,
            **{f"{k}_mean": round(float(np.mean(v)), 3) for k, v in comp_times.items()},
            "total_extract_mean_ms": round(float(np.mean(ext_ms)), 3),
            "total_extract_std_ms": round(float(np.std(ext_ms)), 3),
            "total_extract_p95_ms": round(float(np.percentile(ext_ms, 95)), 3),
        })

        for mname in models:
            tot_ms = ext_ms + pred_ms[mname]
            speed_rows.append({
                "size_kb": sz,
                "model": mname,
                "n_samples": n_samples,
                "fit_full_time_s": round(fit_times[mname], 4),
                "extract_mean_ms": round(float(np.mean(ext_ms)), 3),
                "extract_std_ms": round(float(np.std(ext_ms)), 3),
                "extract_p95_ms": round(float(np.percentile(ext_ms, 95)), 3),
                "predict_mean_ms": round(float(np.mean(pred_ms[mname])), 4),
                "predict_std_ms": round(float(np.std(pred_ms[mname])), 4),
                "predict_p95_ms": round(float(np.percentile(pred_ms[mname], 95)), 4),
                "total_mean_ms": round(float(np.mean(tot_ms)), 3),
                "total_std_ms": round(float(np.std(tot_ms)), 3),
                "total_p95_ms": round(float(np.percentile(tot_ms, 95)), 3),
                "throughput_seg_per_s": round(1000.0 / float(np.mean(tot_ms)), 2),
                "cpu_util_single_thread_pct": round(cpu_util_pct, 1),
                "rss_mb": round(rss_cur, 2),
                "peak_rss_mb": round(rss_peak, 2),
                "py_tracemalloc_peak_mb": round(py_peak_bytes / (1024 ** 2), 2),
            })
        print(
            f"  Bench {sz:>4} KB | extract={np.mean(ext_ms):.2f}ms (p95={np.percentile(ext_ms,95):.2f}ms) "
            f"| RF_pred={np.mean(pred_ms['RF']):.3f}ms | RSS={rss_cur:.1f}MB",
            flush=True,
        )

    tracemalloc.stop()
    pd.DataFrame(speed_rows).to_csv(OUT_DIR / "speed_resource_benchmark.csv", index=False)
    pd.DataFrame(breakdown_rows).to_csv(OUT_DIR / "feature_timing_breakdown.csv", index=False)
    print(f"Saved speed benchmarks -> {OUT_DIR}", flush=True)


if __name__ == "__main__":
    main()
