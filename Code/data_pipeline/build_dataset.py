"""Sinh các biến thể mã hóa/nén từ 72 tệp gốc, cắt đoạn 64–1024 KB,
loại trùng SHA-256, cân bằng hai lớp theo từng tệp gốc và xuất manifest.csv.
"""

from __future__ import annotations

import bz2
import csv
import gzip
import hashlib
import io
import json
import zipfile
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import yaml
from cryptography.hazmat.primitives import padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

try:
    from cryptography.hazmat.decrepit.ciphers.algorithms import Camellia
except ImportError:  # pragma: no cover
    from cryptography.hazmat.primitives.ciphers.algorithms import Camellia

ROOT = Path(__file__).resolve().parents[2]
CONFIG_PATH = ROOT / "Code" / "config.yaml"

MANIFEST_COLUMNS = [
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
    "substitution_note",
]


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def derive_key_iv(seed: int, source_id: str, method: str, key_len: int) -> tuple[bytes, bytes]:
    digest = hashlib.sha512(f"{seed}:{source_id}:{method}".encode("utf-8")).digest()
    key = digest[:key_len]
    iv = digest[key_len : key_len + 16]
    return key, iv


def encrypt_bytes(data: bytes, method: str, seed: int, source_id: str) -> bytes:
    if method.startswith("aes"):
        bits = int(method[3:])
        key_len = bits // 8
        key, iv = derive_key_iv(seed, source_id, method, key_len)
        algo = algorithms.AES(key)
    elif method.startswith("camellia"):
        bits = int(method[8:])
        key_len = bits // 8
        key, iv = derive_key_iv(seed, source_id, method, key_len)
        algo = Camellia(key)
    else:
        raise ValueError(f"Unsupported encryption method: {method}")

    padder = padding.PKCS7(128).padder()
    padded = padder.update(data) + padder.finalize()
    cipher = Cipher(algo, modes.CBC(iv))
    enc = cipher.encryptor()
    return enc.update(padded) + enc.finalize()


