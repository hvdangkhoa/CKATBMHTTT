"""Negative & edge-case tests: file rỗng, file quá ngắn, file hỏng, dữ liệu ngẫu nhiên, archive hợp lệ."""

from __future__ import annotations

import bz2
import gzip
import io
import sys
import zipfile
from pathlib import Path

import numpy as np
import pytest

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT / "Code") not in sys.path:
    sys.path.insert(0, str(ROOT / "Code"))

from features.extractor import (
    MIN_SEGMENT_BYTES,
    SegmentValidationError,
    extract_features,
    extract_features_from_file,
)


def test_negative_empty_file_and_bytes(tmp_path: Path):
    empty = tmp_path / "empty.bin"
    empty.write_bytes(b"")
    with pytest.raises(SegmentValidationError):
        extract_features(b"")
    with pytest.raises(SegmentValidationError):
        extract_features_from_file(empty)


def test_negative_too_short_file(tmp_path: Path):
    short_buf = b"A" * (MIN_SEGMENT_BYTES - 1)
    short_file = tmp_path / "short.bin"
    short_file.write_bytes(short_buf)
    with pytest.raises(SegmentValidationError):
        extract_features(b"abc123")
    with pytest.raises(SegmentValidationError):
        extract_features_from_file(short_file)


def test_negative_missing_and_corrupted_files(tmp_path: Path):
    # 1. File không tồn tại
    with pytest.raises(FileNotFoundError):
        extract_features_from_file(tmp_path / "does_not_exist.bin")

    # 2. File ZIP bị cắt cụt / hỏng header
    corrupt_zip = tmp_path / "corrupt.zip"
    rng = np.random.default_rng(99)
    # Header PK giả + nội dung cắt cụt/hỏng
    corrupt_bytes = b"PK\x03\x04\x14\x00\x00\x00" + rng.bytes(65536 - 8)
    corrupt_zip.write_bytes(corrupt_bytes)
    with pytest.raises(zipfile.BadZipFile):
        with zipfile.ZipFile(corrupt_zip, "r") as zf:
            zf.testzip()

    # Nhưng bộ trích xuất đặc trưng trên raw bytes đủ độ dài vẫn chạy an toàn không crash/NaN
    feats = extract_features_from_file(corrupt_zip)
    assert len(feats) == 13
    assert all(np.isfinite(v) for v in feats.values())

    # 3. File GZIP hỏng
    corrupt_gz = tmp_path / "corrupt.gz"
    corrupt_gz.write_bytes(b"\x1f\x8b\x08\x00" + b"\x00" * 10000)
    with pytest.raises(Exception):
        gzip.decompress(corrupt_gz.read_bytes())
    feats_gz = extract_features_from_file(corrupt_gz)
    assert all(np.isfinite(v) for v in feats_gz.values())


def test_negative_pure_random_data():
    rng = np.random.default_rng(2025)
    random_64k = rng.bytes(65536)
    feats = extract_features(random_64k)
    assert feats["Entropy"] > 7.99
    assert 150.0 < feats["Chi_score"] < 400.0
    assert feats["Monobit"] == 1.0
    assert all(np.isfinite(v) for v in feats.values())


def test_valid_archives_zip_bzip2_gzip(tmp_path: Path):
    # Tạo văn bản bán cấu trúc lớn để cả 3 archive đều hợp lệ và >= 64 KB
    rng = np.random.default_rng(314)
    tokens = [f"Record-{i:05d}: alpha beta gamma delta;\n" for i in range(6000)]
    payload = "".join(tokens[i] for i in rng.integers(0, len(tokens), size=50_000)).encode("utf-8")

    # Valid ZIP
    zip_path = tmp_path / "valid.zip"
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        zf.writestr("payload.txt", payload)
    with zipfile.ZipFile(zip_path, "r") as zf:
        assert zf.testzip() is None
    f_zip = extract_features_from_file(zip_path, max_bytes=65536)
    assert all(np.isfinite(v) for v in f_zip.values())

    # Valid GZIP
    gz_path = tmp_path / "valid.gz"
    gz_bytes = gzip.compress(payload, compresslevel=6, mtime=0)
    gz_path.write_bytes(gz_bytes)
    assert gzip.decompress(gz_path.read_bytes()) == payload
    f_gz = extract_features_from_file(gz_path, max_bytes=65536)
    assert all(np.isfinite(v) for v in f_gz.values())

    # Valid BZIP2
    bz_path = tmp_path / "valid.bz2"
    bz_bytes = bz2.compress(payload, compresslevel=9)
    bz_path.write_bytes(bz_bytes)
    assert bz2.decompress(bz_path.read_bytes()) == payload
    f_bz = extract_features_from_file(bz_path, max_bytes=65536)
    assert all(np.isfinite(v) for v in f_bz.values())
