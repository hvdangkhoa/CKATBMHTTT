"""Bước 4: Chạy toàn bộ ma trận thí nghiệm cho đề tài DT083.

Gồm:
1. Baseline: Shannon entropy theo ngưỡng (chọn trên tập train mỗi fold), FIPS-140-2, HEDGE (gamma = 0, 1, 2).
2. Tái lập ML (Bảng 4): RF (n_estimators=100, max_depth=10), XGBoost (lr=0.01, max_depth=4, subsample=0.6), SVC (RBF).
   Chạy 10-fold lặp 3 lần (30 folds) trên cả hai cách chia:
   - Split A (paper): RepeatedStratifiedKFold(n_splits=10, n_repeats=3)
   - Split B (group): StratifiedGroupKFold(n_splits=10, shuffle=True) x 3 repeats theo source_file (chống rò rỉ)
3. Ablation (Bảng 7): Entropy; +Chi_score; +Monobit; All 9 (paper); All 13 (Bảng 3) trên cả Split A & Split B.

Xuất toàn bộ raw fold metrics, summary CSV, out-of-fold predictions và log cấu hình vào results/experiments/.
"""

from __future__ import annotations

import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
import yaml
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import RepeatedStratifiedKFold, StratifiedGroupKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import MinMaxScaler
from sklearn.svm import SVC
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT / "Code") not in sys.path:
    sys.path.insert(0, str(ROOT / "Code"))

from features.extractor import ABLATION_SETS, ALL_13_FEATURES, PAPER_SELECTED_FEATURES

CONFIG_PATH = ROOT / "Code" / "config.yaml"
FEATURES_CSV = ROOT / "Code" / "data" / "features_all.csv"
OUT_DIR = ROOT / "results" / "experiments"


def iter_cv_splits(
    split_mode: str,
    X: np.ndarray,
    y: np.ndarray,
    groups: np.ndarray,
    seed: int,
    n_splits: int = 10,
    n_repeats: int = 3,
):
    """Sinh (repeat_idx, fold_idx, train_idx, test_idx) cho Split A hoặc Split B."""
    if split_mode == "split_A_paper":
        rskf = RepeatedStratifiedKFold(n_splits=n_splits, n_repeats=n_repeats, random_state=seed)
        for k, (tr, te) in enumerate(rskf.split(X, y)):
            rep = k // n_splits
            fld = k % n_splits
            yield rep, fld, tr, te
    elif split_mode == "split_B_group":
        for rep in range(n_repeats):
            sgkf = StratifiedGroupKFold(n_splits=n_splits, shuffle=True, random_state=seed + rep)
            for fld, (tr, te) in enumerate(sgkf.split(X, y, groups)):
                # Xác nhận tuyệt đối không có rò rỉ tệp gốc giữa train và test
                assert set(groups[tr]).isdisjoint(set(groups[te])), "DATA LEAKAGE DETECTED IN SPLIT B!"
                yield rep, fld, tr, te
    else:
        raise ValueError(f"Unknown split_mode: {split_mode}")


