"""Kiểm chứng tái lập trực tiếp trên 5 bộ CSV đặc trưng gốc trong repo tác giả
(Code/third_party/Ransomware_analysis/datasets/final{64..1024}.zip) cho tập All (RF, XGBoost, SVC).
"""

from __future__ import annotations

import json
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import RepeatedStratifiedKFold, cross_validate
from sklearn.svm import SVC
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]
REPO_DS = ROOT / "Code" / "third_party" / "Ransomware_analysis" / "datasets"
OUT_CSV = ROOT / "results" / "experiments" / "paper_csv_replication.csv"


def check_monobit(x: str, g: float = 0.0) -> int:
    for item in json.loads(x):
        if not (9725 - 9725 * g <= int(item) <= 10275 + 10275 * g):
            return 0
    return 1


def parse_author_csv(df: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
    dfr = df.copy()
    dfr["Monobit_"] = dfr["Monobit"].apply(lambda x: check_monobit(x, 0.0))
    dfr["Block_freq"] = dfr["Block Frequency"].apply(lambda x: sum(float(i) for i in eval(x)[0]))
    dfr["Freq_average"] = dfr["Frequency"].apply(lambda x: sum(float(i) for i in eval(x)[0]))
    dfr["Cumu_sum"] = dfr["Cumulative Sums"].apply(lambda x: sum(float(i) for i in eval(x)[0]))
    dfr["Ov_temp"] = dfr["Overlapping Template"].apply(lambda x: sum(float(i) for i in eval(x)[0]))

    feat_cols = [
        "Entropy",
        "Chi-score",
        "Monobit_",
        "jarque-bera",
        "shapiro",
        "Block_freq",
        "Freq_average",
        "Cumu_sum",
        "Ov_temp",
    ]
    X_df = dfr[feat_cols].astype(np.float64)
    # Min-max normalization as in author's notebook
    denom = (X_df.max() - X_df.min()).replace(0, 1.0)
    X_df = (X_df - X_df.min()) / denom
    y = dfr["Filetype"].values.astype(np.int32)
    return X_df.values, y


def main() -> None:
    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    rows = []
    cv = RepeatedStratifiedKFold(n_splits=10, n_repeats=3, random_state=1)

    for sz in [64, 128, 256, 512, 1024]:
        zp = REPO_DS / f"final{sz}.zip"
        with zipfile.ZipFile(zp) as zf:
            df = pd.read_csv(zf.open(f"final{sz}.csv"))
        X, y = parse_author_csv(df)

        models = {
            "RF": RandomForestClassifier(n_estimators=100, max_depth=10, random_state=1, n_jobs=4),
            "XGBoost": XGBClassifier(
                learning_rate=0.01, max_depth=4, subsample=0.6,
                objective="binary:logistic", eval_metric="logloss", random_state=1, n_jobs=4,
            ),
            "SVC": SVC(kernel="rbf"),
        }
        for mname, clf in models.items():
            scores = cross_validate(
                clf, X, y,
                scoring=["precision", "recall", "accuracy", "f1"],
                cv=cv,
                n_jobs=1,
            )
            rows.append({
                "size_kb": sz,
                "n_rows": len(df),
                "model": mname,
                "precision_mean": float(np.mean(scores["test_precision"])),
                "precision_std": float(np.std(scores["test_precision"])),
                "recall_mean": float(np.mean(scores["test_recall"])),
                "recall_std": float(np.std(scores["test_recall"])),
                "accuracy_mean": float(np.mean(scores["test_accuracy"])),
                "accuracy_std": float(np.std(scores["test_accuracy"])),
                "f1_mean": float(np.mean(scores["test_f1"])),
                "f1_std": float(np.std(scores["test_f1"])),
            })
            print(
                f"Author CSV {sz:>4} KB | {mname:>7} | F1={rows[-1]['f1_mean']:.4f} +/- {rows[-1]['f1_std']:.4f}",
                flush=True,
            )

    pd.DataFrame(rows).to_csv(OUT_CSV, index=False)
    print(f"Saved {OUT_CSV}")


if __name__ == "__main__":
    main()