def compress_bytes(data: bytes, method: str, filename: str) -> bytes:
    if method == "zip":
        buf = io.BytesIO()
        zi = zipfile.ZipInfo(filename=filename, date_time=(2025, 1, 1, 0, 0, 0))
        zi.compress_type = zipfile.ZIP_DEFLATED
        with zipfile.ZipFile(buf, mode="w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
            zf.writestr(zi, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)
        return buf.getvalue()
    if method == "bzip2":
        return bz2.compress(data, compresslevel=9)
    if method == "gzip":
        return gzip.compress(data, compresslevel=6, mtime=0)
    raise ValueError(f"Unsupported compression method: {method}")


def stable_seed(base_seed: int, *parts: str) -> int:
    h = hashlib.sha256(":".join([str(base_seed), *parts]).encode("utf-8")).digest()
    return int.from_bytes(h[:8], "little")


def round_robin_select(
    by_method: dict[str, list[tuple[str, bytes]]],
    k: int,
    rng: np.random.Generator,
) -> list[tuple[str, str, bytes]]:
    """Chọn k đoạn phân bố đều qua các method theo vòng tròn."""
    methods = sorted(by_method.keys())
    queues: dict[str, list[tuple[str, bytes]]] = {}
    for m in methods:
        items = list(by_method[m])
        if items:
            order = rng.permutation(len(items))
            queues[m] = [items[i] for i in order]
        else:
            queues[m] = []

    selected: list[tuple[str, str, bytes]] = []
    while len(selected) < k:
        progressed = False
        for m in methods:
            if queues[m]:
                sha, seg = queues[m].pop()
                selected.append((m, sha, seg))
                progressed = True
                if len(selected) >= k:
                    break
        if not progressed:
            break
    return selected


def build_variants_for_source(
    src_row: dict,
    enc_methods: list[str],
    comp_methods: list[str],
    variants_dir: Path,
    seed: int,
) -> tuple[dict[str, Path], list[dict]]:
    sid = src_row["source_id"]
    ftype = src_row["file_type"]
    local_path = ROOT / src_row["local_path"]
    raw_data = local_path.read_bytes()
    raw_len = len(raw_data)

    vdir = variants_dir / ftype
    vdir.mkdir(parents=True, exist_ok=True)

    variant_paths: dict[str, Path] = {}
    comp_stats: list[dict] = []

    ext_map = {"zip": "zip", "bzip2": "bz2", "gzip": "gz"}
    for m in comp_methods:
        out_path = vdir / f"{sid}__{m}.{ext_map[m]}"
        if out_path.exists() and out_path.stat().st_size > 0:
            vdata_len = out_path.stat().st_size
        else:
            vdata = compress_bytes(raw_data, m, local_path.name)
            out_path.write_bytes(vdata)
            vdata_len = len(vdata)
        variant_paths[m] = out_path
        comp_stats.append({
            "source_id": sid,
            "file_type": ftype,
            "method": m,
            "raw_bytes": raw_len,
            "variant_bytes": vdata_len,
            "ratio": round(vdata_len / raw_len, 6) if raw_len else 0.0,
        })

    for m in enc_methods:
        out_path = vdir / f"{sid}__{m}.enc"
        if out_path.exists() and out_path.stat().st_size > 0:
            vdata_len = out_path.stat().st_size
        else:
            vdata = encrypt_bytes(raw_data, m, seed, sid)
            out_path.write_bytes(vdata)
            vdata_len = len(vdata)
        variant_paths[m] = out_path
        comp_stats.append({
            "source_id": sid,
            "file_type": ftype,
            "method": m,
            "raw_bytes": raw_len,
            "variant_bytes": vdata_len,
            "ratio": round(vdata_len / raw_len, 6) if raw_len else 0.0,
        })

    return variant_paths, comp_stats


def main() -> None:
    cfg = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8"))
    seed = int(cfg["seed"])
    sizes_kb = [int(s) for s in cfg["segment_sizes_kb"]]
    enc_methods = list(cfg["encryption_methods"])
    comp_methods = list(cfg["compression_methods"])
    comp_note = str(cfg.get("compression_note", ""))
    max_per_class = {int(k): int(v) for k, v in cfg["max_segments_per_class_per_source"].items()}

    raw_manifest = ROOT / cfg["paths"]["raw_manifest"]
    variants_dir = ROOT / cfg["paths"]["variants_dir"]
    segments_dir = ROOT / cfg["paths"]["segments_dir"]
    manifest_path = ROOT / cfg["paths"]["manifest"]
    comp_stats_path = ROOT / cfg["paths"]["compression_stats"]
    dedup_stats_path = ROOT / cfg["paths"]["dedup_stats"]

    if not raw_manifest.exists():
        raise FileNotFoundError(f"Missing {raw_manifest}. Run download_raw.py first.")

    with raw_manifest.open("r", encoding="utf-8", newline="") as f:
        raw_rows = list(csv.DictReader(f))
    print(f"Loaded {len(raw_rows)} raw source entries.", flush=True)

    # 1. Generate all encrypted and compressed variants
    print("\n[Stage 1] Generating encrypted (6) and compressed (3) variants...", flush=True)
    source_variants: dict[str, dict[str, Path]] = {}
    all_comp_stats: list[dict] = []
    for i, row in enumerate(raw_rows, 1):
        sid = row["source_id"]
        vpaths, cstats = build_variants_for_source(row, enc_methods, comp_methods, variants_dir, seed)
        source_variants[sid] = vpaths
        all_comp_stats.extend(cstats)
        if i % 12 == 0 or i == len(raw_rows):
            print(f"  processed {i}/{len(raw_rows)} sources", flush=True)

    comp_stats_path.parent.mkdir(parents=True, exist_ok=True)
    with comp_stats_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["source_id", "file_type", "method", "raw_bytes", "variant_bytes", "ratio"])
        writer.writeheader()
        writer.writerows(all_comp_stats)
    print(f"Saved compression stats -> {comp_stats_path}", flush=True)

    # 2. Segment, deduplicate by SHA-256, and balance classes per (size_kb, source_id)
    print("\n[Stage 2] Segmenting, deduplicating (SHA-256), and balancing per source group...", flush=True)
    manifest_rows: list[dict] = []
    dedup_stats: dict[str, dict] = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "seed": seed,
        "compression_note": comp_note,
        "by_size_kb": {},
    }

    # Clear old segment files to avoid stale files from previous runs
    if segments_dir.exists():
        import shutil
        shutil.rmtree(segments_dir)

    for size_kb in sizes_kb:
        size_bytes = size_kb * 1024
        size_out_dir = segments_dir / f"{size_kb}kb"
        size_out_dir.mkdir(parents=True, exist_ok=True)

        seen_sha: set[str] = set()
        candidates_total = 0
        duplicates_removed = 0
        selected_total = 0
        sources_zero: list[str] = []
        cap = max_per_class[size_kb]

        for row in raw_rows:
            sid = row["source_id"]
            ftype = row["file_type"]
            vpaths = source_variants[sid]

            comp_by_m: dict[str, list[tuple[str, bytes]]] = {m: [] for m in comp_methods}
            enc_by_m: dict[str, list[tuple[str, bytes]]] = {m: [] for m in enc_methods}

            for m in comp_methods:
                data = vpaths[m].read_bytes()
                n_chunks = len(data) // size_bytes
                for c in range(n_chunks):
                    chunk = data[c * size_bytes : (c + 1) * size_bytes]
                    candidates_total += 1
                    h = sha256_bytes(chunk)
                    if h in seen_sha:
                        duplicates_removed += 1
                        continue
                    seen_sha.add(h)
                    comp_by_m[m].append((h, chunk))

            for m in enc_methods:
                data = vpaths[m].read_bytes()
                n_chunks = len(data) // size_bytes
                for c in range(n_chunks):
                    chunk = data[c * size_bytes : (c + 1) * size_bytes]
                    candidates_total += 1
                    h = sha256_bytes(chunk)
                    if h in seen_sha:
                        duplicates_removed += 1
                        continue
                    seen_sha.add(h)
                    enc_by_m[m].append((h, chunk))

            n_comp_avail = sum(len(v) for v in comp_by_m.values())
            n_enc_avail = sum(len(v) for v in enc_by_m.values())
            k = min(n_comp_avail, n_enc_avail, cap)
            if k == 0:
                sources_zero.append(sid)
                print(f"  [WARN] size={size_kb}KB source={sid}: k=0 (comp={n_comp_avail}, enc={n_enc_avail})", flush=True)
                continue

            rng_comp = np.random.default_rng(stable_seed(seed, str(size_kb), sid, "comp"))
            rng_enc = np.random.default_rng(stable_seed(seed, str(size_kb), sid, "enc"))

            sel_comp = round_robin_select(comp_by_m, k, rng_comp)
            sel_enc = round_robin_select(enc_by_m, k, rng_enc)

            sub_note_base = row["substitution_note"]
            for class_idx, (label, cname, items) in enumerate([
                (0, "compressed", sel_comp),
                (1, "encrypted", sel_enc),
            ]):
                for j, (m, h, chunk) in enumerate(items, 1):
                    seg_id = f"{size_kb}kb_{sid}_{cname[:3]}_{m}_{j:03d}"
                    seg_path = size_out_dir / f"{seg_id}.bin"
                    seg_path.write_bytes(chunk)
                    note = sub_note_base
                    if label == 0 and comp_note:
                        note = f"{sub_note_base} | {comp_note}"
                    manifest_rows.append({
                        "segment_id": seg_id,
                        "segment_path": str(seg_path.relative_to(ROOT)).replace("\\", "/"),
                        "source_name": row["source_name"],
                        "source_url": row["source_url"],
                        "license": row["license"],
                        "download_date": row["download_date"],
                        "sha256": h,
                        "source_file": sid,
                        "source_sha256": row["sha256"],
                        "file_type": ftype,
                        "method": m,
                        "size_kb": size_kb,
                        "size_bytes": size_bytes,
                        "label": label,
                        "class_name": cname,
                        "substitution_note": note,
                    })
                    selected_total += 1

        dedup_stats["by_size_kb"][str(size_kb)] = {
            "size_bytes": size_bytes,
            "max_per_class_per_source": cap,
            "candidates_total": candidates_total,
            "duplicates_removed": duplicates_removed,
            "unique_candidates": candidates_total - duplicates_removed,
            "selected_total": selected_total,
            "sources_with_zero_segments": sources_zero,
        }
        print(
            f"  size={size_kb:>4} KB | candidates={candidates_total:>6} | "
            f"dups_removed={duplicates_removed:>4} | selected={selected_total:>5} | "
            f"zero_sources={len(sources_zero)}",
            flush=True,
        )

    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    with manifest_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=MANIFEST_COLUMNS)
        writer.writeheader()
        writer.writerows(manifest_rows)

    dedup_stats_path.parent.mkdir(parents=True, exist_ok=True)
    dedup_stats_path.write_text(json.dumps(dedup_stats, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"\nDONE! Total segments: {len(manifest_rows)}", flush=True)
    print(f"Manifest -> {manifest_path}", flush=True)
    print(f"Dedup stats -> {dedup_stats_path}", flush=True)


if __name__ == "__main__":
    main()
