"""Unit tests cho bộ trích xuất 13 đặc trưng Bảng 3 và tập 9 đặc trưng bài báo."""

from __future__ import annotations

import math
import sys
from pathlib import Path

import numpy as np
import pytest

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT / "Code") not in sys.path:
    sys.path.insert(0, str(ROOT / "Code"))

from features.extractor import (
    ABLATION_SETS,
    ALL_13_FEATURES,
    PAPER_SELECTED_FEATURES,
    compute_byte_stats,
    compute_fips140_2,
    compute_nist_features,
    extract_features,
    extract_features_timed,
)


def test_constant_zero_buffer_stats():
    arr = np.zeros(65536, dtype=np.uint8)
    ent, chi, jb, sw = compute_byte_stats(arr)
    assert math.isclose(ent, 0.0, abs_tol=1e-12)
    assert chi > 1e6
    assert np.isfinite(jb) and np.isfinite(sw)

    mono, poker, run_f, long_run, fips_out = compute_fips140_2(arr)
    assert (mono, poker, run_f, long_run, fips_out) == (0, 0, 0, 0, 0)

    freq_p, block_p, cusum_p, ov_p = compute_nist_features(arr)
    assert freq_p < 1e-6
    assert block_p < 1e-6
    assert cusum_p < 1e-6


def test_perfectly_uniform_byte_histogram():
    # Mỗi giá trị 0..255 xuất hiện đúng 256 lần -> entropy = 8.0, chi_score = 0.0
    arr = np.tile(np.arange(256, dtype=np.uint8), 256)
    ent, chi, jb, sw = compute_byte_stats(arr)
    assert math.isclose(ent, 8.0, abs_tol=1e-12)
    assert math.isclose(chi, 0.0, abs_tol=1e-12)
    assert jb == 0.0
    assert sw == 1.0


def test_extract_features_keys_and_determinism():
    rng = np.random.default_rng(42)
    buf = rng.bytes(65536)

    f1 = extract_features(buf)
    f2 = extract_features(buf)
    assert list(f1.keys()) == ALL_13_FEATURES
    assert f1 == f2
    assert all(np.isfinite(v) for v in f1.values())

    f9 = extract_features(buf, feature_set=PAPER_SELECTED_FEATURES)
    assert list(f9.keys()) == PAPER_SELECTED_FEATURES
    assert len(f9) == 9


def test_ablation_sets_definitions():
    assert ABLATION_SETS["set1_entropy"] == ["Entropy"]
    assert ABLATION_SETS["set2_entropy_chi"] == ["Entropy", "Chi_score"]
    assert ABLATION_SETS["set3_entropy_chi_monobit"] == ["Entropy", "Chi_score", "Monobit"]
    assert len(ABLATION_SETS["set4_paper9"]) == 9
    assert len(ABLATION_SETS["set5_all13"]) == 13


def test_timed_extraction_returns_positive_timings():
    rng = np.random.default_rng(7)
    buf = rng.bytes(65536)
    feats, timings = extract_features_timed(buf)
    assert len(feats) == 13
    assert timings["total_s"] > 0.0
    assert all(v >= 0.0 for v in timings.values())
