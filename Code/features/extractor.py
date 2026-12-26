"""Bộ trích xuất 13 đặc trưng theo Bảng 3 của Casino et al. (2025, tyaf009)
và tập 9 đặc trưng được chọn trong phần thực nghiệm của bài báo.

Toàn bộ phép tính được vector hóa bằng NumPy / SciPy để đạt tốc độ cao
và đảm bảo tính xác định (deterministic).
"""

from __future__ import annotations

import math
import time
from pathlib import Path
from typing import Any

import numpy as np
from scipy.special import erfc, gammaincc
from scipy.stats import jarque_bera, norm, shapiro

# Khối FIPS-140-2 chuẩn gồm 20,000 bit = 2,500 byte
FIPS_BLOCK_BYTES = 2500
MIN_SEGMENT_BYTES = FIPS_BLOCK_BYTES

ALL_13_FEATURES = [
    "Entropy",
    "Chi_score",
    "Jarque-Bera",
    "Shapiro-Wilk",
    "Block_freq",
    "Freq_average",
    "Cumu_sum",
    "Overlapping_template",
    "Monobit",
    "Poker",
    "Run",
    "Long_run",
    "Fips_out",
]

# Tập 9 đặc trưng dùng trong phần thực nghiệm chính của bài báo (§5.2 & Cell 24 notebook)
PAPER_SELECTED_FEATURES = [
    "Entropy",
    "Chi_score",
    "Monobit",
    "Jarque-Bera",
    "Shapiro-Wilk",
    "Block_freq",
    "Freq_average",
    "Cumu_sum",
    "Overlapping_template",
]

ABLATION_SETS = {
    "set1_entropy": ["Entropy"],
    "set2_entropy_chi": ["Entropy", "Chi_score"],
    "set3_entropy_chi_monobit": ["Entropy", "Chi_score", "Monobit"],
    "set4_paper9": PAPER_SELECTED_FEATURES,
    "set5_all13": ALL_13_FEATURES,
}

# Bảng tra số bit 1 trong mỗi byte 0..255 (popcount)
_POPCOUNT_LUT = np.array([bin(i).count("1") for i in range(256)], dtype=np.int32)

# Xác suất lý thuyết chuẩn NIST SP 800-22 Rev 1a §2.8 cho m=9, M=1032, K=5
_OVERLAP_PI = np.array(
    [0.364091, 0.185659, 0.139381, 0.100571, 0.070432, 0.139865],
    dtype=np.float64,
)


class SegmentValidationError(ValueError):
    """Lỗi khi đoạn dữ liệu đầu vào rỗng, quá ngắn hoặc không hợp lệ."""


def validate_segment(data: bytes | bytearray | memoryview, min_bytes: int = MIN_SEGMENT_BYTES) -> bytes:
    if data is None:
        raise SegmentValidationError("Dữ liệu đoạn không được là None.")
    if not isinstance(data, (bytes, bytearray, memoryview)):
        raise SegmentValidationError(f"Kiểu dữ liệu không hợp lệ: {type(data).__name__}.")
    raw = bytes(data)
    if len(raw) == 0:
        raise SegmentValidationError("Tệp/đoạn dữ liệu rỗng (0 byte).")
    if len(raw) < min_bytes:
        raise SegmentValidationError(
            f"Đoạn dữ liệu quá ngắn ({len(raw)} byte < tối thiểu {min_bytes} byte cho FIPS-140-2)."
        )
    return raw


def compute_byte_stats(arr: np.ndarray) -> tuple[float, float, float, float]:
    """Tính Entropy, Chi_score, Jarque-Bera, Shapiro-Wilk từ mảng uint8."""
    counts = np.bincount(arr, minlength=256).astype(np.float64)
    n = float(arr.size)

    # 1. Shannon entropy (bit/byte)
    nonzero = counts[counts > 0]
    probs = nonzero / n
    entropy = float(-np.sum(probs * np.log2(probs)))

    # 2. Chi-square uniformity statistic over 256 byte values
    expected = n / 256.0
    chi_score = float(np.sum(((counts - expected) ** 2) / expected))

    # 3 & 4. Jarque-Bera & Shapiro-Wilk on 256-bin byte histogram (matches StatSeeker.py)
    if np.ptp(counts) == 0.0:
        # Phân bố đều tuyệt đối (mọi bin bằng nhau) -> phương sai = 0
        jb_stat = 0.0
        sw_stat = 1.0
    else:
        jb_res = jarque_bera(counts)
        jb_stat = float(jb_res.statistic) if np.isfinite(jb_res.statistic) else 0.0
        sw_res = shapiro(counts)
        sw_stat = float(sw_res.statistic) if np.isfinite(sw_res.statistic) else 0.0

    return entropy, chi_score, jb_stat, sw_stat


