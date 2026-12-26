"""Demo CLI phân loại một tệp (ENCRYPTED vs COMPRESSED/BENIGN) bằng mô hình RF 64 KB.

Ví dụ chạy:
    python Code/demo/classify_file.py Code/sandbox/segments/64kb/<ten_doan>.bin
    python Code/demo/classify_file.py <duong_dan_tep_bat_ky> --max-segments 5
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

import joblib
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT / "Code") not in sys.path:
    sys.path.insert(0, str(ROOT / "Code"))

from features.extractor import MIN_SEGMENT_BYTES, SegmentValidationError, extract_features_timed

DEFAULT_MODEL_PATH = ROOT / "Code" / "models" / "rf_64kb.joblib"


def classify_file(
    file_path: Path,
    model_path: Path = DEFAULT_MODEL_PATH,
    segment_kb: int = 64,
    max_segments: int = 5,
) -> dict:
    if not file_path.exists():
        raise FileNotFoundError(f"Không tìm thấy tệp: {file_path}")
    if not file_path.is_file():
        raise SegmentValidationError(f"Đường dẫn không phải tệp thường: {file_path}")
    if not model_path.exists():
        raise FileNotFoundError(
            f"Không tìm thấy mô hình tại {model_path}. Hãy chạy Code/evaluation/benchmark_speed.py trước."
        )

    raw = file_path.read_bytes()
    if len(raw) == 0:
        raise SegmentValidationError("Tệp rỗng (0 byte).")
    if len(raw) < MIN_SEGMENT_BYTES:
        raise SegmentValidationError(
            f"Tệp quá ngắn ({len(raw)} byte < tối thiểu {MIN_SEGMENT_BYTES} byte)."
        )

    bundle = joblib.load(model_path)
    clf = bundle["model"]
    feat_names: list[str] = bundle["features"]

    seg_bytes = segment_kb * 1024
    if len(raw) < seg_bytes:
        chunks = [raw]
        note = f"Tệp nhỏ hơn {segment_kb} KB ({len(raw)} byte); đánh giá trên toàn bộ nội dung."
    else:
        n_avail = len(raw) // seg_bytes
        n_take = min(n_avail, max_segments)
        chunks = [raw[i * seg_bytes : (i + 1) * seg_bytes] for i in range(n_take)]
        note = f"Lấy mẫu {n_take}/{n_avail} đoạn kích thước {segment_kb} KB."

    seg_results = []
    for idx, chunk in enumerate(chunks):
        fdict, timings = extract_features_timed(chunk)
        x_row = np.array([[fdict[k] for k in feat_names]], dtype=np.float64)
        tp0 = time.perf_counter()
        pred = int(clf.predict(x_row)[0])
        proba_enc = float(clf.predict_proba(x_row)[0][1])
        pred_ms = (time.perf_counter() - tp0) * 1000.0
        ext_ms = timings["total_s"] * 1000.0

        seg_results.append({
            "segment_index": idx,
            "bytes": len(chunk),
            "pred_label": pred,
            "pred_class": "ENCRYPTED" if pred == 1 else "COMPRESSED_OR_BENIGN",
            "prob_encrypted": round(proba_enc, 4),
            "entropy": round(fdict["Entropy"], 5),
            "chi_score": round(fdict["Chi_score"], 2),
            "monobit": int(fdict["Monobit"]),
            "extract_ms": round(ext_ms, 2),
            "predict_ms": round(pred_ms, 3),
            "total_ms": round(ext_ms + pred_ms, 2),
        })

    avg_prob = float(np.mean([r["prob_encrypted"] for r in seg_results]))
    enc_votes = sum(r["pred_label"] for r in seg_results)
    final_label = 1 if enc_votes > len(seg_results) / 2 else 0

    return {
        "file": str(file_path),
        "file_size_bytes": len(raw),
        "model": str(model_path.name),
        "note": note,
        "final_decision": "ENCRYPTED (SUSPICIOUS)" if final_label == 1 else "COMPRESSED / BENIGN",
        "encrypted_votes": f"{enc_votes}/{len(seg_results)}",
        "mean_prob_encrypted": round(avg_prob, 4),
        "segments": seg_results,
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Demo phân loại một tệp (ENCRYPTED vs COMPRESSED/BENIGN) — Đề tài DT083"
    )
    parser.add_argument("file", type=Path, help="Đường dẫn tới tệp cần phân loại")
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL_PATH, help="Đường dẫn file .joblib")
    parser.add_argument("--segment-kb", type=int, default=64, help="Kích thước mỗi đoạn lấy mẫu (KB)")
    parser.add_argument("--max-segments", type=int, default=5, help="Số đoạn tối đa cần quét")
    parser.add_argument("--json", action="store_true", help="In kết quả dạng JSON")
    args = parser.parse_args()

    res = classify_file(
        file_path=args.file,
        model_path=args.model,
        segment_kb=args.segment_kb,
        max_segments=args.max_segments,
    )
    if args.json:
        print(json.dumps(res, indent=2, ensure_ascii=False))
    else:
        print(f"=== DT083 File Classification Demo ===")
        print(f"File          : {res['file']} ({res['file_size_bytes']:,} bytes)")
        print(f"Note          : {res['note']}")
        print(f"Decision      : {res['final_decision']} (votes={res['encrypted_votes']}, mean_p_enc={res['mean_prob_encrypted']:.4f})")
        print("-" * 78)
        for s in res["segments"]:
            print(
                f"  Seg #{s['segment_index']} | {s['pred_class']:<20} | p_enc={s['prob_encrypted']:.4f} | "
                f"H={s['entropy']:.5f} | chi2={s['chi_score']:>8.2f} | mono={s['monobit']} | "
                f"t={s['total_ms']:.1f} ms"
            )


if __name__ == "__main__":
    main()
