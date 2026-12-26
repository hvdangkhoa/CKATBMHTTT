"""Integration tests cho đường ống mã hóa/nén -> cắt đoạn -> trích xuất đặc trưng."""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT / "Code") not in sys.path:
    sys.path.insert(0, str(ROOT / "Code"))

from data_pipeline.build_dataset import compress_bytes, encrypt_bytes
from features.extractor import ALL_13_FEATURES, PAPER_SELECTED_FEATURES, extract_features, extract_features_from_file


def test_end_to_end_encrypt_compress_extract(tmp_path: Path):
    # Tạo tệp văn bản có cấu trúc lặp nhưng đủ lớn để nén vẫn >= 64 KB
    rng = np.random.default_rng(123)
    vocab = [f"word_{i:04d} " for i in range(4000)]
    text = "".join(vocab[i] for i in rng.integers(0, len(vocab), size=120_000)).encode("utf-8")

    # Kiểm tra mã hóa AES-128/192/256 & Camellia-128/192/256
    for method in ["aes128", "aes192", "aes256", "camellia128", "camellia192", "camellia256"]:
        enc = encrypt_bytes(text, method, seed=42, source_id="integ_01")
        assert len(enc) >= 65536
        seg_path = tmp_path / f"{method}.bin"
        seg_path.write_bytes(enc[:65536])
        feats = extract_features_from_file(seg_path)
        assert list(feats.keys()) == ALL_13_FEATURES
        assert all(np.isfinite(v) for v in feats.values())
        assert feats["Entropy"] > 7.98

    # Kiểm tra nén ZIP, BZIP2, GZIP
    for method in ["zip", "bzip2", "gzip"]:
        comp = compress_bytes(text, method, "sample.txt")
        assert len(comp) >= 65536
        feats = extract_features(comp[:65536], feature_set=PAPER_SELECTED_FEATURES)
        assert len(feats) == 9
        assert all(np.isfinite(v) for v in feats.values())


def test_manifest_sample_integration():
    manifest = ROOT / "Code" / "data" / "manifest.csv"
    if not manifest.exists():
        pytest.skip("manifest.csv chưa tồn tại")

    df = pd.read_csv(manifest)
    # Kiểm tra đại diện 1 mẫu nén + 1 mẫu mã hóa ở 64 KB
    for label in (0, 1):
        row = df[(df["size_kb"] == 64) & (df["label"] == label)].iloc[0]
        feats = extract_features_from_file(ROOT / row["segment_path"])
        assert len(feats) == 13
        assert all(np.isfinite(v) for v in feats.values())