def _fips_runs_and_longrun_block(bits: np.ndarray, gamma: float = 0.0) -> tuple[bool, bool]:
    """Kiểm tra Runs test và Long Run test (FIPS-140-2) trên 1 khối 20,000 bit."""
    # Vị trí thay đổi bit
    changes = np.flatnonzero(bits[1:] != bits[:-1]) + 1
    starts = np.empty(changes.size + 1, dtype=np.int32)
    starts[0] = 0
    starts[1:] = changes
    ends = np.empty(changes.size + 1, dtype=np.int32)
    ends[:-1] = changes
    ends[-1] = bits.size
    lengths = ends - starts
    vals = bits[starts]

    # Long run: FIPS-140-2 ngưỡng 26 (với gamma mở rộng giống notebook: 26 + 26*gamma)
    max_run = int(lengths.max()) if lengths.size > 0 else 0
    long_run_thresh = 26.0 * (1.0 + gamma)
    long_run_pass = max_run < long_run_thresh

    # Runs test: đếm riêng cho bit 0 và bit 1 theo độ dài 1, 2, 3, 4, 5, >=6
    # Theo FIPS-140-2 (và fips.py / notebook), khoảng chuẩn cho mỗi loại bit:
    bounds = [
        (2343.0, 2657.0),
        (1135.0, 1365.0),
        (542.0, 708.0),
        (251.0, 373.0),
        (111.0, 201.0),
        (111.0, 201.0),
    ]
    capped = np.minimum(lengths, 6)
    run_pass = True
    for bit_val in (0, 1):
        mask = vals == bit_val
        bcounts = np.bincount(capped[mask], minlength=7)[1:7]
        for k in range(6):
            lo, hi = bounds[k]
            if not (lo * (1.0 - gamma) <= bcounts[k] <= hi * (1.0 + gamma)):
                run_pass = False
                break
        if not run_pass:
            break

    return run_pass, long_run_pass


def compute_fips140_2(arr: np.ndarray, gamma: float = 0.0) -> tuple[int, int, int, int, int]:
    """Tính 4 bài kiểm tra FIPS-140-2 (Monobit, Poker, Run, Long_run) và Fips_out.

    Đoạn được chia thành các khối không chồng lấn 2,500 byte (20,000 bit).
    Một bài kiểm tra pass (1) nếu TẤT CẢ các khối 20,000 bit đều đạt ngưỡng
    (khớp Cell 5 của Ransomware_clean.ipynb).
    """
    n_blocks = arr.size // FIPS_BLOCK_BYTES
    if n_blocks == 0:
        raise SegmentValidationError("Không đủ 2,500 byte cho ít nhất 1 khối FIPS-140-2.")

    blocks = arr[: n_blocks * FIPS_BLOCK_BYTES].reshape(n_blocks, FIPS_BLOCK_BYTES)

    # 1. Monobit: tổng số bit 1 trong mỗi khối 20,000 bit ∈ [9725*(1-g), 10275*(1+g)]
    ones_per_block = _POPCOUNT_LUT[blocks].sum(axis=1)
    mono_lo = 9725.0 * (1.0 - gamma)
    mono_hi = 10275.0 * (1.0 + gamma)
    monobit_pass = int(np.all((ones_per_block >= mono_lo) & (ones_per_block <= mono_hi)))

    # 2. Poker: 5,000 nibble 4-bit mỗi khối; X = (16/5000)*sum(f_i^2) - 5000 ∈ [2.16*(1-g), 46.17*(1+g)]
    hi_nib = blocks >> 4
    lo_nib = blocks & 0x0F
    nibbles = np.concatenate([hi_nib, lo_nib], axis=1)  # shape (n_blocks, 5000)
    poker_lo = 2.16 * (1.0 - gamma)
    poker_hi = 46.17 * (1.0 + gamma)
    poker_pass = 1
    for i in range(n_blocks):
        f = np.bincount(nibbles[i], minlength=16).astype(np.float64)
        x_val = (16.0 / 5000.0) * float(np.sum(f * f)) - 5000.0
        if not (poker_lo <= x_val <= poker_hi):
            poker_pass = 0
            break

    # 3 & 4. Runs & Long Run
    run_pass = 1
    long_run_pass = 1
    for i in range(n_blocks):
        bits = np.unpackbits(blocks[i])
        rp, lrp = _fips_runs_and_longrun_block(bits, gamma=gamma)
        if not rp:
            run_pass = 0
        if not lrp:
            long_run_pass = 0
        if run_pass == 0 and long_run_pass == 0:
            break

    fips_out = int(monobit_pass & poker_pass & run_pass & long_run_pass)
    return monobit_pass, poker_pass, run_pass, long_run_pass, fips_out