def eval_predictions(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    return {
        "precision": float(precision_score(y_true, y_pred, zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, zero_division=0)),
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "f1": float(f1_score(y_true, y_pred, zero_division=0)),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
        "tp": int(tp),
        "fpr": float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0,
    }


def fit_entropy_threshold(ent_train: np.ndarray, y_train: np.ndarray) -> float:
    """Chọn ngưỡng Shannon entropy tối ưu F1 chỉ trên tập train (vector hóa chính xác)."""
    order = np.argsort(ent_train)
    ent_sorted = ent_train[order]
    y_sorted = y_train[order]
    n = y_sorted.size
    total_pos = int(y_sorted.sum())
    if total_pos == 0:
        return float(ent_sorted[-1] + 1.0)

    # Với ngưỡng t = ent_sorted[i], các mẫu >= i được dự đoán là 1
    pos_before = np.empty(n, dtype=np.int64)
    pos_before[0] = 0
    np.cumsum(y_sorted[:-1], out=pos_before[1:])
    tp = total_pos - pos_before
    pred_pos = n - np.arange(n, dtype=np.int64)
    denom = pred_pos + total_pos
    f1s = np.where(denom > 0, (2.0 * tp) / denom, 0.0)

    # Chỉ xét vị trí đầu tiên của mỗi giá trị entropy phân biệt
    valid = np.empty(n, dtype=bool)
    valid[0] = True
    valid[1:] = ent_sorted[1:] != ent_sorted[:-1]
    valid_idx = np.flatnonzero(valid)
    best_i = valid_idx[int(np.argmax(f1s[valid_idx]))]
    return float(ent_sorted[best_i])


def make_model(model_name: str, seed: int):
    if model_name == "RF":
        return RandomForestClassifier(
            n_estimators=100,
            max_depth=10,
            random_state=seed,
            n_jobs=4,
        )
    if model_name == "XGBoost":
        return XGBClassifier(
            learning_rate=0.01,
            max_depth=4,
            subsample=0.6,
            objective="binary:logistic",
            eval_metric="logloss",
            random_state=seed,
            n_jobs=4,
        )
    if model_name == "SVC":
        return Pipeline([
            ("scaler", MinMaxScaler()),
            ("svc", SVC(kernel="rbf", random_state=seed)),
        ])
    raise ValueError(f"Unknown model: {model_name}")


def run_baselines(df: pd.DataFrame, seed: int) -> tuple[pd.DataFrame, pd.DataFrame]:
    print("\n[1/3] Running Baselines (EntropyThreshold, FIPS-140-2, HEDGE g=0,1,2)...", flush=True)
    fold_rows: list[dict] = []
    oof_rows: list[dict] = []

    sizes = sorted(df["size_kb"].unique())
    ftypes = sorted(df["file_type"].unique()) + ["All"]

    for split_mode in ("split_A_paper", "split_B_group"):
        for sz in sizes:
            df_sz = df[df["size_kb"] == sz].reset_index(drop=True)
            for ft in ftypes:
                sub = df_sz if ft == "All" else df_sz[df_sz["file_type"] == ft].reset_index(drop=True)
                ent = sub["Entropy"].values
                chi = sub["Chi_score"].values
                fips = sub["Fips_out"].values.astype(np.int32)
                y = sub["label"].values.astype(np.int32)
                groups = sub["source_file"].values
                X_dummy = ent.reshape(-1, 1)

                # Lưu OOF cho tập All
                oof_store = {}
                if ft == "All":
                    for bname in ["EntropyThreshold", "FIPS-140-2", "HEDGE_g0", "HEDGE_g1", "HEDGE_g2"]:
                        oof_store[bname] = np.full((3, len(sub)), -1, dtype=np.int32)

                for rep, fld, tr, te in iter_cv_splits(split_mode, X_dummy, y, groups, seed):
                    # 1. Entropy threshold tuned strictly on train fold
                    t0 = time.perf_counter()
                    thresh = fit_entropy_threshold(ent[tr], y[tr])
                    t1 = time.perf_counter()
                    pred_ent = (ent[te] >= thresh).astype(np.int32)
                    t2 = time.perf_counter()
                    m = eval_predictions(y[te], pred_ent)
                    fold_rows.append({
                        "split": split_mode, "size_kb": int(sz), "file_type": ft,
                        "model": "EntropyThreshold", "repeat": rep, "fold": fld,
                        "threshold": thresh, "fit_time_s": t1 - t0, "predict_time_s": t2 - t1,
                        **m,
                    })
                    if ft == "All":
                        oof_store["EntropyThreshold"][rep, te] = pred_ent

                    # 2. FIPS-140-2 & HEDGE gamma=0,1,2
                    rules = [
                        ("FIPS-140-2", fips[te]),
                        ("HEDGE_g0", ((fips[te] == 1) & (chi[te] < 255.0 + 22.0 * 0)).astype(np.int32)),
                        ("HEDGE_g1", ((fips[te] == 1) & (chi[te] < 255.0 + 22.0 * 1)).astype(np.int32)),
                        ("HEDGE_g2", ((fips[te] == 1) & (chi[te] < 255.0 + 22.0 * 2)).astype(np.int32)),
                    ]
                    for rname, rpred in rules:
                        m = eval_predictions(y[te], rpred)
                        fold_rows.append({
                            "split": split_mode, "size_kb": int(sz), "file_type": ft,
                            "model": rname, "repeat": rep, "fold": fld,
                            "threshold": np.nan, "fit_time_s": 0.0, "predict_time_s": 0.0,
                            **m,
                        })
                        if ft == "All":
                            oof_store[rname][rep, te] = rpred

                if ft == "All":
                    for bname, preds_mat in oof_store.items():
                        for rep in range(3):
                            for i in range(len(sub)):
                                oof_rows.append({
                                    "split": split_mode,
                                    "size_kb": int(sz),
                                    "model": bname,
                                    "repeat": rep,
                                    "segment_id": sub["segment_id"].iloc[i],
                                    "source_file": sub["source_file"].iloc[i],
                                    "file_type": sub["file_type"].iloc[i],
                                    "method": sub["method"].iloc[i],
                                    "label": int(y[i]),
                                    "y_pred": int(preds_mat[rep, i]),
                                })

    fold_df = pd.DataFrame(fold_rows)
    oof_df = pd.DataFrame(oof_rows)
    print(f"  Baselines done: {len(fold_df)} fold evaluations.", flush=True)
    return fold_df, oof_df


def run_ml_models(df: pd.DataFrame, seed: int) -> tuple[pd.DataFrame, pd.DataFrame]:
    print("\n[2/3] Running ML models (RF, XGBoost, SVC) on 9 paper features (Split A vs Split B)...", flush=True)
    fold_rows: list[dict] = []
    oof_rows: list[dict] = []

    sizes = sorted(df["size_kb"].unique())
    ftypes = sorted(df["file_type"].unique()) + ["All"]
    models = ["RF", "XGBoost", "SVC"]

    t_all = time.perf_counter()
    for split_mode in ("split_A_paper", "split_B_group"):
        for sz in sizes:
            df_sz = df[df["size_kb"] == sz].reset_index(drop=True)
            for ft in ftypes:
                sub = df_sz if ft == "All" else df_sz[df_sz["file_type"] == ft].reset_index(drop=True)
                X = sub[PAPER_SELECTED_FEATURES].values.astype(np.float64)
                y = sub["label"].values.astype(np.int32)
                groups = sub["source_file"].values

                for mname in models:
                    oof_mat = np.full((3, len(sub)), -1, dtype=np.int32) if ft == "All" else None
                    for rep, fld, tr, te in iter_cv_splits(split_mode, X, y, groups, seed):
                        clf = make_model(mname, seed=seed + rep)
                        t0 = time.perf_counter()
                        clf.fit(X[tr], y[tr])
                        t1 = time.perf_counter()
                        y_pred = clf.predict(X[te]).astype(np.int32)
                        t2 = time.perf_counter()

                        metrics = eval_predictions(y[te], y_pred)
                        fold_rows.append({
                            "split": split_mode,
                            "size_kb": int(sz),
                            "file_type": ft,
                            "model": mname,
                            "repeat": rep,
                            "fold": fld,
                            "fit_time_s": t1 - t0,
                            "predict_time_s": t2 - t1,
                            **metrics,
                        })
                        if oof_mat is not None:
                            oof_mat[rep, te] = y_pred

                    if oof_mat is not None:
                        for rep in range(3):
                            for i in range(len(sub)):
                                oof_rows.append({
                                    "split": split_mode,
                                    "size_kb": int(sz),
                                    "model": mname,
                                    "repeat": rep,
                                    "segment_id": sub["segment_id"].iloc[i],
                                    "source_file": sub["source_file"].iloc[i],
                                    "file_type": sub["file_type"].iloc[i],
                                    "method": sub["method"].iloc[i],
                                    "label": int(y[i]),
                                    "y_pred": int(oof_mat[rep, i]),
                                })

            print(
                f"  finished {split_mode} | size={sz:>4} KB ({time.perf_counter()-t_all:.1f}s)",
                flush=True,
            )

    fold_df = pd.DataFrame(fold_rows)
    oof_df = pd.DataFrame(oof_rows)
    print(f"  ML models done: {len(fold_df)} fold evaluations.", flush=True)
    return fold_df, oof_df


def run_ablation(df: pd.DataFrame, seed: int) -> pd.DataFrame:
    print("\n[3/3] Running Ablation (RF on All file types, 5 feature sets, Split A vs Split B)...", flush=True)
    ablation_order = [
        ("1_Entropy", ABLATION_SETS["set1_entropy"]),
        ("2_Entropy+Chi", ABLATION_SETS["set2_entropy_chi"]),
        ("3_Entropy+Chi+Monobit", ABLATION_SETS["set3_entropy_chi_monobit"]),
        ("4_All_Paper9", ABLATION_SETS["set4_paper9"]),
        ("5_All_Table3_13", ABLATION_SETS["set5_all13"]),
    ]
    rows: list[dict] = []
    sizes = sorted(df["size_kb"].unique())

    for split_mode in ("split_A_paper", "split_B_group"):
        for sz in sizes:
            sub = df[df["size_kb"] == sz].reset_index(drop=True)
            y = sub["label"].values.astype(np.int32)
            groups = sub["source_file"].values

            for aset_name, cols in ablation_order:
                X = sub[cols].values.astype(np.float64)
                for rep, fld, tr, te in iter_cv_splits(split_mode, X, y, groups, seed):
                    clf = make_model("RF", seed=seed + rep)
                    t0 = time.perf_counter()
                    clf.fit(X[tr], y[tr])
                    t1 = time.perf_counter()
                    y_pred = clf.predict(X[te]).astype(np.int32)
                    t2 = time.perf_counter()

                    metrics = eval_predictions(y[te], y_pred)
                    rows.append({
                        "split": split_mode,
                        "size_kb": int(sz),
                        "feature_set": aset_name,
                        "n_features": len(cols),
                        "repeat": rep,
                        "fold": fld,
                        "fit_time_s": t1 - t0,
                        "predict_time_s": t2 - t1,
                        **metrics,
                    })
    ab_df = pd.DataFrame(rows)
    print(f"  Ablation done: {len(ab_df)} fold evaluations.", flush=True)
    return ab_df


def summarize_folds(df: pd.DataFrame, group_cols: list[str]) -> pd.DataFrame:
    agg = df.groupby(group_cols).agg(
        n_folds=("f1", "count"),
        precision_mean=("precision", "mean"),
        precision_std=("precision", "std"),
        recall_mean=("recall", "mean"),
        recall_std=("recall", "std"),
        accuracy_mean=("accuracy", "mean"),
        accuracy_std=("accuracy", "std"),
        f1_mean=("f1", "mean"),
        f1_std=("f1", "std"),
        fpr_mean=("fpr", "mean"),
        fpr_std=("fpr", "std"),
        tn_sum=("tn", "sum"),
        fp_sum=("fp", "sum"),
        fn_sum=("fn", "sum"),
        tp_sum=("tp", "sum"),
        fit_time_mean_s=("fit_time_s", "mean"),
        predict_time_mean_s=("predict_time_s", "mean"),
    ).reset_index()
    return agg


def main() -> None:
    cfg = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8"))
    seed = int(cfg["seed"])
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    df = pd.read_csv(FEATURES_CSV)
    print(f"Loaded features_all.csv: {df.shape}", flush=True)
    t0 = time.perf_counter()

    # 1. Baselines
    base_folds, base_oof = run_baselines(df, seed)
    base_folds.to_csv(OUT_DIR / "baseline_fold_metrics.csv", index=False)
    base_oof.to_csv(OUT_DIR / "baseline_oof_predictions.csv", index=False)
    base_sum = summarize_folds(base_folds, ["split", "size_kb", "file_type", "model"])
    base_sum.to_csv(OUT_DIR / "baseline_summary.csv", index=False)

    # 2. ML Models
    ml_folds, ml_oof = run_ml_models(df, seed)
    ml_folds.to_csv(OUT_DIR / "ml_fold_metrics.csv", index=False)
    ml_oof.to_csv(OUT_DIR / "ml_oof_predictions.csv", index=False)
    ml_sum = summarize_folds(ml_folds, ["split", "size_kb", "file_type", "model"])
    ml_sum.to_csv(OUT_DIR / "ml_summary.csv", index=False)

    # 3. Ablation
    ab_folds = run_ablation(df, seed)
    ab_folds.to_csv(OUT_DIR / "ablation_fold_metrics.csv", index=False)
    ab_sum = summarize_folds(ab_folds, ["split", "size_kb", "feature_set", "n_features"])
    ab_sum.to_csv(OUT_DIR / "ablation_summary.csv", index=False)

    # Save experiment run log
    log = {
        "completed_at_utc": datetime.now(timezone.utc).isoformat(),
        "wall_time_s": round(time.perf_counter() - t0, 2),
        "seed": seed,
        "n_splits": 10,
        "n_repeats": 3,
        "features_paper9": PAPER_SELECTED_FEATURES,
        "features_all13": ALL_13_FEATURES,
        "models": {
            "RF": {"n_estimators": 100, "max_depth": 10},
            "XGBoost": {"learning_rate": 0.01, "max_depth": 4, "subsample": 0.6},
            "SVC": {"kernel": "rbf", "scaler": "MinMaxScaler (inside fold pipeline)"},
        },
        "rows_in_features_all": int(len(df)),
        "outputs": [
            "baseline_fold_metrics.csv",
            "baseline_summary.csv",
            "baseline_oof_predictions.csv",
            "ml_fold_metrics.csv",
            "ml_summary.csv",
            "ml_oof_predictions.csv",
            "ablation_fold_metrics.csv",
            "ablation_summary.csv",
        ],
    }
    (OUT_DIR / "experiment_run_log.json").write_text(
        json.dumps(log, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"\nALL STEP 4 EXPERIMENTS COMPLETED in {log['wall_time_s']}s!", flush=True)


if __name__ == "__main__":
    main()