def _nist_frequency(bits: np.ndarray) -> float:
    """NIST SP 800-22 §2.1 Frequency (Monobit) Test p-value."""
    n = bits.size
    ones = int(bits.sum())
    s_n = 2 * ones - n
    s_obs = abs(s_n) / math.sqrt(n)
    return float(erfc(s_obs / math.sqrt(2.0)))


def _nist_block_frequency(bits: np.ndarray, block_size: int = 128) -> float:
    """NIST SP 800-22 §2.2 Frequency Test within a Block p-value."""
    n_blocks = bits.size // block_size
    if n_blocks == 0:
        return 0.0
    reshaped = bits[: n_blocks * block_size].reshape(n_blocks, block_size)
    pi = reshaped.mean(axis=1)
    chi2 = 4.0 * block_size * float(np.sum((pi - 0.5) ** 2))
    return float(gammaincc(n_blocks / 2.0, chi2 / 2.0))


def _nist_cusum_pvalue(z: int, n: int) -> float:
    """Tính p-value cho Cumulative Sums theo NIST SP 800-22 §2.13."""
    if z == 0:
        return 1.0
    sqrt_n = math.sqrt(n)

    k1_start = int(math.floor((-n / z + 1.0) / 4.0))
    k1_end = int(math.floor((n / z - 1.0) / 4.0))
    sum1 = 0.0
    for k in range(k1_start, k1_end + 1):
        sum1 += norm.cdf((4 * k + 1) * z / sqrt_n) - norm.cdf((4 * k - 1) * z / sqrt_n)

    k2_start = int(math.floor((-n / z - 3.0) / 4.0))
    k2_end = int(math.floor((n / z - 1.0) / 4.0))
    sum2 = 0.0
    for k in range(k2_start, k2_end + 1):
        sum2 += norm.cdf((4 * k + 3) * z / sqrt_n) - norm.cdf((4 * k + 1) * z / sqrt_n)

    p = 1.0 - sum1 + sum2
    return float(min(max(p, 0.0), 1.0))


def _nist_cumulative_sums(bits: np.ndarray) -> float:
    """NIST SP 800-22 §2.13 Cumulative Sums (trung bình p-value xuôi và ngược)."""
    n = bits.size
    x = np.where(bits == 1, 1, -1).astype(np.int32)
    cs_fwd = np.cumsum(x)
    z_fwd = int(np.max(np.abs(cs_fwd)))
    total = int(cs_fwd[-1])
    # Backward cumulative sum: total - cs_fwd (plus total itself)
    cs_bwd = total - cs_fwd
    z_bwd = max(abs(total), int(np.max(np.abs(cs_bwd))))
    p_fwd = _nist_cusum_pvalue(z_fwd, n)
    p_bwd = _nist_cusum_pvalue(z_bwd, n)
    return 0.5 * (p_fwd + p_bwd)


def _nist_overlapping_template(bits: np.ndarray, m: int = 9, block_size: int = 1032) -> float:
    """NIST SP 800-22 §2.8 Overlapping Template Matching Test (B = 1^9, M = 1032)."""
    n_blocks = bits.size // block_size
    if n_blocks == 0:
        return 0.0
    mat = bits[: n_blocks * block_size].reshape(n_blocks, block_size).astype(np.int32)
    # Đếm số cửa sổ liên tiếp m bit toàn bằng 1 bằng prefix sum dọc theo cột
    cs = np.empty((n_blocks, block_size + 1), dtype=np.int32)
    cs[:, 0] = 0
    np.cumsum(mat, axis=1, out=cs[:, 1:])
    window_sums = cs[:, m:] - cs[:, :-m]
    matches_per_block = np.sum(window_sums == m, axis=1)
    capped = np.minimum(matches_per_block, 5)
    v = np.bincount(capped, minlength=6).astype(np.float64)

    expected = n_blocks * _OVERLAP_PI
    chi2 = float(np.sum(((v - expected) ** 2) / expected))
    return float(gammaincc(2.5, chi2 / 2.0))


def compute_nist_features(arr: np.ndarray) -> tuple[float, float, float, float]:
    """Tính 4 đặc trưng NIST SP 800-22: Freq_average, Block_freq, Cumu_sum, Overlapping_template."""
    bits = np.unpackbits(arr)
    freq_p = _nist_frequency(bits)
    block_p = _nist_block_frequency(bits, block_size=128)
    cusum_p = _nist_cumulative_sums(bits)
    ov_p = _nist_overlapping_template(bits, m=9, block_size=1032)
    return freq_p, block_p, cusum_p, ov_p


def extract_features(
    data: bytes | bytearray | memoryview,
    feature_set: list[str] | None = None,
    fips_gamma: float = 0.0,
) -> dict[str, float]:
    """Trích xuất đầy đủ 13 đặc trưng Bảng 3 (hoặc tập con feature_set) từ bytes."""
    raw = validate_segment(data)
    arr = np.frombuffer(raw, dtype=np.uint8)

    entropy, chi_score, jb_stat, sw_stat = compute_byte_stats(arr)
    monobit, poker, run_f, long_run, fips_out = compute_fips140_2(arr, gamma=fips_gamma)
    freq_p, block_p, cusum_p, ov_p = compute_nist_features(arr)

    feats: dict[str, float] = {
        "Entropy": entropy,
        "Chi_score": chi_score,
        "Jarque-Bera": jb_stat,
        "Shapiro-Wilk": sw_stat,
        "Block_freq": block_p,
        "Freq_average": freq_p,
        "Cumu_sum": cusum_p,
        "Overlapping_template": ov_p,
        "Monobit": float(monobit),
        "Poker": float(poker),
        "Run": float(run_f),
        "Long_run": float(long_run),
        "Fips_out": float(fips_out),
    }

    if feature_set is not None:
        return {k: feats[k] for k in feature_set}
    return feats


def extract_features_timed(
    data: bytes | bytearray | memoryview,
    fips_gamma: float = 0.0,
) -> tuple[dict[str, float], dict[str, float]]:
    """Trích xuất 13 đặc trưng kèm thời gian (giây) cho từng nhóm đặc trưng."""
    raw = validate_segment(data)
    arr = np.frombuffer(raw, dtype=np.uint8)
    timings: dict[str, float] = {}

    t0 = time.perf_counter()
    entropy, chi_score, jb_stat, sw_stat = compute_byte_stats(arr)
    t1 = time.perf_counter()
    timings["byte_stats_s"] = t1 - t0

    monobit, poker, run_f, long_run, fips_out = compute_fips140_2(arr, gamma=fips_gamma)
    t2 = time.perf_counter()
    timings["fips_s"] = t2 - t1

    bits = np.unpackbits(arr)
    t_u = time.perf_counter()
    freq_p = _nist_frequency(bits)
    t_f = time.perf_counter()
    block_p = _nist_block_frequency(bits, block_size=128)
    t_b = time.perf_counter()
    cusum_p = _nist_cumulative_sums(bits)
    t_c = time.perf_counter()
    ov_p = _nist_overlapping_template(bits, m=9, block_size=1032)
    t_o = time.perf_counter()

    timings["nist_freq_s"] = t_f - t_u
    timings["nist_block_s"] = t_b - t_f
    timings["nist_cusum_s"] = t_c - t_b
    timings["nist_overlap_s"] = t_o - t_c
    timings["total_s"] = t_o - t0

    feats: dict[str, float] = {
        "Entropy": entropy,
        "Chi_score": chi_score,
        "Jarque-Bera": jb_stat,
        "Shapiro-Wilk": sw_stat,
        "Block_freq": block_p,
        "Freq_average": freq_p,
        "Cumu_sum": cusum_p,
        "Overlapping_template": ov_p,
        "Monobit": float(monobit),
        "Poker": float(poker),
        "Run": float(run_f),
        "Long_run": float(long_run),
        "Fips_out": float(fips_out),
    }
    return feats, timings


def extract_features_from_file(
    path: str | Path,
    feature_set: list[str] | None = None,
    max_bytes: int | None = None,
    fips_gamma: float = 0.0,
) -> dict[str, float]:
    """Đọc tệp (hoặc đoạn đầu max_bytes) và trích xuất đặc trưng."""
    p = Path(path)
    if not p.exists():
        raise FileNotFoundError(f"Không tìm thấy tệp: {p}")
    if not p.is_file():
        raise SegmentValidationError(f"Đường dẫn không phải tệp thường: {p}")
    with p.open("rb") as f:
        data = f.read(max_bytes) if max_bytes is not None else f.read()
    return extract_features(data, feature_set=feature_set, fips_gamma=fips_gamma)
